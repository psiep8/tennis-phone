// Opponent AI: predicts with the real ball sim, moves with limited speed and acceleration,
// reacts after a delay and aims with difficulty-dependent error. Pure TS, seeded RNG.
import { DT, SURFACES, stepWithNet, type Ball, type NetSpec, type SurfaceName } from './ball.ts';
import { AI, NET_SPEC, PLAYER } from '../config.ts';
import { gaussian, next, range, type Rng } from './rng.ts';
import { isInOpponentCourt, isServeBoxIn } from './rules.ts';
import type { Player } from './scoring.ts';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type AiTuning = {
  speed: number; // m/s across the court
  accel: number; // m/s^2
  reactionMs: number; // delay before it reacts to a new ball
  timingSigma: number; // swing timing error (s)
  aimErrorScale: number; // multiplies the aim error from shot quality
  risk: number; // chance of going for the lines
  serveSkill: number; // mean serve timing quality
  serveDelay: number; // seconds before it serves
};

export const AI_X = 12.35; // far baseline, mirror of PLAYER.x
export const AI_CONTACT_X = AI_X - PLAYER.contactX; // racket reaches in front, toward the net

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function isDifficulty(d: string): d is Difficulty {
  return d === 'easy' || d === 'normal' || d === 'hard';
}

export function tuningOf(d: Difficulty): AiTuning {
  return AI.presets[d];
}

export type AiState = {
  z: number;
  vz: number;
  homeZ: number; // where it waits when no ball is coming
  planId: number; // ball flight it is reacting to (-1 = none)
  reactT: number; // reaction delay left before it starts moving
  repredictT: number; // time until the next fresh prediction
  targetZ: number;
  wantHit: boolean;
  interceptT: number; // predicted seconds until the ball reaches its racket
  noise: number; // timing error for this swing (s)
  swingT: number; // -1 idle, else seconds since the AI swing started
  serveT: number; // seconds since the AI became server
};

export function newAi(z = 0): AiState {
  return { z, vz: 0, homeZ: z, planId: -1, reactT: 0, repredictT: 0, targetZ: z, wantHit: false, interceptT: 9, noise: 0, swingT: -1, serveT: 0 };
}

export function resetAi(ai: AiState, z: number): void {
  ai.z = z;
  ai.vz = 0;
  ai.homeZ = z;
  ai.planId = -1;
  ai.reactT = 0;
  ai.repredictT = 0;
  ai.targetZ = z;
  ai.wantHit = false;
  ai.interceptT = 9;
  ai.noise = 0;
  ai.swingT = -1;
  ai.serveT = 0;
}

export type AiView = {
  ball: Ball;
  ballId: number; // increments on every serve or hit
  incoming: boolean; // the ball is flying toward the AI
  isServe: boolean; // still a serve: its first bounce must be in the service box
  server: Player;
  serveSide: 0 | 1;
  bounces: number; // bounces since the last hit (or serve)
};

/**
 * Predict with the real ball sim where the ball reaches the receiving player's hitting plane.
 * Returns null when the ball will be out, hit the net, bounce twice or never arrive.
 * side: receiving player, 1 = AI (default), 0 = human player.
 */
export function predictArrival(
  ball: Ball,
  v: Pick<AiView, 'isServe' | 'server' | 'serveSide' | 'bounces'>,
  net: NetSpec = NET_SPEC,
  maxT = 5,
  surface: SurfaceName = 'hard',
  side: Player = 1,
): { t: number; y: number; z: number } | null {
  const b: Ball = { p: { ...ball.p }, v: { ...ball.v }, w: { ...ball.w } };
  const s = SURFACES[surface];
  let bounces = v.bounces;
  const steps = Math.round(maxT / DT);
  const planeX = side === 1 ? AI_CONTACT_X : PLAYER.x + PLAYER.contactX;
  const farX = side === 1 ? AI_X + 2 : PLAYER.x - 2;
  const hitter: Player = side === 1 ? 0 : 1;
  for (let i = 1; i <= steps; i++) {
    const r = stepWithNet(b, s, net);
    if (r.net === 'net') return null;
    if (r.bounced) {
      if (bounces > 0) return null; // second bounce: the ball is dead
      bounces = 1;
      const legal = v.isServe ? isServeBoxIn(v.server, v.serveSide, b.p.x, b.p.z) : isInOpponentCourt(hitter, b.p.x, b.p.z);
      if (!legal) return null; // it will be called out: let it go
    }
    if (bounces >= 1 && (side === 1 ? b.p.x >= planeX : b.p.x <= planeX)) return { t: i * DT, y: b.p.y, z: b.p.z };
    if ((side === 1 ? b.p.x > farX : b.p.x < farX) || Math.abs(b.p.z) > 16) return null;
  }
  return null;
}

/** Advance the AI by one step: move toward the predicted spot and start a swing at the right time. */
export function stepAi(ai: AiState, v: AiView, cfg: AiTuning, rng: Rng, dt = DT, surface: SurfaceName = 'hard'): boolean {
  if (ai.swingT >= 0) {
    ai.swingT += dt;
    if (ai.swingT > PLAYER.swing.duration) ai.swingT = -1;
  }
  let swing = false;

  if (!v.incoming) {
    ai.planId = -1;
  } else if (ai.planId !== v.ballId) {
    // New ball toward the AI: reaction delay before it starts, timing error drawn once.
    ai.planId = v.ballId;
    ai.reactT = cfg.reactionMs / 1000 + range(rng, 0, 0.06);
    ai.repredictT = 0;
    ai.wantHit = false;
    ai.targetZ = ai.z;
    ai.interceptT = 9;
    ai.noise = gaussian(rng) * cfg.timingSigma;
  }

  const active = v.incoming && ai.planId === v.ballId;
  if (active) {
    if (ai.reactT > 0) {
      ai.reactT -= dt;
    } else {
      ai.repredictT -= dt;
      if (ai.repredictT <= 0) {
        ai.repredictT = 0.2; // refresh while the ball flies (the bounce changes the path)
        const hp = predictArrival(v.ball, v, NET_SPEC, 5, surface);
        if (hp && hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight && Math.abs(hp.z) <= PLAYER.zLimit + 0.3) {
          const canReach = Math.abs(hp.z - ai.z) <= cfg.speed * hp.t + PLAYER.reachZ;
          ai.wantHit = canReach;
          ai.targetZ = canReach ? clamp(hp.z, -PLAYER.zLimit, PLAYER.zLimit) : 0;
          ai.interceptT = hp.t;
        } else {
          ai.wantHit = false;
          ai.targetZ = 0;
          ai.interceptT = 9;
        }
      }
      ai.interceptT -= dt;
      // Start the swing so the contact-sweet moment lands on the predicted arrival (plus timing error).
      if (ai.wantHit && ai.swingT < 0 && ai.interceptT <= PLAYER.swing.contactSweet + ai.noise) {
        swing = true;
        ai.swingT = 0;
      }
    }
  }

  // Move toward the target with limited speed and acceleration.
  const wantZ = active && ai.reactT <= 0 ? ai.targetZ : active ? ai.z : ai.homeZ;
  const gap = wantZ - ai.z;
  const targetV = clamp(gap * 5, -cfg.speed, cfg.speed);
  ai.vz = clamp(ai.vz + clamp(targetV - ai.vz, -cfg.accel * dt, cfg.accel * dt), -cfg.speed, cfg.speed);
  if (Math.abs(gap) < 0.03 && Math.abs(ai.vz) < cfg.accel * dt * 2) {
    ai.z = wantZ;
    ai.vz = 0;
  } else {
    ai.z = clamp(ai.z + ai.vz * dt, -PLAYER.zLimit, PLAYER.zLimit);
  }
  return swing;
}

/** Choose where the AI will aim its next shot (landing spot on the player's side, x negative). */
export function planAiShot(cfg: AiTuning, rng: Rng, hitZ: number): { x: number; z: number } {
  const P = AI.plan;
  const side = hitZ >= 0 ? 1 : -1;
  let depth: number;
  let z: number;
  if (next(rng) < cfg.risk) {
    // Go for the lines: close to the sideline and the baseline (error can take it out).
    depth = range(rng, P.riskDepth - P.zSpread, P.riskDepth + 0.3 * P.zSpread);
    z = (next(rng) < 0.5 ? -1 : 1) * range(rng, P.riskZ - 0.6 * P.zSpread, P.riskZ + 0.2 * P.zSpread);
  } else {
    const d = next(rng);
    if (d < 0.15) depth = range(rng, P.depthShort - P.zSpread, P.depthShort + P.zSpread);
    else if (d < 0.55) depth = range(rng, P.depthMid - P.depthSpread, P.depthMid + P.depthSpread);
    else depth = range(rng, P.depthDeep - P.zSpread, P.depthDeep + 0.5 * P.zSpread);
    const lat = next(rng);
    if (lat < 0.45) z = -side * range(rng, P.crossZ - P.zSpread, P.crossZ + P.zSpread); // cross-court
    else if (lat < 0.8) z = side * range(rng, P.lineZ - P.zSpread, P.lineZ + P.zSpread); // down the line
    else z = range(rng, -P.middleZ, P.middleZ);
  }
  return { x: -depth, z: clamp(z, -5.2, 5.2) };
}
