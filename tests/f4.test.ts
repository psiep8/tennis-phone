import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, DT, SURFACES, stepWithNet } from '../src/sim/ball.ts';
import { NET_SPEC, PLAYER, SHOT } from '../src/config.ts';
import { drainMatchEvents, newMatchState, stepMatch, type MatchEvent, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { aimTarget, hitBall, type HumanShot } from '../src/sim/matchShots.ts';
import { feedbackForMatchEvent } from '../src/ui/hud.ts';

const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };
const PERFECT = { q: 1, qTime: 1, qHeight: 1, qLateral: 1 } as const;

type Landing = { x: number; z: number; net: boolean; out: boolean };

/** Fly a copy of the current ball through the real physics and net: first bounce, or the net. */
function flyLanding(s: MatchState): Landing | null {
  const b = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  for (let i = 0; i < 240 * 6; i++) {
    const r = stepWithNet(b, SURFACES[s.surface], NET_SPEC, () => 0.5, DT);
    if (r.net === 'net') return { x: 0, z: 0, net: true, out: false };
    if (r.bounced) {
      const out = b.p.x > 11.885 + BALL_RADIUS || b.p.x < 0 || Math.abs(b.p.z) > 4.115 + BALL_RADIUS;
      return { x: b.p.x, z: b.p.z, net: false, out };
    }
  }
  return null;
}

/** A human swing from the baseline at a ball sitting in the racket zone (sweet height, centred). */
function shoot(seed: number, hs: HumanShot, shot: 'topspin' | 'lob' | 'slice' | 'drop' | 'flat' = 'topspin'): MatchState {
  const s = newMatchState(seed, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 1;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  hitBall(s, 0, PERFECT, shot, hs);
  return s;
}

/** Rally in progress, ball parked high: stays live, nothing to hit. */
function parked(): MatchState {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: 0, y: 1000, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  return s;
}

test('F4 aim: with perfect timing and the same aim the ball lands within 0.5 m of the aimed point, on every try', () => {
  const aims: [number, number][] = [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1], [-0.6, 0.5], [0.6, -0.5], [0.8, 0.8]];
  let worst = 0;
  let tries = 0;
  for (const [aimX, aimY] of aims) {
    const tgt = aimTarget(aimX, aimY, 'topspin');
    for (let seed = 1; seed <= 20; seed++) {
      for (const power of [0.3, 0.5, 0.8]) {
        const s = shoot(seed, { power, aimX, aimY, dev: 0 });
        const land = flyLanding(s);
        assert.ok(land && !land.net && !land.out, `seed ${seed} aim ${aimX},${aimY} power ${power}: the ball lands in court`);
        const miss = Math.hypot(land.x - tgt.x, land.z - tgt.z);
        worst = Math.max(worst, miss);
        assert.ok(miss <= 0.5, `seed ${seed} aim ${aimX},${aimY} power ${power}: landed ${miss.toFixed(2)} m from the aimed point`);
        tries++;
      }
    }
  }
  assert.ok(tries === aims.length * 20 * 3);
  assert.ok(worst <= 0.5, `worst miss ${worst.toFixed(3)} m`);
  // Different aim means a different target, not chance: left/right and short/deep move the landing by metres.
  const left = aimTarget(-1, 0);
  const right = aimTarget(1, 0);
  const short = aimTarget(0, -1);
  const deep = aimTarget(0, 1);
  assert.ok(left.z < -2.5 && right.z > 2.5, 'left/right aim reaches the sides');
  assert.ok(deep.x - short.x > 3, 'short/deep aim moves the target by more than 3 m');
  const sL = shoot(3, { power: 0.5, aimX: -1, aimY: 0, dev: 0 });
  const sR = shoot(3, { power: 0.5, aimX: 1, aimY: 0, dev: 0 });
  const lL = flyLanding(sL);
  const lR = flyLanding(sR);
  assert.ok(lL && lR && lL.z < -2 && lR.z > 2, `landing follows the aim: ${lL?.z.toFixed(2)} vs ${lR?.z.toFixed(2)}`);
});

test('F4 aim: the difficulty scales the error and the shot type keeps its depth character', () => {
  const meanMiss = (difficulty: 'easy' | 'normal' | 'hard'): number => {
    let sum = 0;
    const n = 30;
    for (let seed = 1; seed <= n; seed++) {
      const tgt = aimTarget(0.4, 0.3);
      // hitBall reads the difficulty from the match state.
      const t = newMatchState(seed, difficulty);
      t.phase = 'rally';
      t.isServe = false;
      t.lastHitBy = 1;
      t.bounces = 1;
      t.playerX = PLAYER.x;
      t.playerZ = 0;
      t.ball = { p: { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
      t.prev = { p: { ...t.ball.p }, v: { ...t.ball.v }, w: { ...t.ball.w } };
      hitBall(t, 0, PERFECT, 'topspin', { power: 1, aimX: 0.4, aimY: 0.3, dev: 0.3 });
      const land = flyLanding(t);
      assert.ok(land && !land.net && !land.out, `difficulty ${difficulty} seed ${seed}: in court`);
      sum += Math.hypot(land.x - tgt.x, land.z - tgt.z);
    }
    return sum / n;
  };
  const easy = meanMiss('easy');
  const normal = meanMiss('normal');
  const hard = meanMiss('hard');
  assert.ok(hard > normal && normal > easy, `error grows with difficulty: easy ${easy.toFixed(3)}, normal ${normal.toFixed(3)}, hard ${hard.toFixed(3)}`);

  // A drop shot aimed straight stays near the net even with the default aim; a lob stays deep.
  const drop = shoot(5, { power: 0.5, aimX: 0, aimY: 0, dev: 0 }, 'drop');
  const dropLand = flyLanding(drop);
  assert.ok(dropLand && !dropLand.net && dropLand.x > 1 && dropLand.x < 4.5, `drop stays short (x ${dropLand?.x.toFixed(2)})`);
  const lob = shoot(5, { power: 0.5, aimX: 0, aimY: 0, dev: 0 }, 'lob');
  const lobLand = flyLanding(lob);
  assert.ok(lobLand && !lobLand.net && lobLand.x > 9, `lob stays deep (x ${lobLand?.x.toFixed(2)})`);
});

test('F4 power: the ball is faster with more power and less accurate; hold time sets it through the match step', () => {
  const speeds = [0, 0.5, 1].map((power) => shoot(4, { power, aimX: 0, aimY: 0, dev: 0 }).lastSpeedKmh);
  assert.ok(speeds[0] < speeds[1] && speeds[1] < speeds[2], `speed grows with power: ${speeds.join(', ')} km/h`);
  assert.ok(speeds[2] - speeds[0] > 25, 'the power range is clearly visible on the speed meter');

  // Risk: at the same small timing miss, full power scatters more than zero power.
  const meanErr = (power: number): number => {
    let sum = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const tgt = aimTarget(0, 0);
      const land = flyLanding(shoot(seed, { power, aimX: 0, aimY: 0, dev: 0.4 }));
      assert.ok(land && !land.net && !land.out, `power ${power} seed ${seed}: in court`);
      sum += Math.hypot(land.x - tgt.x, land.z - tgt.z);
    }
    return sum / 40;
  };
  const low = meanErr(0);
  const high = meanErr(1);
  assert.ok(high > low * 1.5, `more power, more error: ${low.toFixed(3)} m vs ${high.toFixed(3)} m`);

  // Through stepMatch: holding the key fills the bar and slows the player; release swings with the accumulated power.
  const s = parked();
  const held: MatchInput = { ...MANUAL, hold: true, shot: 'topspin', aimX: 1, aimY: -1 };
  for (let i = 0; i < 48; i++) stepMatch(s, { ...held, moveX: 1 }, DT); // 0.2 s held, moving forward at reduced speed
  assert.equal(s.holding, true);
  assert.ok(Math.abs(s.holdT - 0.2) < 1e-6, `hold time ${s.holdT.toFixed(3)} s`);
  assert.ok(Math.abs(s.aimX - 0.4) < 1e-6 && Math.abs(s.aimY + 0.4) < 1e-6, `aim cursor ${s.aimX.toFixed(2)}, ${s.aimY.toFixed(2)}`);
  const expectedX = PLAYER.x + PLAYER.speed * PLAYER.chargeSlow * 0.2;
  assert.ok(Math.abs(s.playerX - expectedX) < 1e-6, `the player slows down while charging: x ${s.playerX.toFixed(3)} (no charge would be ${(PLAYER.x + PLAYER.speed * 0.2).toFixed(3)})`);
  // Release: a swing starts with power from the hold time and the aim latched.
  stepMatch(s, { ...MANUAL, swing: true, shot: 'topspin', holdMs: 200 }, DT);
  assert.equal(s.holding, false);
  assert.ok(s.swingT >= 0, 'the swing started on release');
  assert.ok(Math.abs(s.swingPower - 200 / 1000 / SHOT.power.chargeTime) < 1e-6, `power ${s.swingPower.toFixed(3)}`);
  assert.ok(Math.abs(s.swingAimX - 0.4) < 1e-6 && Math.abs(s.swingAimY + 0.4) < 1e-6, 'aim latched at swing start');
  // Without holdMs the sim uses the hold time it counted itself (0.4 s → 0.5 power).
  const s2 = parked();
  for (let i = 0; i < 96; i++) stepMatch(s2, { ...MANUAL, hold: true, shot: 'flat' }, DT);
  stepMatch(s2, { ...MANUAL, swing: true, shot: 'flat' }, DT);
  assert.ok(Math.abs(s2.swingPower - 96 * DT / SHOT.power.chargeTime) < 1e-6, `power from sim hold time ${s2.swingPower.toFixed(3)}`);
  assert.equal(s2.swingShot, 'flat');
});

test('F4 timing: a real swing through stepMatch shows Presto/Tardi, pulls the ball sideways, and very wrong timing finds net or out', () => {
  /** Set up a ball in the racket zone and swing with a chosen lead, so contact happens at a chosen swing time. */
  const swingAt = (seed: number, swingT: number): { s: MatchState; hit: Extract<MatchEvent, { type: 'hit' }>; fb: ReturnType<typeof feedbackForMatchEvent> } => {
    const s = newMatchState(seed, 'normal');
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 1;
    s.bounces = 1;
    s.playerX = PLAYER.x;
    s.playerZ = 0;
    s.ball = { p: { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
    s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
    stepMatch(s, { ...MANUAL, swing: true, swingLead: swingT, shot: 'topspin', power: 0.5 }, DT);
    const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
    assert.ok(hit && hit.type === 'hit', `seed ${seed}: contact at swing time ${swingT}`);
    return { s, hit, fb: feedbackForMatchEvent(hit, 0) };
  };
  const sw = PLAYER.swing;
  const devT = (dev: number): number => sw.contactSweet + dev * (sw.contactSweet - sw.contactStart);

  // Perfect timing: label Perfetto, flash/sound tone perfect, more speed than a near miss.
  const perfect = swingAt(7, sw.contactSweet);
  assert.equal(perfect.hit.label, 'perfect');
  assert.equal(perfect.hit.timing, undefined);
  assert.deepEqual(perfect.fb, { text: 'Perfetto!', tone: 'perfect' });
  const near = swingAt(7, devT(0.4)); // between perfect and the early/late band
  assert.equal(near.hit.label, 'good');
  assert.equal(near.hit.timing, undefined);
  assert.deepEqual(near.fb, { text: 'Buono', tone: 'good' });
  assert.ok(perfect.hit.speedKmh > near.hit.speedKmh, `perfect timing is faster: ${perfect.hit.speedKmh} vs ${near.hit.speedKmh} km/h`);

  // Mild early/late: text Presto / Tardi, weak label, and the ball is pulled to a side (early = left, late = right).
  const earlyMild = swingAt(11, devT(-0.5));
  assert.equal(earlyMild.hit.timing, 'early');
  assert.equal(earlyMild.hit.label, 'weak');
  assert.deepEqual(earlyMild.fb, { text: 'Presto!', tone: 'weak' });
  const lateMild = swingAt(11, devT(0.5));
  assert.equal(lateMild.hit.timing, 'late');
  assert.deepEqual(lateMild.fb, { text: 'Tardi!', tone: 'weak' });
  const eLand = flyLanding(earlyMild.s);
  const lLand = flyLanding(lateMild.s);
  assert.ok(eLand && lLand, 'both balls land or hit the net');
  // Sideways pull: early balls land to the left (z < 0), late balls to the right (z > 0), on average.
  let sumEarly = 0;
  let sumLate = 0;
  for (let seed = 21; seed <= 32; seed++) {
    const e0 = flyLanding(shoot(seed, { power: 0.5, aimX: 0, aimY: 0, dev: -0.5 }));
    const l0 = flyLanding(shoot(seed, { power: 0.5, aimX: 0, aimY: 0, dev: 0.5 }));
    assert.ok(e0 && l0 && !e0.net && !l0.net && !e0.out && !l0.out, `seed ${seed}: mild timing errors stay in court`);
    sumEarly += e0.z;
    sumLate += l0.z;
  }
  assert.ok(sumEarly / 12 < -0.1 && sumLate / 12 > 0.1, `early goes left, late goes right: mean z ${(sumEarly / 12).toFixed(2)} vs ${(sumLate / 12).toFixed(2)}`);
  assert.ok((sumLate - sumEarly) / 12 > 0.3, 'the timing side pull is visible');

  // Very wrong timing: earliest contact lowers the launch angle → net; latest raises it → out.
  const earlyBad = swingAt(3, sw.contactStart);
  assert.equal(earlyBad.hit.timing, 'early');
  const earlyEvs: MatchEvent[] = [];
  for (let i = 0; i < 240 * 2 && earlyBad.s.phase === 'rally'; i++) {
    stepMatch(earlyBad.s, MANUAL, DT);
    earlyEvs.push(...drainMatchEvents(earlyBad.s));
  }
  assert.ok(earlyEvs.some((e) => e.type === 'call' && e.kind === 'net'), 'very early: the ball dies in the net');
  const lateBad = swingAt(3, sw.contactEnd);
  assert.equal(lateBad.hit.timing, 'late');
  const lateEvs: MatchEvent[] = [];
  for (let i = 0; i < 240 * 3 && lateBad.s.phase === 'rally'; i++) {
    stepMatch(lateBad.s, MANUAL, DT);
    lateEvs.push(...drainMatchEvents(lateBad.s));
  }
  assert.ok(lateEvs.some((e) => e.type === 'call' && e.kind === 'out'), 'very late: the ball flies out');
  assert.ok(lateEvs.some((e) => e.type === 'point' && e.winner === 1 && e.reason === 'out'));
});

test('F4 HUD: timing events read Presto/Tardi/Perfetto for the striker only', () => {
  const base = { type: 'hit' as const, by: 0 as const, quality: 0.9, label: 'perfect' as const, speedKmh: 90, serve: false };
  assert.deepEqual(feedbackForMatchEvent({ ...base, timing: 'early' }, 0), { text: 'Presto!', tone: 'weak' });
  assert.deepEqual(feedbackForMatchEvent({ ...base, timing: 'late' }, 0), { text: 'Tardi!', tone: 'weak' });
  assert.equal(feedbackForMatchEvent({ ...base, timing: 'early' }, 1), null);
  assert.deepEqual(feedbackForMatchEvent(base, 0), { text: 'Perfetto!', tone: 'perfect' });
});
