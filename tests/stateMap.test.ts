import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StateMap, STATE_CHANNEL } from '../src/render/stateMap.ts';

const W = 39.4; // hard court world (A6): 23.77 + 2 * 9.75 run-off is not this, it is courtWorld('hard')
const D = 20.2;

test('stateMap: a footfall stamps only its channel, at the right world point, with a soft falloff', () => {
  const m = new StateMap(W, D);
  m.stamp('foot', 5, 2, 0.3, 0.6);
  const c = m.at('foot', 5, 2);
  assert.ok(c > 100, `centre value ${c}`);
  assert.equal(m.at('foot', 12, 2), 0, 'far away stays clean');
  assert.equal(m.at('scuff', 5, 2), 0, 'other channels untouched');
  assert.equal(m.at('bounce', 5, 2), 0);
  // Falloff: a point just inside the radius is weaker than the centre.
  const mid = m.at('foot', 5.22, 2);
  assert.ok(mid < c, 'weaker toward the rim');
  // Outside the world: no throw, value 0.
  m.stamp('foot', 100, 100, 0.3, 0.5);
  assert.equal(m.at('foot', 100, 100), 0);
  assert.equal(STATE_CHANNEL.foot, 0);
});

test('stateMap: marks add up, saturate at 255 and live on the RGBA texture (alpha 255)', () => {
  const m = new StateMap(W, D);
  for (let i = 0; i < 6; i++) m.stamp('scuff', -3, -1, 0.2, 0.7);
  assert.equal(m.at('scuff', -3, -1), 255, 'saturated');
  assert.equal(m.data[3], 255, 'alpha channel is opaque');
  assert.ok(m.tex.source.data.data === m.data, 'texture wraps the same bytes');
  assert.equal(m.tex.source.data.width, 256);
  assert.equal(m.tex.source.data.height, 128);
});

test('stateMap: a slide leaves a scuff streak along the segment, not off it', () => {
  const m = new StateMap(W, D);
  m.stampLine('scuff', -2, 1, 0.8, 1, 0.14, 0.6);
  for (const x of [-2, -1.4, -0.6, 0.2, 0.8]) assert.ok(m.at('scuff', x, 1) > 30, `streak at x ${x}`);
  assert.equal(m.at('scuff', -0.6, 2.2), 0, 'nothing well off the line');
  // The middle digs in more than the ends.
  assert.ok(m.at('scuff', -0.6, 1) > m.at('scuff', 0.8, 1), 'fades toward the stop');
});

test('stateMap: marks relax slowly, uploads are throttled to ~5 per second and only when dirty', () => {
  const m = new StateMap(W, D);
  const v0 = m.tex.version;
  m.update(0.25);
  assert.equal(m.tex.version, v0, 'clean map: no upload');
  m.stamp('bounce', 1, 0, 0.12, 0.6);
  m.update(0.1);
  assert.equal(m.tex.version, v0, 'upload throttled: waits for 0.2 s');
  m.update(0.15);
  assert.ok(m.tex.version > v0, 'uploaded after 0.2 s');
  const before = m.at('bounce', 1, 0);
  m.update(1.0); // 1 s: relax tick (0.5 s handled) runs twice
  const after = m.at('bounce', 1, 0);
  assert.ok(after < before, `relaxed ${before} -> ${after}`);
});
