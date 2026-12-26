// Photographed clay and grass grounds, built only from free CC0 GLB assets (Poly Haven, see assets/CREDITS.md):
// - ground-clay.glb: fine red sand photo (Poly Haven "Red Sand", CC0) with normal and roughness maps, tinted brick
//   red (tiled every 2.4 m);
// - ground-lawn.glb / ground-worn.glb: real lawn photo texture and a worn mossy lawn for the outer ground;
// - grass-tufts.glb: four crossed-card grass tufts cut from "Grass Medium 01" (1.1 million blades photo atlas),
//   scattered by the thousand on the court and around it so the lawn is never a flat green plane;
// - drawMarkings() from court.ts adds mowing stripes, raked clay streaks, worn baseline patches and the lines.
// Small 3D clay crumbs (flat-shaded pebbles) add relief to the clay near the camera.
import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gltfLoader } from './gltf.ts';
import { COURT, courtWorld } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { drawMarkings } from './court.ts';

export type NatureView = { dispose(): void; setTufts(on: boolean): void };

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Court half sizes (physical coordinates).
const HALF_L = COURT.length / 2;
const HALF_D = COURT.doublesWidth / 2;
const HALF_S = COURT.singlesWidth / 2;

/** Load a ground GLB and return its PBR material (base colour + normal + roughness photo maps, tiling). */
async function loadGround(loader: GLTFLoader, base: string, file: string): Promise<THREE.MeshStandardMaterial | null> {
  const gltf = await loader.loadAsync(`${base}models/nature/${file}`).catch(() => null);
  if (!gltf) return null;
  let found: THREE.MeshStandardMaterial | null = null;
  gltf.scene.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!found && m.isMesh && (m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) found = m.material as THREE.MeshStandardMaterial;
  });
  if (!found) return null;
  const mat = (found as THREE.MeshStandardMaterial).clone();
  for (const t of [mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap]) {
    if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  if (mat.map) mat.map.anisotropy = 8;
  mat.metalness = 0;
  mat.roughness = 1;
  mat.side = THREE.FrontSide;
  mat.transparent = false;
  return mat;
}

/** Hide the drawn placeholder floor and ground (court.ts) when a photographed ground takes over. */
function hideDrawnGround(court: THREE.Group): void {
  court.traverse((o) => {
    if (o.userData.groundLayer) o.visible = false;
  });
}

/**
 * A ground plane centered on the origin whose UVs are world metres / tile size, so every plane (outer ground,
 * surround, court) tiles the same photo continuously, whatever its size.
 */
function addPlane(court: THREE.Group, added: THREE.Mesh[], w: number, d: number, tile: number, y: number, mat: THREE.Material, uvShift = 0): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, d);
  const pos = geo.attributes.position!;
  const uv = geo.attributes.uv!;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tile + uvShift, pos.getY(i) / tile + uvShift * 0.7);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  court.add(mesh);
  added.push(mesh);
  return mesh;
}

/** Transparent marking layer (stripes / rake streaks, worn patches, white lines) over the photo ground. */
function addMarkings(court: THREE.Group, added: THREE.Mesh[], surface: 'clay' | 'grass'): THREE.Mesh {
  const { w: WORLD_W, d: WORLD_D } = courtWorld(surface); // A6: same court world as court.ts
  const tex = new THREE.CanvasTexture(drawMarkings(surface));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    roughness: 0.95,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W, WORLD_D), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = surface === 'clay' ? 0.016 : 0.012;
  mesh.renderOrder = 2;
  court.add(mesh);
  added.push(mesh);
  return mesh;
}

async function dressClay(court: THREE.Group, base: string): Promise<NatureView> {
  const { w: WORLD_W, d: WORLD_D } = courtWorld('clay'); // A6: run-off of the Arena antica
  const loader = gltfLoader();
  const clay = await loadGround(loader, base, 'ground-clay.glb');
  if (!clay) return { dispose() {}, setTufts() {} };
  hideDrawnGround(court);
  const added: THREE.Mesh[] = [];
  const disposed: (THREE.Material | THREE.BufferGeometry | THREE.Texture)[] = [clay];

  // Tints (linear multipliers over the brownish-red sand photo): swept playing area is the cleanest and reddest,
  // the surround slightly darker, the outer ground in the shade.
  const swept = clay.clone();
  swept.color.setRGB(1.55, 0.92, 0.86); // Tappa 4: brick red on fine sand, less brown than the old mud scan
  const surround = clay.clone();
  surround.color.setRGB(1.25, 0.78, 0.74);
  const outer = clay.clone();
  outer.color.setRGB(0.72, 0.46, 0.44);
  disposed.push(swept, surround, outer);
  const TILE = 2.4; // metres covered by one 2K tile of sand photo (the scan is 3 m wide; 2.4 m hides the repeat)
  // Outer ground: a huge textured plain (520 x 520 m) that runs past the fog limit, so the terrain melts into the
  // horizon haze and no rectangle edge is visible (the far scenery sits on it).
  addPlane(court, added, 520, 520, TILE * 1.5, -0.02, outer);
  addPlane(court, added, WORLD_W, WORLD_D, TILE, 0, surround);
  addPlane(court, added, COURT.length, COURT.doublesWidth, TILE, 0.006, swept, 0.31);
  addMarkings(court, added, 'clay');

  // ---- Loose clay crumbs: small flat-shaded pebbles catching the low sun (one instanced draw call). ----
  const rnd = seeded(55119);
  const crumbGeo = new THREE.IcosahedronGeometry(0.5, 0);
  const crumbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, flatShading: true });
  disposed.push(crumbGeo, crumbMat);
  const N = 560;
  const crumbs = new THREE.InstancedMesh(crumbGeo, crumbMat, N);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const E = new THREE.Euler();
  const C = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x: number;
    let z: number;
    if (i % 4 === 0) {
      // on the playing area, denser near both baselines and along the sidelines
      const pick = rnd();
      if (pick < 0.45) {
        const side = rnd() < 0.5 ? 1 : -1;
        x = side * (HALF_L - 0.2 - rnd() * 2.6);
        z = (rnd() * 2 - 1) * (HALF_D - 0.1);
      } else if (pick < 0.8) {
        const side = rnd() < 0.5 ? 1 : -1;
        x = (rnd() * 2 - 1) * (HALF_L - 0.2);
        z = side * (HALF_S - 0.3 - rnd() * 1.6);
      } else {
        x = (rnd() * 2 - 1) * (HALF_L - 0.3);
        z = (rnd() * 2 - 1) * (HALF_D - 0.3);
      }
    } else {
      // in the surround
      const pick = rnd();
      if (pick < 0.6) {
        const side = rnd() < 0.5 ? 1 : -1;
        x = (rnd() * 2 - 1) * (WORLD_W / 2 - 0.2);
        z = side * (HALF_D + 0.15 + rnd() * (WORLD_D / 2 - HALF_D - 0.3));
      } else {
        const side = rnd() < 0.5 ? 1 : -1;
        x = side * (HALF_L + 0.15 + rnd() * (WORLD_W / 2 - HALF_L - 0.3));
        z = (rnd() * 2 - 1) * (WORLD_D / 2 - 0.2);
      }
    }
    const s = 0.022 + rnd() * 0.05;
    E.set(rnd() * 0.8, rnd() * Math.PI * 2, rnd() * 0.8);
    Q.setFromEuler(E);
    M.compose(new THREE.Vector3(x, 0.004 + rnd() * 0.012, z), Q, new THREE.Vector3(s, s * (0.45 + rnd() * 0.35), s * (0.7 + rnd() * 0.5)));
    crumbs.setMatrixAt(i, M);
    const v = 0.82 + rnd() * 0.36;
    C.setRGB(0.6 * v, 0.29 * v * (0.9 + rnd() * 0.2), 0.19 * v * (0.85 + rnd() * 0.3));
    crumbs.setColorAt(i, C);
  }
  crumbs.instanceMatrix.needsUpdate = true;
  if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
  crumbs.receiveShadow = true;
  crumbs.castShadow = false;
  crumbs.computeBoundingSphere();
  court.add(crumbs);

  const crumbsMesh = crumbs;
  return {
    dispose() {
      for (const m of added) court.remove(m);
      court.remove(crumbsMesh);
      crumbsMesh.dispose();
      for (const d of disposed) d.dispose();
    },
    setTufts() {},
  };
}

async function dressGrass(court: THREE.Group, base: string): Promise<NatureView> {
  const { w: WORLD_W, d: WORLD_D } = courtWorld('grass'); // A6: run-off of the Club del giardino
  const loader = gltfLoader();
  const [lawn, tuftsGltf] = await Promise.all([
    loadGround(loader, base, 'ground-lawn.glb'),
    loader.loadAsync(`${base}models/nature/grass-tufts.glb`).catch(() => null),
  ]);
  if (!lawn) return { dispose() {}, setTufts() {} };
  hideDrawnGround(court);
  const added: THREE.Mesh[] = [];
  const disposed: (THREE.Material | THREE.BufferGeometry | THREE.Texture)[] = [lawn];

  // The leafy-grass photo is a sunny yellow-green lawn: push it toward the rich mown green of a grass court.
  const field = lawn.clone();
  field.color.setRGB(0.3, 0.86, 0.42); // Tappa 2: deeper, richer lawn (was pale yellow-green)
  const outer = lawn.clone();
  outer.color.setRGB(0.2, 0.46, 0.26);
  disposed.push(field, outer);
  const TILE = 2.0; // metres covered by one 2K tile of lawn photo
  // Outer ground: a huge textured plain (520 x 520 m) that runs past the fog limit, so the lawn melts into the
  // horizon haze and no rectangle edge is visible (the far scenery sits on it).
  addPlane(court, added, 520, 520, TILE * 1.4, -0.02, outer);
  addPlane(court, added, WORLD_W, WORLD_D, TILE, 0, field);
  addMarkings(court, added, 'grass');

  // ---- Real grass tufts (crossed alpha cards cut from Poly Haven "Grass Medium 01"), instanced by the thousand. ----
  const rnd = seeded(77003);
  const inst: THREE.InstancedMesh[] = [];
  if (tuftsGltf) {
    const parts: { key: string; geo: THREE.BufferGeometry }[] = [];
    let mat: THREE.MeshStandardMaterial | null = null;
    tuftsGltf.scene.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      if (!mat) {
        mat = src.clone();
        mat.transparent = false;
        mat.alphaTest = 0.36;
        mat.depthWrite = true;
        mat.side = THREE.FrontSide; // every card has both windings with the up normal, so all faces are lit
        mat.roughness = 0.95;
        mat.metalness = 0;
        mat.normalMap = null;
        mat.roughnessMap = null;
        mat.metalnessMap = null;
        if (mat.map) mat.map.anisotropy = 4;
      }
      parts.push({ key: m.name || (n.parent?.name ?? ''), geo: m.geometry });
    });
    if (mat && parts.length > 0) {
      const tuftMat = mat as THREE.MeshStandardMaterial;
      disposed.push(tuftMat);
      // Lists of placements per card kind: a, b, c = tufts; d = tall long blades.
      type Spot = { x: number; z: number; yaw: number; w: number; h: number };
      const lists: Record<string, Spot[]> = { a: [], b: [], c: [], d: [] };
      const pickKind = (): 'a' | 'b' | 'c' => {
        const r = rnd();
        return r < 0.42 ? 'a' : r < 0.78 ? 'b' : 'c';
      };
      const wornAt = (x: number, z: number): boolean => {
        // dusty worn zones at the baselines: fewer blades there
        for (const bx of [-HALF_L, HALF_L]) {
          for (const [bz, rad] of [[0, 1.9], [-2.5, 1.05], [2.5, 1.05]] as [number, number][]) {
            const dx = x - bx;
            const dz = z - bz;
            if (dx * dx + dz * dz < rad * rad) return true;
          }
        }
        return false;
      };
      const ring = (): [number, number] => {
        if (rnd() < 0.6) {
          const side = rnd() < 0.5 ? 1 : -1;
          return [(rnd() * 2 - 1) * (WORLD_W / 2 - 0.05), side * (HALF_D + 0.12 + rnd() * (WORLD_D / 2 - HALF_D - 0.2))];
        }
        const side = rnd() < 0.5 ? 1 : -1;
        return [side * (HALF_L + 0.12 + rnd() * (WORLD_W / 2 - HALF_L - 0.2)), (rnd() * 2 - 1) * (WORLD_D / 2 - 0.05)];
      };
      // 1) Court: short fine mown blades all over (2-4 cm), thinner in the worn zones. Diet S4: fewer tufts
      // (each one costs 16 triangles), the photo lawn carries the rest of the green.
      for (let i = 0; i < 3000; i++) {
        const x = (rnd() * 2 - 1) * (HALF_L + 0.5);
        const z = (rnd() * 2 - 1) * (HALF_D + 0.5);
        if (wornAt(x, z) && rnd() < 0.82) continue;
        const w = 0.055 + rnd() * 0.06;
        lists[pickKind()]!.push({ x, z, yaw: rnd() * Math.PI * 2, w, h: w * (0.32 + rnd() * 0.16) });
      }
      // 2) Along the lines (sidelines, baselines, service lines): slightly ragged edges where the mower leaves blades.
      for (let i = 0; i < 600; i++) {
        const pick = rnd();
        let x: number;
        let z: number;
        if (pick < 0.4) {
          const side = rnd() < 0.5 ? 1 : -1;
          x = (rnd() * 2 - 1) * (HALF_L + 0.3);
          z = side * (rnd() < 0.5 ? HALF_S : HALF_D) + (rnd() - 0.5) * 0.5;
        } else if (pick < 0.7) {
          const side = rnd() < 0.5 ? 1 : -1;
          x = side * HALF_L + (rnd() - 0.5) * 0.6;
          z = (rnd() * 2 - 1) * (HALF_D + 0.2);
        } else {
          x = (rnd() * 2 - 1) * COURT.serviceLine;
          z = (rnd() * 2 - 1) * (HALF_D + 0.15);
        }
        const w = 0.06 + rnd() * 0.06;
        lists[pickKind()]!.push({ x, z, yaw: rnd() * Math.PI * 2, w, h: w * (0.32 + rnd() * 0.16) });
      }
      // 3) Surround: fuller, slightly taller tufts.
      for (let i = 0; i < 1500; i++) {
        const [x, z] = ring();
        const w = 0.16 + rnd() * 0.18;
        lists[pickKind()]!.push({ x, z, yaw: rnd() * Math.PI * 2, w, h: w * (0.42 + rnd() * 0.24) });
      }
      // 4) Surround: tall long blades (rougher grass outside the court).
      for (let i = 0; i < 500; i++) {
        const [x, z] = ring();
        const w = 0.24 + rnd() * 0.22;
        lists.d!.push({ x, z, yaw: rnd() * Math.PI * 2, w, h: w * (0.6 + rnd() * 0.3) });
      }
      const M = new THREE.Matrix4();
      const Q = new THREE.Quaternion();
      const Y = new THREE.Vector3(0, 1, 0);
      const C = new THREE.Color();
      for (const part of parts) {
        const t = /-([abcd])$/.exec(part.key)?.[1] ?? (/tuft_?([abcd])$/i.exec(part.key)?.[1] ?? '').toLowerCase();
        const spots = lists[t];
        if (!spots || spots.length === 0) continue;
        const im = new THREE.InstancedMesh(part.geo, tuftMat, spots.length);
        spots.forEach((s, i) => {
          Q.setFromAxisAngle(Y, s.yaw);
          M.compose(new THREE.Vector3(s.x, 0.003 + rnd() * 0.004, s.z), Q, new THREE.Vector3(s.w, s.h, s.w));
          im.setMatrixAt(i, M);
          const v = 0.74 + rnd() * 0.26;
          C.setRGB(v * (0.86 + rnd() * 0.08), v * (0.97 + rnd() * 0.06), v * (0.7 + rnd() * 0.12));
          im.setColorAt(i, C);
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.castShadow = false;
        im.receiveShadow = false;
        im.frustumCulled = true;
        im.computeBoundingSphere();
        court.add(im);
        inst.push(im);
      }
    }
  }

  return {
    dispose() {
      for (const m of added) court.remove(m);
      for (const im of inst) court.remove(im);
      for (const d of disposed) d.dispose();
    },
    setTufts(on: boolean) {
      for (const im of inst) im.visible = on;
    },
  };
}

export async function dressNature(court: THREE.Group, base: string, surface: SurfaceName): Promise<NatureView> {
  if (surface === 'grass') return dressGrass(court, base);
  if (surface === 'clay') return dressClay(court, base);
  return { dispose() {}, setTufts() {} };
}
