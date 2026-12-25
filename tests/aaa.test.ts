import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AO, AO_N8, CAM_CUT_DIST, CAM_CUT_DOT, halton, isCameraCut, JITTER_SAMPLES, jitterFor, TAA, type CamPose } from '../src/render/aaa.ts';
import { QUALITY } from '../src/config.ts';

test('AAA finish: Halton jitter stays inside half a pixel, is deterministic and repeats every 8 frames', () => {
  assert.equal(halton(0, 2), 0);
  assert.ok(Math.abs(halton(1, 2) - 0.5) < 1e-12);
  assert.ok(Math.abs(halton(2, 2) - 0.25) < 1e-12);
  const seen = new Set<string>();
  for (let f = 0; f < JITTER_SAMPLES; f++) {
    const [x, y] = jitterFor(f);
    assert.ok(x >= -0.5 && x <= 0.5, `jitter x in range (${x})`);
    assert.ok(y >= -0.5 && y <= 0.5, `jitter y in range (${y})`);
    assert.deepEqual(jitterFor(f + JITTER_SAMPLES), [x, y], 'period 8 frames');
    seen.add(`${x.toFixed(4)},${y.toFixed(4)}`);
  }
  assert.equal(seen.size, JITTER_SAMPLES, 'every frame of the cycle has its own offset');
  assert.deepEqual(jitterFor(-1), jitterFor(JITTER_SAMPLES - 1), 'negative frames wrap around');
});

test('AAA finish: camera cut forgets the temporal history only on real jumps or turns', () => {
  const pose = (x: number, yaw: number): CamPose => ({ x, y: 10, z: 0, fx: Math.cos(yaw), fy: 0, fz: Math.sin(yaw) });
  assert.equal(isCameraCut(null, pose(0, 0)), true, 'first frame always resets');
  assert.equal(isCameraCut(pose(0, 0), pose(0, 0)), false, 'static camera (Lontana/Media) keeps history');
  assert.equal(isCameraCut(pose(0, 0), pose(0.15, 0.01)), false, 'smooth follow move keeps history');
  assert.equal(isCameraCut(pose(0, 0), pose(CAM_CUT_DIST + 0.1, 0)), true, 'teleport of the camera is a cut');
  assert.equal(isCameraCut(pose(0, 0), pose(0, 0.3)), true, 'turn of ~17 degrees (view switch, replay cut) is a cut');
  assert.ok(CAM_CUT_DOT > 0.9 && CAM_CUT_DOT < 1, 'dot threshold close to 1');
});

test('AAA finish: occlusion and temporal constants stay in a light, sensible range', () => {
  assert.ok(AO.samples >= 8 && AO.samples <= 16, 'AO taps');
  assert.ok(AO.radius >= 0.3 && AO.radius <= 1.0, 'contact reach in metres');
  assert.ok(AO.strength > 0.4 && AO.strength <= 1.2, 'AO strength');
  assert.ok(AO.fadeFrom < AO.far, 'AO fades out with distance');
  assert.ok(TAA.history > 0.6 && TAA.history < 0.95, 'history weight');
  assert.ok(TAA.blurStrength > 0.1 && TAA.blurStrength <= 0.8, 'light motion blur');
  assert.ok(TAA.maxBlurPx >= 6 && TAA.maxBlurPx <= 24, 'blur capped in pixels');
  assert.ok(AO_N8.radius >= 0.8 && AO_N8.radius <= 3, 'N8AO world radius in metres');
  assert.ok(AO_N8.distanceFalloff >= 0.5 && AO_N8.distanceFalloff <= 2, 'N8AO distance falloff');
  assert.ok(AO_N8.intensity >= 1 && AO_N8.intensity <= 4, 'N8AO intensity stays subtle');
  // Render chain per tier (post.ts): medium gets light N8AO, high gets N8AO + TAA + bloom, low stays plain.
  assert.equal(QUALITY.alta.ao, 'medium');
  assert.equal(QUALITY.alta.taa, true, 'temporal AA on the high tier');
  assert.equal(QUALITY.media.ao, 'low', 'light N8AO on medium');
  assert.equal(QUALITY.media.taa, false, 'no temporal AA on medium');
  assert.equal(QUALITY.bassa.ao, 'off', 'no AO on low');
  assert.equal(QUALITY.bassa.taa, false, 'no temporal AA on low');
  assert.equal(QUALITY.ultra.ao, 'high', 'N8AO high on ultra');
});
