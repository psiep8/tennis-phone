// Real ground detail for grass and clay courts (models CC BY 4.0, see assets/CREDITS.md):
// grass: photographed tuft cards (grass pack) and small grass-blade fans scattered around and on the court;
// clay: photographic discs of dry clay soil laid over the drawn court with soft edges ("terriccio").
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';

export type NatureView = { dispose(): void };

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Strip a baked geometry to position + uv (non-indexed) so different clumps can be merged; normals point up like the ground. */
function cleanGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = geo.index ? geo.toNonIndexed() : geo;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', src.attributes.position!.clone());
  if (src.attributes.uv) out.setAttribute('uv', src.attributes.uv.clone());
  // Grass cards and flat ground patches must take the light from above, not from their edge-on faces.
  const upNormals = new Float32Array(src.attributes.position!.count * 3);
  for (let i = 1; i < upNormals.length; i += 3) upNormals[i] = 1;
  out.setAttribute('normal', new THREE.BufferAttribute(upNormals, 3));
  return out;
}

/** Centre a baked geometry on x/z and put its lowest point at y = 0. */
function groundGeo(geo: THREE.BufferGeometry): { geo: THREE.BufferGeometry; w: number; h: number } {
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  const cx = (b.min.x + b.max.x) / 2;
  const cz = (b.min.z + b.max.z) / 2;
  geo.translate(-cx, -b.min.y, -cz);
  return { geo, w: b.max.x - b.min.x, h: b.max.y - b.min.y };
}

/** Cluster several clump geometries into one small patch geometry. */
function makePatch(clumps: THREE.BufferGeometry[], cols: number, spacing: number, rnd: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  clumps.forEach((src, i) => {
    const g = src.clone();
    const col = i % cols;
    const row = Math.floor(i / cols);
    const M = new THREE.Matrix4().compose(
      new THREE.Vector3((col - (cols - 1) / 2) * spacing + (rnd() - 0.5) * spacing * 0.6, 0, (row - 0.5) * spacing + (rnd() - 0.5) * spacing * 0.6),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2),
      new THREE.Vector3(0.72 + rnd() * 0.3, 0.8 + rnd() * 0.3, 0.72 + rnd() * 0.3),
    );
    g.applyMatrix4(M);
    parts.push(g);
  });
  const merged = mergeGeometries(parts) ?? parts[0]!;
  merged.computeBoundingBox();
  return merged;
}

function radialFadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.52, '#ffffff');
  grad.addColorStop(0.8, '#8a8a8a');
  grad.addColorStop(1, '#000000');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Court half sizes (physical coordinates).
const HALF_L = COURT.length / 2;
const HALF_D = COURT.doublesWidth / 2;
const HALF_S = COURT.singlesWidth / 2;

/** A random point in the grass surround ring around the court. */
function ringPoint(rnd: () => number, innerZ: number, outerZ: number, innerX: number, outerX: number): [number, number] {
  if (rnd() < 0.58) {
    // along the two sidelines
    const side = rnd() < 0.5 ? 1 : -1;
    return [(rnd() * 2 - 1) * outerX, side * (innerZ + rnd() * (outerZ - innerZ))];
  }
  const side = rnd() < 0.5 ? 1 : -1;
  return [side * (innerX + rnd() * (outerX - innerX)), (rnd() * 2 - 1) * outerZ];
}

/** A point on the court near a line or a worn baseline area (keeps the middle of the court clear). */
function courtEdgePoint(rnd: () => number): [number, number] {
  const r = rnd();
  if (r < 0.45) {
    // stripes between the singles and doubles sidelines and just inside them
    const side = rnd() < 0.5 ? 1 : -1;
    return [(rnd() * 2 - 1) * (HALF_L - 0.4), side * (HALF_S - 0.15 - rnd() * 1.75)];
  }
  if (r < 0.8) {
    // strips inside the baselines
    const side = rnd() < 0.5 ? 1 : -1;
    return [side * (HALF_L - 0.1 - rnd() * 1.8), (rnd() * 2 - 1) * (HALF_D - 0.15)];
  }
  // worn zones around the baseline centres
  const side = rnd() < 0.5 ? 1 : -1;
  const a = rnd() * Math.PI * 2;
  const rad = rnd() * 1.5;
  return [side * (HALF_L - 1.0) + Math.cos(a) * rad * 0.7, Math.sin(a) * rad];
}

async function dressGrass(court: THREE.Group, base: string): Promise<NatureView> {
  const loader = new GLTFLoader();
  const [packGltf, tuftGltf] = await Promise.all([
    loader.loadAsync(`${base}models/nature/grass-pack.glb`).catch(() => null),
    loader.loadAsync(`${base}models/nature/grass-tuft.glb`).catch(() => null),
  ]);
  const rnd = seeded(77003);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const C = new THREE.Color();
  const added: THREE.InstancedMesh[] = [];

  const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, place: (i: number) => { p: [number, number]; yaw: number; s: number; sy?: number; rgb: [number, number, number] }) => {
    if (count <= 0) return;
    const im = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) {
      const t = place(i);
      Q.setFromAxisAngle(Y, t.yaw);
      S.set(t.s, t.sy ?? t.s, t.s);
      M.compose(P.set(t.p[0], 0.004 + rnd() * 0.006, t.p[1]), Q, S);
      im.setMatrixAt(i, M);
      im.setColorAt(i, C.setRGB(t.rgb[0], t.rgb[1], t.rgb[2]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = false;
    im.computeBoundingSphere();
    court.add(im);
    added.push(im);
  };
  const tint = (dry: number): [number, number, number] => {
    const v = 0.8 + rnd() * 0.2;
    return [v * (0.9 + dry * 0.1), v * (0.97 + rnd() * 0.06), v * (0.72 + dry * 0.16 + rnd() * 0.08)];
  };

  // ---- Photographed grass clumps from the pack (cards with alpha cut-out). ----
  if (packGltf) {
    const o = packGltf.scene;
    o.updateMatrixWorld(true);
    const mainClumps: THREE.BufferGeometry[] = [];
    const tallClumps: THREE.BufferGeometry[] = [];
    let mainMat: THREE.Material | null = null;
    let tallMat: THREE.Material | null = null;
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      // GLTFLoader turns spaces in node names into underscores, so match the material name first.
      const isMain = mat.name === 'Grass_Mat' || /^Grass[_ ]main/.test(m.name);
      const isTall = mat.name === 'Tall_grass_Mat' || /^Grass[_ ]tall/.test(m.name);
      if (!isMain && !isTall) return; // skip checker ground and reference mannequin
      mat.transparent = false;
      mat.alphaTest = 0.4;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
      mat.roughness = 0.9;
      mat.metalness = 0;
      if (isMain) mainMat = mat;
      else tallMat = mat;
      const baked = cleanGeo(m.geometry.clone().applyMatrix4(m.matrixWorld));
      (isMain ? mainClumps : tallClumps).push(groundGeo(baked).geo);
    });
    const parts: THREE.BufferGeometry[] = [];
    if (mainClumps.length > 0 && mainMat) {
      const patch = makePatch(mainClumps, 3, 0.15, rnd);
      parts.push(patch);
      // Surround ring: thicker mown tufts.
      scatter(patch, mainMat, 210, () => ({
        p: ringPoint(rnd, HALF_D + 0.45, HALF_D + 3.1, HALF_L + 0.5, HALF_L + 3.3),
        yaw: rnd() * Math.PI * 2,
        s: 0.26 + rnd() * 0.24,
        rgb: tint(rnd() < 0.2 ? 1 : 0),
      }));
      // On court: short tufts ("millimetri d'erba") along the lines and around the worn baselines.
      scatter(patch, mainMat, 84, () => ({
        p: courtEdgePoint(rnd),
        yaw: rnd() * Math.PI * 2,
        s: 0.09 + rnd() * 0.07,
        rgb: tint(rnd() < 0.35 ? 1 : 0),
      }));
    }
    if (tallClumps.length > 0 && tallMat) {
      const patch = makePatch(tallClumps, 2, 0.24, rnd);
      parts.push(patch);
      scatter(patch, tallMat, 110, () => ({
        p: ringPoint(rnd, HALF_D + 0.6, HALF_D + 3.2, HALF_L + 0.7, HALF_L + 3.4),
        yaw: rnd() * Math.PI * 2,
        s: 0.2 + rnd() * 0.18,
        rgb: tint(rnd() < 0.45 ? 1 : 0),
      }));
    }
  }

  // ---- Small grass-blade fans (Poly by Google tuft): cheap geometry for hundreds of single tufts. ----
  if (tuftGltf) {
    const o = tuftGltf.scene;
    o.updateMatrixWorld(true);
    let mesh: THREE.Mesh | null = null;
    o.traverse((n) => {
      if (!mesh && (n as THREE.Mesh).isMesh) mesh = n as THREE.Mesh;
    });
    if (mesh) {
      const baked = cleanGeo((mesh as THREE.Mesh).geometry.clone().applyMatrix4((mesh as THREE.Mesh).matrixWorld));
      const g = groundGeo(baked).geo;
      g.computeBoundingBox();
      const h = g.boundingBox!.max.y; // normalise to height 1
      g.scale(1 / h, 1 / h, 1 / h);
      const mat = new THREE.MeshStandardMaterial({ color: 0x4f8f45, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
      const fanTint = (): [number, number, number] => {
        const v = 0.75 + rnd() * 0.3;
        return [v * (0.9 + rnd() * 0.15), v, v * (0.7 + rnd() * 0.25)];
      };
      scatter(g, mat, 120, () => ({
        p: ringPoint(rnd, HALF_D + 0.4, HALF_D + 3.3, HALF_L + 0.4, HALF_L + 3.5),
        yaw: rnd() * Math.PI * 2,
        s: 0.03 + rnd() * 0.022,
        sy: 0.016 + rnd() * 0.02,
        rgb: fanTint(),
      }));
      scatter(g, mat, 50, () => ({
        p: courtEdgePoint(rnd),
        yaw: rnd() * Math.PI * 2,
        s: 0.018 + rnd() * 0.014,
        sy: 0.009 + rnd() * 0.011,
        rgb: fanTint(),
      }));
    }
  }

  return {
    dispose() {
      for (const im of added) court.remove(im);
    },
  };
}

async function dressClay(court: THREE.Group, base: string): Promise<NatureView> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(`${base}models/nature/clay-soil.glb`).catch(() => null);
  if (!gltf) return { dispose() {} };
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  let mesh: THREE.Mesh | null = null;
  o.traverse((n) => {
    if (!mesh && (n as THREE.Mesh).isMesh) mesh = n as THREE.Mesh;
  });
  if (!mesh) return { dispose() {} };
  const src = mesh as THREE.Mesh;
  const g = cleanGeo(src.geometry.clone().applyMatrix4(src.matrixWorld));
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const cx = (b.min.x + b.max.x) / 2;
  const cz = (b.min.z + b.max.z) / 2;
  const diameter = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  g.translate(-cx, -b.max.y, -cz); // centre on x/z, top surface at y = 0
  g.scale(1 / diameter, 1 / diameter, 1 / diameter); // unit-diameter soil disc
  // The scan is a shallow bowl (rim high, middle low): flatten it so the whole soil photo is at court level.
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) * 0.12);
  pos.needsUpdate = true;
  // Fit the UVs to 0..1 so the whole soil photo is used once across the disc (the raw scan UVs go out of range).
  const uv = g.attributes.uv;
  if (uv) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - u0) / (u1 - u0), (uv.getY(i) - v0) / (v1 - v0));
    uv.needsUpdate = true;
  }

  const mat = (src.material as THREE.MeshStandardMaterial).clone();
  mat.transparent = true;
  mat.alphaMap = radialFadeTexture(); // soft round edge: no visible disc border
  mat.depthWrite = false;
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  mat.color.setRGB(1.0, 0.86, 0.82); // shift the tan scan toward red clay
  mat.roughness = 1;
  mat.metalness = 0;
  if (mat.map) {
    mat.map.wrapS = THREE.RepeatWrapping;
    mat.map.wrapT = THREE.RepeatWrapping;
  }

  const rnd = seeded(55119);
  // Stratified scatter over court and surround: 7 x 4 cells, 2 discs each.
  const cols = 7;
  const rows = 4;
  const spots: { x: number; z: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let k = 0; k < 2; k++) {
        const x = -15.4 + ((c + 0.15 + rnd() * 0.7) / cols) * 30.8;
        const z = -8.7 + ((r + 0.15 + rnd() * 0.7) / rows) * 17.4;
        spots.push({ x, z });
      }
    }
  }
  const im = new THREE.InstancedMesh(g, mat, spots.length);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const C = new THREE.Color();
  spots.forEach((sp, i) => {
    const s = 1.8 + rnd() * 1.9;
    Q.setFromAxisAngle(Y, rnd() * Math.PI * 2);
    M.compose(new THREE.Vector3(sp.x, 0.012 + rnd() * 0.01, sp.z), Q, new THREE.Vector3(s, s * (0.8 + rnd() * 0.5), s));
    im.setMatrixAt(i, M);
    const v = 0.8 + rnd() * 0.22;
    im.setColorAt(i, C.setRGB(v, v * (0.9 + rnd() * 0.1), v * (0.86 + rnd() * 0.1)));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = true;
  im.renderOrder = 1;
  im.computeBoundingSphere();
  court.add(im);
  return {
    dispose() {
      court.remove(im);
      mat.dispose();
      g.dispose();
    },
  };
}

export async function dressNature(court: THREE.Group, base: string, surface: SurfaceName): Promise<NatureView> {
  if (surface === 'grass') return dressGrass(court, base);
  if (surface === 'clay') return dressClay(court, base);
  return { dispose() {} };
}
