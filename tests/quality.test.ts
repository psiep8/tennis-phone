import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY } from '../src/config.ts';
import { isQuality, pickQuality, pixelRatioFor, QUALITY_TIERS } from '../src/render/quality.ts';

test('quality: four tiers from low to ultra, parsed from the query string, each with its render chain', () => {
  assert.deepEqual(QUALITY_TIERS, ['bassa', 'media', 'alta', 'ultra']);
  assert.ok(isQuality('bassa') && isQuality('media') && isQuality('alta') && isQuality('ultra'));
  assert.ok(!isQuality('bassa ') && !isQuality('') && !isQuality('Ultra'));
  // Chain of render/post.ts: plain low, N8AO low (half res) medium, N8AO medium + TAA + bloom high, N8AO high (full res) + TAA + bloom ultra.
  assert.deepEqual(QUALITY_TIERS.map((t) => QUALITY[t].ao), ['off', 'low', 'medium', 'high']);
  assert.deepEqual(QUALITY_TIERS.map((t) => QUALITY[t].taa), [false, false, true, true]);
  assert.deepEqual(QUALITY_TIERS.map((t) => QUALITY[t].bloom), [false, false, true, true]);
  // Shadow maps: none, 1024, 2048, 4096.
  assert.deepEqual(QUALITY_TIERS.map((t) => QUALITY[t].shadowMap), [0, 1024, 2048, 4096]);
  assert.equal(QUALITY.bassa.crowd, 'cards');
  assert.equal(QUALITY.alta.clayMarks, true);
  assert.equal(QUALITY.bassa.tufts, false);
  assert.equal(QUALITY.ultra.resHeight, 2160);
  assert.ok(QUALITY.ultra.realCrowd > QUALITY.alta.realCrowd && QUALITY.ultra.crowdCount > QUALITY.alta.crowdCount);
});

test('quality: the automatic pick follows the measured frame rate and never picks ultra', () => {
  assert.equal(pickQuality(60), 'alta');
  assert.equal(pickQuality(55), 'alta');
  assert.equal(pickQuality(240), 'alta');
  assert.equal(pickQuality(54.9), 'media');
  assert.equal(pickQuality(40), 'media');
  assert.equal(pickQuality(36), 'media');
  assert.equal(pickQuality(30), 'bassa');
  assert.equal(pickQuality(15), 'bassa');
});

test('quality: pixel ratio is capped by the device, RENDER cap and tier resolution height', () => {
  assert.equal(pixelRatioFor('media', 1, 900), 1);
  assert.equal(pixelRatioFor('bassa', 1, 900), 0.8); // 720 / 900
  assert.equal(pixelRatioFor('bassa', 2, 900), 0.8); // low tier never exceeds its 720p budget
  assert.equal(pixelRatioFor('alta', 2, 900), 1.5); // RENDER.pixelRatioCap
  assert.equal(pixelRatioFor('media', 2, 720), 1.5); // 1080 / 720
  assert.equal(pixelRatioFor('alta', 1, 2160), 1440 / 2160); // 4K TV rendered at 1440p
  assert.equal(pixelRatioFor('bassa', 1, 4320), 0.5); // never below the floor
  assert.equal(pixelRatioFor('ultra', 1, 2160), 1); // ultra renders native 2160p on a 4K TV, capped by pixelRatioCap at 1.5
  assert.equal(pixelRatioFor('ultra', 2, 1080), 1.5);
});
