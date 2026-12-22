// Solved shots: find a launch velocity that lands the real ball sim on a target spot.
// Given contact point, target, speed and spin: bisection on elevation, then correct azimuth.
import { SURFACES, stepWithNet, type Ball, type NetSpec, type Vec3 } from './ball.ts';
import { NET_SPEC } from '../config.ts';

export type SurfaceName = keyof typeof SURFACES;

export type ShotRequest = {
  contact: Vec3;
  target: { x: number; z: number }; // landing spot (first bounce)
  speed: number; // m/s
  spin: Vec3; // rad/s
  surface: SurfaceName;
  high?: boolean; // lob: search the descending branch (steep launch angles beyond the range peak)
};

const DEG = Math.PI / 180;
const MAX_STEPS = 240 * 6;
const EL_MIN = 1.5 * DEG;
const EL_MAX = 55 * DEG;
const EL_MAX_HIGH = 85 * DEG;
const SCAN = 26;
const SCAN_HIGH = 44;

function launch(azimuth: number, elevation: number, speed: number): Vec3 {
  const h = Math.cos(elevation) * speed;
  return { x: h * Math.cos(azimuth), y: Math.sin(elevation) * speed, z: h * Math.sin(azimuth) };
}

/** First bounce point of the real ball sim for a launch (net included); null if the ball never lands or the net stops it. */
export function predictBounce(
  contact: Vec3,
  v: Vec3,
  spin: Vec3,
  surface: SurfaceName,
  net: NetSpec = NET_SPEC,
): { x: number; z: number } | null {
  const b: Ball = { p: { ...contact }, v: { ...v }, w: { ...spin } };
  const s = SURFACES[surface];
  for (let i = 0; i < MAX_STEPS; i++) {
    const r = stepWithNet(b, s, net);
    if (r.net === 'net') return null; // the net body stops it: it never lands in
    if (r.bounced) return { x: b.p.x, z: b.p.z };
    if (Math.abs(b.p.x) > 80 || Math.abs(b.p.z) > 50) return null;
  }
  return null;
}

/** Launch velocity that makes the ball land on `target`, or null when out of reach. */
export function solveShot(req: ShotRequest): Vec3 | null {
  const { contact, target, speed, spin, surface, high = false } = req;
  const dx = target.x - contact.x;
  const dz = target.z - contact.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.2 || speed <= 1) return null;
  const baseAz = Math.atan2(dz, dx);

  const rangeAt = (elevation: number, azimuth: number): number => {
    const b = predictBounce(contact, launch(azimuth, elevation, speed), spin, surface);
    return b ? Math.hypot(b.x - contact.x, b.z - contact.z) : -1;
  };

  // 1. Elevation: scan the range curve, then bisect on its rising branch (lowest arc).
  //    With high (lob), bisect on the descending branch instead: angles beyond the range peak.
  const scanMax = high ? EL_MAX_HIGH : EL_MAX;
  const scanN = high ? SCAN_HIGH : SCAN;
  let peakEl = EL_MIN;
  let peakRange = -1;
  for (let i = 0; i <= scanN; i++) {
    const el = EL_MIN + ((scanMax - EL_MIN) * i) / scanN;
    const r = rangeAt(el, baseAz);
    if (r > peakRange) {
      peakRange = r;
      peakEl = el;
    }
  }
  if (peakRange < dist) return null;
  let lo = EL_MIN;
  let hi = peakEl;
  if (high) {
    if (rangeAt(scanMax, baseAz) >= dist) return null; // even the steepest launch goes too far
    lo = peakEl;
    hi = scanMax;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (rangeAt(mid, baseAz) >= dist) lo = mid;
      else hi = mid;
    }
  } else if (rangeAt(lo, baseAz) >= dist) {
    hi = lo;
  } else {
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (rangeAt(mid, baseAz) >= dist) hi = mid;
      else lo = mid;
    }
  }
  const elevation = high ? lo : hi;

  // 2. Azimuth: lateral landing error moves about linearly with azimuth; iterate to zero.
  //    d(landing z) / d(azimuth) = dist * cos(azimuth), which changes sign with the shot direction.
  let azimuth = baseAz;
  for (let i = 0; i < 10; i++) {
    const b = predictBounce(contact, launch(azimuth, elevation, speed), spin, surface);
    if (!b) return null;
    const err = b.z - target.z;
    if (Math.abs(err) < 0.004) break;
    const slope = dist * Math.cos(azimuth);
    azimuth -= err / (Math.abs(slope) > 1e-3 ? slope : 1e-3);
  }
  return launch(azimuth, elevation, speed);
}
