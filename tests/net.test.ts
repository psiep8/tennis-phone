import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage, encodeMessage, type NetMessage, type SwingMessage } from '../src/net/protocol.ts';
import { createClockSync } from '../src/net/clock.ts';
import { DT } from '../src/sim/ball.ts';
import { drainEvents, newRally, stepRally, type RallyEvent, type RallyState } from '../src/sim/rally.ts';
import { RewindBuffer } from '../src/sim/rewind.ts';
import { PLAYER } from '../src/config.ts';

const trackMove = (s: RallyState): -1 | 0 | 1 => {
  if (s.phase !== 'incoming') return 0;
  const dz = s.ball.p.z - s.playerZ;
  if (Math.abs(dz) < 0.15) return 0;
  return dz > 0 ? 1 : -1;
};

test('protocol: messages round-trip and bad messages are rejected', () => {
  const swing: SwingMessage = {
    v: 1,
    type: 'swing',
    seq: 7,
    t: 123456.5,
    power: 0.82,
    direction: -0.3,
    elevation: 0.55,
    faceRoll: 0.1,
    shot: 'topspin',
  };
  assert.deepEqual(parseMessage(encodeMessage(swing)), swing);
  assert.deepEqual(parseMessage({ ...swing }), swing); // PeerJS json serialization hands objects directly

  // Version and type checks.
  assert.equal(parseMessage({ ...swing, v: 2 }), null);
  assert.equal(parseMessage({ ...swing, type: 'serve' }), null); // unknown type is ignored
  assert.equal(parseMessage('not json'), null);
  assert.equal(parseMessage(null), null);
  assert.equal(parseMessage([swing]), null);

  // Field checks.
  assert.equal(parseMessage({ ...swing, t: NaN }), null);
  assert.equal(parseMessage({ ...swing, power: Infinity }), null);
  assert.equal(parseMessage({ ...swing, power: '0.5' }), null);
  assert.equal(parseMessage({ ...swing, seq: -1 }), null);
  assert.equal(parseMessage({ ...swing, shot: 'smash' }), null);

  // Ranges are clamped instead of rejected.
  const clamped = parseMessage({ ...swing, power: 3, direction: -9, elevation: 5, faceRoll: -2 });
  assert.ok(clamped && clamped.type === 'swing');
  assert.equal(clamped.power, 1);
  assert.equal(clamped.direction, -1);
  assert.equal(clamped.elevation, 1);
  assert.equal(clamped.faceRoll, -1);

  const state: NetMessage = { v: 1, type: 'state', seq: 3, points: '40-30', games: '2-1', sets: '1-0', speedKmh: 92, text: 'Perfetto!', tone: 'perfect' };
  assert.deepEqual(parseMessage(encodeMessage(state)), state);
  assert.equal(parseMessage({ ...state, tone: 'loud' }), null);
  assert.equal(parseMessage({ ...state, points: '' }), null);
  assert.equal(parseMessage({ ...state, games: 'due-uno' }), null);
  assert.equal(parseMessage({ ...state, sets: '1' }), null);
  assert.equal(parseMessage({ ...state, text: 'x'.repeat(41) }), null);
  assert.deepEqual(parseMessage({ v: 1, type: 'pong', seq: 1, t0: 10, t1: 20 }), { v: 1, type: 'pong', seq: 1, t0: 10, t1: 20 });
  assert.deepEqual(parseMessage({ v: 1, type: 'welcome', seq: 0, slot: 1 }), { v: 1, type: 'welcome', seq: 0, slot: 1 });
  assert.equal(parseMessage({ v: 1, type: 'hello', seq: 0, cid: '' }), null);
});

test('clock sync: offset comes from the lowest-RTT pong and gets replaced when old', () => {
  const sync = createClockSync({ maxAgeMs: 10000 });
  assert.equal(sync.offset(), null);
  assert.equal(sync.toPc(500), null);

  // True offset is +5000 ms (PC clock = phone clock + 5000).
  // Ping t0 = 1000, 40 ms out and 40 ms back: PC receives at 6040.
  assert.equal(sync.onPong(1000, 6040, 1080), true);
  assert.equal(sync.rtt(), 80);
  assert.equal(sync.offset(), 5000);
  assert.equal(sync.toPc(1500), 6500);

  // A slower sample does not replace the best one.
  assert.equal(sync.onPong(3000, 8290, 3300), false); // rtt 300, skewed by +40 ms
  assert.equal(sync.rtt(), 80);
  assert.equal(sync.offset(), 5000);

  // A faster sample replaces it, even if slightly different.
  assert.equal(sync.onPong(5000, 10020, 5030), true); // rtt 30 -> offset 5005
  assert.equal(sync.rtt(), 30);
  assert.equal(sync.offset(), 5005);

  // Nonsense samples are ignored.
  assert.equal(sync.onPong(6000, 1, 5990), false); // negative RTT
  assert.equal(sync.onPong(6000, 1, 20000), false); // RTT too large
  assert.equal(sync.offset(), 5005);

  // After maxAge, even a slower sample refreshes the offset.
  assert.equal(sync.onPong(20000, 25200, 20100), true); // rtt 100, offset 5150
  assert.equal(sync.offset(), 5150);
});

test('rewind: a phone swing is judged at its peak and replays to the present once', () => {
  const s = newRally(11);
  const buf = new RewindBuffer();
  const T0 = 1_000_000;
  const wall = (i: number) => T0 + i * DT * 1000; // wall time at the end of step i (1-based)
  const inBox = (a: RallyState): boolean => {
    const b = a.ball;
    return (
      a.phase === 'incoming' &&
      a.bounces >= 1 &&
      b.v.x < 0 &&
      Math.abs(b.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX &&
      Math.abs(b.p.z - a.playerZ) <= PLAYER.reachZ &&
      b.p.y >= PLAYER.minHeight &&
      b.p.y <= PLAYER.maxHeight
    );
  };

  let steps = 0;
  let kIn = -1;
  const events: RallyEvent[] = [];
  while (steps < 240 * 6 && (kIn < 0 || steps < kIn + 8)) {
    const input = { move: trackMove(s), swing: false as const };
    stepRally(s, input, DT);
    steps++;
    buf.record(wall(steps), input, s);
    events.push(...drainEvents(s));
    if (kIn < 0 && inBox(s)) kIn = steps;
  }
  assert.ok(kIn > 0, 'the ball reached the contact box');
  const now = wall(steps);
  const peak = wall(kIn) - DT * 1000 * 0.3; // peak 1.2 ms before the end of that step

  // 1) Peak in the future relative to history -> pending, nothing rewound.
  assert.equal(buf.applySwingAt(s, now + 5, now), 'pending');

  // 2) Rewind to the peak, 8 steps (33 ms) after the ball was in the box.
  assert.equal(buf.applySwingAt(s, peak, now), 'applied');
  const after = drainEvents(s);
  const hits = after.filter((e) => e.type === 'hit');
  assert.equal(hits.length, 1, 'exactly one hit event, no duplicates');
  const hit = hits[0];
  assert.ok(hit.type === 'hit' && hit.label === 'perfect', `label ${hit.type === 'hit' ? hit.label : '?'}`);
  assert.equal(s.hits, 1);
  assert.equal(s.phase, 'returned');
  assert.equal(drainEvents(s).length, 0);
  assert.equal(events.filter((e) => e.type === 'hit').length, 0, 'the old timeline had no hit');

  // 3) A peak exactly on a step boundary reproduces the same state as a direct swing at that step
  //    with swingLead = contactSweet (the rewind must not change anything else).
  const exact = newRally(11);
  const bufExact = new RewindBuffer();
  let n = 0;
  while (n < 240 * 6 && (n < kIn + 8)) {
    const input = { move: trackMove(exact), swing: false as const };
    stepRally(exact, input, DT);
    n++;
    bufExact.record(wall(n), input, exact);
    drainEvents(exact);
  }
  assert.equal(bufExact.applySwingAt(exact, wall(kIn), wall(n)), 'applied');
  drainEvents(exact);
  const ref = newRally(11);
  for (let i = 1; i <= n; i++) {
    stepRally(ref, { move: trackMove(ref), swing: i === kIn, swingLead: PLAYER.swing.contactSweet }, DT);
    drainEvents(ref);
  }
  assert.equal(exact.hits, ref.hits);
  assert.equal(exact.lastLabel, ref.lastLabel);
  assert.equal(exact.lastSpeedKmh, ref.lastSpeedKmh);
  assert.ok(Math.abs(ref.ball.p.x - exact.ball.p.x) < 1e-9 && Math.abs(ref.ball.p.z - exact.ball.p.z) < 1e-9 && Math.abs(ref.ball.p.y - exact.ball.p.y) < 1e-9);
});

test('rewind: events still in the queue are not duplicated, and old peaks are clamped to 150 ms', () => {
  const s = newRally(11);
  const buf = new RewindBuffer();
  const T0 = 2_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  let steps = 0;
  let kIn = -1;
  const keep: RallyEvent[] = [];
  while (steps < 240 * 6 && (kIn < 0 || steps < kIn + 10)) {
    const input = { move: trackMove(s), swing: false as const };
    stepRally(s, input, DT);
    steps++;
    buf.record(wall(steps), input, s);
    // Leave the events in the queue (no drain): like several steps inside one slow frame.
    if (kIn < 0 && s.phase === 'incoming' && s.bounces >= 1 && s.ball.v.x < 0 && Math.abs(s.ball.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX && Math.abs(s.ball.p.z - s.playerZ) <= PLAYER.reachZ && s.ball.p.y >= PLAYER.minHeight && s.ball.p.y <= PLAYER.maxHeight) kIn = steps;
  }
  assert.ok(kIn > 10);
  const passedBefore = drainEvents(s);
  keep.push(...passedBefore);
  assert.equal(buf.applySwingAt(s, wall(kIn), wall(steps)), 'applied');
  const all = drainEvents(s);
  assert.equal(all.filter((e) => e.type === 'hit').length, 1);
  assert.equal(s.hits, 1);

  // Late swing: peak happened long ago -> rewind is capped at 150 ms, so no hit.
  const late = newRally(11);
  const buf2 = new RewindBuffer();
  let n = 0;
  let k2 = -1;
  while (n < 240 * 6 && (k2 < 0 || n < k2 + 120)) {
    const input = { move: trackMove(late), swing: false as const };
    stepRally(late, input, DT);
    n++;
    buf2.record(wall(n), input, late);
    drainEvents(late);
    if (k2 < 0 && late.phase === 'incoming' && late.bounces >= 1 && late.ball.v.x < 0 && Math.abs(late.ball.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX && Math.abs(late.ball.p.z - late.playerZ) <= PLAYER.reachZ) k2 = n;
  }
  assert.ok(k2 > 0);
  const res = buf2.applySwingAt(late, wall(k2), wall(n));
  assert.equal(res, 'applied'); // rewind happened, but only 150 ms back
  const lateEvents = drainEvents(late);
  assert.equal(lateEvents.filter((e) => e.type === 'hit').length, 0, 'a swing 500 ms late cannot hit');
  assert.equal(late.hits, 0);
});
