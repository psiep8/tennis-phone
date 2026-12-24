// Roofs of the bowl builder:
// - cantilever roof over one long side of an oval bowl: a steel wing that starts at the back of the
//   upper tier and overhangs the seats toward the court, with radial ribs underneath and back columns;
// - pitched canopy over a rectangular stand (Club del giardino): two slopes on thin steel poles.
import * as THREE from 'three';
import { ovalPoint, type E } from './bowlPlan.ts';
import { box, quad, type Pts } from './bowlSweep.ts';
import { pbrMaterial, type PbrLibrary } from './pbr.ts';

const TH0 = 0.6; // first angle of the roof (rad): the left long side runs from 0.85 to 2.1
const TH1 = 2.38; // last angle
const N = 24; // segments along the arc
const OVERHANG = 11.8; // how far the wing reaches toward the court (m)
const BACK = 0.7; // how far it sticks out past the back wall (m)
const DROP = 4.2; // inner edge height below the top of the upper tier (m)
const RISE = 1.9; // outer edge height above the top of the upper tier (m)
const HALF = 0.17; // half slab thickness (m)

/** Append the cantilever roof around the oval to `out` (callers merge it into one mesh). */
export function cantileverRoof(out: Pts, outerOff: number, topY: number): void {
  const offIn = outerOff - OVERHANG;
  const offOut = outerOff + BACK;
  const yIn = topY - DROP;
  const yOut = topY + RISE;
  const yAt = (off: number): number => yIn + ((yOut - yIn) * (off - offIn)) / (offOut - offIn);
  for (let i = 0; i < N; i++) {
    const a = TH0 + ((TH1 - TH0) * i) / N;
    const b = TH0 + ((TH1 - TH0) * (i + 1)) / N;
    const A = ovalPoint(offIn, a);
    const B = ovalPoint(offIn, b);
    const C = ovalPoint(offOut, b);
    const D = ovalPoint(offOut, a);
    // top, bottom, inner edge (toward the court), outer edge
    quad(out, [A[0], yIn + HALF, A[1]], [B[0], yIn + HALF, B[1]], [C[0], yOut + HALF, C[1]], [D[0], yOut + HALF, D[1]]);
    quad(out, [A[0], yIn - HALF, A[1]], [B[0], yIn - HALF, B[1]], [C[0], yOut - HALF, C[1]], [D[0], yOut - HALF, D[1]]);
    quad(out, [A[0], yIn - HALF, A[1]], [B[0], yIn - HALF, B[1]], [B[0], yIn + HALF, B[1]], [A[0], yIn + HALF, A[1]]);
    quad(out, [D[0], yOut - HALF, D[1]], [C[0], yOut - HALF, C[1]], [C[0], yOut + HALF, C[1]], [D[0], yOut + HALF, D[1]]);
  }
  // End caps of the slab at the two ends of the wing.
  for (const th of [TH0, TH1]) {
    const A = ovalPoint(offIn, th);
    const D = ovalPoint(offOut, th);
    quad(out, [A[0], yIn - HALF, A[1]], [D[0], yOut - HALF, D[1]], [D[0], yOut + HALF, D[1]], [A[0], yIn + HALF, A[1]]);
  }
  // Radial ribs under the slab and steel columns at the back, from the ground up to the wing.
  const ribs = 7;
  for (let k = 0; k < ribs; k++) {
    const th = TH0 + 0.1 + ((TH1 - TH0 - 0.2) * k) / (ribs - 1);
    const A = ovalPoint(offIn + 0.7, th);
    const D = ovalPoint(offOut - 0.25, th);
    const dx = D[0] - A[0];
    const dz = D[1] - A[1];
    const L = Math.hypot(dx, dz);
    const y = (yAt(offIn + 0.7) + yAt(offOut - 0.25)) / 2 - HALF - 0.2;
    box(out, L, 0.4, 0.22, (A[0] + D[0]) / 2, y, (A[1] + D[1]) / 2, Math.atan2(-dz, dx));
  }
  const cols = 4;
  for (let k = 0; k < cols; k++) {
    const th = TH0 + 0.22 + ((TH1 - TH0 - 0.44) * k) / (cols - 1);
    const P = ovalPoint(offOut - 0.32, th);
    const h = yOut - HALF;
    box(out, 0.34, h, 0.34, P[0], h / 2, P[1]);
  }
}

/** Roof material of the bowl roofs: painted corrugated metal photo tinted with the venue roof colour. */
export function roofMaterial(color: number, lib: PbrLibrary = {}): THREE.MeshStandardMaterial {
  return pbrMaterial(lib, 'metal', { color, roughness: 0.68, metalness: 0.3, side: THREE.DoubleSide, gain: 1.5 });
}

// Pitched canopy: front eave over the first row, ridge above the back half, back eave behind the back wall.
const CAN_F = 0.35; // front eave offset from the front wall line (m)
const CAN_BACK = 0.85; // back eave overhang behind the back wall (m)
const CAN_HALF = 0.09; // slab half thickness (m)

/** Append a gabled canopy on poles over one rectangular stand. `e` is the stand edge on the front wall line. */
export function gableCanopy(out: Pts, e: E, backOff: number, top: number, firstY: number): void {
  const offB = backOff + CAN_BACK;
  const offR = CAN_F + (offB - CAN_F) * 0.58;
  const yF = top + 1.5;
  const yR = top + 3.7;
  const yB = top + 2.4;
  const P = (t: number, off: number, y: number): [number, number, number] => [
    e.ax + (e.bx - e.ax) * t + e.nx * off, y, e.az + (e.bz - e.az) * t + e.nz * off,
  ];
  // Two slopes; each is a thin slab with a top face, an underside, thin edges and closed gable ends.
  const slopes: [number, number, number, number][] = [[CAN_F, yF, offR, yR], [offR, yR, offB, yB]];
  for (const [oA, yA, oB, yB2] of slopes) {
    const A0 = P(0, oA, yA), B0 = P(1, oA, yA), B1 = P(1, oB, yB2), A1 = P(0, oB, yB2);
    const up = (p: [number, number, number]): [number, number, number] => [p[0], p[1] + CAN_HALF, p[2]];
    const dn = (p: [number, number, number]): [number, number, number] => [p[0], p[1] - CAN_HALF, p[2]];
    quad(out, up(A0), up(B0), up(B1), up(A1)); // top
    quad(out, dn(A0), dn(B0), dn(B1), dn(A1)); // underside
    quad(out, up(A0), up(B0), dn(B0), dn(A0)); // low edge
    quad(out, up(A1), up(B1), dn(B1), dn(A1)); // high edge
    quad(out, up(A0), up(A1), dn(A1), dn(A0)); // gable end at t = 0
    quad(out, up(B0), up(B1), dn(B1), dn(B0)); // gable end at t = 1
  }
  // Ridge cap.
  const rm = P(0.5, offR, yR + CAN_HALF + 0.03);
  box(out, e.len + 0.12, 0.1, 0.52, rm[0], rm[1], rm[2], e.yaw);
  // Thin square poles: front row behind the front wall, and behind the back wall under the back eave.
  const yOn = (off: number): number => (off <= offR ? yF + ((yR - yF) * (off - CAN_F)) / (offR - CAN_F) : yR + ((yB - yR) * (off - offR)) / (offB - offR));
  const pole = (t: number, off: number, y0: number) => {
    const [x, , z] = P(t, off, 0);
    const h = Math.max(0.1, yOn(off) - CAN_HALF - y0);
    box(out, 0.11, h, 0.11, x, y0 + h / 2, z, e.yaw);
  };
  const front = Math.max(3, Math.round(e.len / 7));
  for (let i = 0; i < front; i++) pole((i + 0.5) / front, CAN_F + 0.08, firstY);
  const back = Math.max(3, Math.round(e.len / 5.5));
  for (let i = 0; i < back; i++) pole((i + 0.5) / back, backOff + 0.62, 0);
}
