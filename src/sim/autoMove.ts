// Automatic human movement (Wii style): predict where the incoming ball will cross the hitting plane
// and move the player there, leaving the ball about 0.7 m to the side instead of on the body.
// In depth (stepAutoMoveAll): a short rally ball makes the player step in to meet it after the bounce;
// once the ball is hit (or out of reach) he walks back to the baseline spot.
// Arrow keys, when pressed, always win (manual movement). Pure TS: no DOM, no three.js.
import { DT, type SurfaceName } from './ball.ts';
import { AI, FOOTWORK, NET_SPEC, PLAYER, spaceOf, type PlayerSpace } from '../config.ts';
import { AI_X, predictArrival, predictLanding, type AiView } from './ai.ts';
import { farDistance, lateralAccel, planSlide, slipsOnCut } from './footwork.ts';
import type { Player } from './scoring.ts';

export type AutoMoveView = Pick<AiView, 'ball' | 'ballId' | 'incoming' | 'isServe' | 'server' | 'serveSide' | 'bounces'> & {
  surface: SurfaceName;
};

export type AutoMoveState = {
  planId: number; // ball flight it is reacting to (-1 = none)
  reactT: number; // reaction delay left before it starts moving (s)
  repredictT: number; // time until the next fresh prediction (s)
  targetZ: number; // where the player wants to stand (m)
  vz: number; // current lateral speed (m/s)
  side: 1 | -1; // +1: the ball stays on the +z side of the player; -1: on the -z side
  hasTarget: boolean; // side latched for this ball
  targetX: number; // depth where the player wants to stand: stance on a short ball, home otherwise (m)
  vx: number; // current depth speed (m/s)
  stanceX: number; // chosen intercept stance for the current ball, or the home depth (m)
  shortDecided: boolean; // this ball was already checked for being short
  // F9 legs and surfaces:
  farChase: boolean; // this ball makes the player run far to the side (difficult ball)
  slideT: number; // seconds left of the current slide (0 = not sliding)
  slideDur: number; // total duration of the current slide (s)
  slideV0: number; // lateral speed when the slide started (m/s, sign = slide direction)
  slideId: number; // incremented when a slide starts (the match drains stamina for it)
  slidFor: number; // ball flight for which the player already slid (one slide per ball)
  slipT: number; // seconds left off balance after a slip (grass)
  cuts: number; // hard direction changes counted for the grass slips (kept across points)
};

export function newAutoMove(): AutoMoveState {
  return {
    planId: -1, reactT: 0, repredictT: 0, targetZ: 0, vz: 0, side: 1, hasTarget: false, targetX: 0, vx: 0, stanceX: 0, shortDecided: false,
    farChase: false, slideT: 0, slideDur: 0, slideV0: 0, slideId: 0, slidFor: -1, slipT: 0, cuts: 0,
  };
}

export function resetAutoMove(a: AutoMoveState): void {
  a.planId = -1;
  a.reactT = 0;
  a.repredictT = 0;
  a.targetZ = 0;
  a.vz = 0;
  a.side = 1;
  a.hasTarget = false;
  a.targetX = 0;
  a.vx = 0;
  a.stanceX = 0;
  a.shortDecided = false;
  a.farChase = false;
  a.slideT = 0;
  a.slideDur = 0;
  a.slideV0 = 0;
  a.slidFor = -1;
  a.slipT = 0;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * Advance the automatic player movement by one step and return the new player Z.
 * move !== 0 (arrow key) bypasses the autopilot and moves at PLAYER.speed.
 * side: which player is moving (0 = near side, 1 = far side in two-player mode).
 * This is the lateral-only version (no depth change); the match uses stepAutoMoveAll.
 */
export function stepAutoMove(auto: AutoMoveState, playerZ: number, move: -1 | 0 | 1, v: AutoMoveView, dt = DT, side: Player = 0): number {
  const cfg = PLAYER.auto;
  const zLim = spaceOf(v.surface).zLimit; // A6: per-venue sideways limit
  if (move !== 0) {
    auto.vz = 0;
    return clamp(playerZ + move * PLAYER.speed * dt, -zLim, zLim);
  }

  if (!v.incoming) {
    auto.planId = -1;
  } else if (auto.planId !== v.ballId) {
    // New ball toward the player: reaction delay first, then a fresh prediction.
    auto.planId = v.ballId;
    auto.reactT = cfg.reaction;
    auto.repredictT = 0;
    auto.hasTarget = false;
    auto.targetZ = playerZ;
  }

  const active = v.incoming && auto.planId === v.ballId;
  let wantZ = 0; // no ball coming (or right after the shot): go back to the middle
  if (active) {
    if (auto.reactT > 0) {
      auto.reactT -= dt;
      wantZ = playerZ; // hold position while reacting
    } else {
      auto.repredictT -= dt;
      if (auto.repredictT <= 0) {
        auto.repredictT = 0.2; // refresh while the ball flies (the bounce changes the path)
        const hp = predictArrival(v.ball, v, NET_SPEC, 5, v.surface, side);
        if (hp && hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight && Math.abs(hp.z) <= zLim + cfg.offset) {
          if (!auto.hasTarget) {
            auto.side = hp.z >= 0 ? 1 : -1; // latch the side per ball: a centre ball does not flip sides
            auto.hasTarget = true;
          }
          auto.targetZ = clamp(hp.z - auto.side * cfg.offset, -zLim, zLim);
        } else {
          auto.hasTarget = false;
          auto.targetZ = 0; // out or unplayable: let it go and wait in the middle
        }
      }
      wantZ = auto.targetZ;
    }
  } else {
    auto.targetZ = 0;
  }

  // Proportional speed toward wantZ with limited speed and acceleration (same feel as the AI).
  const gap = wantZ - playerZ;
  const targetV = clamp(gap * 5, -cfg.speed, cfg.speed);
  auto.vz = clamp(auto.vz + clamp(targetV - auto.vz, -cfg.accel * dt, cfg.accel * dt), -cfg.speed, cfg.speed);
  if (Math.abs(gap) < 0.03 && Math.abs(auto.vz) < cfg.accel * dt * 2) {
    auto.vz = 0;
    return wantZ;
  }
  return clamp(playerZ + auto.vz * dt, -zLim, zLim);
}

const homeXOf = (side: Player): number => (side === 0 ? PLAYER.x : AI_X);
/** Racket contact point ahead of the player along x (toward the net). */
const planeOffsetOf = (side: Player): number => (side === 0 ? PLAYER.contactX : -PLAYER.contactX);

/**
 * Pick the depth stance for the incoming ball (A6):
 * - short rally ball: the most forward point behind the bounce the player can reach in time (steps in);
 * - anything else (deep drive, skidding slice, kick serve): stay on the baseline when the ball arrives in the
 *   racket zone there, otherwise back up step by step inside the run-off (xMin per venue) until it does.
 */
function planStance(auto: AutoMoveState, playerX: number, v: AutoMoveView, side: Player, homeX: number, planeOff: number, space: PlayerSpace): void {
  const cfg = PLAYER.auto;
  auto.stanceX = homeX;
  const landing = predictLanding(v.ball, v, NET_SPEC, 5, v.surface, side);
  if (!landing) return; // out or into the net: let it go
  if (side === 0 ? landing.x >= 0 : landing.x <= 0) return; // bounces on the other side
  const sgn = side === 0 ? -1 : 1; // the incoming ball travels along this x sign after the bounce
  const accelT = cfg.speed / (2 * cfg.accel); // extra time to accelerate from rest (s)
  const fwd = side === 0 ? PLAYER.xMax : AI.net.minX;
  const back = side === 0 ? space.xMin : -space.xMin; // far human may retreat as far as the near one
  // Where the ball crosses the racket plane when the player stands at `stance`, and whether he can get there in time.
  const arrivalAt = (stance: number): { y: number } | null => {
    const hp = predictArrival(v.ball, v, NET_SPEC, 3, v.surface, side, stance + planeOff, false);
    if (!hp) return null;
    if (hp.y < PLAYER.minHeight || hp.y > PLAYER.maxHeight) return null;
    if (Math.abs(hp.z) > space.zLimit + cfg.offset) return null;
    const dist = Math.abs(stance - playerX);
    const fromRest = dist > 0.3 && Math.abs(auto.vx) < 0.5;
    return dist / cfg.speed + (fromRest ? accelT : 0) <= hp.t + 0.05 ? hp : null;
  };
  const comfy = (y: number): boolean => y >= cfg.comfortMin && y <= cfg.comfortMax;
  const short = side === 0 ? -landing.x < cfg.shortX : landing.x < cfg.shortX;
  if (short && !v.isServe) {
    for (let m = cfg.shortMarginMin; m <= cfg.shortMarginMax + 1e-9; m += cfg.shortMarginStep) {
      const raw = landing.x + sgn * m - planeOff; // stance so the racket meets the ball m metres after the bounce
      const stance = side === 0 ? clamp(raw, homeX, fwd) : clamp(raw, fwd, homeX);
      if (arrivalAt(stance)) {
        auto.stanceX = stance;
        return;
      }
    }
    return;
  }
  const home = arrivalAt(homeX);
  if (home && comfy(home.y)) return; // comfortable on the baseline: stay home in depth
  // Deep, skidding or kick ball: back up in small steps inside the run-off. Take the first comfortable stance,
  // or the first playable one when the ball never gets comfortable (the baseline would not be playable at all).
  let fallback = 0;
  for (let d = cfg.stanceStep; d <= Math.abs(back - homeX) + 1e-9; d += cfg.stanceStep) {
    const stance = clamp(homeX + sgn * d, Math.min(back, homeX), Math.max(back, homeX));
    const hp = arrivalAt(stance);
    if (!hp) continue;
    if (comfy(hp.y)) {
      auto.stanceX = stance;
      return;
    }
    if (!home && !fallback) fallback = stance;
  }
  if (!home && fallback) auto.stanceX = fallback;
}

/**
 * Full automatic movement (lateral + depth) for the phone player. Returns the new player position.
 * move / moveX !== 0 (arrow keys) override that axis; slow (< 1) scales the speed (e.g. while charging a shot);
 * vig (< 1, F8 stamina) scales speed and acceleration (tired legs: slower, slower start).
 */
export function stepAutoMoveAll(
  auto: AutoMoveState,
  playerX: number,
  playerZ: number,
  move: -1 | 0 | 1,
  moveX: -1 | 0 | 1,
  v: AutoMoveView,
  dt = DT,
  side: Player = 0,
  slow = 1,
  vig = 1,
): { x: number; z: number } {
  const cfg = PLAYER.auto;
  const space = spaceOf(v.surface); // A6: per-venue limits (xMin, zLimit)
  const zLim = space.zLimit;
  const homeX = homeXOf(side);
  const planeOff = planeOffsetOf(side);

  if (!v.incoming) {
    auto.planId = -1;
  } else if (auto.planId !== v.ballId) {
    auto.planId = v.ballId;
    auto.reactT = cfg.reaction;
    auto.repredictT = 0;
    auto.hasTarget = false;
    auto.targetZ = playerZ;
    auto.stanceX = homeX;
    auto.shortDecided = false;
    auto.targetX = playerX; // split-step: hold the depth while reacting
    auto.farChase = false; // F9: a new ball decides again whether it is far
    auto.slideT = 0;
    auto.slideV0 = 0;
    auto.slipT = 0;
  }

  const active = v.incoming && auto.planId === v.ballId;
  let wantZ = 0;
  let wantX = homeX;
  if (active) {
    if (auto.reactT > 0) {
      auto.reactT -= dt;
      wantZ = playerZ;
      wantX = playerX;
    } else {
      auto.repredictT -= dt;
      if (auto.repredictT <= 0) {
        auto.repredictT = 0.2;
        if (!auto.shortDecided) {
          auto.shortDecided = true;
          planStance(auto, playerX, v, side, homeX, planeOff, space);
        }
        const plane = auto.stanceX + planeOff;
        let hp = predictArrival(v.ball, v, NET_SPEC, 5, v.surface, side, plane, false);
        const past = side === 0 ? v.ball.p.x < plane : v.ball.p.x > plane; // already bounced behind the racket plane
        if (v.bounces >= 1 && past) hp = null;
        if (hp && hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight && Math.abs(hp.z) <= zLim + cfg.offset) {
          if (!auto.hasTarget) {
            auto.side = hp.z >= 0 ? 1 : -1;
            auto.hasTarget = true;
          }
          auto.targetZ = clamp(hp.z - auto.side * cfg.offset, -zLim, zLim);
          auto.targetX = auto.stanceX;
          // F9: far ball = the ball line is far to the side of where the player stands (hard needs a real stretch).
          if (Math.abs(hp.z - playerZ) > farDistance(v.surface)) auto.farChase = true;
        } else {
          auto.hasTarget = false;
          auto.targetZ = 0; // out or unplayable: let it go and go back home
          auto.targetX = homeX;
          auto.stanceX = homeX;
          auto.farChase = false;
        }
      }
      wantZ = auto.targetZ;
      wantX = auto.targetX;
    }
  } else {
    auto.targetZ = 0;
    auto.targetX = homeX;
  }

  const maxV = cfg.speed * slow * vig;
  const baseAcc = cfg.accel * vig;
  // Lateral: manual keys win; otherwise proportional speed toward wantZ, with F9 slides, surface grip and slips.
  let nextZ: number;
  if (move !== 0) {
    auto.vz = 0;
    auto.slideT = 0;
    auto.slideV0 = 0;
    auto.slipT = 0;
    nextZ = clamp(playerZ + move * PLAYER.speed * slow * vig * dt, -zLim, zLim);
  } else {
    const gap = wantZ - playerZ;
    // F9 slide: toward a far ball, faster than 4 m/s, once per ball; the slide coasts to a stop over its glide.
    if (auto.slideT <= 0 && active && auto.slidFor !== v.ballId) {
      const plan = planSlide(v.surface, gap, auto.vz, auto.farChase);
      if (plan) {
        auto.slidFor = v.ballId;
        auto.slideId++;
        auto.slideT = plan.dur;
        auto.slideDur = plan.dur;
        auto.slideV0 = auto.vz;
        auto.slipT = 0;
      }
    }
    if (auto.slideT > 0) {
      const v = auto.slideDur > 0 ? auto.slideV0 * (auto.slideT / auto.slideDur) : 0;
      auto.vz = v;
      nextZ = clamp(playerZ + v * dt, -zLim, zLim);
      auto.slideT = Math.max(0, auto.slideT - dt);
      if (auto.slideT === 0) {
        auto.vz = 0;
        auto.slideV0 = 0;
      }
    } else {
      const targetV = clamp(gap * 5, -maxV, maxV);
      // Only hard cuts count (speed above slipSpeed): every slipEvery-th one makes the player lose footing.
      if (auto.slipT <= 0 && v.surface === 'grass' && targetV * auto.vz < 0 && Math.abs(auto.vz) > FOOTWORK.slipSpeed) {
        auto.cuts++;
        if (slipsOnCut('grass', auto.cuts, Math.abs(auto.vz))) auto.slipT = FOOTWORK.slipTime;
      }
      let acc = lateralAccel(v.surface, baseAcc, auto.vz, targetV);
      if (auto.slipT > 0) {
        auto.slipT = Math.max(0, auto.slipT - dt);
        acc *= FOOTWORK.slipGrip; // off balance: almost no grip
      }
      auto.vz = clamp(auto.vz + clamp(targetV - auto.vz, -acc * dt, acc * dt), -maxV, maxV);
      if (Math.abs(gap) < 0.03 && Math.abs(auto.vz) < acc * dt * 2) {
        auto.vz = 0;
        nextZ = wantZ;
      } else {
        nextZ = clamp(playerZ + auto.vz * dt, -zLim, zLim);
      }
    }
  }
  // Depth: manual keys win; otherwise proportional speed toward wantX (stance or home).
  const lo = side === 0 ? space.xMin : AI.net.minX;
  const hi = side === 0 ? PLAYER.xMax : -space.xMin; // A6: the far human may also retreat into the run-off
  let nextX: number;
  if (moveX !== 0) {
    auto.vx = 0;
    nextX = clamp(playerX + moveX * PLAYER.speed * slow * vig * dt, lo, hi);
  } else {
    if (!active) {
      // No ball to play (after the shot, or a new point): walk straight home at PLAYER.speed, like before.
      auto.vx = 0;
      const stepX = PLAYER.speed * slow * vig * dt;
      nextX = Math.abs(homeX - playerX) <= stepX ? homeX : playerX + Math.sign(homeX - playerX) * stepX;
    } else {
      const gapX = wantX - playerX;
      const targetVX = clamp(gapX * 5, -maxV, maxV);
      const accX = lateralAccel(v.surface, baseAcc, auto.vx, targetVX); // F9: same surface grip in depth
      auto.vx = clamp(auto.vx + clamp(targetVX - auto.vx, -accX * dt, accX * dt), -maxV, maxV);
      if (Math.abs(gapX) < 0.03 && Math.abs(auto.vx) < accX * dt * 2) {
        auto.vx = 0;
        nextX = wantX;
      } else {
        nextX = clamp(playerX + auto.vx * dt, lo, hi);
      }
    }
  }
  return { x: nextX, z: nextZ };
}
