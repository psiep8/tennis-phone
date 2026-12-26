// Real pine trees of the Circolo dei Pini: two CC0 trees made with EZ-Tree (MIT, https://github.com/dgreenheck/ez-tree,
// presets "Pine Large" and "Pine Medium"), exported to GLB by tools/ez-export.mjs, textures turned into WebP by
// tools/glb-webp.py and geometry compressed with gltfpack (public/models/nature/pine-tree-a.glb / pine-tree-b.glb,
// 19k triangles each, see assets/CREDITS.md). They stand around the low wall and behind the club house; trunks
// and leaf cards cast real shadows on the clay (alpha-tested leaf cards cast their own shape).
import * as THREE from 'three';
import { bakedGeometry, gltfLoader } from './gltf.ts';

type Spot = { kind: 'a' | 'b'; x: number; z: number; h: number; yaw: number };

/** Pines round the court (metres from the centre): hero pines behind the far wall, a belt along both sides. */
export const PINE_SPOTS: Spot[] = [
  // Far end: two big pines on the corners whose crowns shade the far corners of the clay, plus a few behind the house.
  { kind: 'a', x: 25.9, z: 9.8, h: 14.8, yaw: 0.4 },
  { kind: 'b', x: 26.2, z: -9.9, h: 15.4, yaw: 2.1 },
  { kind: 'b', x: 36.4, z: 8.6, h: 16.6, yaw: 1.2 },
  { kind: 'a', x: 37.2, z: -6.8, h: 17.2, yaw: 3.9 },
  { kind: 'a', x: 35.0, z: 1.4, h: 15.8, yaw: 5.0 },
  // Left long side (+z).
  { kind: 'b', x: 14.5, z: 17.6, h: 13.8, yaw: 0.9 },
  { kind: 'a', x: 6.2, z: 18.8, h: 14.9, yaw: 2.8 },
  { kind: 'b', x: -2.4, z: 17.2, h: 13.4, yaw: 4.1 },
  { kind: 'a', x: -10.6, z: 18.6, h: 15.3, yaw: 1.7 },
  { kind: 'b', x: -18.2, z: 17.8, h: 14.2, yaw: 5.6 },
  // Right long side (-z).
  { kind: 'a', x: 13.6, z: -18.4, h: 15.0, yaw: 3.3 },
  { kind: 'b', x: 5.4, z: -17.4, h: 13.6, yaw: 0.2 },
  { kind: 'a', x: -3.2, z: -18.9, h: 15.5, yaw: 1.1 },
  { kind: 'b', x: -11.4, z: -17.6, h: 14.0, yaw: 2.6 },
  { kind: 'a', x: -18.6, z: -18.4, h: 15.8, yaw: 4.8 },
  // Near corners, beside the main camera.
  { kind: 'b', x: -26.2, z: 13.4, h: 14.6, yaw: 2.0 },
  { kind: 'a', x: -27.0, z: -13.8, h: 15.2, yaw: 0.7 },
];

type Part = { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial };

/** Load one tree GLB, bake its node transforms and normalise it to a 1 m tall tree standing on the origin. */
async function loadTree(base: string, file: string): Promise<{ parts: Part[]; height: number; dispose(): void } | null> {
  const gltf = await gltfLoader()
    .loadAsync(`${base}models/nature/${file}`)
    .catch(() => null);
  if (!gltf) return null;
  gltf.scene.updateMatrixWorld(true);
  const raw: { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }[] = [];
  gltf.scene.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    raw.push({ geo: bakedGeometry(m.geometry, m.matrixWorld), mat: m.material as THREE.MeshStandardMaterial });
  });
  if (raw.length === 0) return null;
  const box = new THREE.Box3();
  for (const r of raw) {
    r.geo.computeBoundingBox();
    box.union(r.geo.boundingBox!);
  }
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const height = Math.max(0.01, size.y);
  const parts: Part[] = raw.map((r) => {
    r.geo.translate(-centre.x, -box.min.y, -centre.z);
    r.geo.scale(1 / height, 1 / height, 1 / height);
    const isLeaf = r.mat.name.toLowerCase().includes('leaves');
    const mat = r.mat.clone();
    mat.metalness = 0;
    mat.roughness = isLeaf ? 0.82 : 0.92;
    if (isLeaf) {
      mat.transparent = false;
      mat.alphaTest = 0.38; // crisp leaf cards, depth written, no sorting
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
    } else {
      mat.side = THREE.FrontSide;
    }
    if (mat.map) mat.map.anisotropy = 4;
    return { geo: r.geo, mat };
  });
  return {
    parts,
    height,
    dispose() {
      for (const p of parts) {
        p.geo.dispose();
        p.mat.dispose();
      }
    },
  };
}

/** Add the pines of the Circolo dei Pini to `court`: one InstancedMesh per tree part, shadows on. */
export async function addPines(court: THREE.Group, base: string): Promise<void> {
  const [a, b] = await Promise.all([loadTree(base, 'pine-tree-a.glb'), loadTree(base, 'pine-tree-b.glb')]);
  const group = new THREE.Group();
  group.name = 'club-pines';
  const C = new THREE.Color();
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  for (const kind of ['a', 'b'] as const) {
    const tree = kind === 'a' ? a : b;
    const spots = PINE_SPOTS.filter((s) => s.kind === kind);
    if (!tree || spots.length === 0) continue;
    for (const part of tree.parts) {
      const isLeaf = part.mat.name.toLowerCase().includes('leaves');
      const im = new THREE.InstancedMesh(part.geo, part.mat, spots.length);
      spots.forEach((s, i) => {
        Q.setFromAxisAngle(Y, s.yaw);
        const w = s.h * (0.9 + 0.22 * ((i * 37) % 7) / 7); // crown spread varies a little tree by tree
        M.compose(P.set(s.x, 0, s.z), Q, S.set(w, s.h, w));
        im.setMatrixAt(i, M);
        // Slight tone differences so no two crowns are the same green; the bark stays near its photo colour.
        const t = 0.86 + 0.18 * (((i * 53) % 11) / 11);
        if (isLeaf) im.setColorAt(i, C.setRGB(t * (0.94 + 0.08 * (((i * 29) % 5) / 5)), t, t * 0.9));
        else im.setColorAt(i, C.setRGB(t, t, t));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = true;
      im.receiveShadow = true;
      im.name = `pine-${kind}-${isLeaf ? 'leaves' : 'branches'}`;
      im.computeBoundingSphere();
      group.add(im);
    }
  }
  court.add(group);
}
