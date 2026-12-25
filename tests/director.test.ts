import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Director } from '../src/render/director.ts';
import { RENDER } from '../src/config.ts';
import type { MatchPhase } from '../src/sim/matchTypes.ts';

const st = (phase: MatchPhase, t: number) => ({ phase, t });

test('director (Tappa 3): low camera waits with the server, high camera shows the serve, shoulder camera the whole rally', () => {
  const d = new Director();
  assert.equal(d.update(st('serve', 0)), 'bassa', 'waiting to serve: low side camera');
  assert.equal(d.update(st('serve', 1.5)), 'bassa');
  assert.equal(d.update(st('serveFlight', 1.7)), 'alta', 'serve struck: main high camera');
  assert.equal(d.update(st('serveFlight', 2.1)), 'alta');
  assert.equal(d.update(st('rally', 2.4)), 'spalla', 'return struck: shoulder camera');
});

test('director (Tappa 3): never a cut during the rally, whatever happens in it', () => {
  const d = new Director();
  d.update(st('serve', 0));
  d.update(st('serveFlight', 1));
  assert.equal(d.update(st('rally', 2)), 'spalla');
  for (let t = 2.05; t < 40; t += 0.05) assert.equal(d.update(st('rally', t)), 'spalla', `still spalla at t=${t.toFixed(2)}`);
});

test('director (Tappa 3): between points the shot stays; the pre-serve cut waits minHold, short breaks never flicker', () => {
  const d = new Director();
  d.update(st('serve', 0));
  d.update(st('serveFlight', 1));
  assert.equal(d.update(st('rally', 2)), 'spalla');
  assert.equal(d.update(st('dead', 4)), 'spalla', 'dead ball: shot stays');
  // A very short break: the pre-serve cut is held back until minHold has passed since the last cut.
  assert.equal(d.update(st('serve', 2.4)), 'spalla', 'hysteresis: no cut yet');
  assert.equal(d.update(st('rally', 2.5)), 'spalla');
  assert.equal(d.update(st('dead', 2.7)), 'spalla');
  assert.equal(d.update(st('serve', 2 + RENDER.tv.minHold + 0.01)), 'bassa', 'cut once minHold has passed');
  // An ace: serve flight, dead, next serve. High camera through the dead ball, low camera again for the next serve.
  assert.equal(d.update(st('serveFlight', 3.2)), 'alta');
  assert.equal(d.update(st('dead', 3.8)), 'alta');
  assert.equal(d.update(st('serve', 5)), 'bassa');
  // Manual reset (new match): back to the high camera, no history.
  d.reset();
  assert.equal(d.update(st('serve', 0)), 'bassa', 'a new match can cut at once');
});
