import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/sim/ball.ts';
import { solveShot, predictBounce } from '../src/sim/shot.ts';
import {
  newRally,
  stepRally,
  drainEvents,
  isInSingles,
  type RallyState,
  type RallyEvent,
  type RallyInput,
} from '../src/sim/rally.ts';
import { PLAYER } from '../src/config.ts';

const trackMove = (s: RallyState): -1 | 0 | 1 => {
  if (s.phase !== 'incoming') return 0;
  const dz = s.ball.p.z - s.playerZ;
  if (Math.abs(dz) < 0.15) return 0;
  return dz > 0 ? 1 : -1;
};

test('solveShot lands on the target with the real ball sim', () => {
  const cases = [
    { contact: { x: -11.8, y: 0.95, z: 0 }, target: { x: 8.6, z: 0 }, speed: 24, spin: { x: 0, y: 0, z: -190 } },
    { contact: { x: -11.8, y: 1.3, z: -1.5 }, target: { x: 9.5, z: 2.8 }, speed: 26, spin: { x: 0, y: 30, z: -190 } },
    { contact: { x: -11.8, y: 2.1, z: 1.1 }, target: { x: 7.9, z: -3.4 }, speed: 21, spin: { x: 0, y: -25, z: -190 } },
    { contact: { x: 6.0, y: 1.0, z: 1.2 }, target: { x: -8.4, z: -2.0 }, speed: 16.5, spin: { x: 0, y: -25, z: 170 } },
  ];
  for (const c of cases) {
    const v = solveShot({ ...c, surface: 'hard' });
    assert.ok(v, `no solution for target ${c.target.x},${c.target.z}`);
    const b = predictBounce(c.contact, v, c.spin, 'hard');
    assert.ok(b);
    const miss = Math.hypot(b.x - c.target.x, b.z - c.target.z);
    assert.ok(miss < 0.08, `landed at ${b.x.toFixed(2)}, ${b.z.toFixed(2)} (miss ${miss.toFixed(2)} m)`);
  }
});

test('solveShot returns null when the target is out of reach', () => {
  const v = solveShot({
    contact: { x: -11.8, y: 0.95, z: 0 },
    target: { x: 30, z: 0 },
    speed: 12,
    spin: { x: 0, y: 0, z: -190 },
    surface: 'hard',
  });
  assert.equal(v, null);
});

test('lines are in: the contact patch touching the line counts', () => {
  assert.equal(isInSingles(11.885, 4.115), true);
  assert.equal(isInSingles(12.0, 0), false);
  assert.equal(isInSingles(0, 4.2), false);
});

test('the feed bounces once and arrives in the hitting zone at a playable height', () => {
  for (const seed of [7, 21, 99]) {
    const s = newRally(seed);
    let entered = false;
    for (let i = 0; i < 240 * 6 && !entered; i++) {
      stepRally(s, { move: trackMove(s), swing: false }, DT);
      const b = s.ball;
      if (
        s.phase === 'incoming' &&
        b.v.x < 0 &&
        s.bounces === 1 &&
        Math.abs(b.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX &&
        Math.abs(b.p.z - s.playerZ) <= PLAYER.reachZ
      ) {
        entered = true;
        assert.ok(b.p.y > 0.3 && b.p.y < 2.0, `seed ${seed}: height at the zone ${b.p.y.toFixed(2)} m`);
      }
    }
    assert.ok(entered, `seed ${seed}: the ball reached the hitting zone`);
  }
});

test('a well-timed swing hits the ball into the court and a new ball is fed', () => {
  const s = newRally(11);
  const front = PLAYER.x + PLAYER.contactX + PLAYER.reachX;
  let hit: Extract<RallyEvent, { type: 'hit' }> | null = null;
  let result: 'in' | 'out' | null = null;
  let feedsAfterHit = 0;
  let pressed = false;

  for (let i = 0; i < 240 * 9 && !(hit && result && feedsAfterHit); i++) {
    const b = s.ball;
    let swing = false;
    if (!pressed && s.phase === 'incoming' && s.bounces >= 1 && b.v.x < 0) {
      const eta = (b.p.x - front) / -b.v.x;
      if (eta <= PLAYER.swing.contactSweet) {
        swing = true;
        pressed = true;
      }
    }
    stepRally(s, { move: trackMove(s), swing }, DT);
    for (const e of drainEvents(s)) {
      if (e.type === 'hit') hit = e;
      else if (e.type === 'in') result = 'in';
      else if (e.type === 'out') result = 'out';
      else if (e.type === 'feed' && hit) feedsAfterHit++;
    }
  }

  assert.ok(hit, 'the racket touched the ball');
  assert.ok(hit.quality > 0.55, `timing quality ${hit.quality.toFixed(2)}`);
  assert.notEqual(hit.label, 'weak');
  assert.equal(result, 'in');
  assert.equal(s.hits, 1);
  assert.equal(s.best, 1);
  assert.equal(feedsAfterHit, 1);
});

test('without a swing the ball is lost and a new ball arrives', () => {
  const s = newRally(5);
  let miss: RallyEvent | null = null;
  let feeds = 0;
  for (let i = 0; i < 240 * 8 && !(miss && feeds === 2); i++) {
    stepRally(s, { move: trackMove(s), swing: false }, DT);
    for (const e of drainEvents(s)) {
      if (e.type === 'miss') miss = e;
      if (e.type === 'feed') feeds++;
    }
  }
  assert.ok(miss, 'the lost ball ended the point');
  assert.equal(feeds, 2);
  assert.equal(s.hits, 0);
  assert.equal(s.rally, 0);
});

test('same seed and inputs give the same rally', () => {
  const run = () => {
    const s = newRally(42);
    const events: RallyEvent[] = [];
    for (let i = 0; i < 240 * 5; i++) {
      const move: RallyInput['move'] = i < 120 ? 1 : i < 240 ? -1 : 0;
      stepRally(s, { move, swing: i === 200 }, DT);
      events.push(...drainEvents(s));
    }
    return { state: s, events };
  };
  assert.deepEqual(run(), run());
});
