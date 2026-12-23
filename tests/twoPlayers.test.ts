import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/sim/ball.ts';
import { NET, PLAYER, SERVE } from '../src/config.ts';
import { awardPoint, drainMatchEvents, newMatchState, stepMatch, type MatchEvent, type MatchState } from '../src/sim/match.ts';
import type { MatchInput, P2Input } from '../src/sim/matchTypes.ts';
import { MatchRewindBuffer } from '../src/sim/matchRewind.ts';
import { AI_X } from '../src/sim/ai.ts';
import { inReach } from '../src/sim/rules.ts';

const NONE: MatchInput = { move: 0, swing: false, p2: { swing: false } };

/** First player's input (keyboard style): timed serve, tracks the ball across, swings at the sweet spot. */
function p0Brain(s: MatchState): MatchInput {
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

/** Second phone (player 1, far side): timed serve, swings when the ball is about to reach his racket. */
function p2Brain(s: MatchState): P2Input {
  const b = s.ball;
  if (s.phase === 'serve' && s.score.server === 1) return { swing: s.serveT >= SERVE.sweet - DT * 0.5 };
  if ((s.phase === 'rally' || s.phase === 'serveFlight') && s.lastHitBy === 0 && b.v.x > 0 && s.bounces >= 1) {
    const eta = (AI_X - PLAYER.contactX - b.p.x) / b.v.x;
    if (eta <= PLAYER.swing.contactSweet && eta > PLAYER.swing.contactSweet - 0.03) return { swing: true };
  }
  return { swing: false };
}

test('two players: player 1 is human — with no input from the second phone he never returns', () => {
  for (const seed of [3, 14, 27]) {
    const s = newMatchState(seed, 'normal', 1, 'hard', true);
    assert.equal(s.twoPlayer, true);
    let n = 0;
    while (s.phase === 'serve' && n++ < 2000) stepMatch(s, { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 }, DT);
    const evs: MatchEvent[] = drainMatchEvents(s);
    assert.ok(evs.some((e) => e.type === 'hit' && e.serve && e.by === 0), 'player 0 served');
    for (let i = 0; i < 240 * 6 && s.phase !== 'dead' && s.phase !== 'over'; i++) {
      stepMatch(s, NONE, DT);
      evs.push(...drainMatchEvents(s));
    }
    assert.equal(evs.some((e) => e.type === 'hit' && e.by === 1), false, 'no AI brain swings for player 1');
    assert.ok(evs.some((e) => e.type === 'point' && e.winner === 0), 'the unreturned serve gives the point to player 0');
  }
});

test('two players: player 1 serves with the second phone (the AI does not serve for him)', () => {
  const s = newMatchState(5, 'normal', 1, 'hard', true);
  // Four points for player 1 win him the game: the serve passes to him.
  for (let p = 0; p < 4; p++) {
    awardPoint(s, 1, 'winner');
    for (let i = 0; i < 240 * 5 && s.phase !== 'serve'; i++) stepMatch(s, NONE, DT);
  }
  assert.equal(s.score.server, 1);
  assert.equal(s.phase, 'serve');
  drainMatchEvents(s);
  // Without a swing from the second phone nothing happens: no automatic serve, even after the AI serve delay.
  for (let i = 0; i < 240 * 3; i++) stepMatch(s, NONE, DT);
  assert.equal(s.phase, 'serve');
  assert.equal(drainMatchEvents(s).length, 0);
  // Timed swing from the second phone: serve launched toward player 0 with good quality.
  s.serveT = 0; // the wait above used up the serve window (a late serve is weak, same rule as player 0)
  let n = 0;
  while (s.phase === 'serve' && n++ < 2000) stepMatch(s, { move: 0, swing: false, p2: { swing: s.serveT >= SERVE.sweet - DT * 0.5 } }, DT);
  const hit = drainMatchEvents(s).find((e) => e.type === 'hit');
  assert.ok(hit && hit.type === 'hit' && hit.serve && hit.by === 1, 'player 1 served');
  assert.ok(hit.label === 'perfect' || hit.label === 'good', `label ${hit.label}`);
  assert.equal(s.phase, 'serveFlight');
  assert.ok(s.ball.v.x < 0, 'the serve flies toward player 0');
  assert.equal(s.lastHitBy, 1);
});

test('two players: the second phone returns and the two humans play a rally', () => {
  let rally = false;
  let hits0 = 0;
  let hits1 = 0;
  for (const seed of [3, 14, 27, 41, 58, 73]) {
    const s = newMatchState(seed, 'normal', 1, 'hard', true);
    const evs: MatchEvent[] = [];
    for (let i = 0; i < 240 * 40 && !rally; i++) {
      stepMatch(s, { ...p0Brain(s), p2: p2Brain(s) }, DT);
      evs.push(...drainMatchEvents(s));
      hits0 = evs.filter((e) => e.type === 'hit' && e.by === 0 && !e.serve).length;
      hits1 = evs.filter((e) => e.type === 'hit' && e.by === 1).length;
      if (hits0 >= 1 && hits1 >= 1) rally = true;
    }
    if (rally) break;
  }
  assert.ok(rally, `player 1 returned and player 0 hit back (p0 hits ${hits0}, p1 hits ${hits1})`);
});

test('two players: player 1 moves by autopilot even while player 0 holds no keys', () => {
  const s = newMatchState(3, 'normal', 1, 'hard', true);
  let n = 0;
  while (s.phase === 'serve' && n++ < 2000) stepMatch(s, { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 }, DT);
  const startZ = s.ai.z;
  let moved = 0;
  for (let i = 0; i < 240 * 2 && s.phase !== 'dead'; i++) {
    stepMatch(s, { move: 0, swing: false, p2: { swing: false } }, DT);
    moved = Math.max(moved, Math.abs(s.ai.z - startZ));
  }
  assert.ok(moved > 0.05, `player 1 left his serve position toward the ball (moved ${moved.toFixed(2)} m)`);
});

test('rewind: a second-phone swing is judged at its peak and makes player 1 hit', () => {
  const T0 = 5_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  let ok = false;
  for (const seed of [3, 14, 27, 41, 58, 73, 91]) {
    const s = newMatchState(seed, 'normal', 1, 'hard', true);
    const buf = new MatchRewindBuffer();
    let steps = 0;
    let kIn = -1;
    // Player 0 serves with a timed swing; then nobody swings: the ball comes to player 1 (autopilot moves him).
    while (steps < 240 * 6 && (kIn < 0 || steps < kIn + 8)) {
      const input: MatchInput = { ...p0Brain(s), p2: { swing: false } };
      stepMatch(s, input, DT);
      steps++;
      buf.record(wall(steps), input, s);
      drainMatchEvents(s);
      const b = s.ball;
      if (kIn < 0 && (s.phase === 'rally' || s.phase === 'serveFlight') && s.lastHitBy === 0 && s.bounces >= 1 && b.v.x > 0 && inReach(b.p.x, b.p.y, b.p.z, AI_X, -PLAYER.contactX, s.ai.z)) kIn = steps;
    }
    if (kIn < 0) continue;
    const now = wall(steps);
    const peak = wall(kIn) - DT * 1000 * 0.3;
    assert.equal(buf.applySwingAt(s, peak, now, NET.rewindMs, 'topspin', 1), 'applied');
    const hits = drainMatchEvents(s).filter((e) => e.type === 'hit' && !e.serve);
    assert.equal(hits.length, 1, 'exactly one hit by player 1, no duplicates');
    assert.ok(hits[0]!.type === 'hit' && hits[0]!.by === 1);
    assert.equal(s.lastHitBy, 1);
    assert.equal(s.phase, 'rally');
    ok = true;
    break;
  }
  assert.ok(ok, 'found a ball coming to player 1 and returned it with the rewind');
});
