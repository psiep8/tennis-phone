import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SwingDetector, swipeSwing, classifyShot, type MotionSample, type SwingEvent } from '../src/controller/swing.ts';
import { SWING } from '../src/config.ts';

type SwingOpts = {
  t0?: number;
  peak: number; // peak rotation speed, deg/s
  durMs: number;
  elevation?: number; // -1..1 (linear acceleration along phone y)
  direction?: number; // -1..1 (linear acceleration along phone x)
  axis?: [number, number, number]; // rotation axis in phone coordinates
  gravity?: [number, number, number];
  sampleMs?: number;
  stopAtPeak?: boolean; // stop sending samples shortly after the peak (device becomes still)
  preMs?: number; // calm samples before the swing (default 220)
  postMs?: number; // idle samples after the swing (default 140)
};

/** Deterministic synthetic swing, shaped like a real one: quick rise, slower fall. */
function makeSwing(o: SwingOpts): MotionSample[] {
  const t0 = o.t0 ?? 1000;
  const dt = o.sampleMs ?? 8;
  const [rx, ry, rz] = o.axis ?? [0, 0, 1];
  const axisLen = Math.hypot(rx, ry, rz) || 1;
  const g = o.gravity ?? [0, 9.81, 0];
  const elevation = o.elevation ?? 0;
  const direction = o.direction ?? 0;
  // Linear acceleration direction: (direction, elevation, sqrt(1 - d^2 - e^2)), unit length.
  const dm = Math.hypot(direction, elevation);
  const scale = dm > 1 ? 1 / dm : 1;
  const zc = dm <= 1 ? Math.sqrt(1 - dm * dm) : 0;
  const acc = 14; // m/s^2 of arm acceleration at the peak
  const rise = 0.45;
  const peakT = t0 + o.durMs * rise;
  const samples: MotionSample[] = [];
  const tEnd = o.stopAtPeak ? peakT + 16 : t0 + o.durMs + (o.postMs ?? 140);

  for (let t = t0 - (o.preMs ?? 220); t <= tEnd; t += dt) {
    let shape = 0;
    if (t >= t0 && t <= t0 + o.durMs) {
      const u = (t - t0) / o.durMs;
      shape = u < rise ? Math.sin((Math.PI / 2) * (u / rise)) : Math.cos((Math.PI / 2) * ((u - rise) / (1 - rise)));
    }
    const wobble = 2 * Math.sin(t * 0.05); // tiny deterministic noise
    const w = shape > 0 ? o.peak * shape + wobble : wobble;
    const lin = o.stopAtPeak && t > tEnd ? 0 : acc * shape;
    samples.push({
      t,
      ax: g[0] + direction * scale * lin,
      ay: g[1] + elevation * scale * lin,
      az: g[2] + zc * lin,
      rx: (rx / axisLen) * w,
      ry: (ry / axisLen) * w,
      rz: (rz / axisLen) * w,
    });
  }
  return samples;
}

function run(det: SwingDetector, samples: MotionSample[]): SwingEvent[] {
  const out: SwingEvent[] = [];
  for (const s of samples) {
    const e = det.push(s);
    if (e) out.push(e);
    const f = det.flush(s.t + 1);
    if (f) out.push(f);
  }
  return out;
}

test('one swing gives exactly one event with the peak time and normalised power', () => {
  const det = new SwingDetector(); // default reference 700 deg/s
  const samples = makeSwing({ peak: 630, durMs: 220, elevation: 0.6 });
  const events = run(det, samples);
  assert.equal(events.length, 1);
  const e = events[0];
  assert.ok(Math.abs(e.tPeak - (1000 + 220 * 0.45)) <= 17, `tPeak ${e.tPeak}`);
  assert.ok(Math.abs(e.power - 0.9) < 0.05, `power ${e.power}`);
  assert.ok(e.peakRate > 600 && e.peakRate < 660, `peakRate ${e.peakRate}`);
  assert.ok(e.durationMs > 120 && e.durationMs < 260, `duration ${e.durationMs}`);
  // No event during the following idle samples.
  assert.equal(run(det, makeSwing({ t0: 3000, peak: 0, durMs: 100, elevation: 0 })).length, 0);
});

test('swing type follows the gesture: topspin, slice, flat, lob, drop', () => {
  const cases: { name: string; opts: SwingOpts; want: SwingEvent['shot'] }[] = [
    { name: 'topspin', opts: { peak: 600, durMs: 220, elevation: 0.6 }, want: 'topspin' },
    { name: 'slice', opts: { peak: 600, durMs: 220, elevation: -0.6 }, want: 'slice' },
    { name: 'flat', opts: { peak: 650, durMs: 220, elevation: 0.05 }, want: 'flat' },
    { name: 'lob', opts: { peak: 250, durMs: 240, elevation: 0.5 }, want: 'lob' },
    { name: 'drop', opts: { peak: 400, durMs: 110, elevation: -0.05 }, want: 'drop' },
  ];
  for (const c of cases) {
    const e = run(new SwingDetector(), makeSwing(c.opts));
    assert.equal(e.length, 1, `${c.name}: one event`);
    assert.equal(e[0].shot, c.want, `${c.name}: got ${e[0].shot} (power ${e[0].power.toFixed(2)}, elev ${e[0].elevation.toFixed(2)}, dur ${e[0].durationMs.toFixed(0)})`);
  }
});

test('direction and elevation come from the linear acceleration at the peak', () => {
  const e = run(new SwingDetector(), makeSwing({ peak: 600, durMs: 220, elevation: 0.5, direction: 0.5 }))[0];
  assert.ok(Math.abs(e.elevation - 0.5) < 0.05, `elevation ${e.elevation}`);
  assert.ok(Math.abs(e.direction - 0.5) < 0.05, `direction ${e.direction}`);
  assert.equal(e.faceRoll, 0, 'rotation around z gives no face roll');
  const rolled = run(new SwingDetector(), makeSwing({ peak: 600, durMs: 220, axis: [0, 1, 1] }))[0];
  assert.ok(Math.abs(rolled.faceRoll - 0.707) < 0.06, `faceRoll ${rolled.faceRoll}`);
});

test('calibration normalises power so a weaker arm can still hit hard', () => {
  const det = new SwingDetector();
  const weak = makeSwing({ peak: 300, durMs: 220, elevation: 0.5 });
  const before = run(det, weak)[0];
  assert.ok(Math.abs(before.power - 300 / 700) < 0.05);

  det.setPowerReference(330); // e.g. calibration 3 swings average 367 * 0.9
  const after = run(det, makeSwing({ t0: 4000, peak: 300, durMs: 220, elevation: 0.5 }))[0];
  assert.ok(Math.abs(after.power - 300 / 330) < 0.05, `power ${after.power}`);

  det.setPowerReference(10); // nonsense: ignored
  assert.equal(det.powerReference, 330);
});

function play(det: SwingDetector, ...swings: SwingOpts[]): SwingEvent[] {
  // One motion stream: the first swing brings calm samples, the next ones start from idle samples.
  const samples = swings
    .flatMap((o, i) => makeSwing(i === 0 ? { postMs: 10, ...o } : { preMs: 0, postMs: 60, ...o }))
    .sort((a, b) => a.t - b.t);
  return run(det, samples);
}

test('cooldown: a gesture inside the 250 ms cooldown is ignored, a later swing counts', () => {
  // First swing runs 1000..1200, ends ~1195 and cools down until ~1445.
  const close = play(new SwingDetector(), { t0: 1000, peak: 600, durMs: 200 }, { t0: 1300, peak: 600, durMs: 200 });
  assert.equal(close.length, 1);
  const apart = play(new SwingDetector(), { t0: 1000, peak: 600, durMs: 200 }, { t0: 1600, peak: 600, durMs: 200 });
  assert.equal(apart.length, 2);
});

test('slow motion, tilts and shaking below the thresholds do not trigger', () => {
  const det = new SwingDetector();
  const samples: MotionSample[] = [];
  for (let t = 0; t < 3000; t += 8) {
    const w = 90 + 60 * Math.sin(t * 0.01); // 30..150 deg/s, below the 160 start threshold
    samples.push({ t, ax: 2 * Math.sin(t * 0.004), ay: 9.81, az: 0, rx: 0, ry: w, rz: 0 });
  }
  assert.equal(run(det, samples).length, 0);
  // A short bump that never reaches the minimum peak is ignored too.
  const tiny = run(new SwingDetector(), makeSwing({ peak: 190, durMs: 120 }));
  assert.equal(tiny.length, 0);
});

test('flush closes a swing when motion samples stop arriving after the peak', () => {
  const det = new SwingDetector();
  const samples = makeSwing({ peak: 600, durMs: 220, elevation: 0.5, stopAtPeak: true });
  let found: SwingEvent | null = null;
  for (const s of samples) found = det.push(s) ?? found;
  assert.equal(found, null, 'no event yet: the rotation never fell below the end threshold');
  assert.ok(det.isTracking);
  found = det.flush(samples[samples.length - 1].t + SWING.staleMs);
  assert.ok(found, 'flush closed the swing');
  assert.ok(Math.abs(found.power - 600 / 700) < 0.05);
  assert.equal(det.flush(samples[samples.length - 1].t + 500), null);
});

test('swipe fallback produces the same event shape', () => {
  const up = swipeSwing(60, -180, 180, 5000);
  assert.ok(up);
  assert.equal(up.tPeak, 5000);
  assert.ok(up.elevation > 0.9 && up.direction > 0.25);
  assert.equal(up.shot, 'topspin');
  assert.ok(up.power > 0.5 && up.power <= 1);

  const down = swipeSwing(0, 150, 120, 5000);
  assert.ok(down && down.shot === 'slice' && down.elevation < -0.9);

  const flat = swipeSwing(160, -5, 110, 5000);
  assert.ok(flat && flat.shot === 'flat');

  const slow = swipeSwing(25, -60, 300, 5000); // slow upward swipe
  assert.ok(slow && slow.shot === 'lob', `slow upward: ${slow?.shot} power ${slow?.power.toFixed(2)}`);

  assert.equal(swipeSwing(5, -8, 100, 5000), null); // too short
  assert.equal(swipeSwing(100, 0, 8, 5000), null); // too quick to be a gesture

  assert.equal(classifyShot(0.5, 0.9, 200), 'topspin');
  assert.equal(classifyShot(-0.3, 0.9, 200), 'slice');
  assert.equal(classifyShot(0, 0.9, 200), 'flat');
});
