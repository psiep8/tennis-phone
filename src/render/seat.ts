// Light molded stadium seat (diet S4): one curved shell (bucket pan + raked backrest) drawn double-sided
// (the bowl material is DoubleSide): 3 profile rows x 3 columns = 8 triangles per seat instead of 156.
// Origin on the step, the sitter faces +z (toward the court); the backrest is on -z.
import * as THREE from 'three';

// Profile from the front lip of the pan up to the top of the backrest: [z, y, half width, side wrap] in metres.
const PROFILE: [number, number, number, number][] = [
  [0.26, 0.392, 0.18, 0.02], // front lip, narrower and dipped
  [-0.16, 0.50, 0.218, 0.05], // hinge curve between pan and backrest
  [-0.238, 0.852, 0.132, 0.03], // rounded top of the backrest
];
const U = [-1, 0, 1];

function point(i: number, j: number): THREE.Vector3 {
  const [z, y, hw, wrap] = PROFILE[i]!;
  const u = U[j]!;
  // Side wrap: the edges curl toward the sitter, so the shell is a bucket, not a flat board.
  return new THREE.Vector3(u * hw, y, z + wrap * u * u);
}

/** One light seat shell: `seatGeometry()` is shared by every instance of the seat InstancedMesh. */
export function seatGeometry(): THREE.BufferGeometry {
  const R = PROFILE.length;
  const C = U.length;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < R; i++) {
    for (let j = 0; j < C; j++) {
      const p = point(i, j);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < C - 1; j++) {
      const a = i * C + j;
      const b = a + 1;
      const c = a + C;
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
