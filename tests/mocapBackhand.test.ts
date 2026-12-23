import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { ClipSet, Frame } from '../src/render/mocapClips.ts';
import { createMocapDriver } from '../src/render/mocapPlayer.ts';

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
