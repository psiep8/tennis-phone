import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, DT, netHeight } from '../src/sim/ball.ts';
import { NET_SPEC, PLAYER, SERVE } from '../src/config.ts';
import { awardPoint, drainMatchEvents, launchServe, newMatchState, stepMatch, type MatchEvent, type MatchState } from '../src/sim/match.ts';
import { MatchRewindBuffer } from '../src/sim/matchRewind.ts';
import { isServeBoxIn } from '../src/sim/rules.ts';

const NONE = { move: 0 as const, swing: false };

test('a match keeps the surface it was created with (default outdoor hard)', () => {
  assert.equal(newMatchState(1).surface, 'hard');
  for (const surface of ['clay', 'hard', 'indoor', 'grass'] as const) {
    const s = newMatchState(1, 'normal', 1, surface);
    assert.equal(s.surface, surface);
    assert.equal(launchServe(s, 0.9), true);
    assert.ok(s.ball.v.x > 0, `serve flies on ${surface}`);
  }
});

/** Replace the ball (and its previous state) to set up a specific trajectory. */
function setBall(s: MatchState, p: [number, number, number], v: [number, number, number]): void {
  s.ball = { p: { x: p[0], y: p[1], z: p[2] }, v: { x: v[0], y: v[1], z: v[2] }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
}

function stepToServe(s: MatchState, maxS = 6): void {
  for (let i = 0; i < 240 * maxS && s.phase !== 'serve'; i++) stepMatch(s, NONE, DT);
}

/** Step while collecting events until the point is over (dead or over). */
function runUntilDead(s: MatchState, maxS = 5): MatchEvent[] {
  const evs: MatchEvent[] = [];
  for (let i = 0; i < 240 * maxS && s.phase !== 'dead' && s.phase !== 'over'; i++) {
    stepMatch(s, NONE, DT);
    evs.push(...drainMatchEvents(s));
  }
  return evs;
}

/** Human-like input: timed serve, track the ball across, swing at the sweet spot. */
function brain(s: MatchState): { move: -1 | 0 | 1; swing: boolean } {
  const b = s.ball;
  if (s.phase === 'serve' && s.score.server === 0) return { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 };
  if ((s.phase === 'rally' || s.phase === 'serveFlight') && s.lastHitBy === 1 && b.v.x < 0) {
    const dz = b.p.z - s.playerZ;
    const move = (Math.abs(dz) < 0.12 ? 0 : dz > 0 ? 1 : -1) as -1 | 0 | 1;
    let swing = false;
    if (s.bounces >= 1) {
      const eta = (b.p.x - (PLAYER.x + PLAYER.contactX)) / -b.v.x;
      if (eta <= PLAYER.swing.contactSweet && eta > PLAYER.swing.contactSweet - 0.025) swing = true;
    }
    return { move, swing };
  }
  return { move: 0, swing: false };
}

test('a new match starts with the human serving from the deuce court', () => {
  const s = newMatchState(1);
  assert.equal(s.phase, 'serve');
  assert.equal(s.score.server, 0);
  assert.equal(s.serveSide, 0);
  assert.equal(s.serveNumber, 1);
  assert.ok(s.playerZ > 1 && s.ai.z < -1);
  assert.equal(s.ball.v.x, 0);
  assert.deepEqual(s.score.points, [0, 0]);
});

test('a well-timed serve lands in the box and the rally starts', () => {
  for (const seed of [3, 14, 27]) {
    const s = newMatchState(seed);
    while (s.phase === 'serve') stepMatch(s, { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 }, DT);
    const ev1 = drainMatchEvents(s);
    const serveEv = ev1.find((e) => e.type === 'hit' && e.serve);
    assert.ok(serveEv && serveEv.type === 'hit' && serveEv.by === 0);
    assert.ok(serveEv.label === 'perfect' || serveEv.label === 'good', `label ${serveEv.label}`);
    assert.equal(s.phase, 'serveFlight');

    let bouncedAt: { x: number; z: number } | null = null;
    const later: MatchEvent[] = [];
    for (let i = 0; i < 240 * 4 && !bouncedAt; i++) {
      stepMatch(s, NONE, DT);
      later.push(...drainMatchEvents(s));
      if (s.bounces === 1) bouncedAt = { x: s.ball.p.x, z: s.ball.p.z };
    }
    assert.equal(later.some((e) => e.type === 'call' && e.kind === 'fault'), false, 'no fault on a good serve');
    assert.ok(bouncedAt, 'the serve bounced');
    assert.equal(isServeBoxIn(0, 0, bouncedAt.x, bouncedAt.z), true, `bounce ${bouncedAt.x.toFixed(2)}, ${bouncedAt.z.toFixed(2)}`);
  }
});

test('faults: a net serve is a fault, a second fault is a double fault and gives the point', () => {
  const s = newMatchState(5);
  // First serve into the net body.
  launchServe(s, 1);
  setBall(s, [-2, 0.5, 0], [12, 0, 0]);
  let evs = runUntilDead(s);
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'fault'));
  assert.equal(evs.some((e) => e.type === 'point'), false);
  assert.equal(s.serveNumber, 2);
  assert.deepEqual(s.score.points, [0, 0]);
  stepToServe(s, 4);
  assert.equal(s.phase, 'serve');
  assert.equal(s.serveNumber, 2);
  assert.equal(s.score.server, 0);

  // Second serve also into the net: double fault.
  launchServe(s, 1);
  setBall(s, [-2, 0.5, 0], [12, 0, 0]);
  evs = runUntilDead(s);
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'doubleFault'));
  assert.ok(evs.some((e) => e.type === 'point' && e.winner === 1 && e.reason === 'doubleFault'));
  assert.deepEqual(s.score.points, [0, 1]);
  assert.equal(s.serveNumber, 1);
});

test('serve let and cord faults: cord + in box = let (replayed); cord + wrong box = fault', () => {
  const kinds = (evs: MatchEvent[]): string[] => evs.flatMap((e) => (e.type === 'call' ? [e.kind] : []));

  // Serve clipping the cord at the centre of the deuce box lands in the box -> let, no fault used.
  const s = newMatchState(7);
  launchServe(s, 1);
  setBall(s, [-1, 1.0, -1.5], [20, 0, 0]);
  let evs = runUntilDead(s);
  assert.ok(kinds(evs).includes('let'), `calls ${kinds(evs)}`);
  assert.equal(kinds(evs).includes('fault'), false);
  assert.equal(s.serveNumber, 1);
  assert.deepEqual(s.score.points, [0, 0]);
  stepToServe(s, 4);
  assert.equal(s.phase, 'serve');
  assert.equal(s.serveNumber, 1);
  assert.equal(s.score.server, 0);

  // Same cord but over the ad half while serving from the deuce court -> fault.
  const f = newMatchState(7);
  launchServe(f, 1);
  setBall(f, [-1, 1.0, 1.5], [20, 0, 0]);
  evs = runUntilDead(f);
  assert.ok(kinds(evs).includes('fault'), `calls ${kinds(evs)}`);
  assert.equal(kinds(evs).includes('let'), false);
  assert.equal(f.serveNumber, 2);
  assert.deepEqual(f.score.points, [0, 0]);
});

test('serve clipping the lower half of the tape is a fault (net, not let)', () => {
  const s = newMatchState(7);
  launchServe(s, 1);
  const y = netHeight(0, NET_SPEC) - NET_SPEC.bandHeight * 0.75;
  setBall(s, [-1, y, -1.5], [20, 0, 0]);
  const evs = runUntilDead(s);
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'fault'), JSON.stringify(evs));
  assert.equal(evs.some((e) => e.type === 'call' && e.kind === 'let'), false);
  assert.equal(s.serveNumber, 2);
});

test('rally rules: out, net body and a ball bounced twice', () => {
  const rally = (p: [number, number, number], v: [number, number, number]): MatchState => {
    const s = newMatchState(9, 'easy');
    s.phase = 'rally';
    s.isServe = false;
    s.serveUnreturned = false;
    s.lastHitBy = 0;
    s.bounces = 0;
    setBall(s, p, v);
    return s;
  };

  // Long shot beyond the baseline: out, point to the AI.
  let evs = runUntilDead(rally([0.5, 0.8, 0], [26, 2, 0]));
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'out'), JSON.stringify(evs));
  assert.ok(evs.some((e) => e.type === 'point' && e.winner === 1 && e.reason === 'out'));

  // Into the net body: the ball dies on the player side, point to the AI.
  evs = runUntilDead(rally([-3, 0.5, 0], [18, 0, 0]));
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'net'));
  assert.ok(evs.some((e) => e.type === 'point' && e.winner === 1 && e.reason === 'net'));

  // A drop just over the net that the AI cannot reach in time: second bounce, point to the player.
  evs = runUntilDead(rally([0.3, BALL_RADIUS + 0.001, 4.0], [1.5, 0, 0]));
  assert.ok(evs.some((e) => e.type === 'point' && e.winner === 0 && e.reason === 'winner'), JSON.stringify(evs));
  assert.equal(evs.some((e) => e.type === 'call' && e.kind === 'out'), false);
});

test('a serve left alone by the receiver bounces twice: ace for the server', () => {
  const s = newMatchState(3);
  while (s.phase === 'serve') stepMatch(s, { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 }, DT);
  drainMatchEvents(s);
  const evs: MatchEvent[] = [];
  for (let i = 0; i < 240 * 6 && s.phase !== 'dead'; i++) {
    // Freeze the AI in its reaction delay: it never starts moving nor swings (receiver caught flat-footed).
    s.ai.reactT = 0.5;
    s.ai.swingT = -1;
    stepMatch(s, NONE, DT);
    evs.push(...drainMatchEvents(s));
  }
  assert.ok(evs.some((e) => e.type === 'call' && e.kind === 'ace'), JSON.stringify(evs));
  assert.ok(evs.some((e) => e.type === 'point' && e.winner === 0 && e.reason === 'ace'));
  assert.deepEqual(s.score.points, [1, 0]);
});

test('game, set, tie-break and match flow; a new match starts after the pause', () => {
  const s = newMatchState(4, 'normal');
  for (let i = 0; i < 4; i++) {
    awardPoint(s, 0, 'winner');
    if (i < 3) stepToServe(s, 4);
  }
  let evs = drainMatchEvents(s);
  assert.deepEqual(s.score.games, [1, 0]);
  assert.ok(evs.some((e) => e.type === 'game' && e.winner === 0));
  stepToServe(s, 5);
  assert.equal(s.phase, 'serve');
  assert.equal(s.score.server, 1); // service changes after the game
  // The AI serves by itself after its delay.
  evs = [];
  for (let i = 0; i < 240 * 3 && s.phase === 'serve'; i++) {
    stepMatch(s, NONE, DT);
    evs.push(...drainMatchEvents(s));
  }
  assert.ok(evs.some((e) => e.type === 'hit' && e.serve && e.by === 1), 'the AI served');

  // Reach 6-6, win the tie-break 7-0 and the match.
  const t = newMatchState(8, 'easy');
  for (let g = 0; g < 6; g++) {
    for (let i = 0; i < 4; i++) {
      awardPoint(t, 0, 'winner');
      stepToServe(t, 4);
    }
    for (let i = 0; i < 4; i++) {
      awardPoint(t, 1, 'winner');
      stepToServe(t, 4);
    }
  }
  assert.equal(t.score.tiebreak, true);
  drainMatchEvents(t);
  for (let i = 0; i < 7; i++) {
    awardPoint(t, 0, 'winner');
    if (i < 6) stepToServe(t, 4);
  }
  evs = drainMatchEvents(t);
  assert.equal(t.score.sets[0], 1);
  assert.equal(t.score.winner, 0);
  assert.equal(t.phase, 'over');
  assert.ok(evs.some((e) => e.type === 'set' && e.winner === 0));
  assert.ok(evs.some((e) => e.type === 'match' && e.winner === 0));
  assert.equal(awardPoint(t, 1, 'winner'), undefined); // no-op once the match is over
  assert.equal(t.score.winner, 0);

  // After the pause a fresh match starts from a serve.
  for (let i = 0; i < 240 * 8; i++) stepMatch(t, NONE, DT);
  assert.equal(t.phase, 'serve');
  assert.equal(t.score.winner, null);
  assert.deepEqual(t.score.sets, [0, 0]);
  assert.deepEqual(t.score.games, [0, 0]);
  assert.deepEqual(t.score.points, [0, 0]);
});

test('rally against the AI: the AI returns balls using the real ball physics', () => {
  const s = newMatchState(21, 'normal');
  const evs: MatchEvent[] = [];
  for (let i = 0; i < 240 * 30; i++) {
    stepMatch(s, brain(s), DT);
    evs.push(...drainMatchEvents(s));
  }
  const aiHits = evs.filter((e) => e.type === 'hit' && e.by === 1 && !e.serve);
  const humanHits = evs.filter((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  const points = evs.filter((e) => e.type === 'point');
  assert.ok(aiHits.length >= 2, `AI rally hits: ${aiHits.length}`);
  assert.ok(humanHits.length >= 1, `human rally hits: ${humanHits.length}`);
  assert.ok(points.length >= 2, `points played: ${points.length}`);
  for (const e of [...aiHits, ...humanHits]) {
    assert.ok(e.type === 'hit' && e.quality >= 0 && e.quality <= 1 && e.speedKmh > 40, 'sane hit values');
  }
  assert.ok(Number.isFinite(s.ball.p.x) && Math.abs(s.ball.p.x) < 30, 'ball stays on the court area');
});

test('determinism: the same seed and inputs give the same match', () => {
  const run = () => {
    const s = newMatchState(33, 'hard');
    const evs: MatchEvent[] = [];
    for (let i = 0; i < 240 * 15; i++) {
      stepMatch(s, brain(s), DT);
      evs.push(...drainMatchEvents(s));
    }
    return { score: s.score, evs, t: s.t, ball: s.ball, playerZ: s.playerZ, aiZ: s.ai.z, phase: s.phase };
  };
  assert.deepEqual(run(), run());
});

test('rewind: a phone swing is judged at its peak during a match rally', () => {
  const s = newMatchState(21, 'normal');
  const buf = new MatchRewindBuffer();
  const T0 = 5_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  let n = 0;
  let kIn = -1;
  while (n < 240 * 20 && kIn < 0) {
    const b = brain(s);
    const input = { move: b.move, swing: s.phase === 'serve' && b.swing }; // rally swings come from the phone only
    stepMatch(s, input, DT);
    n++;
    buf.record(wall(n), input, s);
    drainMatchEvents(s);
    const ball = s.ball;
    if (
      s.phase === 'rally' &&
      s.lastHitBy === 1 &&
      s.bounces >= 1 &&
      ball.v.x < 0 &&
      Math.abs(ball.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX &&
      Math.abs(ball.p.z - s.playerZ) <= PLAYER.reachZ &&
      ball.p.y >= PLAYER.minHeight &&
      ball.p.y <= PLAYER.maxHeight
    ) {
      kIn = n;
    }
  }
  assert.ok(kIn > 0, 'an AI ball reached the contact box');
  for (let i = 0; i < 8; i++) {
    const input = brain(s);
    stepMatch(s, input, DT);
    n++;
    buf.record(wall(n), input, s);
    drainMatchEvents(s);
  }
  assert.equal(buf.applySwingAt(s, wall(kIn), wall(n)), 'applied');
  const after = drainMatchEvents(s);
  const hits = after.filter((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.equal(hits.length, 1, 'exactly one new human hit event');
  assert.ok(hits[0].type === 'hit' && hits[0].label !== 'weak' && hits[0].quality > 0.6, `q ${hits[0].type === 'hit' ? hits[0].quality.toFixed(2) : '?'}`);
  assert.equal(s.lastHitBy, 0);
  assert.equal(s.bounces, 0);
  // The AI now receives a new ball (new ballId), and the replayed state stays consistent.
  assert.equal(s.phase, 'rally');
});
