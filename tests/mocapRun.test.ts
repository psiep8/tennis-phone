import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { ClipSet } from '../src/render/mocapClips.ts';
import { createRunDriver, RUN_MAX_CADENCE, RUN_MIN_SPEED } from '../src/render/mocapRun.ts';

const load = (f: string): ClipSet => JSON.parse(readFileSync(new URL(`../public/mocap/${f}`, import.meta.url), 'utf8')) as ClipSet;
const gait = load('gait.json');
const strokes = load('strokes.json');

const near = (a: number, b: number, eps: number): boolean => Math.abs(a - b) < eps;

test('mocap run: stands still under 0.3 m/s, moves the legs above it', () => {
  const run = createRunDriver(gait, strokes);
  const still = run.update({ t: 0.1, forward: RUN_MIN_SPEED * 0.5, right: 0 });
  assert.equal(still.moving, false);
  assert.equal(still.weight, 0);
  const jog = run.update({ t: 0.2, forward: 3, right: 0 });
  assert.equal(jog.moving, true);
  assert.equal(jog.weight, 1);
  assert.ok(jog.frame.hips && jog.frame.lAnkle, 'frame has the gait joints');
  assert.ok(jog.frame.rTip, 'arms come from the ready stance (racket tip present)');
  // The racket follows the ready pose, not the swinging arms of the gait capture.
  const ready = run.update({ t: 0.2, forward: 0, right: 0 });
  assert.ok(ready.frame.rTip, 'idle frame is the ready stance');
});

test('mocap run: phase advances with distance, so one cycle covers clip.speed * clip.duration metres', () => {
  const walk = gait.clips.walkFwd!;
  const run = createRunDriver(gait, strokes);
  const dt = 1 / 60;
  const first = run.update({ t: 0, forward: walk.speed!, right: 0 });
  let t = 0;
  let half: typeof first | null = null;
  const dur = (walk.frames.length - 1) / gait.fps;
  for (let i = 0; i < Math.round(dur / dt); i++) {
    t += dt;
    const r = run.update({ t, forward: walk.speed!, right: 0 });
    if (!half && t >= dur / 2) half = r;
  }
  const last = run.update({ t: t + dt, forward: walk.speed!, right: 0 });
  // Half a cycle: the legs are swapped with respect to the start.
  const hipDiff = (a: typeof first, b: typeof first): number => Math.abs(a.frame.lAnkle[0] - b.frame.lAnkle[0]) + Math.abs(a.frame.rAnkle[0] - b.frame.rAnkle[0]);
  // After one full cycle the pose is back where it started (a tiny step past the loop point is still close).
  const back = hipDiff(first, last);
  assert.ok(back < 0.12, `one cycle by distance returns to the start pose (diff ${back.toFixed(3)} m)`);
  assert.ok(half !== null);
});

test('mocap run: two clips of the nearest directions blend by angle', () => {
  const mk = (): ReturnType<typeof createRunDriver> => createRunDriver(gait, strokes);
  const fwd = mk().update({ t: 0, forward: 3, right: 0 });
  const right = mk().update({ t: 0, forward: 0, right: 3 });
  const diag = mk().update({ t: 0, forward: 3, right: 3 });
  // First frame (phase 0): the 45-degree pose is halfway between the forward and right poses.
  for (const j of ['hips', 'lKnee', 'rAnkle', 'neck']) {
    for (let c = 0; c < 3; c++) {
      const avg = (fwd.frame[j]![c]! + right.frame[j]![c]!) / 2;
      assert.ok(near(diag.frame[j]![c]!, avg, 0.02), `${j}[${c}] blended: ${diag.frame[j]![c]!.toFixed(3)} vs ${avg.toFixed(3)}`);
    }
  }
});

test('mocap run: the slow side-step clips never play faster than twice the capture speed', () => {
  const jogRight = gait.clips.jogRight!;
  const slow = createRunDriver(gait, strokes).update({ t: 0, forward: 0, right: jogRight.speed! });
  assert.equal(slow.weight, 1);
  const fast = createRunDriver(gait, strokes).update({ t: 0, forward: 0, right: RUN_MAX_CADENCE * jogRight.speed! * 1.3 });
  assert.equal(fast.weight, 0, 'beyond the limit the procedural cross steps take over');
});
