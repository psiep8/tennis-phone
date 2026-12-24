// F8 — stamina (pure TS): value 0–100 for each player. Drains with running, sprinting, full-power shots, lunges,
// slides and long rallies; recovers between points (+15), at changeovers (+35) and fully at each set.
// Below STAMINA.effectsFrom movement slows and the start is slower, aim error grows and the maximum power falls;
// below STAMINA.tiredAt the player bends over and breathes between points (presentation reads the value).
import { STAMINA } from '../config.ts';
import type { SurfaceName } from './ball.ts';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** 0 = fresh (at or above effectsFrom), 1 = empty (0). Every effect scales with this. */
export function fatigueOf(stamina: number): number {
  return clamp((STAMINA.effectsFrom - stamina) / STAMINA.effectsFrom, 0, 1);
}

/** Movement speed multiplier: 1 up to effectsFrom, down to 1 - speedLoss at 0. */
export function speedMul(stamina: number): number {
  return 1 - STAMINA.speedLoss * fatigueOf(stamina);
}

/** Acceleration multiplier (slower start): 1 up to effectsFrom, down to 1 - accelLoss at 0. */
export function accelMul(stamina: number): number {
  return 1 - STAMINA.accelLoss * fatigueOf(stamina);
}

/** Aim error multiplier: 1 up to effectsFrom, up to 1 + errorGain at 0. */
export function errorMul(stamina: number): number {
  return 1 + STAMINA.errorGain * fatigueOf(stamina);
}

/** Highest power a swing can reach: 1 up to effectsFrom, down to 1 - powerLoss at 0. */
export function powerCap(stamina: number): number {
  return 1 - STAMINA.powerLoss * fatigueOf(stamina);
}

/** Stamina cost multiplier of the court surface: clay drains more, grass less. */
export function surfaceDrain(surface: SurfaceName): number {
  return STAMINA.surface[surface];
}

/** Stamina after running `metres` this step at `speed` m/s on `surface`: sprinting costs double per metre. */
export function drainRun(stamina: number, metres: number, speed: number, surface: SurfaceName): number {
  if (metres <= 0) return stamina;
  const k = speed > STAMINA.sprintSpeed ? 2 : 1;
  return clamp(stamina - metres * STAMINA.drain.perMetre * k * surfaceDrain(surface), 0, STAMINA.max);
}

export type SwingCost = {
  power?: number; // 0..1 when the hitter has a power value (humans); undefined for the AI
  qLateral: number; // lateral contact quality 0..1 (below lungeQ = a lunge)
  rallyHit: number; // number of this hit in the rally (1 = first after the serve)
  surface: SurfaceName;
};

/** Stamina after a hit: full-power shots and lunges cost; every hit after lateRallyFrom costs a little more. */
export function drainSwing(stamina: number, c: SwingCost): number {
  const D = STAMINA.drain;
  let cost = 0;
  if (c.rallyHit > D.lateRallyFrom) cost += D.lateRallyHit;
  if (c.power !== undefined && c.power >= D.fullPowerFrom) cost += D.fullPower;
  if (c.qLateral < D.lungeQ) cost += D.lunge;
  return clamp(stamina - cost * surfaceDrain(c.surface), 0, STAMINA.max);
}

/** Stamina lost for a slide (F9: autoMove starts slides; the match drains this once per slide). */
export function drainSlide(stamina: number, surface: SurfaceName): number {
  return clamp(stamina - STAMINA.drain.slide * surfaceDrain(surface), 0, STAMINA.max);
}

/** Add recovery (between points, changeover, set): never above max. */
export function recover(stamina: number, gain: number): number {
  return clamp(stamina + gain, 0, STAMINA.max);
}
