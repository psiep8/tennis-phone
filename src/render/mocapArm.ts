// Arm IK on mocap frames and the two-handed backhand grip (MOVIMENTI-E-STADI.md, 1.10 n. 2).
// Pure frame math on canonical frames: +x forward, +y up, +z to the character's right.
import type { Frame } from './mocapClips.ts';

export const GRIP = 0.12; // left hand on the handle, this far along the shaft from the right wrist

const len3 = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Two-bone IK in joint space: move the wrist toward `target` (limited), keeping arm lengths; tip follows the wrist.
// `natural` ignores the captured elbow bend and puts the elbow on the arm's natural side (down and a little out):
// use it when the captured arm is almost straight, so its elbow offset is only noise.
export function aimArm(f: Frame, p: 'r' | 'l', target: number[], w: number, maxMove: number, natural = false): void {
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
  if (natural) {
    // Natural elbow side: the pole turns around the arm line from "down and a little out" (low ball: a, the line's
    // perpendicular in the vertical plane) to "out to the side" (-a), through "forward" (-b, b = q x a), as the
    // aimed wrist rises. A plain "down" reference is antipodal to an arm pointing up, where its projection flips;
    // this pole is exact (already perpendicular to the line) and smooth all the way up the backhand.
    const t = Math.min(1, Math.max(0, (S[1] + ay * d - 1.15) / 0.35));
    const ts = t * t * (3 - 2 * t);
    const th = Math.PI * ts, cs = Math.cos(th), sn = Math.sin(th);
    const sg = p === 'r' ? 1 : -1;
    const qx = ax, qy = ay, qz = sg * az; // mirrored for the left arm
    const hz = Math.max(Math.hypot(qy, qz), 0.3);
    px = sn * hz;
    py = cs * (qz / hz) - sn * ((qx * qy) / hz);
    pz = sg * (cs * (-qy / hz) - sn * ((qx * qz) / hz));
  } else {
    if (c > -0.99) {
      // Rodrigues: rotate the captured bend by the smallest rotation from u to a (k = u x a, not normalized).
      const q = 1 / (1 + c);
      const cx = ky * bz - kz * by, cy = kz * bx - kx * bz, cz = kx * by - ky * bx;
      px = bx + cx + (ky * cz - kz * cy) * q;
      py = by + cy + (kz * cx - kx * cz) * q;
      pz = bz + cz + (kx * cy - ky * cx) * q;
    }
    // A small pull toward the arm's natural side (down and a little out; out to the side when the line is nearly
    // vertical) keeps the elbow side defined when the captured bend is close to zero, without outweighing a real one.
    let rfx = 0, rfy = -1, rfz = p === 'r' ? 0.3 : -0.3;
    const rd = rfx * ax + rfy * ay + rfz * az;
    rfx -= ax * rd; rfy -= ay * rd; rfz -= az * rd;
    const rpl = Math.hypot(rfx, rfy, rfz);
    if (rpl < 0.05) { rfx = 0; rfy = 0; rfz = p === 'r' ? 1 : -1; }
    px += rfx * 0.045; py += rfy * 0.045; pz += rfz * 0.045;
  }
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-4) {
    // Reversed line: project the captured upper arm on the new line's perpendicular plane.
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
// handle. The racket direction u (wrist -> tip) starts from "ball from the left hip" and turns only as much as
// needed so that the wrist (L from the ball) is in reach of the right arm and the grip (L - GRIP from the ball) is
// in reach of the left arm: two caps on the direction, solved by alternating projections (no iteration that
// oscillates at the edge of reach). The right elbow then keeps the captured upper arm (see aimArm), so it follows
// the mocap clip without an IK flick. If the ball is too high for the left hand to reach the handle, the racket
// head stays on the ball and the left hand goes as close as it can.
// w = 0 far from contact (captured pose), 1 at contact.
const dot3 = (a: number[], b: number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit3 = (v: number[]): [number, number, number] => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

// Closest point to the unit vector u inside the spherical cap {x unit : x . axis >= cosH} (axis unit).
function inCap(u: number[], axis: number[], cosH: number): [number, number, number] {
  const c = dot3(u, axis);
  if (c >= cosH) return [u[0], u[1], u[2]];
  let px = u[0] - axis[0] * c, py = u[1] - axis[1] * c, pz = u[2] - axis[2] * c;
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-6) { px = axis[1]; py = -axis[0]; pz = 0; pl = Math.hypot(px, py); }
  if (pl < 1e-6) { px = 1; py = 0; pz = 0; pl = 1; }
  const s = Math.sqrt(Math.max(0, 1 - cosH * cosH)) / pl;
  return [axis[0] * cosH + px * s, axis[1] * cosH + py * s, axis[2] * cosH + pz * s];
}

export function twoHandsAim(f: Frame, target: number[], w: number): void {
  const S = f.rShoulder, E = f.rElbow, W = f.rWrist, T = f.rTip, lS = f.lShoulder;
  if (!S || !E || !W || !T || !lS || !f.lElbow || !f.lWrist) return;
  const L1 = len3(E, S), L2 = len3(W, E), L = len3(T, W) || 0.5;
  const Rg = L - GRIP; // grip: this far from the ball along the racket
  const lCap = len3(f.lElbow, lS) + len3(f.lWrist, f.lElbow) - 0.02;
  const v1 = [target[0] - S[0], target[1] - S[1], target[2] - S[2]];
  const v2 = [target[0] - lS[0], target[1] - lS[1], target[2] - lS[2]];
  const D1 = Math.hypot(v1[0], v1[1], v1[2]) || 1e-6, D2 = Math.hypot(v2[0], v2[1], v2[2]) || 1e-6;
  // Cap halves: cos of the largest angle between u and the ball direction that keeps the wrist / grip in reach.
  const h1 = Math.min(1, (D1 * D1 + L * L - (L1 + L2 - 0.01) ** 2) / (2 * D1 * L));
  const h2 = Math.min(1, (D2 * D2 + Rg * Rg - lCap * lCap) / (2 * D2 * Rg));
  const a1 = unit3(v1), a2 = unit3(v2);
  // Preferred direction: from the left hip to the ball; keep the wrist (L from the ball) within right-arm reach.
  let u: number[] = unit3([target[0] - BH_BASE[0], target[1] - BH_BASE[1], target[2] - BH_BASE[2]]);
  if (h1 > -1) u = inCap(u, a1, h1);
  // Left arm: pointing straight from the left shoulder gives the slack (metres still free to the grip, L - GRIP
  // from the ball). The racket turns from the left-hip direction toward the left shoulder only as far as the slack
  // allows (cap half-angle beta), with a soft factor slack / (slack + 0.25): the exact boundary would swing the
  // racket (and the elbow) around in a single frame where the slack first appears; with the soft factor the left
  // hand still stays on the handle (within a centimetre of the grip). With no slack the racket points straight
  // from the left shoulder (racket head on the ball first, left hand as close as it reaches).
  if (h2 > -1) {
    const slack = lCap - (D2 - Rg);
    const cu = Math.min(1, Math.max(-1, dot3(u, a2)));
    const theta = Math.acos(cu);
    const beta = h2 >= 1 ? 0 : Math.acos(h2);
    const gamma = slack <= 0 ? 0 : Math.min(theta, (beta * slack) / (slack + 0.25));
    if (theta > gamma) {
      let px = u[0] - a2[0] * cu, py = u[1] - a2[1] * cu, pz = u[2] - a2[2] * cu;
      let pl = Math.hypot(px, py, pz);
      if (pl < 1e-6) { px = a2[1]; py = -a2[0]; pz = 0; pl = Math.hypot(px, py); }
      if (pl < 1e-6) { px = 1; py = 0; pz = 0; pl = 1; }
      const sb = Math.sin(gamma) / pl;
      u = [a2[0] * Math.cos(gamma) + px * sb, a2[1] * Math.cos(gamma) + py * sb, a2[2] * Math.cos(gamma) + pz * sb];
      if (h1 > -1) u = inCap(u, a1, h1);
    }
  }
  // Contact pose: wrist L from the ball; the right elbow keeps the captured upper arm (aimArm).
  const Wa: [number, number, number] = [target[0] - L * u[0], target[1] - L * u[1], target[2] - L * u[2]];
  const arm: Frame = { ...f };
  aimArm(arm, 'r', Wa, 1, 10, true);
  const Ea = arm.rElbow!;
  // Blend from the captured pose to the aimed one by w: elbow and wrist move with it, and the racket direction
  // turns from the captured one u0 to the aimed one u by azimuth (around the vertical axis, the short way) and
  // elevation, both linear in w: a steady sweep, with no unstable rotation axis when the two are nearly opposite
  // (a constant-speed rotation around u0 x u whips the racket around there).
  const u0 = [(T[0] - W[0]) / L, (T[1] - W[1]) / L, (T[2] - W[2]) / L];
  const az1 = Math.atan2(u[2], u[0]), el1 = Math.asin(Math.max(-1, Math.min(1, u[1])));
  const el0 = Math.asin(Math.max(-1, Math.min(1, u0[1])));
  const az0 = Math.abs(u0[1]) > 0.999 ? az1 : Math.atan2(u0[2], u0[0]); // straight up: no azimuth of its own
  let daz = az1 - az0;
  if (daz > Math.PI) daz -= 2 * Math.PI;
  else if (daz < -Math.PI) daz += 2 * Math.PI;
  // Coming from behind, sweep around the side where the racket is (through the left for a left azimuth), not
  // across the body.
  if (Math.abs(az0) > Math.PI / 2 && daz * az0 > 0) daz = daz > 0 ? daz - 2 * Math.PI : daz + 2 * Math.PI;
  const az = az0 + daz * w, el = el0 + (el1 - el0) * w;
  const cel = Math.cos(el);
  const d = [cel * Math.cos(az), Math.sin(el), cel * Math.sin(az)];
  f.rElbow = [E[0] + (Ea[0] - E[0]) * w, E[1] + (Ea[1] - E[1]) * w, E[2] + (Ea[2] - E[2]) * w];
  const Wn: [number, number, number] = [W[0] + (Wa[0] - W[0]) * w, W[1] + (Wa[1] - W[1]) * w, W[2] + (Wa[2] - W[2]) * w];
  f.rWrist = Wn;
  f.rTip = [Wn[0] + L * d[0], Wn[1] + L * d[1], Wn[2] + L * d[2]];
  aimArm(f, 'l', gripPoint(f), 1, 2); // left hand on the handle (or as close as the arm reaches)
  // When the grip swings out of the left arm's reach (end of the follow-through start, or a ball too high for the
  // left arm), pull the right hand toward the left hand like twoHands, fading out toward contact so the racket head
  // stays on the ball there: no hop at the edge of the aim window.
  const g = gripPoint(f);
  const dx = f.lWrist![0] - g[0], dy = f.lWrist![1] - g[1], dz = f.lWrist![2] - g[2];
  const gap = Math.hypot(dx, dy, dz);
  if (gap >= 0.01 && w < 1) {
    const Wn = f.rWrist!;
    aimArm(f, 'r', [Wn[0] + dx, Wn[1] + dy, Wn[2] + dz], 1, Math.min(0.25, gap * (1 - w)));
    aimArm(f, 'l', gripPoint(f), 1, 2);
  }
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
