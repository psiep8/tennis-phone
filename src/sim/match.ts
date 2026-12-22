// Full tennis match: serve, faults, lets, rally, points, games, sets, tie-break and an AI opponent.
// Pure TS: no DOM, no three.js, fixed step DT, seeded RNG. Reuses ball.ts, shot.ts, scoring.ts and ai.ts.
import { DT, SURFACES, stepWithNet, type Ball, type Vec3 } from './ball.ts';
import { AI, COURT, FEED, MATCH, NET_SPEC, PLAYER, SERVE, SHOT } from '../config.ts';
import { gaussian, newRng, next, range, type Rng } from './rng.ts';
import { solveShot, type SurfaceName } from './shot.ts';
import { newMatch, pointTo, serveSide, type Match, type Player } from './scoring.ts';
import { dirOf, hitQuality, inReach, isInOpponentCourt, isServeBoxIn, other, serveGeometry, type Quality } from './rules.ts';
import { AI_X, newAi, planAiShot, resetAi, stepAi, tuningOf, type AiState, type Difficulty } from './ai.ts';
import { RewindRing } from './rewind.ts';

export const SURFACE: SurfaceName = 'hard';

export type MatchPhase = 'serve' | 'serveFlight' | 'rally' | 'dead' | 'over';
export type HitLabel = 'perfect' | 'good' | 'weak';
export type PointReason = 'ace' | 'winner' | 'out' | 'net' | 'doubleFault';
export type CallKind = 'fault' | 'let' | 'out' | 'net' | 'doubleFault' | 'ace';

export type MatchEvent =
  | { type: 'hit'; by: Player; quality: number; label: HitLabel; speedKmh: number; serve: boolean }
  | { type: 'call'; kind: CallKind }
  | { type: 'point'; winner: Player; reason: PointReason }
  | { type: 'game'; winner: Player }
  | { type: 'set'; winner: Player }
  | { type: 'match'; winner: Player };

export type MatchInput = { move: -1 | 0 | 1; swing: boolean; swingLead?: number };

export type MatchState = {
  t: number;
  rng: Rng;
  phase: MatchPhase;
  prev: Ball; // ball state before the last step, for render interpolation
  ball: Ball;
  score: Match;
  serveNumber: 1 | 2;
  serveSide: 0 | 1;
  serveT: number; // seconds since the serve became ready
  isServe: boolean; // the current flight is still a serve (first bounce must be in the box)
  serveUnreturned: boolean; // the serve bounced in and the receiver has not hit it yet (ace check)
  cord: boolean; // the current flight clipped the net cord
  lastHitBy: Player | null;
  bounces: number; // bounces since the last hit (or serve)
  ballId: number; // increments on every serve or hit
  deadT: number; // countdown while the ball is dead
  playerZ: number;
  swingT: number; // -1 idle, else seconds since the human swing started
  ai: AiState;
  difficulty: Difficulty;
  lastSpeedKmh: number;
  events: MatchEvent[];
  eventSeq: number;
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const cloneBall = (b: Ball): Ball => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });
const labelOf = (q: number): HitLabel => (q >= SHOT.perfectAt ? 'perfect' : q >= SHOT.goodAt ? 'good' : 'weak');
const emit = (s: MatchState, e: MatchEvent): void => {
  s.events.push(e);
  s.eventSeq++;
};

/** Hand the collected events to the presentation layer and clear the queue. */
export function drainMatchEvents(s: MatchState): MatchEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

/** Hold the ball in the server's hand and place both players for the next serve. */
function setupServe(s: MatchState): void {
  const server = s.score.server;
  const side = serveSide(s.score);
  const geo = serveGeometry(server, side);
  s.serveSide = side;
  s.serveT = 0;
  s.phase = 'serve';
  s.isServe = true;
  s.serveUnreturned = false;
  s.cord = false;
  s.lastHitBy = null;
  s.bounces = 0;
  const sx = server === 0 ? PLAYER.x : AI_X;
  s.ball = { p: { x: sx + dirOf(server) * 0.3, y: SERVE.hitHeight - 0.55, z: geo.serverZ }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = cloneBall(s.ball);
  if (server === 0) {
    s.playerZ = geo.serverZ;
    resetAi(s.ai, geo.receiverZ);
  } else {
    s.playerZ = geo.receiverZ;
    resetAi(s.ai, geo.serverZ);
  }
}

export function newMatchState(seed = 1, difficulty: Difficulty = AI.defaultDifficulty, setsToWin = 1): MatchState {
  const s: MatchState = {
    t: 0,
    rng: newRng(seed),
    phase: 'serve',
    prev: cloneBall({ p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } }),
    ball: { p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } },
    score: newMatch(setsToWin, 0), // the human serves first
    serveNumber: 1,
    serveSide: 0,
    serveT: 0,
    isServe: true,
    serveUnreturned: false,
    cord: false,
    lastHitBy: null,
    bounces: 0,
    ballId: 0,
    deadT: 0,
    playerZ: 0,
    swingT: -1,
    ai: newAi(),
    difficulty,
    lastSpeedKmh: 0,
    events: [],
    eventSeq: 0,
  };
  setupServe(s);
  return s;
}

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
function hitBall(s: MatchState, by: Player, q: Quality): void {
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

/** Give the point to `winner`: calls, point, game, set and match events. */
export function awardPoint(s: MatchState, winner: Player, reason: PointReason): void {
  if (s.phase === 'over' || s.phase === 'dead') return;
  const before = s.score;
  if (reason === 'out' || reason === 'net' || reason === 'doubleFault' || reason === 'ace') emit(s, { type: 'call', kind: reason });
  emit(s, { type: 'point', winner, reason });
  const m = pointTo(before, winner);
  s.score = m;
  s.phase = 'dead';
  s.isServe = false;
  s.serveUnreturned = false;
  s.cord = false;
  s.serveNumber = 1;
  s.deadT = MATCH.pointPause;
  const gameWon = m.games[0] !== before.games[0] || m.games[1] !== before.games[1];
  const setWon = m.sets[0] !== before.sets[0] || m.sets[1] !== before.sets[1];
  if (gameWon) {
    emit(s, { type: 'game', winner });
    s.deadT = MATCH.gamePause;
  }
  if (setWon) {
    emit(s, { type: 'set', winner });
    s.deadT = MATCH.setPause;
  }
  if (m.winner !== null) {
    emit(s, { type: 'match', winner: m.winner });
    s.phase = 'over';
    s.deadT = MATCH.overPause;
  }
}

/** Serve fault: second serve after the first fault, double fault loses the point after the second. */
function fault(s: MatchState): void {
  if (s.serveNumber === 1) {
    emit(s, { type: 'call', kind: 'fault' });
    s.serveNumber = 2;
    s.phase = 'dead';
    s.isServe = false;
    s.cord = false;
    s.deadT = MATCH.faultPause;
  } else {
    awardPoint(s, other(s.score.server), 'doubleFault');
  }
}

function restartMatch(s: MatchState): void {
  s.score = newMatch(s.score.setsToWin, other(s.score.gameServer));
  s.serveNumber = 1;
  setupServe(s);
  s.lastSpeedKmh = 0;
}

/** Advance the whole match by one fixed step. */
export function stepMatch(s: MatchState, input: MatchInput, dt = DT): void {
  s.t += dt;
  // Keep the pre-step ball state for render interpolation (no allocation in the loop).
  s.prev.p.x = s.ball.p.x;
  s.prev.p.y = s.ball.p.y;
  s.prev.p.z = s.ball.p.z;
  s.prev.v.x = s.ball.v.x;
  s.prev.v.y = s.ball.v.y;
  s.prev.v.z = s.ball.v.z;
  s.prev.w.x = s.ball.w.x;
  s.prev.w.y = s.ball.w.y;
  s.prev.w.z = s.ball.w.z;

  if (s.phase === 'dead' || s.phase === 'over') {
    // Ball rolls and bounces while the call is shown; then the next point (or a new match) starts.
    stepWithNet(s.ball, SURFACES[SURFACE], NET_SPEC, () => next(s.rng), dt);
    s.deadT -= dt;
    if (s.deadT <= 0) {
      if (s.phase === 'over') restartMatch(s);
      else setupServe(s);
    }
    return;
  }

  if (s.phase === 'serve') {
    s.serveT += dt;
    if (s.score.server === 0) {
      // The human serves with a swing: timing against the sweet spot sets the quality.
      if (input.swing) {
        const qTime = 1 - clamp(Math.abs(s.serveT - SERVE.sweet) / SERVE.window, 0, 1);
        s.swingT = 0;
        launchServe(s, qTime);
      }
    } else {
      s.ai.serveT += dt;
      const cfg = tuningOf(s.difficulty);
      if (s.ai.serveT >= cfg.serveDelay) {
        const qTime = clamp(cfg.serveSkill + gaussian(s.rng) * AI.serveSigma, 0.05, 1);
        s.ai.serveT = 0;
        s.ai.swingT = 0;
        launchServe(s, qTime);
      }
    }
    return;
  }

  // Ball in flight ('serveFlight' or 'rally').
  const sw = PLAYER.swing;
  s.playerZ = clamp(s.playerZ + input.move * PLAYER.speed * dt, -PLAYER.zLimit, PLAYER.zLimit);
  if (s.swingT >= 0) {
    s.swingT += dt;
    if (s.swingT > sw.duration) s.swingT = -1;
  }
  if (input.swing && s.swingT < 0) s.swingT = input.swingLead ?? 0;

  const b = s.ball;
  const incomingAi = s.lastHitBy === 0 && b.v.x > 0;
  stepAi(
    s.ai,
    { ball: b, ballId: s.ballId, incoming: incomingAi, isServe: s.isServe, server: s.score.server, serveSide: s.serveSide, bounces: s.bounces },
    tuningOf(s.difficulty),
    s.rng,
    dt,
  );

  const res = stepWithNet(b, SURFACES[SURFACE], NET_SPEC, () => next(s.rng), dt);
  if (res.net === 'net') {
    // Net body: the ball dies on the hitter's side.
    if (s.isServe) fault(s);
    else awardPoint(s, other(s.lastHitBy!), 'net');
    return;
  }
  if (res.net === 'cord') s.cord = true;

  if (res.bounced) {
    if (s.isServe) {
      const inBox = isServeBoxIn(s.score.server, s.serveSide, b.p.x, b.p.z);
      if (inBox && s.cord) {
        // Let: the serve clipped the net cord and landed in the box. Replay it, no fault used.
        emit(s, { type: 'call', kind: 'let' });
        s.phase = 'dead';
        s.isServe = false;
        s.cord = false;
        s.deadT = MATCH.faultPause;
        return;
      }
      if (!inBox) {
        fault(s);
        return;
      }
      s.cord = false;
      s.bounces = 1;
      s.phase = 'rally';
      s.isServe = false;
      s.serveUnreturned = true; // the receiver must hit it before the second bounce
    } else {
      s.bounces++;
      if (s.bounces === 1) {
        if (!isInOpponentCourt(s.lastHitBy!, b.p.x, b.p.z)) {
          awardPoint(s, other(s.lastHitBy!), 'out');
          return;
        }
      } else {
        awardPoint(s, s.lastHitBy!, s.serveUnreturned ? 'ace' : 'winner');
        return;
      }
    }
  }

  // Racket contact: the ball must have bounced once on the hitter's side (no volleys in this version).
  if (s.bounces >= 1) {
    if (b.v.x < 0 && s.swingT >= sw.contactStart && s.swingT <= sw.contactEnd && inReach(b.p.x, b.p.y, b.p.z, PLAYER.x, PLAYER.contactX, s.playerZ)) {
      hitBall(s, 0, hitQuality(s.swingT, b.p.y, b.p.z, s.playerZ));
      return;
    }
    if (b.v.x > 0 && s.ai.swingT >= sw.contactStart && s.ai.swingT <= sw.contactEnd && inReach(b.p.x, b.p.y, b.p.z, AI_X, -PLAYER.contactX, s.ai.z)) {
      hitBall(s, 1, hitQuality(s.ai.swingT, b.p.y, b.p.z, s.ai.z));
      return;
    }
  }

  // A ball that already bounced in and is now behind a player was not returned: the last hitter wins.
  // (A ball flying past the baseline before its bounce is only out when it lands.)
  if (s.bounces >= 1 && (b.p.x < PLAYER.x - FEED.behind || b.p.x > AI_X + FEED.behind)) {
    awardPoint(s, s.lastHitBy!, s.serveUnreturned ? 'ace' : 'winner');
  }
}

// --- Rollback for phone swings (judged at the phone's peak time) ---
export function saveMatch(s: MatchState): MatchState {
  const snap = structuredClone(s);
  snap.events = [];
  return snap;
}

export function loadMatch(s: MatchState, snap: MatchState): void {
  const events = s.events;
  Object.assign(s, structuredClone(snap));
  s.events = events; // the event queue stays; RewindRing drops the regenerated events
}

export class MatchRewindBuffer extends RewindRing<MatchState, MatchState> {
  constructor(capacity?: number) {
    super({ step: (s, i, dt) => stepMatch(s, i, dt), save: saveMatch, load: loadMatch }, capacity);
  }
}
