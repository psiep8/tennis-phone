import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAYER } from '../src/config.ts';
import { contactTarget } from '../src/render/anim.ts';
import type { ClipSet, Frame } from '../src/render/mocapClips.ts';
import { createMocapDriver } from '../src/render/mocapPlayer.ts';
import type { StrokeName } from '../src/sim/stroke.ts';

const load = (f: string): ClipSet => JSON.parse(readFileSync(new URL(`../public/mocap/${f}`, import.meta.url), 'utf8')) as ClipSet;
const strokes = load('strokes.json');

/** Distance from the left wrist to the grip point on the handle (12 cm above the right wrist). */
function leftHandToGrip(f: Frame): number {
  const W = f.rWrist!;
  const T = f.rTip!;
  const L = Math.hypot(T[0] - W[0], T[1] - W[1], T[2] - W[2]) || 1;
  const g = [W[0] + ((T[0] - W[0]) / L) * 0.12, W[1] + ((T[1] - W[1]) / L) * 0.12, W[2] + ((T[2] - W[2]) / L) * 0.12];
  const l = f.lWrist!;
  return Math.hypot(l[0] - g[0], l[1] - g[1], l[2] - g[2]);
}

test('mocap backhand two hands: the left hand stays on the handle from the preparation to the end of the swing', () => {
  const d = createMocapDriver(strokes);
  const X = -12.35;
  let t = 0;
  let bx = -7.4;
  const req = (over: Record<string, unknown> = {}) => ({ t, x: X, z: 0, facing: 1 as const, backhand: 2 as const, swingT: -1, serveT: -1, incoming: true, stroke: 'forehand' as const, ball: { x: bx, y: 1.0, z: -0.4 }, ...over });
  // Incoming ball on the left side: the preparation uses the two-handed backhand clip.
  const prep: Frame[] = [];
  for (let i = 0; i < 12; i++) {
    const r = d.update(req());
    if (r.frame) prep.push(r.frame);
    t += 0.02;
    bx -= 0.4; // incoming: x decreases toward the player
  }
  assert.ok(prep.length > 5, 'preparation frames');
  // Swing: the whole stroke, from just before impact to the follow-through end.
  const swing: Frame[] = [];
  for (const st of [0, 0.04, 0.08, 0.13, 0.2, 0.28, 0.36, 0.42]) {
    const r = d.update(req({ swingT: st, stroke: 'backhand2', incoming: false }));
    assert.ok(r.frame, `swing frame at swingT ${st}`);
    swing.push(r.frame);
  }
  const all = [...prep, ...swing];
  const worst = Math.max(...all.map(leftHandToGrip));
  assert.ok(worst < 0.03, `left hand on the handle for the whole stroke (worst gap ${(worst * 100).toFixed(1)} cm)`);
});

test('mocap backhand two hands: at contact the racket head reaches the ball target and the left hand stays on the handle', () => {
  const contactStep = Math.round(PLAYER.swing.contactSweet * 100);
  for (const [y, z] of [[0.6, -0.2], [1.0, -0.4], [1.3, -0.5], [1.7, -0.45]]) {
    const d = createMocapDriver(strokes);
    const X = -12.35;
    const ct = contactTarget(-1, y, z);
    const goal = [ct.x, ct.y, ct.z];
    let t = 0;
    let worstHand = 0;
    let gapAtContact = Infinity;
    for (let i = 0; i <= 50; i++) {
      const r = d.update({ t: (t += 0.01), x: X, z: 0, facing: 1, backhand: 2, swingT: i / 100, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
      if (!r.frame) continue;
      worstHand = Math.max(worstHand, leftHandToGrip(r.frame));
      if (i === contactStep) gapAtContact = Math.hypot(r.frame.rTip[0] - goal[0], r.frame.rTip[1] - goal[1], r.frame.rTip[2] - goal[2]);
    }
    assert.ok(gapAtContact < 0.01, `racket head at the contact target for ball y ${y} z ${z} (gap ${(gapAtContact * 100).toFixed(1)} cm)`);
    assert.ok(worstHand < 0.03, `left hand on the handle for the whole swing, ball y ${y} z ${z} (worst gap ${(worstHand * 100).toFixed(1)} cm)`);
  }
});

test('mocap backhand two hands: the right elbow follows the clip smoothly, without a flick before contact', () => {
  const d = createMocapDriver(strokes);
  const X = -12.35;
  const DT = 1 / 240; // one recorded sim step
  let t = 0;
  let prevEl: number[] | null = null;
  let worst = 0;
  let at = 0;
  for (let i = 0; i <= Math.round(0.6 * 240); i++) {
    const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y: 1.0, z: -0.4 } });
    if (!r.frame) continue;
    if (prevEl) {
      const e = r.frame.rElbow!;
      const step = Math.hypot(e[0] - prevEl[0], e[1] - prevEl[1], e[2] - prevEl[2]);
      if (step > worst) {
        worst = step;
        at = i * DT;
      }
    }
    prevEl = r.frame.rElbow!;
  }
  assert.ok(worst < 0.035, `right elbow moves at most 3.5 cm per step (worst ${(worst * 100).toFixed(1)} cm at swingT ${at.toFixed(3)})`);
});

test('mocap strokes: the elbows move smoothly through the contact aim in forehand, one-handed backhand, serve, smash and volleys', () => {
  const X = -12.35;
  const DT = 1 / 240;
  const cases: [StrokeName, number, number, 1 | 2][] = [
    ['forehand', 1.0, 0.4, 2], ['backhand1', 1.0, -0.4, 1], ['serve', 0, 0, 2], ['smash', 2.0, 0.3, 2],
    ['volleyFh', 1.0, 0.4, 2], ['volleyBh', 0.9, -0.15, 2], ['volleyBh', 1.2, -0.3, 2],
  ];
  for (const [stroke, y, z, bh] of cases) {
    const d = createMocapDriver(strokes);
    let t = 0;
    let prev: Frame | null = null;
    let worst = 0;
    let at = 0;
    for (let i = 0; i <= Math.round(0.6 * 240); i++) {
      const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: bh, swingT: i * DT, serveT: -1, incoming: false, stroke, ball: { x: X + 1, y, z } });
      const f = r.frame;
      if (!f) continue;
      if (prev) {
        const step = (j: 'rElbow' | 'lElbow'): number => Math.hypot(f[j]![0] - prev![j]![0], f[j]![1] - prev![j]![1], f[j]![2] - prev![j]![2]);
        const m = Math.max(step('rElbow'), step('lElbow'));
        if (m > worst) {
          worst = m;
          at = i * DT;
        }
      }
      prev = f;
    }
    assert.ok(worst < 0.05, `${stroke} (ball y ${y} z ${z}): elbows move at most 5 cm per step (worst ${(worst * 100).toFixed(1)} cm at swingT ${at.toFixed(3)})`);
  }
});

test('mocap backhand two hands: high balls (1.25 m and up) keep the racket head on the target and the left hand on the handle, with no elbow flick', () => {
  const DT = 1 / 240;
  const X = -12.35;
  const contactT = PLAYER.swing.contactSweet;
  const cases: [number, number, boolean][] = [
    [1.25, -0.4, true], [1.4, -0.1, true], [1.55, -0.3, true], [1.65, -0.1, true], [1.7, -0.1, true], [1.7, -0.5, true],
    [1.8, -0.3, false], // too high for the left arm: racket head on the ball, left hand as close as it reaches
  ];
  for (const [y, z, reachable] of cases) {
    const d = createMocapDriver(strokes);
    const ct = contactTarget(-1, y, z);
    const goal = [ct.x, ct.y, ct.z];
    let t = 0;
    let prev: Frame | null = null;
    let worstHand = 0;
    let worstRight = 0;
    let worstLeft = 0;
    for (let i = 0; i <= Math.round(0.6 * 240); i++) {
      const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
      const f = r.frame;
      if (!f) continue;
      const fi = i * DT - contactT;
      if (Math.abs(fi) < 0.1) worstHand = Math.max(worstHand, leftHandToGrip(f));
      if (prev && Math.abs(fi) < 0.105) {
        const step = (j: 'rElbow' | 'lElbow'): number => Math.hypot(f[j]![0] - prev![j]![0], f[j]![1] - prev![j]![1], f[j]![2] - prev![j]![2]);
        worstRight = Math.max(worstRight, step('rElbow'));
        worstLeft = Math.max(worstLeft, step('lElbow'));
      }
      prev = f;
    }
    const c = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: contactT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } }).frame!;
    const gap = Math.hypot(c.rTip![0] - goal[0], c.rTip![1] - goal[1], c.rTip![2] - goal[2]);
    const hand = leftHandToGrip(c);
    assert.ok(gap < 0.01, `racket head at the contact target for ball y ${y} z ${z} (gap ${(gap * 100).toFixed(1)} cm)`);
    assert.ok(hand < (reachable ? 0.03 : 0.06), `left hand on the handle at contact for ball y ${y} z ${z} (gap ${(hand * 100).toFixed(1)} cm)`);
    if (reachable) assert.ok(worstHand < 0.03, `left hand on the handle through the swing for ball y ${y} z ${z} (worst gap ${(worstHand * 100).toFixed(1)} cm)`);
    assert.ok(worstRight < 0.05, `right elbow moves at most 5 cm per step for ball y ${y} z ${z} (worst ${(worstRight * 100).toFixed(1)} cm)`);
    assert.ok(worstLeft < 0.08, `left elbow moves at most 8 cm per step for ball y ${y} z ${z} (worst ${(worstLeft * 100).toFixed(1)} cm)`);
  }
});
