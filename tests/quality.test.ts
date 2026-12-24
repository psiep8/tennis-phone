import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY } from '../src/config.ts';
import { isQuality, pickQuality, pixelRatioFor, QUALITY_TIERS } from '../src/render/quality.ts';

test('quality: three tiers from low to high, parsed from the query string', () => {
  assert.deepEqual(QUALITY_TIERS, ['bassa', 'media', 'alta']);
  assert.ok(isQuality('bassa') && isQuality('media') && isQuality('alta'));
  assert.ok(!isQuality('bassa ') && !isQuality('') && !isQuality('ultra'));
  assert.equal(QUALITY.bassa.shadowMap, 0);
  assert.equal(QUALITY.bassa.crowd, 'cards');
  assert.ok(QUALITY.media.shadowMap === 1024 && QUALITY.alta.shadowMap === 2048);
  assert.equal(QUALITY.alta.bloom, true);
  assert.equal(QUALITY.media.bloom, false);
  assert.equal(QUALITY.alta.clayMarks, true);
  assert.equal(QUALITY.bassa.tufts, false);
  assert.equal(QUALITY.alta.aaa, true);
  assert.equal(QUALITY.media.aaa, false);
  assert.equal(QUALITY.bassa.aaa, false);
});

test('quality: the automatic pick follows the measured frame rate', () => {
  assert.equal(pickQuality(60), 'alta');
  assert.equal(pickQuality(55), 'alta');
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
});
