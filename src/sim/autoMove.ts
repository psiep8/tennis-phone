// Automatic human movement (Wii style): predict where the incoming ball will cross the hitting plane
// and move the player there, leaving the ball about 0.7 m to the side instead of on the body.
// Arrow keys, when pressed, always win (manual movement). Pure TS: no DOM, no three.js.
import { DT, type SurfaceName } from './ball.ts';
import { NET_SPEC, PLAYER } from '../config.ts';
import { predictArrival, type AiView } from './ai.ts';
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
};

export function newAutoMove(): AutoMoveState {
  return { planId: -1, reactT: 0, repredictT: 0, targetZ: 0, vz: 0, side: 1, hasTarget: false };
}

export function resetAutoMove(a: AutoMoveState): void {
  a.planId = -1;
  a.reactT = 0;
  a.repredictT = 0;
  a.targetZ = 0;
  a.vz = 0;
  a.side = 1;
  a.hasTarget = false;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * Advance the automatic player movement by one step and return the new player Z.
 * move !== 0 (arrow key) bypasses the autopilot and moves at PLAYER.speed.
 * side: which player is moving (0 = near side, 1 = far side in two-player mode).
 */
export function stepAutoMove(auto: AutoMoveState, playerZ: number, move: -1 | 0 | 1, v: AutoMoveView, dt = DT, side: Player = 0): number {
  const cfg = PLAYER.auto;
  if (move !== 0) {
    auto.vz = 0;
    return clamp(playerZ + move * PLAYER.speed * dt, -PLAYER.zLimit, PLAYER.zLimit);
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
        if (hp && hp.y >= PLAYER.minHeight && hp.y <= PLAYER.maxHeight && Math.abs(hp.z) <= PLAYER.zLimit + cfg.offset) {
          if (!auto.hasTarget) {
            auto.side = hp.z >= 0 ? 1 : -1; // latch the side per ball: a centre ball does not flip sides
            auto.hasTarget = true;
          }
          auto.targetZ = clamp(hp.z - auto.side * cfg.offset, -PLAYER.zLimit, PLAYER.zLimit);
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
  return clamp(playerZ + auto.vz * dt, -PLAYER.zLimit, PLAYER.zLimit);
}
