import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, DT, SURFACES, stepWithNet } from '../src/sim/ball.ts';
import { AI, NET_SPEC, PLAYER } from '../src/config.ts';
import { drainMatchEvents, newMatchState, stepMatch, type MatchEvent, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { hitBall } from '../src/sim/matchShots.ts';
import { AI_X, chooseAiShot, newAi, planAiShot, predictArrival, predictLanding, stepAi, tuningOf } from '../src/sim/ai.ts';
import { newRng } from '../src/sim/rng.ts';

const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };
const FLIGHT = { isServe: false, server: 0 as const, serveSide: 0 as const, bounces: 0 };

/** Replace the ball (and its previous state) to set up a specific trajectory. */
function setBall(s: MatchState, p: [number, number, number], v: [number, number, number]): void {
  s.ball = { p: { x: p[0], y: p[1], z: p[2] }, v: { x: v[0], y: v[1], z: v[2] }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
}

/** Rally in progress: the AI just hit (lastHitBy = 1), no bounce yet unless changed. */
function rally(seed = 1, playerX: number = PLAYER.x, playerZ = 0): MatchState {
  const s = newMatchState(seed, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 0;
  s.playerX = playerX;
  s.playerZ = playerZ;
  return s;
}

/** Step the match and collect events; `first` is applied on the first step only (a key press). */
function run(s: MatchState, steps: number, first: Partial<MatchInput> = {}): MatchEvent[] {
  const evs: MatchEvent[] = [];
  for (let i = 0; i < steps; i++) {
    stepMatch(s, { ...MANUAL, ...(i === 0 ? first : {}) }, DT);
    evs.push(...drainMatchEvents(s));
  }
  return evs;
}

/** Fly the current ball alone through the real physics and net: first bounce, highest point, height at the net. */
function flight(s: MatchState): { x: number; z: number; crossY: number; maxY: number } | null {
  const b = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  let crossY = -1;
  let maxY = b.p.y;
  for (let i = 0; i < 240 * 5; i++) {
    const r = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5, DT);
    if (r.net === 'net') return null;
    maxY = Math.max(maxY, b.p.y);
    if (crossY < 0 && b.p.x <= 0) crossY = b.p.y;
    if (r.bounced) return { x: b.p.x, z: b.p.z, crossY, maxY };
  }
  return null;
}

test('at the net the player volleys before the bounce: forehand and backhand, and the ball lands in', () => {
  for (const [z, stroke] of [[0.4, 'volleyFh'], [-0.4, 'volleyBh']] as const) {
    const s = rally(1, -2, 0);
    // Ball coming from the net side, just outside the reach box: it enters the racket zone at the sweet moment.
    const startX = -2 + PLAYER.contactX + PLAYER.reachX + 0.25;
    setBall(s, [startX, 1.1, z], [-2.5, 0, 0]);
    const evs = run(s, 40, { swing: true });
    const hit = evs.find((e) => e.type === 'hit' && e.by === 0);
    assert.ok(hit && hit.type === 'hit' && !hit.serve, `z ${z}: volley hit`);
    assert.equal(s.lastHitBy, 0);
    assert.equal(s.bounces, 0);
    assert.equal(s.swingStroke, stroke);
    assert.ok(s.ball.v.x > 0, 'the volley flies to the far court');
    const land = flight(s);
    assert.ok(land, 'the volley clears the net');
    assert.ok(land.x > 0 && land.x < 11.885 + BALL_RADIUS, `the volley lands in: x ${land.x.toFixed(2)}`);
    assert.ok(Math.abs(land.z) < 4.115 + BALL_RADIUS, `the volley stays inside the singles court: z ${land.z.toFixed(2)}`);
  }
});

test('no volley on a serve, and the racket cannot reach over the net', () => {
  // A serve flying at the player's racket before the bounce: the receiver must let it bounce.
  const serve = rally(1, -2, 0);
  serve.phase = 'serveFlight';
  serve.isServe = true;
  setBall(serve, [-2 + PLAYER.contactX + PLAYER.reachX + 0.25, 1.1, 0], [-2.5, 0, 0]);
  const evs = run(serve, 60, { swing: true });
  assert.equal(evs.some((e) => e.type === 'hit'), false, 'a serve cannot be volleyed');
  assert.equal(serve.lastHitBy, 1);

  // A rally ball just across the net, inside the old racket reach of a player at xMax: no contact over the net.
  const over = rally(1, PLAYER.xMax, 0);
  setBall(over, [BALL_RADIUS + 0.03, 1.2, 0], [-0.05, 0, 0]);
  assert.equal(run(over, 50, { swing: true }).some((e) => e.type === 'hit' && e.by === 0), false, 'no racket contact over the net');
  // The same ball on the player's side is a clean volley.
  const own = rally(1, PLAYER.xMax, 0);
  setBall(own, [-(BALL_RADIUS + 0.03), 1.2, 0], [-0.05, 0, 0]);
  assert.ok(run(own, 50, { swing: true }).some((e) => e.type === 'hit' && e.by === 0), "a ball on the player's side is volleyed");
});

test('a high ball at the net is an overhead smash', () => {
  const s = rally(1, -2, 0);
  setBall(s, [-2 + PLAYER.contactX + PLAYER.reachX + 0.25, 2.05, 0.2], [-2.5, 0, 0]);
  const evs = run(s, 40, { swing: true });
  assert.ok(evs.some((e) => e.type === 'hit' && e.by === 0 && !e.serve), 'the smash meets the ball');
  assert.equal(s.swingStroke, 'smash');
});

test('the AI volleys in the air when it is at the net', () => {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ai.x = AI.net.standX;
  s.ai.z = 0.3;
  s.ai.tactic = 'net';
  // A rally ball from the human, flying to the AI racket before any bounce.
  setBall(s, [-1.5, 1.2, 0.3], [6, 1.0, 0]);
  let hit: { x: number; stroke: string } | null = null;
  for (let i = 0; i < 240 && !hit; i++) {
    stepMatch(s, MANUAL, DT);
    for (const e of drainMatchEvents(s)) if (e.type === 'hit' && e.by === 1) hit = { x: s.ai.x, stroke: s.aiStroke };
  }
  assert.ok(hit, 'the AI met the ball in the air');
  assert.equal(hit.stroke, 'volleyFh');
  assert.ok(Math.abs(hit.x - AI.net.standX) < 0.3, `the AI stayed at the net (x ${hit.x.toFixed(2)})`);
});

test('the AI attacks the net on a short ball and leaves the baseline', () => {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  // A short ball from the human: it bounces inside the service line on the AI side.
  setBall(s, [3.0, 2.2, 0.5], [3, 1.0, 0]);
  const landing = predictLanding(s.ball, FLIGHT, NET_SPEC, 5, 'hard', 1);
  assert.ok(landing && landing.x < AI.net.shortBounceX, `the ball bounces short (x ${landing?.x.toFixed(2)})`);
  let hitAtX = -1;
  let minX = AI_X;
  let sawNetTactic = false;
  for (let i = 0; i < 240 * 3; i++) {
    stepMatch(s, MANUAL, DT);
    for (const e of drainMatchEvents(s)) if (e.type === 'hit' && e.by === 1 && hitAtX < 0) hitAtX = s.ai.x;
    minX = Math.min(minX, s.ai.x);
    if (s.ai.tactic === 'approach' || s.ai.tactic === 'net') sawNetTactic = true;
    if ((s.phase as string) === 'serve') break; // next point already set up: the rally is over
  }
  assert.ok(sawNetTactic, 'the AI chose to attack the net');
  assert.ok(hitAtX > 0 && hitAtX < AI_X - 2, `the AI hit the short ball on the way in (x ${hitAtX.toFixed(2)})`);
  assert.ok(minX < AI_X - 4, `the AI ran well inside the baseline (min x ${minX.toFixed(2)})`);

  // Once it has decided to come in, the AI runs all the way to its net spot and stays there.
  const ai = newAi();
  ai.x = 8;
  ai.tactic = 'approach';
  const view = { ball: s.ball, ballId: 1, incoming: false, isServe: false, server: 0 as const, serveSide: 0 as const, bounces: 0 };
  for (let i = 0; i < 240 * 3; i++) stepAi(ai, view, tuningOf('normal'), newRng(1), DT, 'hard');
  assert.equal(ai.tactic, 'net');
  assert.ok(Math.abs(ai.x - AI.net.standX) < 0.05, `the AI stopped at its net spot (x ${ai.x.toFixed(2)})`);
});

test('a deep ball keeps the AI on the baseline', () => {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  setBall(s, [3, 1.6, 0.5], [9, 2.6, 0]); // lands deep, near the baseline
  const landing = predictLanding(s.ball, FLIGHT, NET_SPEC, 5, 'hard', 1);
  assert.ok(landing && landing.x > AI.net.shortBounceX, `the ball lands deep (x ${landing?.x.toFixed(2)})`);
  for (let i = 0; i < 240 * 2; i++) {
    stepMatch(s, MANUAL, DT);
    drainMatchEvents(s);
  }
  assert.equal(s.ai.x, AI_X);
  assert.equal(s.ai.tactic, 'baseline');
});

test('when the human is at the net the AI picks passing shots or lobs', () => {
  const rng = newRng(7);
  let lobs = 0;
  let passes = 0;
  for (let i = 0; i < 200; i++) {
    if (chooseAiShot(rng, true) === 'lob') lobs++;
    else passes++;
  }
  assert.ok(lobs > 50 && passes > 100, `lob ${lobs}, passing ${passes}`);

  // Without the human at the net there are no extra draws and the AI keeps its usual topspin.
  const r2 = newRng(7);
  const before = r2.state;
  assert.equal(chooseAiShot(r2, false), 'topspin');
  assert.equal(r2.state, before, 'no RNG consumption when the human is not at the net');

  const cfg = tuningOf('normal');
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = newRng(seed);
    // Human at z = +2.5: the passing shot goes to the open side (z negative), mid-deep.
    const pass = planAiShot(cfg, r, 0.8, { humanAtNet: true, playerZ: 2.5, shot: 'topspin' });
    assert.ok(pass.x <= -AI.net.passDepthMin && pass.x >= -AI.net.passDepthMax, `pass depth ${pass.x.toFixed(2)}`);
    assert.ok(pass.z <= -AI.net.passZMin, `pass z ${pass.z.toFixed(2)}`);
    const lob = planAiShot(cfg, r, 0.8, { humanAtNet: true, playerZ: 2.5, shot: 'lob' });
    assert.ok(lob.x <= -AI.net.lobDepthMin && lob.x >= -AI.net.lobDepthMax, `lob depth ${lob.x.toFixed(2)}`);
  }
  // Mirror: human on the other side, the ball goes to +z.
  const mirror = planAiShot(cfg, newRng(3), -0.8, { humanAtNet: true, playerZ: -2.5, shot: 'topspin' });
  assert.ok(mirror.z >= AI.net.passZMin);
});

test('with the human at the net the AI shot flies over the net: passing shot away from him, or a high lob', () => {
  const done: string[] = [];
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const s = newMatchState(seed, 'normal');
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 0;
    s.bounces = 1;
    s.playerX = -1.5;
    s.playerZ = 2.4;
    setBall(s, [AI_X - PLAYER.contactX, 1.0, 0.3], [0, 0, 0]);
    const shot = chooseAiShot(s.rng, true);
    hitBall(s, 1, { q: 1, qTime: 1, qHeight: 1, qLateral: 1 }, shot);
    const f = flight(s);
    assert.ok(f, `seed ${seed}: the ${shot} clears the net`);
    assert.ok(f.crossY > 0.914 + 0.055, `seed ${seed}: height at the net ${f.crossY.toFixed(2)} m`);
    if (shot === 'lob') {
      assert.ok(f.maxY > 2.6, `seed ${seed}: lob is high (max ${f.maxY.toFixed(2)} m)`);
      assert.ok(f.x < -(AI.net.lobDepthMin - 0.5) && f.x > -11.885, `seed ${seed}: lob lands deep (x ${f.x.toFixed(2)})`);
      done.push('lob');
    } else {
      assert.ok(f.z < -(AI.net.passZMin - 0.5), `seed ${seed}: passing shot away from the human (z ${f.z.toFixed(2)})`);
      assert.ok(f.x < -(AI.net.passDepthMin - 0.5) && f.x > -(AI.net.passDepthMax + 0.5), `seed ${seed}: passing depth (x ${f.x.toFixed(2)})`);
      done.push('pass');
    }
  }
  assert.ok(done.includes('lob') && done.includes('pass'), `shots tried: ${done.join(', ')}`);
});

test('a lob over the AI at the net makes it run back toward the baseline', () => {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 1;
  s.playerX = PLAYER.x;
  s.playerZ = 0.3;
  s.ai.x = AI.net.standX;
  s.ai.z = 0;
  s.ai.tactic = 'net';
  setBall(s, [PLAYER.x + PLAYER.contactX, 0.9, 0.3], [0, 0, 0]);
  // A real lob from the human baseline (the L key shot): deep and high.
  hitBall(s, 0, { q: 1, qTime: 1, qHeight: 1, qLateral: 1 }, 'lob');
  const landing = predictLanding(s.ball, FLIGHT, NET_SPEC, 5, 'hard', 1);
  assert.ok(landing && landing.x > 8, `the lob lands deep (x ${landing?.x.toFixed(2)})`);
  const atNet = predictArrival(s.ball, FLIGHT, NET_SPEC, 5, 'hard', 1, AI.net.standX - PLAYER.contactX, true);
  assert.ok(atNet && atNet.y > PLAYER.maxHeight, `at the net the lob is above the AI reach (y ${atNet?.y.toFixed(2)} m)`);
  let maxX = s.ai.x;
  for (let i = 0; i < 240 * 2; i++) {
    stepMatch(s, MANUAL, DT);
    drainMatchEvents(s);
    maxX = Math.max(maxX, s.ai.x);
    if ((s.phase as string) === 'serve') break;
  }
  assert.ok(maxX > AI.net.standX + 3, `the AI ran back toward the baseline (max x ${maxX.toFixed(2)})`);
});
