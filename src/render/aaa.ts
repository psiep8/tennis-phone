// Pure helpers of the AAA finish (MD permanent rule): sub-pixel jitter for the temporal antialiasing,
// detection of camera cuts (history reset) and the tuning constants of occlusion and motion blur.
// No three.js here, so the tests cover the math.

export const JITTER_SAMPLES = 8;

/** Van der Corput / Halton sequence: deterministic low-discrepancy numbers in [0, 1). */
export function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = Math.floor(index);
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

/** Jitter of one frame in pixels, inside [-0.5, 0.5] on both axes (Halton bases 2 and 3, period 8 frames). */
export function jitterFor(frame: number): [number, number] {
  const i = (((frame % JITTER_SAMPLES) + JITTER_SAMPLES) % JITTER_SAMPLES) + 1;
  return [halton(i, 2) - 0.5, halton(i, 3) - 0.5];
}

export type CamPose = { x: number; y: number; z: number; fx: number; fy: number; fz: number };

/** A camera jump bigger than this between two frames (metres) is a cut: forget the history. */
export const CAM_CUT_DIST = 2.5;
/** A turn bigger than about 10 degrees between two frames is a cut as well (dot of the forward vectors). */
export const CAM_CUT_DOT = 0.985;

export function isCameraCut(prev: CamPose | null, cur: CamPose): boolean {
  if (!prev) return true;
  const dx = cur.x - prev.x;
  const dy = cur.y - prev.y;
  const dz = cur.z - prev.z;
  if (dx * dx + dy * dy + dz * dz > CAM_CUT_DIST * CAM_CUT_DIST) return true;
  return cur.fx * prev.fx + cur.fy * prev.fy + cur.fz * prev.fz < CAM_CUT_DOT;
}

/** Screen-space contact occlusion, in view-space metres: short reach around feet, seats, walls and props.
 *  Used by the fallback AoPass (postAaa.ts); the active chain uses N8AO (post.ts). */
export const AO = { samples: 12, radius: 0.55, strength: 0.9, bias: 0.02, far: 60, fadeFrom: 32 } as const;

/** N8AO ambient occlusion look (post.ts): world-space radius in metres, distance falloff and artistic intensity.
 *  Per-tier quality presets (Low/Medium/High, half or full resolution) live in QUALITY.ao (config.ts). */
export const AO_N8 = { radius: 1.5, distanceFalloff: 1.0, intensity: 2.0 } as const;

/** Temporal antialiasing and light motion blur (camera movement only): history weight, clamp, blur reach. */
export const TAA = { history: 0.85, clamp: 0.03, blurStrength: 0.4, maxBlurPx: 12, motionMinPx: 0.75 } as const;
