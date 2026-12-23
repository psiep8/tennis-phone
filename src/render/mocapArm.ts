// Arm IK on mocap frames and the two-handed backhand grip (MOVIMENTI-E-STADI.md, 1.10 n. 2).
// Pure frame math on canonical frames: +x forward, +y up, +z to the character's right.
import type { Frame } from './mocapClips.ts';

export const GRIP = 0.12; // left hand on the handle, this far along the shaft from the right wrist

const len3 = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Two-bone IK in joint space: move the wrist toward `target` (limited), keeping arm lengths; tip follows the wrist.
export function aimArm(f: Frame, p: 'r' | 'l', target: number[], w: number, maxMove: number): void {
  const S = f[`${p}Shoulder`], E = f[`${p}Elbow`], W = f[`${p}Wrist`], T = f[`${p}Tip`];
  if (!S || !E || !W || w <= 0) return;
  const dx = target[0] - W[0], dy = target[1] - W[1], dz = target[2] - W[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-6) return;
  const move = Math.min(dist, maxMove) * w;
  const L1 = Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]);
  const L2 = Math.hypot(W[0] - E[0], W[1] - E[1], W[2] - E[2]);
  let ax = W[0] + (dx / dist) * move - S[0];
  let ay = W[1] + (dy / dist) * move - S[1];
  let az = W[2] + (dz / dist) * move - S[2];
  const ad = Math.hypot(ax, ay, az) || 1e-6;
  ax /= ad; ay /= ad; az /= ad;
  const d = Math.min(Math.max(ad, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.005);
  const nw: [number, number, number] = [S[0] + ax * d, S[1] + ay * d, S[2] + az * d];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // Elbow side: turn the captured elbow offset (from the captured shoulder-wrist line) by the smallest rotation
  // that takes the captured line onto the new one (S -> nw). The elbow keeps the captured side and does not flip
  // when its offset from the new line passes through zero (near-straight captured arm, as in the old projection).
  const ex = E[0] - S[0], ey = E[1] - S[1], ez = E[2] - S[2];
  const rl = Math.hypot(W[0] - S[0], W[1] - S[1], W[2] - S[2]) || 1e-6;
  const ux = (W[0] - S[0]) / rl, uy = (W[1] - S[1]) / rl, uz = (W[2] - S[2]) / rl; // captured shoulder -> wrist
  const eu = ex * ux + ey * uy + ez * uz;
  const bx = ex - ux * eu, by = ey - uy * eu, bz = ez - uz * eu; // captured elbow bend, perpendicular to the line
  const c = ux * ax + uy * ay + uz * az;
  const kx = uy * az - uz * ay, ky = uz * ax - ux * az, kz = ux * ay - uy * ax; // u x a
  let px = 0, py = 0, pz = 0;
  if (c > -0.99) {
    // Rodrigues: rotate the bend by the smallest rotation from u to a (k = u x a, not normalized).
    const q = 1 / (1 + c);
    const cx = ky * bz - kz * by, cy = kz * bx - kx * bz, cz = kx * by - ky * bx;
    px = bx + cx + (ky * cz - kz * cy) * q;
    py = by + cy + (kz * cx - kx * cz) * q;
    pz = bz + cz + (kx * cy - ky * cx) * q;
  }
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-4) {
    // Captured arm straight (or reversed line): project the captured upper arm on the new line's perpendicular plane.
    const dot = ex * ax + ey * ay + ez * az;
    px = ex - ax * dot; py = ey - ay * dot; pz = ez - az * dot;
    pl = Math.hypot(px, py, pz);
    if (pl < 1e-4) { px = ay; py = -ax; pz = 0; pl = Math.hypot(px, py); }
    if (pl < 1e-4) { px = 1; py = 0; pz = 0; pl = 1; }
  }
  f[`${p}Elbow`] = [S[0] + ax * a + (px / pl) * h, S[1] + ay * a + (py / pl) * h, S[2] + az * a + (pz / pl) * h];
  f[`${p}Wrist`] = nw;
  if (T) f[`${p}Tip`] = [T[0] + nw[0] - W[0], T[1] + nw[1] - W[1], T[2] + nw[2] - W[2]];
}

// Handle point where the left hand grips, just above the right hand.
export function gripPoint(f: Frame): [number, number, number] {
  const W = f.rWrist!, T = f.rTip;
  if (!T) return [W[0], W[1], W[2]];
  const len = len3(T, W) || 1;
  return [W[0] + ((T[0] - W[0]) / len) * GRIP, W[1] + ((T[1] - W[1]) / len) * GRIP, W[2] + ((T[2] - W[2]) / len) * GRIP];
}

// Reference point in front of the left hip: at contact the racket points from here to the ball (natural stroke).
const BH_BASE: [number, number, number] = [0.15, 1.0, -0.28];

// Two-handed backhand at contact: the racket head (rTip) goes to the contact target and the left hand stays on the
// handle. The right arm keeps its captured upper arm, so the elbow follows the mocap clip (no IK elbow flip or
// jerk); the racket direction u (wrist -> tip) is turned from "ball from the left hip" only as much as needed so
// that the wrist stays one forearm from the elbow and the grip one left arm from the left shoulder. If the ball
// is out of reach from the captured elbow (high ball), the upper arm swings toward the ball just enough.
// w = 0 far from contact (captured pose), 1 at contact.
export function twoHandsAim(f: Frame, target: number[], w: number): void {
  const S = f.rShoulder, E = f.rElbow, W = f.rWrist, T = f.rTip, lS = f.lShoulder;
  if (!S || !E || !W || !T || !lS || !f.lElbow || !f.lWrist) return;
  const L1 = len3(E, S), L2 = len3(W, E), L = len3(T, W) || 0.5;
  const lCap = len3(f.lElbow, lS) + len3(f.lWrist, f.lElbow) - 0.02;
  let u = [target[0] - BH_BASE[0], target[1] - BH_BASE[1], target[2] - BH_BASE[2]];
  const ul0 = Math.hypot(u[0], u[1], u[2]) || 1;
  u = [u[0] / ul0, u[1] / ul0, u[2] / ul0];
  // Push u until the wrist (racket length from the target) and the grip (L - GRIP from the target) are in reach.
  const solve = (Ea: number[]): number => {
    let worst = 0;
    const lim: [number, number[], number][] = [[L, Ea, L2 - 0.014], [L - GRIP, lS, lCap]];
    for (let i = 0; i < 40; i++) {
      worst = 0;
      for (const [a, P, cap] of lim) {
        const d = [target[0] - a * u[0] - P[0], target[1] - a * u[1] - P[1], target[2] - a * u[2] - P[2]];
        const dist = Math.hypot(d[0], d[1], d[2]);
        worst = Math.max(worst, dist - cap);
        if (dist > cap) {
          const k = (0.9 * (dist - cap)) / (a * dist);
          u = [u[0] + k * d[0], u[1] + k * d[1], u[2] + k * d[2]];
        }
      }
      const n = Math.hypot(u[0], u[1], u[2]) || 1;
      u = [u[0] / n, u[1] / n, u[2] / n];
      if (worst <= 0) break;
    }
    return worst;
  };
  let Ea = E;
  if (solve(E) > 0.004) {
    // Out of reach from the captured elbow: turn the upper arm toward the ball, in the plane of the captured
    // upper arm and the shoulder-target line, up to the point where the tip can reach the ball almost straight.
    const ts = [target[0] - S[0], target[1] - S[1], target[2] - S[2]];
    const D = Math.hypot(ts[0], ts[1], ts[2]) || 1;
    const ue = [(E[0] - S[0]) / L1, (E[1] - S[1]) / L1, (E[2] - S[2]) / L1];
    const cmin = (D * D + L1 * L1 - (L2 + L - 0.03) ** 2) / (2 * D * L1);
    const c = (ts[0] * ue[0] + ts[1] * ue[1] + ts[2] * ue[2]) / D;
    if (c < cmin && cmin < 1) {
      const px = ue[0] - (ts[0] / D) * c, py = ue[1] - (ts[1] / D) * c, pz = ue[2] - (ts[2] / D) * c;
      const pl = Math.hypot(px, py, pz) || 1, s = Math.sqrt(1 - cmin * cmin);
      Ea = [S[0] + L1 * ((ts[0] / D) * cmin + (px / pl) * s), S[1] + L1 * ((ts[1] / D) * cmin + (py / pl) * s), S[2] + L1 * ((ts[2] / D) * cmin + (pz / pl) * s)];
      solve(Ea);
    }
  }
  // Blend from the captured pose to the aimed one by w: elbow and wrist move with it, and the racket direction
  // turns at constant angular speed (slerp) so the racket head sweeps to the ball without a jerk.
  const Wa = [target[0] - L * u[0], target[1] - L * u[1], target[2] - L * u[2]];
  const u0 = [(T[0] - W[0]) / L, (T[1] - W[1]) / L, (T[2] - W[2]) / L];
  const ang = Math.acos(Math.min(1, Math.max(-1, u0[0] * u[0] + u0[1] * u[1] + u0[2] * u[2])));
  let d: number[];
  if (ang < 1e-4) d = [...u];
  else if (ang > Math.PI - 0.01) d = [u0[0] + (u[0] - u0[0]) * w, u0[1] + (u[1] - u0[1]) * w, u0[2] + (u[2] - u0[2]) * w];
  else {
    const k0 = Math.sin((1 - w) * ang) / Math.sin(ang), k1 = Math.sin(w * ang) / Math.sin(ang);
    d = [u0[0] * k0 + u[0] * k1, u0[1] * k0 + u[1] * k1, u0[2] * k0 + u[2] * k1];
  }
  const dl = Math.hypot(d[0], d[1], d[2]) || 1;
  f.rElbow = [E[0] + (Ea[0] - E[0]) * w, E[1] + (Ea[1] - E[1]) * w, E[2] + (Ea[2] - E[2]) * w];
  const Wn: [number, number, number] = [W[0] + (Wa[0] - W[0]) * w, W[1] + (Wa[1] - W[1]) * w, W[2] + (Wa[2] - W[2]) * w];
  f.rWrist = Wn;
  f.rTip = [Wn[0] + (L * d[0]) / dl, Wn[1] + (L * d[1]) / dl, Wn[2] + (L * d[2]) / dl];
  aimArm(f, 'l', gripPoint(f), 1, 2);
}

// Two-handed backhand: the left hand stays on the handle for the whole stroke (doc 1.10 n. 2). In the capture
// the left wrist floats 13-19 cm off the handle. When the left arm cannot reach the handle (follow-through),
// the right hand brings the racket toward the left shoulder until both hands meet.
export function twoHands(f: Frame): void {
  if (!f.rWrist || !f.lWrist || !f.lElbow) return;
  for (let i = 0; i < 2; i++) {
    const g = gripPoint(f);
    aimArm(f, 'l', g, 1, 0.35); // safety net: the left hand never leaves the handle
    const L = f.lWrist!;
    const dx = L[0] - g[0], dy = L[1] - g[1], dz = L[2] - g[2];
    const gap = Math.hypot(dx, dy, dz);
    if (gap < 0.01) return;
    // Move the right hand (racket included) by the missing gap toward the left hand, then re-aim the left.
    const W = f.rWrist!;
    aimArm(f, 'r', [W[0] + dx, W[1] + dy, W[2] + dz], 1, 0.25);
  }
  aimArm(f, 'l', gripPoint(f), 1, 0.35);
}
