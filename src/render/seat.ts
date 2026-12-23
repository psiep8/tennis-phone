// Realistic molded stadium seat: one thick curved plastic shell (bucket pan + raked backrest, rounded top),
// built as an indexed geometry so it shades smooth, and placed as a single InstancedMesh on every step.
// Origin on the step, the sitter faces +z (toward the court); the backrest is on -z.
import * as THREE from 'three';

// Profile from the front lip of the pan up to the top of the backrest: [z, y, half width, side wrap] in metres.
const PROFILE: [number, number, number, number][] = [
  [0.26, 0.392, 0.18, 0.02], // front lip, narrower and dipped
  [0.225, 0.424, 0.212, 0.032],
  [0.09, 0.435, 0.229, 0.04], // pan
  [-0.06, 0.428, 0.229, 0.042],
  [-0.15, 0.485, 0.218, 0.05], // hinge curve
  [-0.19, 0.615, 0.212, 0.052], // lower back
  [-0.22, 0.76, 0.196, 0.048], // upper back
  [-0.238, 0.852, 0.132, 0.03], // rounded top
];
const U = [-1, -0.55, 0, 0.55, 1];
const THICK = 0.036; // shell thickness (m)

function point(i: number, j: number): THREE.Vector3 {
  const [z, y, hw, wrap] = PROFILE[i]!;
  const u = U[j]!;
  // Side wrap: the edges curl toward the sitter, so the shell is a bucket, not a flat board.
  return new THREE.Vector3(u * hw, y, z + wrap * u * u);
}

function normalAt(i: number, j: number, P: THREE.Vector3[][]): THREE.Vector3 {
  const i0 = Math.max(0, i - 1);
  const i1 = Math.min(PROFILE.length - 1, i + 1);
  const j0 = Math.max(0, j - 1);
  const j1 = Math.min(U.length - 1, j + 1);
  const du = P[i]![j1]!.clone().sub(P[i]![j0]!);
  const dv = P[i1]![j]!.clone().sub(P[i0]![j]!);
  return du.cross(dv).normalize(); // points to the sitter side (+y on the pan, +z on the backrest)
}

/** One seat shell: `seatGeometry()` is shared by every instance of the seat InstancedMesh. */
export function seatGeometry(): THREE.BufferGeometry {
  const R = PROFILE.length;
  const C = U.length;
  const P: THREE.Vector3[][] = [];
  for (let i = 0; i < R; i++) {
    P.push([]);
    for (let j = 0; j < C; j++) P[i]!.push(point(i, j));
  }
  const F: THREE.Vector3[][] = [];
  const B: THREE.Vector3[][] = [];
  for (let i = 0; i < R; i++) {
    F.push([]);
    B.push([]);
    for (let j = 0; j < C; j++) {
      const n = normalAt(i, j, P);
      F[i]!.push(P[i]![j]!.clone().addScaledVector(n, THICK / 2));
      B[i]!.push(P[i]![j]!.clone().addScaledVector(n, -THICK / 2));
    }
  }
  const pos: number[] = [];
  const idx: number[] = [];
  const add = (v: THREE.Vector3): number => {
    pos.push(v.x, v.y, v.z);
    return pos.length / 3 - 1;
  };
  // Smooth front and back shells.
  const fi: number[][] = [];
  const bi: number[][] = [];
  for (let i = 0; i < R; i++) {
    fi.push([]);
    bi.push([]);
    for (let j = 0; j < C; j++) {
      fi[i]!.push(add(F[i]![j]!));
      bi[i]!.push(add(B[i]![j]!));
    }
  }
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < C - 1; j++) {
      const a = fi[i]![j]!;
      const b = fi[i]![j + 1]!;
      const c = fi[i + 1]![j]!;
      const d = fi[i + 1]![j + 1]!;
      idx.push(a, b, d, a, d, c);
      const a2 = bi[i]![j]!;
      const b2 = bi[i]![j + 1]!;
      const c2 = bi[i + 1]![j]!;
      const d2 = bi[i + 1]![j + 1]!;
      idx.push(a2, d2, b2, a2, c2, d2);
    }
  }
  // Rim round the outline closes the shell edge (front lip, sides, rounded top).
  const outline: [number, number][] = [];
  for (let j = 0; j < C; j++) outline.push([0, j]);
  for (let i = 1; i < R; i++) outline.push([i, C - 1]);
  for (let j = C - 2; j >= 0; j--) outline.push([R - 1, j]);
  for (let i = R - 2; i >= 1; i--) outline.push([i, 0]);
  for (let k = 0; k < outline.length; k++) {
    const [i0, j0] = outline[k]!;
    const [i1, j1] = outline[(k + 1) % outline.length]!;
    const a = add(F[i0]![j0]!);
    const b = add(B[i0]![j0]!);
    const c = add(B[i1]![j1]!);
    const d = add(F[i1]![j1]!);
    idx.push(a, b, c, a, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
