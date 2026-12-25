// M0 practice rally: a ball machine feeds balls; the player moves and swings with the keyboard.
// Pure TS: no three.js, no DOM, no Math.random. Always advance with the fixed step DT.
import { BALL_RADIUS, DT, SURFACES, step, type Ball, type Vec3 } from './ball.ts';
import { COURT, FEED, PLAYER, SHOT, SHOT_TABLE, spaceOf } from '../config.ts';
import type { SwingType } from '../net/protocol.ts';
import { gaussian, newRng, range, type Rng } from './rng.ts';
import { solveShot, type SurfaceName } from './shot.ts';

export const SURFACE: SurfaceName = 'hard';

export type Phase = 'waiting' | 'incoming' | 'returned' | 'dead';
export type HitLabel = 'perfect' | 'good' | 'weak';

export type RallyEvent =
  | { type: 'feed' }
  | { type: 'swing' }
  | { type: 'hit'; quality: number; label: HitLabel; speedKmh: number }
  | { type: 'in' }
  | { type: 'out' }
  | { type: 'miss'; reason: 'double' | 'passed' };

export type RallyInput = {
  move: -1 | 0 | 1;
  swing: boolean;
  /** swingT when the swing starts (seconds). Keyboard: 0. Phone: contactSweet so the peak meets the ball. */
  swingLead?: number;
  /** Shot type of this swing (default topspin). */
  shot?: SwingType;
};

export type RallySnapshot = {
  t: number;
  rngState: number;
  phase: Phase;
  ball: Ball;
  feedTimer: number;
  bounces: number;
  playerZ: number;
  swingT: number;
  swingShot: SwingType;
  rally: number;
  best: number;
  hits: number;
  lastLabel: HitLabel | null;
  lastSpeedKmh: number;
  eventSeq: number; // total events emitted so far, used to drop duplicates after a rewind
};

export type RallyState = {
  t: number;
  rng: Rng;
  phase: Phase;
  prev: Ball; // ball state before the last step, for render interpolation
  ball: Ball;
  feedTimer: number;
  bounces: number;
  playerZ: number;
  swingT: number; // -1 when idle, else seconds since the swing started
  swingShot: SwingType; // shot type latched when the current swing started
  rally: number; // successful hits in the current rally
  best: number;
  hits: number;
  lastLabel: HitLabel | null;
  lastSpeedKmh: number;
  events: RallyEvent[];
  eventSeq: number;
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const cloneBall = (b: Ball): Ball => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });
const copyBall = (dst: Ball, src: Ball): void => {
  dst.p.x = src.p.x; dst.p.y = src.p.y; dst.p.z = src.p.z;
  dst.v.x = src.v.x; dst.v.y = src.v.y; dst.v.z = src.v.z;
  dst.w.x = src.w.x; dst.w.y = src.w.y; dst.w.z = src.w.z;
};
const emit = (s: RallyState, e: RallyEvent): void => {
  s.events.push(e);
  s.eventSeq++;
};

/** Lines are in: the ball is in if its contact patch touches the line. */
export function isInSingles(x: number, z: number): boolean {
  return Math.abs(x) <= COURT.length / 2 + BALL_RADIUS && Math.abs(z) <= COURT.singlesWidth / 2 + BALL_RADIUS;
}

export function newRally(seed = 1): RallyState {
  const ball: Ball = { p: { x: FEED.startX, y: BALL_RADIUS, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  return {
    t: 0,
    rng: newRng(seed),
    phase: 'waiting',
    prev: cloneBall(ball),
    ball,
    feedTimer: FEED.firstDelay,
    bounces: 0,
    playerZ: 0,
    swingT: -1,
    swingShot: 'topspin',
    rally: 0,
    best: 0,
    hits: 0,
    lastLabel: null,
    lastSpeedKmh: 0,
    events: [],
    eventSeq: 0,
  };
}

/** Copy the whole simulation state into `out` (or a new snapshot) for rollback. */
export function saveRally(s: RallyState, out?: RallySnapshot): RallySnapshot {
  const o: RallySnapshot =
    out ?? {
      t: 0,
      rngState: 0,
      phase: 'waiting',
      ball: cloneBall(s.ball),
      feedTimer: 0,
      bounces: 0,
      playerZ: 0,
      swingT: -1,
      swingShot: 'topspin',
      rally: 0,
      best: 0,
      hits: 0,
      lastLabel: null,
      lastSpeedKmh: 0,
      eventSeq: 0,
    };
  o.t = s.t;
  o.rngState = s.rng.state;
  o.phase = s.phase;
  copyBall(o.ball, s.ball);
  o.feedTimer = s.feedTimer;
  o.bounces = s.bounces;
  o.playerZ = s.playerZ;
  o.swingT = s.swingT;
  o.swingShot = s.swingShot;
  o.rally = s.rally;
  o.best = s.best;
  o.hits = s.hits;
  o.lastLabel = s.lastLabel;
  o.lastSpeedKmh = s.lastSpeedKmh;
  o.eventSeq = s.eventSeq;
  return o;
}

/** Restore a snapshot saved by saveRally. The event queue is left to the caller (see RewindBuffer). */
export function loadRally(s: RallyState, snap: RallySnapshot): void {
  s.t = snap.t;
  s.rng.state = snap.rngState;
  s.phase = snap.phase;
  copyBall(s.ball, snap.ball);
  copyBall(s.prev, snap.ball);
  s.feedTimer = snap.feedTimer;
  s.bounces = snap.bounces;
  s.playerZ = snap.playerZ;
  s.swingT = snap.swingT;
  s.swingShot = snap.swingShot;
  s.rally = snap.rally;
  s.best = snap.best;
  s.hits = snap.hits;
  s.lastLabel = snap.lastLabel;
  s.lastSpeedKmh = snap.lastSpeedKmh;
  s.eventSeq = snap.eventSeq;
}

/** Hand the collected events to the presentation layer and clear the queue. */
export function drainEvents(s: RallyState): RallyEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

function launch(s: RallyState, contact: Vec3, target: { x: number; z: number }, speed: number, spin: Vec3, high = false): boolean {
  let v = solveShot({ contact, target, speed, spin, surface: SURFACE, high });
  for (let i = 0; !v && i < 3; i++) {
    speed *= 1.15;
    v = solveShot({ contact, target, speed, spin, surface: SURFACE, high });
  }
  if (!v) return false;
  s.ball = { p: { ...contact }, v, w: { ...spin } };
  s.prev = cloneBall(s.ball);
  return true;
}

function feed(s: RallyState): void {
  const zTarget = range(s.rng, -FEED.targetZ, FEED.targetZ);
  const xTarget = FEED.targetX + range(s.rng, -FEED.targetJitterX, FEED.targetJitterX);
  const contact = { x: FEED.startX, y: FEED.startY, z: zTarget + range(s.rng, -FEED.sideSpread, FEED.sideSpread) };
  // The ball travels toward -x, so +z spin is topspin.
  const spin = { x: 0, y: range(s.rng, -FEED.sidespin, FEED.sidespin), z: FEED.topspin };
  if (!launch(s, contact, { x: xTarget, z: zTarget }, FEED.speed, spin)) return;
  s.phase = 'incoming';
  s.bounces = 0;
  s.rally = 0;
  emit(s, { type: 'feed' });
}

function hit(s: RallyState): void {
  const b = s.ball;
  const sw = PLAYER.swing;
  const qTime = 1 - clamp(Math.abs(s.swingT - sw.contactSweet) / (sw.contactSweet - sw.contactStart), 0, 1);
  const qHeight = 1 - clamp(Math.abs(b.p.y - PLAYER.sweetHeight) / PLAYER.heightRange, 0, 1);
  const qLateral = 1 - clamp(Math.abs(b.p.z - s.playerZ) / PLAYER.reachZ, 0, 1);
  const w = SHOT.quality;
  const q = clamp(w.time * qTime + w.height * qHeight + w.lateral * qLateral, 0, 1);

  // Aim on the far court with the shot type latched at swing start. Weak shots scatter and can land out.
  const shot = s.swingShot;
  const kind = SHOT_TABLE[shot];
  const err = 1 - q;
  const depth = kind.depthMin + (kind.depthMax - kind.depthMin) * range(s.rng, 0.2, 1);
  const targetX = clamp(depth + gaussian(s.rng) * SHOT.errorX * err, 0.8, COURT.length / 2 + 3.5);
  const targetZ = clamp(
    range(s.rng, -SHOT.aimSpread, SHOT.aimSpread) + gaussian(s.rng) * SHOT.errorZ * err,
    -SHOT.aimMaxZ,
    SHOT.aimMaxZ,
  );
  const speed = (SHOT.speedEasy + (SHOT.speedSweet - SHOT.speedEasy) * q) * kind.speed;
  // The ball travels toward +x, so -z spin is topspin; slice and drop are backspin.
  const spin = { x: 0, y: range(s.rng, -SHOT.sidespin, SHOT.sidespin), z: -kind.spin };
  const contact = { x: b.p.x, y: b.p.y, z: b.p.z };
  if (!launch(s, contact, { x: targetX, z: targetZ }, speed, spin, shot === 'lob')) return;

  const label: HitLabel = q >= SHOT.perfectAt ? 'perfect' : q >= SHOT.goodAt ? 'good' : 'weak';
  s.phase = 'returned';
  s.bounces = 0;
  s.rally++;
  s.hits++;
  s.best = Math.max(s.best, s.rally);
  s.lastLabel = label;
  s.lastSpeedKmh = Math.round(Math.hypot(s.ball.v.x, s.ball.v.z) * 3.6);
  emit(s, { type: 'hit', quality: q, label, speedKmh: s.lastSpeedKmh });
}

function endPoint(s: RallyState): void {
  s.phase = 'dead';
  s.feedTimer = FEED.delay;
  s.rally = 0;
}

/** Advance the whole practice rally by one fixed step. */
export function stepRally(s: RallyState, input: RallyInput, dt = DT): void {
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

  // Player movement across the court.
  const zLim = spaceOf(SURFACE).zLimit; // A6: per-venue sideways limit
  s.playerZ = clamp(s.playerZ + input.move * PLAYER.speed * dt, -zLim, zLim);

  // Swing timer: one swing per key press.
  if (s.swingT >= 0) {
    s.swingT += dt;
    if (s.swingT > PLAYER.swing.duration) s.swingT = -1;
  }
  if (input.swing && s.swingT < 0) {
    s.swingT = input.swingLead ?? 0;
    s.swingShot = input.shot ?? 'topspin'; // latched: the shot type stays for the whole swing
    emit(s, { type: 'swing' });
  }
  const sw = PLAYER.swing;
  const swinging = s.swingT >= sw.contactStart && s.swingT <= sw.contactEnd;

  if (s.phase === 'waiting') {
    s.feedTimer -= dt;
    if (s.feedTimer <= 0) feed(s);
    return;
  }

  // Real ball physics, one fixed step.
  const bounced = step(s.ball, SURFACES[SURFACE], dt);
  const b = s.ball;

  if (s.phase === 'incoming') {
    if (bounced) {
      s.bounces++;
      if (s.bounces >= 2) {
        emit(s, { type: 'miss', reason: 'double' });
        endPoint(s);
        return;
      }
    }
    if (b.p.x < PLAYER.x - FEED.behind) {
      emit(s, { type: 'miss', reason: 'passed' });
      endPoint(s);
      return;
    }
    // Racket contact: ball inside the reach box during the active part of the swing.
    if (
      swinging &&
      b.v.x < 0 &&
      Math.abs(b.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX &&
      Math.abs(b.p.z - s.playerZ) <= PLAYER.reachZ &&
      b.p.y >= PLAYER.minHeight &&
      b.p.y <= PLAYER.maxHeight
    ) {
      hit(s);
    }
    return;
  }

  if (s.phase === 'returned') {
    if (bounced) {
      if (b.p.x > 0 && isInSingles(b.p.x, b.p.z)) emit(s, { type: 'in' });
      else emit(s, { type: 'out' });
      endPoint(s);
    }
    return;
  }

  // 'dead': the ball keeps bouncing and rolling until the next feed.
  s.feedTimer -= dt;
  if (s.feedTimer <= 0) feed(s);
}
