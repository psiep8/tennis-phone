// Opponent AI: predicts with the real ball sim, moves with limited speed and acceleration,
// reacts after a delay and aims with difficulty-dependent error. Pure TS, seeded RNG.
import { DT, SURFACES, stepWithNet, type Ball, type NetSpec, type SurfaceName } from './ball.ts';
import { AI, NET_SPEC, PLAYER, spaceOf } from '../config.ts';
import { gaussian, next, range, type Rng } from './rng.ts';
import { isInOpponentCourt, isServeBoxIn } from './rules.ts';
import type { Player } from './scoring.ts';
import type { SwingType } from '../net/protocol.ts';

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

/** Net tactics: baseline rally, running in on a short ball, at the net, backpedalling (lob over the head). */
export type AiTactic = 'baseline' | 'approach' | 'net' | 'retreat';

export type AiState = {
  z: number;
  vz: number;
  x: number; // depth: AI_X at the baseline, AI.net.standX at the net
  vx: number;
  targetX: number; // stance depth target while approaching or at the net (interception point)
  tactic: AiTactic;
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
  return {
    z, vz: 0, x: AI_X, vx: 0, targetX: AI_X, tactic: 'baseline', homeZ: z, planId: -1, reactT: 0, repredictT: 0,
    targetZ: z, wantHit: false, interceptT: 9, noise: 0, swingT: -1, serveT: 0,
  };
}

export function resetAi(ai: AiState, z: number): void {
  ai.z = z;
  ai.vz = 0;
  ai.x = AI_X;
  ai.vx = 0;
  ai.targetX = AI_X;
  ai.tactic = 'baseline';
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

type FlightView = Pick<AiView, 'isServe' | 'server' | 'serveSide' | 'bounces'>;

/**
 * Predict with the real ball sim where the ball reaches the receiving player's hitting plane.
 * Returns null when the ball will be out, hit the net, bounce twice or never arrive.
 * side: receiving player, 1 = AI (default), 0 = human player.
 * planeX: hitting plane to check (default: the player's own baseline plane).
 * volley: also accept a rally ball met in the air before its first bounce (net play); a serve is never volleyed.
 */
export function predictArrival(
  ball: Ball,
  v: FlightView,
  net: NetSpec = NET_SPEC,
  maxT = 5,
  surface: SurfaceName = 'hard',
  side: Player = 1,
  planeX?: number,
  volley = false,
): { t: number; y: number; z: number } | null {
  const b: Ball = { p: { ...ball.p }, v: { ...ball.v }, w: { ...ball.w } };
  const s = SURFACES[surface];
  let bounces = v.bounces;
  const steps = Math.round(maxT / DT);
  const plane = planeX ?? (side === 1 ? AI_CONTACT_X : PLAYER.x + PLAYER.contactX);
  const farX = side === 1 ? 22 : -22; // A6: planes as deep as the run-off (player xMin -19 / -18)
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
    const crossed = side === 1 ? b.p.x >= plane : b.p.x <= plane;
    if (crossed && bounces >= 1) return { t: i * DT, y: b.p.y, z: b.p.z };
    // Volley: a rally ball met in the air before its first bounce. A serve must bounce first.
    if (volley && crossed && bounces === 0 && !v.isServe) return { t: i * DT, y: b.p.y, z: b.p.z };
    if ((side === 1 ? b.p.x > farX : b.p.x < farX) || Math.abs(b.p.z) > 16) return null;
  }
  return null;
}

/** Predict where the next bounce will be, using the real ball sim. Null if it is out, hits the net or never bounces (first flight only). */
export function predictLanding(
  ball: Ball,
  v: FlightView,
  net: NetSpec = NET_SPEC,
  maxT = 5,
  surface: SurfaceName = 'hard',
  side: Player = 1,
): { t: number; x: number; z: number } | null {
  const b: Ball = { p: { ...ball.p }, v: { ...ball.v }, w: { ...ball.w } };
  const s = SURFACES[surface];
  const steps = Math.round(maxT / DT);
  const hitter: Player = side === 1 ? 0 : 1;
  for (let i = 1; i <= steps; i++) {
    const r = stepWithNet(b, s, net);
    if (r.net === 'net') return null;
    if (r.bounced) {
      if (v.bounces > 0) return null; // already bounced: the next bounce is the second one
      const legal = v.isServe ? isServeBoxIn(v.server, v.serveSide, b.p.x, b.p.z) : isInOpponentCourt(hitter, b.p.x, b.p.z);
      return legal ? { t: i * DT, x: b.p.x, z: b.p.z } : null;
    }
    if ((side === 1 ? b.p.x > 14 : b.p.x < -14) || Math.abs(b.p.z) > 16) return null;
  }
  return null;
}

/**
 * While approaching or at the net, pick the most forward stance (closest to the net) from which the AI can meet the
 * ball in time: a volley in the air or a groundstroke after the bounce. Null when no stance works (e.g. a lob).
 */
function planNetStance(ai: AiState, v: AiView, cfg: AiTuning, surface: SurfaceName): { x: number; hp: { t: number; y: number; z: number } } | null {
  const N = AI.net;
  const zLim = spaceOf(surface).zLimit; // A6: per-venue sideways limit
  const accelT = cfg.speed / (2 * cfg.accel); // extra time to accelerate from rest to top speed (s)
  for (let sx = N.standX; sx <= AI_X + 1e-6; sx += 0.35) {
    const hp = predictArrival(v.ball, v, NET_SPEC, 2.5, surface, 1, sx - PLAYER.contactX, true);
    if (!hp) continue;
    if (hp.y < PLAYER.minHeight || hp.y > PLAYER.maxHeight) continue;
    if (Math.abs(hp.z) > zLim + 0.3) continue;
    if (Math.abs(hp.z - ai.z) > cfg.speed * hp.t + PLAYER.reachZ) continue; // too wide to get there
    const dist = Math.abs(sx - ai.x);
    // From rest it also needs time to accelerate; while already running toward the ball it does not.
    const fromRest = dist > 0.3 && Math.abs(ai.vx) < 0.5;
    if (dist / cfg.speed + (fromRest ? accelT : 0) > hp.t + 0.05) continue; // cannot get there before the ball
    return { x: sx, hp };
  }
  return null;
}

/** Advance the AI by one step: move toward the predicted spot and start a swing at the right time. */
/** F8: speedMul < 1 (tired AI) scales speed and acceleration; reaction and timing stay the same. */
export function stepAi(ai: AiState, v: AiView, cfg: AiTuning, rng: Rng, dt = DT, surface: SurfaceName = 'hard', speedMul = 1): boolean {
  const sp = speedMul === 1 ? cfg : { ...cfg, speed: cfg.speed * speedMul, accel: cfg.accel * speedMul };
  const zLim = spaceOf(surface).zLimit; // A6: the AI chases the ball as wide as the run-off allows (7.5 m)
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
        // First flight only: where the ball would bounce. A short ball invites the AI to attack the net.
        const landing = v.bounces === 0 ? predictLanding(v.ball, v, NET_SPEC, 5, surface) : null;
        if (ai.tactic === 'baseline') {
          const shortBall = landing !== null ? landing.x < AI.net.shortBounceX : v.bounces >= 1 && v.ball.p.x > 0.8 && v.ball.p.x < AI.net.shortBounceX;
          if (shortBall) ai.tactic = 'approach';
        }
        const netTactic = ai.tactic === 'approach' || ai.tactic === 'net';
        let hp: { t: number; y: number; z: number } | null = null;
        if (netTactic) {
          // Move in only as far as the ball allows: meet it at the most forward stance reachable in time.
          const plan = planNetStance(ai, v, sp, surface);
          if (plan) hp = plan.hp;
          ai.targetX = plan ? plan.x : ai.x;
          // No stance works and the ball is going over the AI (lob) or has bounced behind it: run back.
          if (!plan && ((landing !== null && landing.x > ai.x + 1.0) || (v.bounces >= 1 && v.ball.p.x > ai.x + 0.3))) {
            ai.tactic = 'retreat';
          }
        } else if (ai.tactic === 'baseline') {
          hp = predictArrival(v.ball, v, NET_SPEC, 5, surface, 1, AI_CONTACT_X, false);
        }
        const playable = hp !== null && hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight && Math.abs(hp.z) <= zLim + 0.3;
        if (playable && hp) {
          const canReach = Math.abs(hp.z - ai.z) <= sp.speed * hp.t + PLAYER.reachZ;
          ai.wantHit = canReach;
          ai.targetZ = canReach ? clamp(hp.z, -zLim, zLim) : 0;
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

  // Move toward the target with limited speed and acceleration: sideways, then in depth.
  const wantZ = active && ai.reactT <= 0 ? ai.targetZ : active ? ai.z : ai.homeZ;
  const gap = wantZ - ai.z;
  const targetV = clamp(gap * 5, -sp.speed, sp.speed);
  ai.vz = clamp(ai.vz + clamp(targetV - ai.vz, -sp.accel * dt, sp.accel * dt), -sp.speed, sp.speed);
  if (Math.abs(gap) < 0.03 && Math.abs(ai.vz) < sp.accel * dt * 2) {
    ai.z = wantZ;
    ai.vz = 0;
  } else {
    ai.z = clamp(ai.z + ai.vz * dt, -zLim, zLim);
  }
  // Depth: baseline at AI_X, to the planned stance while the ball is coming, to the net once it is hit, back on a lob.
  let wantX = AI_X;
  if (ai.tactic === 'approach' || ai.tactic === 'net') {
    if (!active) wantX = AI.net.standX;
    else if (ai.reactT <= 0) wantX = ai.targetX;
    else wantX = ai.x; // split-step while reacting
  }
  const gapX = wantX - ai.x;
  const targetVX = clamp(gapX * 5, -sp.speed, sp.speed);
  ai.vx = clamp(ai.vx + clamp(targetVX - ai.vx, -sp.accel * dt, sp.accel * dt), -sp.speed, sp.speed);
  if (Math.abs(gapX) < 0.03 && Math.abs(ai.vx) < sp.accel * dt * 2) {
    ai.x = wantX;
    ai.vx = 0;
  } else {
    ai.x = clamp(ai.x + ai.vx * dt, AI.net.minX, AI_X);
  }
  if (ai.tactic === 'approach' && ai.x <= AI.net.standX + 0.05) ai.tactic = 'net';
  if (ai.tactic === 'retreat' && Math.abs(ai.x - AI_X) < 0.03) ai.tactic = 'baseline';
  return swing;
}

export type AiShotContext = {
  humanAtNet?: boolean; // the human is near the net: pass him or lob over him
  playerZ?: number; // human lateral position (m)
  shot?: SwingType; // shot type chosen for this swing ('lob' = lob)
};

/** Pick the AI shot type for a new swing: a lob or a passing shot when the human attacks the net. No extra RNG draws otherwise. */
export function chooseAiShot(rng: Rng, humanAtNet: boolean): SwingType {
  if (!humanAtNet) return 'topspin';
  return next(rng) < AI.net.lobChance ? 'lob' : 'topspin';
}

/** Choose where the AI will aim its next shot (landing spot on the player's side, x negative). */
export function planAiShot(cfg: AiTuning, rng: Rng, hitZ: number, ctx?: AiShotContext): { x: number; z: number } {
  const P = AI.plan;
  const side = hitZ >= 0 ? 1 : -1;
  if (ctx?.humanAtNet) {
    // The human is at the net: pass him on the open side, or throw a lob over his head.
    const N = AI.net;
    const pz = ctx.playerZ ?? 0;
    const away = Math.abs(pz) > 0.6 ? (pz > 0 ? -1 : 1) : -side; // cross-court when the human is in the middle
    if (ctx.shot === 'lob') {
      return { x: -range(rng, N.lobDepthMin, N.lobDepthMax), z: clamp(away * range(rng, N.lobZMin, N.lobZMax), -5.2, 5.2) };
    }
    return { x: -range(rng, N.passDepthMin, N.passDepthMax), z: clamp(away * range(rng, N.passZMin, N.passZMax), -5.2, 5.2) };
  }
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
