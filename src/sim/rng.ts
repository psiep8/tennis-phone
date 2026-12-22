// Seeded random numbers for the simulation (mulberry32). The sim never calls Math.random.
export type Rng = { state: number };

export function newRng(seed: number): Rng {
  return { state: (seed >>> 0) || 1 };
}

/** Uniform value in [0, 1). */
export function next(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Uniform value in [lo, hi). */
export function range(rng: Rng, lo: number, hi: number): number {
  return lo + (hi - lo) * next(rng);
}

/** Standard normal value (Box-Muller). */
export function gaussian(rng: Rng): number {
  const u = Math.max(next(rng), 1e-12);
  const v = next(rng);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
