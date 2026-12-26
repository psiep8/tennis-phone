import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sampleClip, sampleStroke, withLegs, type ClipSet } from '../src/render/mocapClips.ts';

const load = (f: string): ClipSet => JSON.parse(readFileSync(new URL(`../public/mocap/${f}`, import.meta.url), 'utf8')) as ClipSet;

test('a stroke prepared while moving takes the legs from the run and keeps the arms of the stroke', () => {
  const strokes = load('strokes.json');
  const gait = load('gait.json');
  const stroke = sampleStroke(strokes, 'forehand', -0.3);
  const run = sampleClip(gait, 'jogFwd', 0.2, true);
  const out = withLegs(stroke, run, 1);
  for (const j of ['lKnee', 'rKnee', 'lAnkle', 'rAnkle']) out[j]!.forEach((v, i) => assert.ok(Math.abs(v - run[j]![i]!) < 1e-9, j));
  // racket wrist keeps its place relative to the hips
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(out.rWrist![i]! - out.hips![i]! - (stroke.rWrist![i]! - stroke.hips![i]!)) < 1e-9);
  assert.equal(withLegs(stroke, run, 0), stroke);
});
