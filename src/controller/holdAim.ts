// F7 touch hold on the phone: press and hold to charge, drag to aim, release to swing.
// Pure TS (no DOM) so the math can be tested.
import { PHONE, SHOT } from '../config.ts';

export type TouchHold = {
  id: number;
  x0: number; // where the finger touched down (px)
  y0: number;
  t0: number; // ms
  x: number; // latest finger position (px)
  y: number;
  aimX: number; // -1..1, + = the striker's right
  aimY: number; // -1..1, + = deep
  used: boolean; // a motion swing already used this hold (lifting the finger must not swing again)
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function beginHold(id: number, x: number, y: number, t: number): TouchHold {
  return { id, x0: x, y0: y, t0: t, x, y, aimX: 0, aimY: 0, used: false };
}

/** Drag from the touch start: right = aim right, up = aim deep; PHONE.aimDragPx reaches full aim. */
export function moveHold(h: TouchHold, x: number, y: number): void {
  h.x = x;
  h.y = y;
  h.aimX = clamp((x - h.x0) / PHONE.aimDragPx, -1, 1);
  h.aimY = clamp(-(y - h.y0) / PHONE.aimDragPx, -1, 1);
}

/** Charge 0..1: the bar fills in SHOT.power.chargeTime, the same time as the keyboard. */
export function holdCharge(h: TouchHold, t: number): number {
  return clamp((t - h.t0) / 1000 / SHOT.power.chargeTime, 0, 1);
}

/** Milliseconds since the touch started. */
export function holdMs(h: TouchHold, t: number): number {
  return Math.max(0, t - h.t0);
}
