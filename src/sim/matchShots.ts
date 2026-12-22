// Shots of a match: event helper, solved launch, serve and racket contact. Pure TS, no DOM.
import type { Vec3 } from './ball.ts';
import { COURT, PLAYER, SERVE, SHOT } from '../config.ts';
import { gaussian, range } from './rng.ts';
import { solveShot, type SurfaceName } from './shot.ts';
import { dirOf, serveGeometry, type Quality } from './rules.ts';
import { AI_X, planAiShot, tuningOf } from './ai.ts';
import type { HitLabel, MatchEvent, MatchState } from './matchTypes.ts';
import type { Player } from './scoring.ts';

export const SURFACE: SurfaceName = 'hard';

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const cloneBall = (b: MatchState['ball']): MatchState['ball'] => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });

export function emit(s: MatchState, e: MatchEvent): void {
  s.events.push(e);
  s.eventSeq++;
}

export const labelOf = (q: number): HitLabel => (q >= SHOT.perfectAt ? 'perfect' : q >= SHOT.goodAt ? 'good' : 'weak');

/** Launch the ball with the shot solver; retries slightly faster if the solver misses. */
function launch(s: MatchState, contact: Vec3, target: { x: number; z: number }, speed: number, spin: Vec3): boolean {
  let v = solveShot({ contact, target, speed, spin, surface: SURFACE });
  for (let i = 0; !v && i < 3; i++) {
    speed *= 1.12;
    v = solveShot({ contact, target, speed, spin, surface: SURFACE });
  }
  if (!v) return false;
  s.ball = { p: { ...contact }, v, w: { ...spin } };
  s.prev = cloneBall(s.ball);
  return true;
}

/** Launch the serve. qTime (0..1) is the timing quality: it controls speed and aim error. */
export function launchServe(s: MatchState, qTime: number): boolean {
  const server = s.score.server;
  const dir = dirOf(server);
  const geo = serveGeometry(server, s.serveSide);
  const second = s.serveNumber === 2;
  const q = clamp(qTime, 0, 1);
  const err = (1 - q) * (second ? 1 - SERVE.secondSafety : 1);
  const depth = range(s.rng, SERVE.targetXMin, SERVE.targetXMax - (second ? 1.0 : 0)) + gaussian(s.rng) * SERVE.errorX * err;
  const zSpread = range(s.rng, -SERVE.aimZSpread, SERVE.aimZSpread) * (second ? 0.6 : 1);
  const z = geo.boxZSign * (SERVE.aimZ + zSpread) + gaussian(s.rng) * SERVE.errorZ * err;
  const target = { x: dir * clamp(depth, 0.5, 9.5), z: clamp(z, -6.4, 6.4) };
  const speed = (SERVE.speedMin + (SERVE.speedMax - SERVE.speedMin) * q) * (second ? 0.92 : 1);
  const spin = { x: 0, y: range(s.rng, -SERVE.sidespin, SERVE.sidespin), z: -dir * SERVE.topspin };
  const contact = { x: (server === 0 ? PLAYER.x : AI_X) + dir * 0.3, y: SERVE.hitHeight, z: geo.serverZ };
  if (!launch(s, contact, target, speed, spin)) return false;
  s.bounces = 0;
  s.isServe = true;
  s.serveUnreturned = false;
  s.cord = false;
  s.lastHitBy = server;
  s.phase = 'serveFlight';
  s.ballId++;
  s.lastSpeedKmh = Math.round(Math.hypot(s.ball.v.x, s.ball.v.z) * 3.6);
  emit(s, { type: 'hit', by: server, quality: q, label: labelOf(q), speedKmh: s.lastSpeedKmh, serve: true });
  return true;
}

/** A racket meets the ball: aim with quality error and launch with the shot solver. */
export function hitBall(s: MatchState, by: Player, q: Quality): void {
  const b = s.ball;
  const dir = dirOf(by);
  const err = 1 - q.q;
  let base: { x: number; z: number };
  let errScale = 1;
  if (by === 1) {
    const cfg = tuningOf(s.difficulty);
    base = planAiShot(cfg, s.rng, b.p.z);
    errScale = cfg.aimErrorScale;
  } else {
    const depth = SHOT.aimDepthMin + (SHOT.aimDepthMax - SHOT.aimDepthMin) * range(s.rng, 0.2, 1);
    base = { x: depth, z: range(s.rng, -SHOT.aimSpread, SHOT.aimSpread) };
  }
  const depth = clamp(base.x * dir + gaussian(s.rng) * SHOT.errorX * err * errScale, 1.2, COURT.length / 2 + 3.2);
  const z = clamp(base.z + gaussian(s.rng) * SHOT.errorZ * err * errScale, -SHOT.aimMaxZ - 0.8, SHOT.aimMaxZ + 0.8);
  const speed = SHOT.speedEasy + (SHOT.speedSweet - SHOT.speedEasy) * q.q;
  const spin = { x: 0, y: range(s.rng, -SHOT.sidespin, SHOT.sidespin), z: -dir * SHOT.topspin };
  if (!launch(s, { x: b.p.x, y: b.p.y, z: b.p.z }, { x: depth * dir, z }, speed, spin)) return; // solver failed: ball plays on
  s.bounces = 0;
  s.isServe = false;
  s.serveUnreturned = false;
  s.cord = false;
  s.lastHitBy = by;
  s.phase = 'rally';
  s.ballId++;
  s.lastSpeedKmh = Math.round(Math.hypot(s.ball.v.x, s.ball.v.z) * 3.6);
  emit(s, { type: 'hit', by, quality: q.q, label: labelOf(q.q), speedKmh: s.lastSpeedKmh, serve: false });
}
