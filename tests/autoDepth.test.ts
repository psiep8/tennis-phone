import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/sim/ball.ts';
import { NET_SPEC, PLAYER } from '../src/config.ts';
import { newMatchState, stepMatch, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { hitBall } from '../src/sim/matchShots.ts';
import { predictArrival, predictLanding } from '../src/sim/ai.ts';
import { newAutoMove, stepAutoMoveAll, type AutoMoveView } from '../src/sim/autoMove.ts';
import { solveShot } from '../src/sim/shot.ts';

const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };
const PHONE: MatchInput = { move: 0, swing: false }; // auto defaults to true: the phone player does not press keys

/** Replace the ball (and its previous state) to set up a specific trajectory. */
function setBall(s: MatchState, p: [number, number, number], v: [number, number, number], w: [number, number, number] = [0, 0, 0]): void {
  s.ball = { p: { x: p[0], y: p[1], z: p[2] }, v: { x: v[0], y: v[1], z: v[2] }, w: { x: w[0], y: w[1], z: w[2] } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
}

/** Rally in progress, the AI has just hit a ball toward the human side (first flight, no bounce yet). */
function incoming(seed: number): MatchState {
  const s = newMatchState(seed, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  return s;
}

const flight = (s: MatchState) => ({ isServe: s.isServe, server: s.score.server, serveSide: s.serveSide, bounces: s.bounces });

/** A ball from the AI side, launched by the real shot solver to land on `target` (on the human side). */
const solveBall = (contact: { x: number; y: number; z: number }, target: { x: number; z: number }, speed: number, spinZ: number) => {
  const v = solveShot({ contact, target, speed, spin: { x: 0, y: 0, z: spinZ }, surface: 'hard' });
  assert.ok(v, `solver found a velocity for target ${target.x}, ${target.z}`);
  return { p: [contact.x, contact.y, contact.z] as [number, number, number], v: [v.x, v.y, v.z] as [number, number, number], w: [0, 0, spinZ] as [number, number, number] };
};

/** A short rally ball: lands at -5.0 m (inside the service box), slow enough for the autopilot to step in. */
function setShortBall(s: MatchState): void {
  const b = solveBall({ x: 8, y: 1.3, z: 0.3 }, { x: -5.0, z: 0.9 }, 13, 200);
  setBall(s, b.p, b.v, b.w);
}

test('auto depth: with a phone the player steps in for a short rally ball and meets it after the bounce', () => {
  // A slow short ball from the AI side, landing inside the service box on the human side.
  const s = incoming(7);
  setShortBall(s);
  const landing = predictLanding(s.ball, flight(s), NET_SPEC, 5, s.surface, 0);
  assert.ok(landing && Math.abs(landing.x) > 1 && Math.abs(landing.x) < PLAYER.auto.shortX, `short landing: ${landing?.x.toFixed(2)} m`);

  let steppedIn = false;
  let meetX = 0;
  let meetY = 0;
  for (let i = 0; i < 240 * 2.2 && s.phase === 'rally'; i++) {
    const before = s.playerX;
    stepMatch(s, PHONE, DT);
    if (s.playerX > PLAYER.x + 3) steppedIn = true;
    // When the ball comes inside the racket box, note where the player stands: he is meeting it in front of the baseline.
    const b = s.ball;
    if (s.lastHitBy === 1 && s.bounces >= 1 && Math.abs(b.p.x - (s.playerX + PLAYER.contactX)) <= PLAYER.reachX && Math.abs(b.p.z - s.playerZ) <= PLAYER.reachZ) {
      if (meetX === 0) meetX = s.playerX;
      meetY = b.p.y;
    }
    assert.ok(Number.isFinite(before));
  }
  assert.equal(steppedIn, true, 'the autopilot left the baseline and stepped toward the net');
  assert.ok(meetX > PLAYER.x + 2, `the player met the ball inside the court (x ${meetX.toFixed(2)} m)`);
  assert.ok(meetY >= PLAYER.minHeight && meetY <= PLAYER.maxHeight, `the short ball was playable where he waited (y ${meetY.toFixed(2)} m)`);
});

test('auto depth: the keyboard alone keeps the player at the baseline on the same short ball', () => {
  const s = incoming(7);
  setShortBall(s);
  for (let i = 0; i < 240 * 2.2 && s.phase === 'rally'; i++) {
    stepMatch(s, MANUAL, DT);
    assert.equal(s.playerX, PLAYER.x, 'no automatic step in without a phone');
  }
});

test('auto depth: a deep ball keeps the player on the baseline, a serve in the box does not pull him in', () => {
  // Deep drive landing near the baseline: the autopilot chases it sideways but stays home in depth.
  const deep = incoming(3);
  const db = solveBall({ x: 8, y: 1.7, z: 1.0 }, { x: -9.5, z: 1.4 }, 22, 160);
  setBall(deep, db.p, db.v, db.w);
  const land = predictLanding(deep.ball, flight(deep), NET_SPEC, 5, deep.surface, 0);
  assert.ok(land && Math.abs(land.x) >= PLAYER.auto.shortX, `deep landing: ${land?.x.toFixed(2)} m`);
  for (let i = 0; i < 240 * 1.3 && deep.phase === 'rally'; i++) {
    stepMatch(deep, PHONE, DT);
    assert.equal(deep.playerX, PLAYER.x, 'deep ball: stays on the baseline in depth');
  }

  // Serve from the AI landing in the service box: the receiver must let it bounce and waits on the baseline.
  const serve = newMatchState(5, 'normal');
  serve.score.server = 1;
  serve.serveSide = 0;
  serve.phase = 'serveFlight';
  serve.isServe = true;
  serve.lastHitBy = 1;
  serve.bounces = 0;
  serve.playerX = PLAYER.x;
  serve.playerZ = 0;
  setBall(serve, [2.0, 2.0, 1.2], [-9, 1.0, 0.2]);
  for (let i = 0; i < 240 * 1.1 && (serve.phase === 'serveFlight' || serve.phase === 'rally'); i++) {
    stepMatch(serve, PHONE, DT);
    assert.equal(serve.playerX, PLAYER.x, 'serve: the receiver does not run in for a serve in the box');
  }
});

test('auto depth: after his shot the phone player walks back home, and arrow keys always win', () => {
  // The player is inside the court and hits: the outgoing ball is no longer incoming, so he returns to the baseline.
  const s = incoming(9);
  s.playerX = -6;
  s.playerZ = 0.2;
  s.bounces = 1;
  setBall(s, [s.playerX + PLAYER.contactX, 0.95, 0], [-0.2, 0, 0]);
  hitBall(s, 0, { q: 1, qTime: 1, qHeight: 1, qLateral: 1 }, 'topspin');
  assert.equal(s.lastHitBy, 0);
  const startX = s.playerX;
  let reachedHome = false;
  let walkedBack = 0;
  for (let i = 0; i < 240 * 1.5 && s.phase === 'rally'; i++) {
    stepMatch(s, PHONE, DT);
    if (s.lastHitBy !== 0) break; // the AI already returned: stop at the recovery
    walkedBack = startX - s.playerX;
    if (s.playerX === PLAYER.x) reachedHome = true;
  }
  assert.ok(reachedHome || walkedBack > 3, `after the shot he walks back toward the baseline (walked ${walkedBack.toFixed(2)} m from x ${startX.toFixed(2)})`);
  assert.ok(s.playerX < startX - 3, `he is no longer camping inside the court (x ${s.playerX.toFixed(2)} m)`);

  // Arrow keys win over the autopilot: holding back (moveX = -1) moves at PLAYER.speed even with a short ball coming.
  const k = incoming(7);
  setShortBall(k);
  for (let i = 0; i < 60; i++) stepMatch(k, { move: 0, moveX: -1, swing: false }, DT);
  assert.ok(Math.abs(k.playerX - (PLAYER.x - PLAYER.speed * DT * 60)) < 1e-6, `back key wins: x ${k.playerX.toFixed(2)}`);
});

test('auto depth: the unit autopilot picks a forward stance, meets the ball and goes home when it is hit', () => {
  const sb = solveBall({ x: 8, y: 1.3, z: 0.3 }, { x: -5.0, z: 0.9 }, 13, 200);
  const ball = { p: { x: sb.p[0], y: sb.p[1], z: sb.p[2] }, v: { x: sb.v[0], y: sb.v[1], z: sb.v[2] }, w: { x: 0, y: 0, z: sb.w[2] } };
  const view: AutoMoveView = { ball, ballId: 1, incoming: true, isServe: false, server: 0, serveSide: 0, bounces: 0, surface: 'hard' };
  const auto = newAutoMove();
  let x: number = PLAYER.x;
  let z = 0;
  // First step: plan starts, reaction delay: still on the baseline.
  let p: { x: number; z: number } = stepAutoMoveAll(auto, x, z, 0, 0, view, DT);
  x = p.x;
  z = p.z;
  assert.equal(x, PLAYER.x);
  for (let i = 0; i < 33; i++) {
    p = stepAutoMoveAll(auto, x, z, 0, 0, view, DT);
    x = p.x;
    z = p.z;
  }
  assert.ok(Math.abs(x - PLAYER.x) < 1e-9, 'no step in during the reaction delay');
  // After the delay he runs to the forward stance and waits there with the ball about 0.7 m to the side.
  let hp = predictArrival(ball, view, NET_SPEC, 5, 'hard', 0, x + PLAYER.contactX, false);
  for (let i = 0; i < 240 * 2; i++) {
    p = stepAutoMoveAll(auto, x, z, 0, 0, view, DT);
    x = p.x;
    z = p.z;
  }
  assert.ok(x > PLAYER.x + 2.5, `forward stance reached (x ${x.toFixed(2)} m)`);
  assert.equal(auto.stanceX, x);
  hp = predictArrival(ball, view, NET_SPEC, 5, 'hard', 0, x + PLAYER.contactX, false);
  assert.ok(hp, 'the ball arrives at the chosen stance');
  assert.ok(hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight, `arrival height ${hp.y.toFixed(2)} m`);
  // After the shot (ball flying away) walk home; no delay.
  const away = { ...view, incoming: false, ballId: 2 };
  for (let i = 0; i < 240 * 2; i++) {
    p = stepAutoMoveAll(auto, x, z, 0, 0, away, DT);
    x = p.x;
    z = p.z;
  }
  assert.equal(x, PLAYER.x, 'back home after the ball is hit');
  assert.ok(Math.abs(z) < 0.03, `back to the middle: z ${z.toFixed(3)}`);
});
