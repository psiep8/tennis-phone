// Courtside dressing for every venue: player benches under umbrellas, a concrete planter, potted palms, a TV camera
// (two where Style.court.camera2 is set), two ball kids and neutral boards with generic words (no brands). Models
// from Sketchfab, CC BY 4.0 (see assets/CREDITS.md); the boards are drawn here on a canvas. Each stadium tints or
// drops props its own way (umbrella colour, stone bench on clay, no umbrella indoors) and adds its court kit
// (courtsideKit.ts: line judges, kit bags, towels). Repeated props are InstancedMesh: one draw call per part.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakedGeometry, gltfLoader } from './gltf.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { drawAdPanel, panelMaterial } from './ads.ts';
import { venueFor } from './venues/index.ts';
import { addCourtKit } from './courtsideKit.ts';
import { cameraSpots, judgeSpotsFor, layoutFor, type At } from './courtsideLayouts.ts';
import { bagSpots } from './courtsideKit.ts';
import { addContactShadows, type BlobSpot } from './contactShadow.ts';
import { addTarps } from './tarps.ts';

export { layoutFor } from './courtsideLayouts.ts';
export type { At, Layout } from './courtsideLayouts.ts';

/** Soft contact shadow radii (m) of each courtside prop: every prop stands on its own shadow (A6, Tappa 2). */
const BLOB: Record<Prop, [number, number]> = {
  bench: [1.0, 0.42],
  umbrella: [0.34, 0.34],
  planter: [0.48, 0.48],
  palm: [0.45, 0.45],
  monstera: [0.5, 0.5],
  camera: [0.45, 0.45],
  'ballkid-a': [0.36, 0.36],
  'ballkid-b': [0.36, 0.36],
};
const BOARD_BLOB: [number, number] = [0.95, 0.26];

/** A standard material turned into the matching physical one: cloth gets sheen, wood a clearcoat, metals anisotropy. */
function physical(src: THREE.MeshStandardMaterial, phys: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
  THREE.MeshStandardMaterial.prototype.copy.call(phys, src);
  return phys;
}

type G = { scene: THREE.Group } | null;
const FILES = ['bench', 'umbrella', 'planter', 'palm', 'monstera', 'camera', 'ballkid-a', 'ballkid-b'] as const;
type Prop = (typeof FILES)[number];

/** Height (m) each prop is scaled to; bench and planter use their largest horizontal size instead. */
const HEIGHT: Partial<Record<Prop, number>> = {
  umbrella: 2.45,
  planter: 0.8,
  palm: 1.72,
  monstera: 1.38,
  camera: 2.05,
  'ballkid-a': 1.46,
  'ballkid-b': 1.46,
};

function fit(gltf: G, height?: number, width?: number): THREE.Group | null {
  if (!gltf) return null;
  const raw = gltf.scene;
  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  const k = height ? height / Math.max(0.001, size.y) : (width ?? 1) / Math.max(0.001, Math.max(size.x, size.z));
  const wrap = new THREE.Group();
  raw.position.set(-c.x, -box.min.y, -c.z); // feet at y = 0, centred on the origin
  wrap.add(raw);
  wrap.scale.setScalar(k);
  return wrap;
}

/** Per-prop material touch-ups: matte photo scans, dark graphite camera body, no stray glow, venue tints. */
function prep(name: Prop, root: THREE.Group, tint?: number): void {
  const tintColor = tint === undefined ? null : new THREE.Color(tint);
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = false;
    m.receiveShadow = true;
    const src = m.material as THREE.MeshStandardMaterial;
    if (!src || !src.isMeshStandardMaterial) return;
    const mat = src.clone();
    if (name === 'camera') {
      const lens = /lens/i.test(mat.name);
      mat.color.setHex(lens ? 0x12151a : 0x262b32);
      mat.roughness = lens ? 0.25 : 0.55;
      mat.metalness = lens ? 0.7 : 0.35;
      mat.map = null;
      // No anisotropy on the scanned camera: its geometry has no usable UV tangents and anisotropy would
      // produce NaN specular pixels (bloom blows them up to a white screen). Plain metal instead.
      m.material = mat;
      return;
    } else if (name === 'ballkid-a' || name === 'ballkid-b') {
      mat.emissive.setHex(0x000000);
      mat.emissiveMap = null;
      mat.emissiveIntensity = 0;
      mat.color.setRGB(1.35, 1.35, 1.35); // the scans are dark: lift them a little against the back light
      mat.roughness = 0.9;
      mat.metalness = 0;
    } else if (name === 'umbrella') {
      // Technical fabric canopy: cloth sheen at grazing angles, matte and slightly translucent-looking.
      if (tintColor) mat.color.multiply(tintColor);
      mat.roughness = 0.82;
      mat.metalness = 0;
      const sheen = mat.color.clone().lerp(new THREE.Color(0xffffff), 0.55);
      m.material = physical(mat, new THREE.MeshPhysicalMaterial({ sheen: 1, sheenRoughness: 0.5, sheenColor: sheen }));
      return;
    } else if (name === 'bench') {
      // Varnished wooden slats: a light clear coat over the photo wood.
      if (tintColor) mat.color.multiply(tintColor);
      mat.roughness = 0.62;
      mat.metalness = 0;
      m.material = physical(mat, new THREE.MeshPhysicalMaterial({ clearcoat: 0.35, clearcoatRoughness: 0.42 }));
      return;
    } else if (name === 'planter') {
      mat.roughness = 0.92; // cast concrete planter: matte and slightly porous
    }
    m.material = mat;
  });
}

/** The prototype's meshes with their local transforms baked in: one part per mesh/material. */
function protoParts(root: THREE.Group): { geo: THREE.BufferGeometry; mat: THREE.Material }[] {
  root.updateMatrixWorld(true);
  const out: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const geo = bakedGeometry(m.geometry, m.matrixWorld);
    geo.computeBoundingSphere();
    out.push({ geo, mat: m.material as THREE.Material });
  });
  return out;
}

/** All copies of a prop as one InstancedMesh per part: one draw call per part, whatever the number of copies. */
function instanceProp(parent: THREE.Group, proto: THREE.Group | null, name: Prop, list: At[]): void {
  if (!proto || list.length === 0) return;
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3(1, 1, 1);
  const Y = new THREE.Vector3(0, 1, 0);
  for (const part of protoParts(proto)) {
    const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
    list.forEach((a, i) => {
      M.compose(P.set(a.x, 0, a.z), Q.setFromAxisAngle(Y, a.yaw), S);
      im.setMatrixAt(i, M);
    });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = true;
    im.name = `courtProp-${name}`;
    im.computeBoundingSphere();
    parent.add(im);
  }
}

const BOARD_W = 1.7;
const BOARD_H = 0.64;
const BOARD_Y = 0.6; // board centre height (m)

/** Cabinet and A-frame feet of one perimeter ad board (origin on the ground, face toward +z). */
function boardFrameGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.BoxGeometry(BOARD_W + 0.06, BOARD_H + 0.06, 0.07).translate(0, BOARD_Y, -0.01)];
  for (const s of [-1, 1]) {
    parts.push(new THREE.BoxGeometry(0.07, BOARD_Y - 0.05, 0.07).translate(s * (BOARD_W / 2 - 0.2), (BOARD_Y - 0.05) / 2, -0.03));
    parts.push(new THREE.BoxGeometry(0.09, 0.04, 0.52).translate(s * (BOARD_W / 2 - 0.2), 0.02, -0.02));
  }
  return mergeGeometries(parts)!;
}

/** Perimeter ad boards: all frames merged into one mesh, one painted face per board (sponsor text from ads.ts). */
function addBoards(parent: THREE.Group, boards: At[], banners: [string, string][], led: boolean): void {
  // Brushed aluminium frame of the boards: anisotropic metal, no photographic map.
  const body = new THREE.MeshPhysicalMaterial({ color: 0x1b2026, roughness: 0.48, metalness: 0.55, anisotropy: 0.6 });
  const frame = boardFrameGeo();
  const frames: THREE.BufferGeometry[] = [];
  boards.forEach((a, i) => {
    const b = banners[(i + 1) % banners.length]!;
    const cv = document.createElement('canvas');
    cv.width = 768;
    cv.height = 288;
    const g = cv.getContext('2d')!;
    drawAdPanel(g, 0, 0, 768, 288, b[0], b[1], i + 1, led); // variants 1 and 2: slant band, ring emblem
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_W, BOARD_H), panelMaterial(tex, led, 0.7));
    face.position.set(0, BOARD_Y, 0.029);
    face.castShadow = false;
    face.receiveShadow = true;
    const grp = new THREE.Group();
    grp.add(face);
    grp.position.set(a.x, 0, a.z);
    grp.rotation.y = a.yaw;
    grp.name = `courtProp-board-${i}`;
    parent.add(grp);
    frames.push(frame.clone().rotateY(a.yaw).translate(a.x, 0, a.z));
  });
  if (frames.length > 0) {
    const m = new THREE.Mesh(mergeGeometries(frames)!, body);
    m.name = 'courtProp-board-frames';
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    for (const f of frames) f.dispose();
  }
  frame.dispose();
}

export async function dressCourtside(court: THREE.Group, base: string, surface: SurfaceName): Promise<void> {
  const loader = gltfLoader();
  const load = (file: string) => loader.loadAsync(`${base}models/courtside/${file}.glb`).catch(() => null);
  const gltfs = await Promise.all(FILES.map((f) => load(f)));
  const byFile: Partial<Record<Prop, G>> = {};
  FILES.forEach((f, i) => (byFile[f] = gltfs[i] ?? null));
  const group = new THREE.Group();
  group.name = 'courtside';
  const st = venueFor(surface).style;
  const cs = st.court;
  const lay = layoutFor(surface);
  const noBench = cs?.bench === 'stone'; // the Arena antica stone bench comes from the kit instead
  const noUmbrella = cs?.umbrella === null; // no sun under the Palazzetto roof
  const protos: Partial<Record<Prop, THREE.Group>> = {};
  for (const f of FILES) {
    const tint = f === 'umbrella' ? cs?.umbrella ?? undefined : f === 'bench' ? cs?.benchTint : undefined;
    const p = fit(byFile[f] ?? null, HEIGHT[f], f === 'bench' ? 1.85 : undefined);
    if (p) {
      prep(f, p, tint);
      protos[f] = p;
    }
  }
  const blobs: BlobSpot[] = [];
  for (const f of FILES) {
    if ((f === 'bench' && noBench) || (f === 'umbrella' && noUmbrella)) continue;
    let list = lay[f];
    if (f === 'camera') list = cameraSpots(surface, cs?.camera2 === true); // first, plus the mirror one when the venue has it
    if (f === 'camera' || f === 'ballkid-a' || f === 'ballkid-b') {
      list = list.map((a) => ({ ...a, yaw: Math.atan2(-a.x, -a.z) })); // cameras and ball kids face the court centre
    }
    instanceProp(group, protos[f] ?? null, f, list);
    const r = BLOB[f];
    for (const a of list) blobs.push({ x: a.x, z: a.z, sx: r[0], sz: r[1] });
  }
  addBoards(group, lay.boards, st.banners, st.led ?? false);
  for (const b of lay.boards) blobs.push({ x: b.x, z: b.z, sx: BOARD_BLOB[0], sz: BOARD_BLOB[1] });
  addCourtKit(group, surface, lay.bench); // line judges, kit bags, towels, stone benches (one merged mesh)
  for (const j of judgeSpotsFor(surface)) blobs.push({ x: j.x, z: j.z, sx: 0.4, sz: 0.4 });
  for (const b of bagSpots(lay.bench)) blobs.push({ x: b.x, z: b.z, sx: 0.38, sz: 0.3 });
  for (const b of lay.bench) if (noBench) blobs.push({ x: b.x, z: b.z, sx: 1.0, sz: 0.36 }); // stone benches of the kit
  addContactShadows(group, blobs); // one draw call: soft contact shadow under every prop
  addTarps(court, surface); // windscreen tarpaulins round the open-air courts (none indoors)
  court.add(group);
}
