// Courtside dressing for every venue: player benches under umbrellas, a concrete planter, potted palms, a TV camera
// on a tripod, two ball kids and neutral boards with generic words (no brands). Models from Sketchfab, CC BY 4.0
// (see assets/CREDITS.md); the boards are drawn here on a canvas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SurfaceName } from '../sim/ball.ts';

type G = { scene: THREE.Group } | null;
type At = { x: number; z: number; yaw: number };

const FILES = ['bench', 'umbrella', 'planter', 'palm', 'monstera', 'camera', 'ballkid-a', 'ballkid-b'] as const;
type Prop = (typeof FILES)[number];

type Layout = Record<Prop, At[]> & { boards: At[] };

// Standard layout for cement, clay and indoor: the corners and the strip behind the umpire chair are free.
const STD: Layout = {
  bench: [
    { x: 13.6, z: 8.55, yaw: Math.PI },
    { x: -13.6, z: -8.55, yaw: 0 },
  ],
  umbrella: [
    { x: 14.35, z: 9.2, yaw: 0 },
    { x: -14.35, z: -9.2, yaw: 0 },
  ],
  planter: [
    { x: 17.7, z: 7.7, yaw: 0.4 },
    { x: -17.7, z: -7.7, yaw: 2.2 },
  ],
  palm: [
    { x: 16.3, z: -8.05, yaw: 0.6 },
    { x: -16.3, z: 8.05, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.95, yaw: 0.4 },
    { x: 3.7, z: 8.95, yaw: -0.3 },
  ],
  camera: [{ x: 15.05, z: -6.75, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 10.5, z: 8.95, yaw: Math.PI },
    { x: -10.5, z: -8.95, yaw: 0 },
  ],
};

// Grass: the corner stand pieces come closer to the court on the -x side and at +x/+z, so props sit tighter.
const GRASS: Layout = {
  bench: [
    { x: 13.9, z: 7.65, yaw: Math.PI },
    { x: 13.9, z: -7.65, yaw: 0 },
  ],
  umbrella: [
    { x: 14.8, z: 8.25, yaw: 0 },
    { x: 14.8, z: -8.25, yaw: 0 },
  ],
  planter: [
    { x: 17.6, z: 7.5, yaw: 0.4 },
    { x: 17.6, z: -7.5, yaw: 2.2 },
  ],
  palm: [
    { x: 11.5, z: -8.15, yaw: 0.6 },
    { x: -14.6, z: 6.15, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.9, yaw: 0.4 },
    { x: 3.7, z: 8.9, yaw: -0.3 },
  ],
  camera: [{ x: 14.1, z: -6.2, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 9.9, z: 9.05, yaw: Math.PI },
    { x: -8.7, z: -9.05, yaw: 0 },
  ],
};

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

/** Per-prop material touch-ups: matte photo scans, dark graphite camera body, no stray glow. */
function prep(name: Prop, root: THREE.Group): void {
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
    } else if (name === 'ballkid-a' || name === 'ballkid-b') {
      mat.emissive.setHex(0x000000);
      mat.emissiveMap = null;
      mat.emissiveIntensity = 0;
      mat.color.setRGB(1.35, 1.35, 1.35); // the scans are dark: lift them a little against the back light
      mat.roughness = 0.9;
      mat.metalness = 0;
    }
    m.material = mat;
  });
}

function place(parent: THREE.Group, proto: THREE.Group | null, name: Prop, a: At, i: number): void {
  if (!proto) return;
  const o = proto.clone(true);
  o.position.set(a.x, 0, a.z);
  o.rotation.y = a.yaw;
  o.name = `courtProp-${name}-${i}`;
  parent.add(o);
}

/** A neutral perimeter board: green panel with a generic word (no brands) on two legs, facing +z before rotation. */
function makeBoard(parent: THREE.Group, text: string, bg: string, a: At, i: number): void {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 192;
  const g = cv.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.fillRect(0, 0, 512, 64);
  g.strokeStyle = '#f4f1e6';
  g.lineWidth = 10;
  g.strokeRect(14, 14, 484, 164);
  g.fillStyle = '#f4f1e6';
  g.font = 'bold 88px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 102);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.MeshStandardMaterial({ color: 0x1d2a24, roughness: 0.8 });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.64, 0.06), body);
  board.position.y = 0.64;
  const grp = new THREE.Group();
  grp.add(board);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64), face);
  front.position.set(0, 0.64, 0.031);
  grp.add(front);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), body);
    leg.position.set(s * 0.66, 0.31, 0);
    grp.add(leg);
  }
  grp.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = false;
      m.receiveShadow = true;
    }
  });
  grp.position.set(a.x, 0, a.z);
  grp.rotation.y = a.yaw;
  grp.name = `courtProp-board-${i}`;
  parent.add(grp);
}

export async function dressCourtside(court: THREE.Group, base: string, surface: SurfaceName): Promise<void> {
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}models/courtside/${file}.glb`).catch(() => null);
  const gltfs = await Promise.all(FILES.map((f) => load(f)));
  const byFile: Partial<Record<Prop, G>> = {};
  FILES.forEach((f, i) => (byFile[f] = gltfs[i] ?? null));
  const group = new THREE.Group();
  group.name = 'courtside';
  const lay = surface === 'grass' ? GRASS : STD;
  const protos: Partial<Record<Prop, THREE.Group>> = {};
  for (const f of FILES) {
    const p = fit(byFile[f] ?? null, HEIGHT[f], f === 'bench' ? 1.85 : undefined);
    if (p) {
      prep(f, p);
      protos[f] = p;
    }
  }
  for (const f of FILES) {
    const list = lay[f];
    list.forEach((a, i) => place(group, protos[f] ?? null, f, a, i));
  }
  // The TV camera always looks at the court centre.
  group.traverse((n) => {
    if (n.name === 'courtProp-camera-0') n.rotation.y = Math.atan2(-lay.camera[0]!.x, -lay.camera[0]!.z);
  });
  // Ball kids face the court centre too.
  for (const k of ['ballkid-a', 'ballkid-b'] as const) {
    const a = lay[k][0]!;
    const h = group.getObjectByName(`courtProp-${k}-0`);
    if (h) h.rotation.y = Math.atan2(-a.x, -a.z);
  }
  const texts: [string, string][] = [
    ['TENNIS', '#1f6f4a'],
    ['FAIR PLAY', '#24557f'],
  ];
  lay.boards.forEach((a, i) => makeBoard(group, texts[i]![0], texts[i]![1], a, i));
  court.add(group);
}
