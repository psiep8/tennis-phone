// Cantilever roof over one long side of an oval bowl: a steel wing that starts at the back of the
// upper tier and overhangs the seats toward the court, with radial ribs underneath and back columns.
import * as THREE from 'three';
import { ovalPoint } from './bowlPlan.ts';
import { box, quad, type Pts } from './bowlSweep.ts';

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

/** Roof colour material of the oval bowl wing. */
export function roofMaterial(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.22, side: THREE.DoubleSide });
}
