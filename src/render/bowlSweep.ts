// Small geometry helpers for the bowl builder: flat triangle lists merged into one mesh per material.
import type { E } from './bowlPlan.ts';

export type Pts = number[]; // flat xyz triples

export function quad(out: Pts, a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]): void {
  out.push(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!, a[0]!, a[1]!, a[2]!, c[0]!, c[1]!, c[2]!, d[0]!, d[1]!, d[2]!);
}

/** Vertical band along the given edges from y0 up to y1 (risers, walls, fascia). */
export function band(out: Pts, edges: E[], y0: number, y1: number): void {
  for (const e of edges) quad(out, [e.ax, y0, e.az], [e.bx, y0, e.bz], [e.bx, y1, e.bz], [e.ax, y1, e.az]);
}

/** Horizontal band at height y between an inner edge loop and an outer one with the same edges. */
export function tread(out: Pts, inner: E[], outer: E[], y: number): void {
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i]!;
    const b = outer[i]!;
    quad(out, [a.ax, y, a.az], [a.bx, y, a.bz], [b.bx, y, b.bz], [b.ax, y, b.az]);
  }
}

/** Round tube of radius r from a to b: `sides` faces around the axis (steel handrails, posts). */
export function tube(out: Pts, a: readonly [number, number, number], b: readonly [number, number, number], r: number, sides = 8): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  if (L < 1e-6) return;
  const tx = dx / L;
  const ty = dy / L;
  const tz = dz / L;
  // Side vector = t x up (up = y unless the tube is vertical, then x).
  let ux = 0;
  let uy = 1;
  let uz = 0;
  if (Math.abs(ty) > 0.95) {
    ux = 1;
    uy = 0;
  }
  let sx = ty * uz - tz * uy;
  let sy = tz * ux - tx * uz;
  let sz = tx * uy - ty * ux;
  const sl = Math.hypot(sx, sy, sz) || 1;
  sx /= sl;
  sy /= sl;
  sz /= sl;
  const vx = sy * tz - sz * ty;
  const vy = sz * tx - sx * tz;
  const vz = sx * ty - sy * tx;
  const ring: [number, number, number][] = [];
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2;
    const c = Math.cos(ang) * r;
    const s = Math.sin(ang) * r;
    ring.push([sx * c + vx * s, sy * c + vy * s, sz * c + vz * s]);
  }
  for (let i = 0; i < sides; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % sides]!;
    quad(
      out,
      [a[0] + p[0], a[1] + p[1], a[2] + p[2]],
      [b[0] + p[0], b[1] + p[1], b[2] + p[2]],
      [b[0] + q[0], b[1] + q[1], b[2] + q[2]],
      [a[0] + q[0], a[1] + q[1], a[2] + q[2]],
    );
  }
}

/** Box with its base centre at (x, y, z), turned by yaw around y: six quads. */
export function box(out: Pts, w: number, h: number, d: number, x: number, y: number, z: number, yaw = 0): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hw = w / 2;
  const hd = d / 2;
  const y0 = y - h / 2;
  const y1 = y + h / 2;
  const P = (lx: number, ly: number, lz: number): [number, number, number] => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  const a = P(-hw, y0, -hd);
  const b = P(hw, y0, -hd);
  const cc = P(hw, y0, hd);
  const dd = P(-hw, y0, hd);
  const e = P(-hw, y1, -hd);
  const f = P(hw, y1, -hd);
  const g = P(hw, y1, hd);
  const hh = P(-hw, y1, hd);
  quad(out, a, b, cc, dd);
  quad(out, e, f, g, hh);
  quad(out, a, b, f, e);
  quad(out, b, cc, g, f);
  quad(out, cc, dd, hh, g);
  quad(out, dd, a, e, hh);
}
