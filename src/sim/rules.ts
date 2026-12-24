// Shared tennis rules helpers: serve geometry, service box and court bounds, hit quality.
// Pure TS, no DOM. Both players use the same functions.
import { BALL_RADIUS } from './ball.ts';
import { COURT, PLAYER, SERVE, SHOT } from '../config.ts';
import type { Player } from './scoring.ts';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export const halfLength = COURT.length / 2;
export const singlesHalf = COURT.singlesWidth / 2;

/** Direction the ball travels in x when `p` hits it: player 0 (human) hits +x, player 1 (AI) hits -x. */
export const dirOf = (p: Player): 1 | -1 => (p === 0 ? 1 : -1);

export const other = (p: Player): Player => (p === 0 ? 1 : 0);

export type ServeGeometry = {
  serverZ: number;
  receiverZ: number;
  boxZSign: 1 | -1; // the serve must bounce on this z half of the receiver's side
};

/** Where server and receiver stand, and on which z half the diagonal serve must bounce. */
export function serveGeometry(server: Player, side: 0 | 1): ServeGeometry {
  const sign = dirOf(server); // +1 for player 0 (right side is +z), -1 for player 1 (right side is -z)
  const courtSign = side === 0 ? 1 : -1; // deuce = right half, ad = left half
  const serverZ = sign * courtSign * SERVE.z;
  const receiverZ = -sign * courtSign * SERVE.receiveZ;
  const boxZSign = (-sign * courtSign) as 1 | -1; // diagonal: opposite half on the receiver's side
  return { serverZ, receiverZ, boxZSign };
}

/** Is a bounce at (x, z) inside the diagonal service box? Lines are in (contact patch touches the line). */
export function isServeBoxIn(server: Player, side: 0 | 1, x: number, z: number): boolean {
  const dir = dirOf(server);
  const boxZ = serveGeometry(server, side).boxZSign;
  const depth = x * dir; // positive on the receiver's side
  if (depth < -BALL_RADIUS || depth > COURT.serviceLine + BALL_RADIUS) return false;
  if (z * boxZ < -BALL_RADIUS) return false;
  return Math.abs(z) <= singlesHalf + BALL_RADIUS;
}

/** Is a bounce at (x, z) inside the opponent's singles court for a ball hit by `hitter`? Lines are in. */
export function isInOpponentCourt(hitter: Player, x: number, z: number): boolean {
  const dir = dirOf(hitter);
  const depth = x * dir;
  return depth >= -BALL_RADIUS && depth <= halfLength + BALL_RADIUS && Math.abs(z) <= singlesHalf + BALL_RADIUS;
}

export type Quality = { q: number; qTime: number; qHeight: number; qLateral: number };

/** Hit quality from swing timing, ball height and lateral reach. Same formula for both players. */
export function hitQuality(swingT: number, ballY: number, ballZ: number, playerZ: number): Quality {
  const sw = PLAYER.swing;
  const qTime = 1 - clamp(Math.abs(swingT - sw.contactSweet) / (sw.contactSweet - sw.contactStart), 0, 1);
  const qHeight = 1 - clamp(Math.abs(ballY - PLAYER.sweetHeight) / PLAYER.heightRange, 0, 1);
  const qLateral = 1 - clamp(Math.abs(ballZ - playerZ) / PLAYER.reachZ, 0, 1);
  const w = SHOT.quality;
  const q = clamp(w.time * qTime + w.height * qHeight + w.lateral * qLateral, 0, 1);
  return { q, qTime, qHeight, qLateral };
}

/** Signed timing error of a swing: 0 at the sweet contact point, -1 at the earliest contact, +1 at the latest. */
export function timingDev(swingT: number): number {
  const sw = PLAYER.swing;
  return clamp((swingT - sw.contactSweet) / (sw.contactSweet - sw.contactStart), -1, 1);
}

/** Can this racket position reach the ball? Contact box in front of the player. */
export function inReach(x: number, y: number, z: number, playerX: number, contactX: number, playerZ: number): boolean {
  return (
    Math.abs(x - (playerX + contactX)) <= PLAYER.reachX &&
    Math.abs(z - playerZ) <= PLAYER.reachZ &&
    y >= PLAYER.minHeight &&
    y <= PLAYER.maxHeight
  );
}
