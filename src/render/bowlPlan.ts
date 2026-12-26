// Plan of the bowl: the closed curve the terraces stand on, as edges around the court.
// Plans: 'oval' (Grande catino), 'octagon' (old Arena antica plan, kept for tests), 'rectangle' (Club del
// giardino: four straight stands whose ends stop short of the corners, leaving the corners open),
// 'horseshoe' (Palazzetto: far end and both long sides wrap the court, the near end stays open behind the
// cameras) and 'club' (Circolo dei Pini: a plain rectangle with a low wall and no stands).
import type { Plan, SideName } from './venues/types.ts';

// Front wall round the court (first row of stands), per plan = venue (A6). The run-off around the playing
// rectangle is the wall line minus the court: clay 9.75 x 6.4 m behind / beside, grass 8.23 x 6.5, cement 9.0 x 5.8,
// indoor 8.23 x 4.6 (config.ts COURT.runBack / runSide, in the same per-venue order). The clay club keeps the
// same run-off as the old Arena antica, so the court world, the tarps and the players' space do not change.
export type Inner = { x: number; z: number };
export type BowlPlan = Exclude<Plan, 'rounded'>;
export const INNERS: Record<BowlPlan, Inner> = {
  oval: { x: 20.9, z: 11.3 }, // Grande catino (hard)
  octagon: { x: 21.6, z: 11.9 }, // old Arena antica plan (clay before Tappa 4)
  rectangle: { x: 20.1, z: 12.0 }, // Club del giardino (grass)
  horseshoe: { x: 20.1, z: 10.05 }, // Palazzetto (indoor)
  club: { x: 21.6, z: 11.9 }, // Circolo dei Pini (clay): same run-off as the old Arena antica
};
export const innerOf = (plan: Plan): Inner => INNERS[plan as BowlPlan];

/** True when a round prop of radius r at (x, z) stays inside the front wall line of the bowl (A6 layout check). */
export function insideBowl(plan: Plan, x: number, z: number, r = 0): boolean {
  const inner = innerOf(plan);
  const ax = Math.abs(x);
  const az = Math.abs(z);
  if (ax + r > inner.x || az + r > inner.z) return false;
  const diag = Math.SQRT2 * r;
  if (plan === 'oval') return ((ax + r) / inner.x) ** OVAL_P + ((az + r) / inner.z) ** OVAL_P <= 1 + 1e-9;
  if (plan === 'octagon') return ax + az + diag <= inner.x + inner.z - CHAMFER + 1e-9;
  if (plan === 'horseshoe' && ax + az > inner.x + inner.z - HS_CHAMFER) return ax + az + diag <= inner.x + inner.z - HS_CHAMFER + 1e-9;
  return true; // rectangle, club and the straight parts of the other plans
}
const CHAMFER = 5.4; // corner cut of the octagon
export const RECT_GAP = 4.2; // open corner: metres each stand stops short of the rectangle corner
const HS_CHAMFER = 5.0; // corner cut of the two far corners of the horseshoe
const OVAL_P = 2.15; // superellipse exponent: 2 = ellipse, higher = boxier oval
const OVAL_N = 72; // segments round the oval
export const OVAL_SPLIT = (Math.PI * 2) / 3; // tall rings end exactly on a sampled vertex (+-120 deg)

export type E = {
  ax: number; az: number; bx: number; bz: number; // start and end of the edge
  nx: number; nz: number; // outward normal
  len: number;
  mx: number; mz: number; // midpoint
  face: number; // yaw so a seat (local +z) faces the court
  yaw: number; // yaw so a box's local x runs along the edge
  side: SideName; // which side of the venue this edge belongs to
  straight: boolean; // true on the straights and the oval, false on octagon corners
  at: number; // length of the loop before this edge (m)
};

/** Point on the oval at offset `off` (m from the wall line) and angle `th`: 0 = far end (+x), PI/2 = left (+z). */
export function ovalPoint(off: number, th: number): [number, number] {
  const a = INNERS.oval.x + off;
  const b = INNERS.oval.z + off;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return [Math.sign(c) * Math.abs(c) ** (2 / OVAL_P) * a, Math.sign(s) * Math.abs(s) ** (2 / OVAL_P) * b];
}

// Side of the oval by angle: far end near 0, left long side 0.85..120 deg, right long side -120..-0.85 deg, near end the rest.
function ovalSide(th: number): SideName {
  const a = Math.abs(th);
  if (a < 0.85) return 'far';
  if (a > OVAL_SPLIT - 1e-6) return 'near';
  return th > 0 ? 'left' : 'right';
}

function edge(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, side: SideName, straight: boolean, at: number): E {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  return {
    ax, az, bx, bz, nx, nz, len,
    mx: (ax + bx) / 2, mz: (az + bz) / 2,
    face: Math.atan2(-nx, -nz),
    yaw: Math.atan2(-dz / len, dx / len),
    side, straight, at,
  };
}

/** Closed loop of edges `off` metres outside the wall line. */
export function loop(plan: Plan, off: number): E[] {
  if (plan === 'oval') {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < OVAL_N; i++) {
      const th = -Math.PI + (i / OVAL_N) * Math.PI * 2;
      const [x, z] = ovalPoint(off, th);
      pts.push([x, z, th]);
    }
    const out: E[] = [];
    let at = 0;
    for (let i = 0; i < OVAL_N; i++) {
      const p = pts[i]!;
      const q = pts[(i + 1) % OVAL_N]!;
      let nx = (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]);
      let nz = -(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (nx * (p[0] + q[0]) + nz * (p[1] + q[1]) < 0) { nx = -nx; nz = -nz; } // outward from the centre
      let th = p[2] + Math.PI / OVAL_N;
      if (th > Math.PI) th -= Math.PI * 2;
      const e = edge(p[0], p[1], q[0], q[1], nx, nz, ovalSide(th), true, at);
      at += e.len;
      out.push(e);
    }
    return out;
  }
  const inner = innerOf(plan);
  if (plan === 'club') {
    // Four straight edges round the rectangle, no corner arms: the low wall follows the front wall line.
    const hx = inner.x + off;
    const hz = inner.z + off;
    const raw: [number, number, number, number, number, number, SideName][] = [
      [hx, -hz, hx, hz, 1, 0, 'far'],
      [hx, hz, -hx, hz, 0, 1, 'left'],
      [-hx, hz, -hx, -hz, -1, 0, 'near'],
      [-hx, -hz, hx, -hz, 0, -1, 'right'],
    ];
    const out: E[] = [];
    let at = 0;
    for (const [ax, az, bx, bz, nx, nz, side] of raw) {
      const e = edge(ax, az, bx, bz, nx, nz, side, true, at);
      at += e.len;
      out.push(e);
    }
    return out;
  }
  if (plan === 'rectangle') {
    // Rectangle: per side a middle straight stand edge (straight: true) between two short corner arms
    // (straight: false) that belong to the front wall and ad ribbon. 12 edges, closed loop.
    const hx = inner.x + off;
    const hz = inner.z + off;
    const g = RECT_GAP;
    const raw: [number, number, number, number, number, number, boolean][] = [
      [hx, -hz, hx, -hz + g, 1, 0, false], [hx, -hz + g, hx, hz - g, 1, 0, true], [hx, hz - g, hx, hz, 1, 0, false],
      [hx, hz, hx - g, hz, 0, 1, false], [hx - g, hz, -hx + g, hz, 0, 1, true], [-hx + g, hz, -hx, hz, 0, 1, false],
      [-hx, hz, -hx, hz - g, -1, 0, false], [-hx, hz - g, -hx, -hz + g, -1, 0, true], [-hx, -hz + g, -hx, -hz, -1, 0, false],
      [-hx, -hz, -hx + g, -hz, 0, -1, false], [-hx + g, -hz, hx - g, -hz, 0, -1, true], [hx - g, -hz, hx, -hz, 0, -1, false],
    ];
    const out: E[] = [];
    let at = 0;
    for (const [ax, az, bx, bz, nx, nz, straight] of raw) {
      const side: SideName = Math.abs(nx) >= Math.abs(nz) ? (nx < 0 ? 'near' : 'far') : nz > 0 ? 'left' : 'right';
      const e = edge(ax, az, bx, bz, nx, nz, side, straight, at);
      at += e.len;
      out.push(e);
    }
    return out;
  }
  if (plan === 'horseshoe') {
    // Horseshoe: far straight, two chamfered far corners, both long sides, and the near side (front wall only:
    // bowl.ts builds no stands there). 6 edges, closed loop.
    const hx = inner.x + off;
    const hz = inner.z + off;
    const c = HS_CHAMFER + (2 - Math.SQRT2) * off;
    const s = Math.SQRT1_2;
    const raw: [number, number, number, number, number, number, boolean][] = [
      [hx, -(hz - c), hx, hz - c, 1, 0, true],
      [hx, hz - c, hx - c, hz, s, s, false],
      [hx - c, hz, -hx, hz, 0, 1, true],
      [-hx, hz, -hx, -hz, -1, 0, true],
      [-hx, -hz, hx - c, -hz, 0, -1, true],
      [hx - c, -hz, hx, -(hz - c), s, -s, false],
    ];
    const out: E[] = [];
    let at = 0;
    for (const [ax, az, bx, bz, nx, nz, straight] of raw) {
      const side: SideName = Math.abs(nx) > Math.abs(nz) + 1e-9 ? (nx < 0 ? 'near' : 'far') : Math.abs(nz) > Math.abs(nx) + 1e-9 ? (nz > 0 ? 'left' : 'right') : 'far';
      const e = edge(ax, az, bx, bz, nx, nz, side, straight, at);
      at += e.len;
      out.push(e);
    }
    return out;
  }
  // Octagon: four straights and four chamfered corners.
  const hx = inner.x + off;
  const hz = inner.z + off;
  const c = CHAMFER + (2 - Math.SQRT2) * off;
  const s = Math.SQRT1_2;
  const raw: [number, number, number, number, number, number, boolean][] = [
    [hx, -(hz - c), hx, hz - c, 1, 0, true],
    [hx, hz - c, hx - c, hz, s, s, false],
    [hx - c, hz, -(hx - c), hz, 0, 1, true],
    [-(hx - c), hz, -hx, hz - c, -s, s, false],
    [-hx, hz - c, -hx, -(hz - c), -1, 0, true],
    [-hx, -(hz - c), -(hx - c), -hz, -s, -s, false],
    [-(hx - c), -hz, hx - c, -hz, 0, -1, true],
    [hx - c, -hz, hx, -(hz - c), s, -s, false],
  ];
  const out: E[] = [];
  let at = 0;
  for (const [ax, az, bx, bz, nx, nz, straight] of raw) {
    const side: SideName = Math.abs(nx) >= Math.abs(nz) ? (nx < 0 ? 'near' : 'far') : nz > 0 ? 'left' : 'right';
    const e = edge(ax, az, bx, bz, nx, nz, side, straight, at);
    at += e.len;
    out.push(e);
  }
  return out;
}
