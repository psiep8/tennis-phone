// Shots of a match: event helper, solved launch, serve and racket contact. Pure TS, no DOM.
import type { Vec3 } from './ball.ts';
import { AI, COURT, PLAYER, SERVE, SHOT, SHOT_TABLE } from '../config.ts';
import type { SwingType } from '../net/protocol.ts';
import { gaussian, range } from './rng.ts';
import { solveShot } from './shot.ts';
import { drainSwing, errorMul } from './stamina.ts';
import { dirOf, serveGeometry, type Quality } from './rules.ts';
import { AI_X, planAiShot, tuningOf } from './ai.ts';
import type { HitLabel, HitTiming, MatchEvent, MatchState } from './matchTypes.ts';
import type { Player } from './scoring.ts';

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const cloneBall = (b: MatchState['ball']): MatchState['ball'] => ({ p: { ...b.p }, v: { ...b.v }, w: { ...b.w } });

export function emit(s: MatchState, e: MatchEvent): void {
  s.events.push(e);
  s.eventSeq++;
}

export const labelOf = (q: number): HitLabel => (q >= SHOT.perfectAt ? 'perfect' : q >= SHOT.goodAt ? 'good' : 'weak');

/**
 * F4: where the shot is aimed on the ground, from the aim cursor (striker space).
 * x = metres from the net toward the far court; z = metres to the striker's right.
 * The shot type keeps its character (a drop stays short, a lob deep): aimY moves around its natural depth.
 */
export function aimTarget(aimX: number, aimY: number, shot: SwingType = 'topspin'): { x: number; z: number } {
  const kind = SHOT_TABLE[shot];
  const natural = (kind.depthMin + kind.depthMax) / 2;
  const A = SHOT.aim;
  return {
    x: clamp(natural + clamp(aimY, -1, 1) * A.depthRange, A.depthMin, A.depthMax),
    z: clamp(aimX, -1, 1) * A.sideRange,
  };
}

/** F4: data of a human swing (keyboard hold-release; phone power/aim from F7). dev = signed timing error -1..1. */
export type HumanShot = {
  power: number; // 0..1
  aimX: number; // -1..1 left/right (+ = the striker's right); phone: gesture direction offset (SHOT.aim.dirAim)
  aimY: number; // -1..1 short/deep
  dev: number; // signed timing error: -1 earliest contact, 0 sweet, +1 latest
  /** F7: phone swing — contact timing aims the shot (early = left, late = right, sweet = centre). */
  timingAim?: boolean;
};

const DEFAULT_HUMAN: HumanShot = { power: SHOT.aim.basePower, aimX: 0, aimY: 0, dev: 0 };

/** Sideways pull of a timing miss: nothing when perfect, growing to the full SHOT.timing.sideShift at ±1. */
function sideFactor(t: number): number {
  const T = SHOT.timing;
  if (t <= T.perfectDev) return 0;
  if (t <= T.labelDev) return 0.35 * ((t - T.perfectDev) / (T.labelDev - T.perfectDev));
  return 0.35 + 0.65 * ((t - T.labelDev) / (1 - T.labelDev));
}

/** Launch the ball with the shot solver; retries slightly faster if the solver misses. vyMul scales the launch angle. */
function launch(s: MatchState, contact: Vec3, target: { x: number; z: number }, speed: number, spin: Vec3, high = false, vyMul = 1): boolean {
  let v = solveShot({ contact, target, speed, spin, surface: s.surface, high });
  for (let i = 0; !v && i < 3; i++) {
    speed *= 1.12;
    v = solveShot({ contact, target, speed, spin, surface: s.surface, high });
  }
  if (!v) return false;
  if (vyMul !== 1) v = { x: v.x, y: v.y * vyMul, z: v.z };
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

/**
 * A racket meets the ball and launches it with the shot solver.
 * AI (one-player): its plan with difficulty error. Humans (player 0, or player 1 in two-player mode) use F4:
 * the target comes from the aim (not chance), the error from difficulty, timing, power and discomfort, and a very
 * wrong timing also changes the launch angle (early → lower, net risk; late → higher, out risk).
 */
export function hitBall(s: MatchState, by: Player, q: Quality, shot: SwingType = 'topspin', human?: HumanShot): void {
  const b = s.ball;
  const dir = dirOf(by);
  const kind = SHOT_TABLE[shot];
  let depth: number;
  let z: number;
  let speedMul = 1;
  let vyMul = 1;
  let label: HitLabel;
  let timing: HitTiming | undefined;
  if (by === 1 && !s.twoPlayer) {
    const err = 1 - q.q;
    const cfg = tuningOf(s.difficulty);
    const base = planAiShot(cfg, s.rng, b.p.z, { humanAtNet: s.playerX > AI.net.humanNetX, playerZ: s.playerZ, shot });
    const tired = errorMul(s.stamina[1]); // F8: a tired AI misses more
    depth = clamp(base.x * dir + gaussian(s.rng) * SHOT.errorX * err * cfg.aimErrorScale * tired, 0.8, COURT.length / 2 + 3.2);
    z = clamp(base.z + gaussian(s.rng) * SHOT.errorZ * err * cfg.aimErrorScale * tired, -SHOT.aimMaxZ - 0.8, SHOT.aimMaxZ + 0.8);
    label = labelOf(q.q);
  } else {
    const hs = human ?? DEFAULT_HUMAN;
    const T = SHOT.timing;
    const dev = clamp(hs.dev, -1, 1);
    const t = Math.abs(dev); // tempismo: 0 perfect .. 1 worst
    const power = clamp(hs.power, 0, 1); // potenza
    // F7: phone swings aim with the timing (MD: early = cross-court/left, right time = centre, late = down-the-line/right,
    // from the striker's view); the calibrated gesture direction in aimX adds at most 30%. Keyboard keeps its cursor.
    const aimX = clamp(hs.aimX + (hs.timingAim ? dev * SHOT.aim.timingAim : 0), -1, 1);
    const tgt = aimTarget(aimX, hs.aimY, shot);
    // errore = base(difficoltà) × (1 + tempismo² × 3) × (1 + potenza² × 0.8) × stanchezza (F8) × scomodità
    const discomfort = 1 + SHOT.aim.discomfortHeight * (1 - q.qHeight) + SHOT.aim.discomfortLateral * (1 - q.qLateral);
    const sigma = SHOT.aim.baseError * SHOT.aim.difficulty[s.difficulty] * (1 + t * t * 3) * (1 + power * power * 0.8) * errorMul(s.stamina[by]) * discomfort;
    const shift = dev * T.sideShift * sideFactor(t);
    depth = clamp(tgt.x + gaussian(s.rng) * sigma, 0.8, COURT.length / 2 + 3.2);
    z = clamp(dir * (tgt.z + shift) + gaussian(s.rng) * sigma, -SHOT.aimMaxZ - 0.8, SHOT.aimMaxZ + 0.8);
    speedMul = 1 + SHOT.power.speedGain * (power - 0.5);
    if (t <= T.perfectDev) {
      label = 'perfect';
      speedMul *= 1 + T.perfectSpeed;
    } else if (t >= T.labelDev) {
      label = 'weak';
      timing = dev < 0 ? 'early' : 'late';
    } else {
      label = 'good';
    }
    if (t > T.badDev) {
      // Molto sbagliato: besides the lateral error, the launch angle changes (early → net, late → out).
      const sev = (t - T.badDev) / (1 - T.badDev);
      vyMul = dev < 0 ? 1 - T.lowerK * sev : 1 + T.raiseK * sev;
    }
  }
  const speed = (SHOT.speedEasy + (SHOT.speedSweet - SHOT.speedEasy) * q.q) * kind.speed * speedMul;
  // Ball toward +x: -z spin is topspin. Table values use the topspin convention, so negate z for that direction.
  const spin = { x: 0, y: range(s.rng, -SHOT.sidespin, SHOT.sidespin), z: -dir * kind.spin };
  const high = shot === 'lob';
  if (!launch(s, { x: b.p.x, y: b.p.y, z: b.p.z }, { x: depth * dir, z }, speed, spin, high, vyMul)) return; // solver failed: ball plays on
  s.bounces = 0;
  s.isServe = false;
  s.serveUnreturned = false;
  s.cord = false;
  s.lastHitBy = by;
  s.phase = 'rally';
  s.ballId++;
  s.lastSpeedKmh = Math.round(Math.hypot(s.ball.v.x, s.ball.v.z) * 3.6);
  emit(s, { type: 'hit', by, quality: q.q, label, speedKmh: s.lastSpeedKmh, serve: false, ...(timing ? { timing } : {}) });
  // F8: the hit costs stamina (long rallies, full-power shots, lunges). The AI has no power value: rally and lunges only.
  s.rallyHits++;
  s.stamina[by] = drainSwing(s.stamina[by], {
    power: by === 1 && !s.twoPlayer ? undefined : human?.power,
    qLateral: q.qLateral,
    rallyHit: s.rallyHits,
    surface: s.surface,
  });
}
