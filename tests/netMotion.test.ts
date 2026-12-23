import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ballPocketX, makeImpulse, netOffset, postTilt, stepImpulses, wave,
  type NetHitInfo, type NetImpulse, type NetOffset,
} from '../src/render/netMotion.ts';

const TOP = 0.914; // tape bottom at the centre
const hit = (over: Partial<NetHitInfo> = {}): NetHitInfo => ({ id: 1, kind: 'net', z: 0.5, y: 0.55, side: 1, speed: 20, ...over });

/** Largest displacement (in abs) at a point while the impulse runs, and when it happens. */
function peak(imp: NetImpulse, z: number, y: number, top = TOP): { dx: number; dy: number; t: number } {
  let best = { dx: 0, dy: 0, t: 0 };
  let mag = 0;
  for (let t = 0; t <= imp.life + 1e-9; t += 0.005) {
    const o = netOffset([{ ...imp, age: t }], z, y, top, { dx: 0, dy: 0 });
    if (Math.abs(o.dx) + Math.abs(o.dy) > mag) {
      mag = Math.abs(o.dx) + Math.abs(o.dy);
      best = { dx: o.dx, dy: o.dy, t };
    }
  }
  return best;
}

test('net motion: a net-body hit dents the net away from the ball, then it springs back to rest', () => {
  const imp = makeImpulse(hit()); // ball from +x: the net must go to -x
  const at = peak(imp, 0.5, 0.55);
  assert.ok(at.dx < -0.1, `dent ${at.dx.toFixed(3)} m`);
  assert.ok(at.dy === 0, 'the net body only moves along x');
  assert.ok(at.t > 0.05 && at.t < 0.2, `widest after ${at.t.toFixed(3)} s`);
  // Opposite side: the dent flips sign.
  assert.ok(peak(makeImpulse(hit({ side: -1 })), 0.5, 0.55).dx > 0.1);
  // Local: 3 m away on the court the net barely moves.
  assert.ok(Math.abs(peak(imp, 3.5, 0.55).dx) < 0.005);
  // The tape follows the dent a little (not as much as the middle of the net).
  const top = peak(imp, 0.5, TOP);
  assert.ok(top.dx < -0.02 && top.dx > at.dx, `tape ${top.dx.toFixed(3)}, net ${at.dx.toFixed(3)}`);
  // Rest after its life; expired impulses are dropped.
  assert.equal(wave({ ...imp, age: imp.life }), 0);
  assert.equal(netOffset([{ ...imp, age: imp.life + 0.01 }], 0.5, 0.55, TOP, { dx: 0, dy: 0 }).dx, 0);
  let imps = [makeImpulse(hit())];
  for (let i = 0; i < 200; i++) imps = stepImpulses(imps, 0.005);
  assert.equal(imps.length, 0);
});

test('net motion: a cord hit pulls the tape down and toward the far side, only the top of the net follows', () => {
  const imp = makeImpulse(hit({ kind: 'cord', y: TOP, side: 1 }));
  const o = peak(imp, 0.5, TOP);
  assert.ok(o.dy < -0.04, `tape dip ${o.dy.toFixed(3)} m`);
  assert.ok(o.dx < -0.01 && o.dx > o.dy, `tape side push ${o.dx.toFixed(3)}`);
  // Same hit from the other side: the tape goes the other way.
  assert.ok(peak(makeImpulse(hit({ kind: 'cord', y: TOP, side: -1 })), 0.5, TOP).dx > 0.01);
  // Low on the net (about 70 cm below the tape) the cord hit is not felt.
  const low = peak(imp, 0.5, TOP - 0.7);
  assert.ok(Math.abs(low.dy) < 0.005 && Math.abs(low.dx) < 0.005);
  // 2 m along the tape it is almost gone.
  assert.ok(Math.abs(peak(imp, 2.5, TOP).dy) < 0.01);
});

test('net motion: a post hit gives a small shiver and tilts the post away from the ball', () => {
  const imp = makeImpulse(hit({ kind: 'post', z: 6.399, y: 0.6, side: 1, speed: 16 }));
  const o = peak(imp, 6.2, 0.6, 0.98);
  assert.ok(o.dx < -0.005 && o.dx > -0.06, `shiver ${o.dx.toFixed(3)} m`);
  // Post tilt: positive rotation.z leans the post toward -x (away from a ball coming from +x).
  const tilt = Math.max(...Array.from({ length: 200 }, (_, i) => postTilt([{ ...imp, age: i * 0.005 }], 6.399)));
  assert.ok(tilt > 0.005 && tilt < 0.05, `tilt ${tilt.toFixed(4)} rad`);
  assert.ok(Math.min(...Array.from({ length: 200 }, (_, i) => postTilt([{ ...imp, age: i * 0.005 }], -6.399))) === 0, 'the other post stays still');
  assert.ok(Math.min(...Array.from({ length: 200 }, (_, i) => postTilt([{ ...imp, age: i * 0.005 }], 6.399))) < -0.002, 'the post swings back');
  assert.equal(postTilt([makeImpulse(hit())], 6.399), 0, 'a net-body hit does not tilt the posts');
});

test('net motion: hard hits push farther (up to a cap) and the ball pocket matches the net dent', () => {
  const soft = makeImpulse(hit({ speed: 8 }));
  const hard = makeImpulse(hit({ speed: 24 }));
  const tooHard = makeImpulse(hit({ speed: 90 }));
  assert.ok(hard.amp > soft.amp);
  assert.ok(tooHard.amp > hard.amp && tooHard.amp <= 0.28, 'a huge speed stops at the cap');
  // The ball offset inside the pocket equals the net dent at the same point, for the body hit only.
  const imp = makeImpulse(hit());
  for (const t of [0.05, 0.1, 0.25, 0.5]) {
    const cur = { ...imp, age: t };
    const dent = netOffset([cur], 0.5, 0.55, TOP, { dx: 0, dy: 0 });
    assert.ok(Math.abs(ballPocketX([cur], 0.5, 0.55) - dent.dx) < 1e-12);
  }
  assert.equal(ballPocketX([makeImpulse(hit({ kind: 'cord' }))], 0.5, TOP), 0);
  const out: NetOffset = { dx: 0, dy: 0 };
  netOffset([], 0, 0, TOP, out);
  assert.deepEqual(out, { dx: 0, dy: 0 });
});
