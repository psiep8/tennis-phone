// F9 — legs and surfaces (pure TS): surface grip, the slide toward a far ball and rare slips on grass.
// Clay: slow start, long brake, slide 0.5–1.5 m toward a far ball. Grass: small steps (render), slow direction
// changes, no slide, rare loss of footing. Hard/indoor: quick restart, sharp stop, short slide (0.2–0.5 m)
// only when stretching for a far ball. MD F9: a slide needs the ball to be far and speed above 4 m/s.
import type { SurfaceName } from './ball.ts';
import { FOOTWORK } from '../config.ts';

export type FootProfile = {
  accel: number; // start multiplier on PLAYER.auto.accel
  brake: number; // extra multiplier when slowing down on the same direction (low on clay = long brake)
  turn: number; // extra multiplier when reversing direction (low on grass = slow direction changes)
  slideMin: number; // shortest slide (m); 0 = this surface never slides
  slideMax: number; // longest slide (m)
  stretchFar: number; // > 0: slide only for a real stretch (ball line farther than this many metres)
};

export function footOf(surface: SurfaceName): FootProfile {
  return FOOTWORK.surface[surface];
}

/** Lateral acceleration toward `targetV` from `vz`: surface start grip, slow brake or slow direction change. */
export function lateralAccel(surface: SurfaceName, baseAccel: number, vz: number, targetV: number): number {
  const f = footOf(surface);
  const reversing = targetV * vz < 0;
  const braking = !reversing && Math.abs(targetV) < Math.abs(vz);
  const mul = reversing ? f.turn : braking ? f.brake : 1;
  return baseAccel * f.accel * mul;
}

/** How far the ball line must be from the player to count as a far (difficult) ball on this surface. */
export function farDistance(surface: SurfaceName): number {
  const f = footOf(surface);
  return f.stretchFar > 0 ? f.stretchFar : FOOTWORK.farBall;
}

export type SlidePlan = { glide: number; dur: number; dir: 1 | -1 };

/**
 * F9 slide: while chasing a far ball faster than FOOTWORK.slideMinSpeed, start a slide when the gap to the
 * spot is between slideMin and slideMax + slideLead. The slide glides `glide` metres (linear braking to a
 * stop) over `dur` seconds. Returns null when the player should keep running normally.
 */
export function planSlide(surface: SurfaceName, gap: number, vz: number, farChase: boolean): SlidePlan | null {
  const f = footOf(surface);
  if (!farChase || f.slideMax <= 0) return null;
  const speed = Math.abs(vz);
  if (speed <= FOOTWORK.slideMinSpeed) return null; // MD: slides only above 4 m/s
  if (gap * vz <= 0) return null; // only toward the ball spot
  const g = Math.abs(gap);
  if (g < f.slideMin || g > f.slideMax + FOOTWORK.slideLead) return null;
  const glide = Math.min(g, f.slideMax);
  return { glide, dur: (2 * glide) / speed, dir: vz > 0 ? 1 : -1 };
}

/** Grass: every `slipEvery`-th hard direction change above slipSpeed makes the player lose footing (rare). */
export function slipsOnCut(surface: SurfaceName, cutNumber: number, speed: number): boolean {
  if (surface !== 'grass') return false;
  if (speed <= FOOTWORK.slipSpeed) return false;
  return cutNumber > 0 && cutNumber % FOOTWORK.slipEvery === 0;
}
