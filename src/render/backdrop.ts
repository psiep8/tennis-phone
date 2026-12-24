// Distant scenery for the venues: hills, mountains, a village, trees, clouds and a night city, all from free
// Sketchfab models (CC BY 4.0, see assets/CREDITS.md), placed far beyond the stands so they show through the fog
// haze: clay at sunset, grass on a sunny day, indoor at night with the lit city outside the windows, cement at dusk
// with the city skyline ring beyond the oval bowl. Nothing is placed closer than ~60 m to the court centre.
import * as THREE from 'three';
import { bakedGeometry, gltfLoader } from './gltf.ts';
import type { SurfaceName } from '../sim/ball.ts';

type G = { scene: THREE.Group } | null;

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function boxOf(o: THREE.Object3D): { box: THREE.Box3; size: THREE.Vector3; center: THREE.Vector3 } {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  return { box, size: box.getSize(new THREE.Vector3()), center: box.getCenter(new THREE.Vector3()) };
}

/** A hazy copy of a background model: normalised to `height` metres, feet at y = 0, centred on x/z, tinted, no emissive glow. */
function hazeCopy(gltf: G, height: number, color: number, opacity = 1, glow = false): THREE.Group | null {
  if (!gltf) return null;
  const o = gltf.scene.clone(true);
  const { box, size, center } = boxOf(o);
  const k = height / Math.max(0.001, size.y);
  const wrap = new THREE.Group();
  o.position.set(-center.x, -box.min.y, -center.z);
  wrap.add(o);
  wrap.scale.setScalar(k);
  wrap.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial;
    if (!src || !src.isMeshStandardMaterial) return;
    if (opacity < 1) {
      // Soft unlit clouds: flat haze colour, no hard lit edges.
      m.material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: true });
      m.castShadow = false;
      m.receiveShadow = false;
      return;
    }
    const mat = src.clone();
    mat.color.setHex(color);
    if (glow && mat.emissiveMap) {
      mat.emissive.setHex(0xffffff); // lit windows of the night city stay on
      mat.emissiveIntensity = 1.1;
    } else {
      mat.emissive.setHex(0x000000);
      mat.emissiveMap = null;
      mat.emissiveIntensity = 0;
    }
    mat.roughness = 1;
    mat.metalness = 0;
    mat.fog = true;
    m.material = mat;
    m.castShadow = false;
    m.receiveShadow = false;
  });
  return wrap;
}

/** Vertex-coloured sky dome (no texture): colour by height from the horizon to the zenith. */
function skyDome(top: number, mid: number, horizon: number): THREE.Mesh {
  const geo = new THREE.SphereGeometry(520, 32, 16);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(top);
  const cMid = new THREE.Color(mid);
  const cHor = new THREE.Color(horizon);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / 520); // 0 horizon .. 1 zenith
    if (h < 0.22) c.copy(cHor).lerp(cMid, h / 0.22);
    else c.copy(cMid).lerp(cTop, Math.min(1, (h - 0.22) / 0.5));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  mesh.renderOrder = -10;
  return mesh;
}

/** Big flat plain under the far scenery so the ground never ends in a visible edge. */
function groundDisc(color: number, radius: number, y: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = false;
  return m;
}

function disc(color: number, radius: number, pos: [number, number, number]): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 12), new THREE.MeshBasicMaterial({ color, fog: false }));
  m.position.set(pos[0], pos[1], pos[2]);
  return m;
}

/** Soft painted cloud sprite texture: a row of overlapping round puffs with feathered edges and a faded flat base. */
function cloudTexture(rnd: () => number): THREE.CanvasTexture {
  const W = 256;
  const H = 128;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const puffs = 16;
  for (let i = 0; i < puffs; i++) {
    const u = (i + 0.5) / puffs; // across the cloud
    const bell = Math.sin(Math.PI * u); // low at the ends, high in the middle
    const cx = W * (0.08 + 0.84 * u);
    const r = H * (0.14 + 0.3 * bell * (0.7 + 0.5 * rnd()));
    const cy = H * (0.68 - 0.3 * bell * rnd());
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.26)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  // Feather the lower edge so the base is flat but soft, with no hard cut.
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, H * 0.66, 0, H * 0.98);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A ring of soft sprite clouds high in the sky: hazy colour, no fog, so they stay visible far away. */
function softClouds(parent: THREE.Group, rnd: () => number, count: number, color: number, opacity: number, yMin: number, yMax: number, rMin: number, rMax: number, wMin: number, wMax: number): void {
  const maps = [cloudTexture(rnd), cloudTexture(rnd), cloudTexture(rnd)];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.2 + (rnd() - 0.5) * 0.5;
    const r = rMin + rnd() * (rMax - rMin);
    const w = wMin + rnd() * (wMax - wMin);
    const mat = new THREE.SpriteMaterial({ map: maps[i % maps.length]!, color, opacity: opacity * (0.75 + 0.25 * rnd()), transparent: true, depthWrite: false, fog: false });
    const s = new THREE.Sprite(mat);
    s.position.set(Math.cos(a) * r, yMin + rnd() * (yMax - yMin), Math.sin(a) * r);
    s.scale.set(w, w * 0.5, 1);
    parent.add(s);
  }
}

/** A belt of trees right behind the stands (ellipse rx x rz): one InstancedMesh, feet on the ground, tinted. */
function treeBelt(parent: THREE.Group, gltf: G, rnd: () => number, count: number, color: number, rx: number, rz: number, hMin: number, hMax: number): void {
  if (!gltf) return;
  gltf.scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) meshes.push(m);
  });
  const src = meshes[0];
  if (!src) return;
  const geo = bakedGeometry(src.geometry, src.matrixWorld);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const size = bb.getSize(new THREE.Vector3());
  const c = bb.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -bb.min.y, -c.z); // feet at y = 0, centred on the origin
  const mat = (src.material as THREE.MeshStandardMaterial).clone();
  mat.color.setHex(color);
  // Flat hazy silhouette: the model's dark bark/leaf photo and vertex colours made the trees read as black.
  mat.map = null;
  mat.vertexColors = false;
  mat.emissive.setHex(0x000000);
  mat.emissiveMap = null;
  mat.emissiveIntensity = 0;
  mat.roughness = 1;
  mat.metalness = 0;
  mat.fog = true;
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.08 + (rnd() - 0.5) * 0.1;
    const rj = 1 + (rnd() - 0.5) * 0.09;
    const h = hMin + rnd() * (hMax - hMin);
    const k = h / Math.max(0.01, size.y);
    P.set(Math.cos(a) * rx * rj, 0, Math.sin(a) * rz * rj);
    Q.setFromAxisAngle(UP, rnd() * Math.PI * 2);
    S.set(k * (0.85 + rnd() * 0.3), k, k * (0.85 + rnd() * 0.3));
    M.compose(P, Q, S);
    inst.setMatrixAt(i, M);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = true;
  parent.add(inst);
}

function addAt(parent: THREE.Group, o: THREE.Object3D | null, x: number, y: number, z: number, yaw: number, sx = 1, sy = 1, sz = 1): void {
  if (!o) return;
  const w = o.clone(true);
  w.position.set(x, y, z);
  w.rotation.y = yaw;
  w.scale.multiply(new THREE.Vector3(sx, sy, sz));
  parent.add(w);
}

export async function dressBackdrop(scene: THREE.Scene, base: string, surface: SurfaceName, sky: Promise<boolean> = Promise.resolve(false)): Promise<void> {
  // With the HDRI sky (sky.ts) the photo is the sky: the painted dome, the sun/moon discs and the soft cloud
  // sprites are only the offline fallback.
  const hasSky = await sky;
  const loader = gltfLoader();
  const load = (file: string) => loader.loadAsync(`${base}models/backdrop/${file}`).catch(() => null);
  const group = new THREE.Group();
  group.name = 'backdrop';
  const rnd = seeded(surface === 'clay' ? 4411 : surface === 'grass' ? 5522 : 6633);

  if (surface === 'hard') {
    // Evening at the Grande catino: dusk sky with a warm horizon, dark ground and a ring of lit city blocks.
    const [city] = await Promise.all([load('city-night.glb')]);
    if (!hasSky) {
      scene.fog = new THREE.Fog(0x27395e, 80, 230);
      scene.background = new THREE.Color(0x27395e);
      group.add(skyDome(0x0b1634, 0x2c406e, 0xe0986a));
    }
    group.add(groundDisc(0x1e3a32, 420, -0.15));
    // Footprint of the city block model at 50 m height: the scale keeps every block inside 44 m,
    // so the ring (r 104..136 m) stays clear of the bowl (back wall ~35 m) and of the replay orbit (r 66 m).
    const probe = boxOf(hazeCopy(city, 50, 0x7c90bc, 1, true) ?? new THREE.Group()).size;
    const dim = Math.max(probe.x, probe.z);
    for (let i = 0; i < 14; i++) {
      const a = -1.8 + (i / 13) * 3.6 + (rnd() - 0.5) * 0.1; // far half and both long sides
      const r = 104 + rnd() * 32;
      const h = 38 + rnd() * 28;
      const s = Math.min(0.9, 44 / (dim * (h / 50)));
      addAt(group, hazeCopy(city, h, 0x7c90bc, 1, true), Math.cos(a) * r, 0, Math.sin(a) * r, a + Math.PI / 2 + (rnd() - 0.5) * 0.3, s, 1, s);
    }
  } else if (surface === 'clay') {
    // Sunset over the hills: warm hazy ridges all around, big far peaks, a small village and trees,
    // a few peach clouds and a low sun disc in the +x sky (same side as the key light).
    const [hills, peaks, village, tree] = await Promise.all([load('hills.glb'), load('mountains.glb'), load('village.glb'), load('tree.glb')]);
    if (!hasSky) {
      scene.fog = new THREE.Fog(0xf0b07c, 58, 215);
      scene.background = new THREE.Color(0xf0b07c);
      group.add(skyDome(0x6f6fa8, 0xd98a76, 0xf6b988));
      group.add(disc(0xffe6bc, 15, [322, 152, 168]));
    }
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + 0.15;
      const r = 118 + rnd() * 20;
      addAt(group, hazeCopy(hills, 14 + rnd() * 7, 0xbb8f7f, 0.97), Math.cos(a) * r, -2, Math.sin(a) * r, a + Math.PI, 0.95 + rnd() * 0.3, 1, 0.95 + rnd() * 0.3);
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.25 + (i / 5) * Math.PI * 1.3 - 0.3;
      const r = 180 + rnd() * 18;
      addAt(group, hazeCopy(peaks, 42 + rnd() * 16, 0x8a6f86), Math.cos(a) * r, -2, Math.sin(a) * r, rnd() * 6);
    }
    addAt(group, hazeCopy(village, 10, 0xffe4c2), 66, 0, 28, -0.4);
    addAt(group, hazeCopy(village, 9, 0xf3cfa8), -10, 0, 68, 1.1);
    // Tree belt right behind the stands (inner ring) and a lower sparse outer ring for depth.
    treeBelt(group, tree, rnd, 38, 0xd8b89a, 36, 33, 4.8, 7.4);
    treeBelt(group, tree, rnd, 14, 0xcaa88c, 46, 42, 4.0, 5.6);
    if (!hasSky) softClouds(group, rnd, 9, 0xffd9bd, 0.9, 78, 118, 200, 270, 95, 160);
  } else if (surface === 'grass') {
    // Sunny day in the countryside: green hills, blue far peaks, two village clusters, trees, white clouds, blue sky.
    const [hills, peaks, village, tree] = await Promise.all([load('hills.glb'), load('mountains.glb'), load('village.glb'), load('tree.glb')]);
    if (!hasSky) {
      scene.fog = new THREE.Fog(0x9cc4e8, 58, 225);
      scene.background = new THREE.Color(0x9cc4e8);
      group.add(skyDome(0x2f6fc4, 0x7db4e8, 0xb9d8f2));
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.1;
      const r = 120 + rnd() * 20;
      addAt(group, hazeCopy(hills, 13 + rnd() * 6, 0xa4cc90, 0.97), Math.cos(a) * r, -2, Math.sin(a) * r, a + Math.PI, 0.95 + rnd() * 0.3, 1, 0.95 + rnd() * 0.3);
    }
    for (let i = 0; i < 4; i++) {
      const a = 0.1 + (i / 4) * Math.PI * 1.5 - 0.2;
      const r = 184 + rnd() * 16;
      addAt(group, hazeCopy(peaks, 44 + rnd() * 16, 0x8fa6c4), Math.cos(a) * r, -2, Math.sin(a) * r, rnd() * 6);
    }
    addAt(group, hazeCopy(village, 10, 0xfff0d8), 62, 0, -32, 0.5);
    addAt(group, hazeCopy(village, 9, 0xfbebd2), -36, 0, 58, 2.1);
    // Tree belt behind the club house and the corner hedges (inner ring) and a lower sparse outer ring for depth.
    treeBelt(group, tree, rnd, 38, 0xe8f0dc, 44, 39, 4.8, 7.4);
    treeBelt(group, tree, rnd, 14, 0xd6e6c6, 54, 48, 4.0, 5.6);
    if (!hasSky) softClouds(group, rnd, 11, 0xffffff, 0.95, 82, 130, 195, 280, 95, 170);
  } else {
    // Indoor, night: dark blue sky with a moon and a ring of lit city buildings seen through the hall's
    // glazed near wall.
    const [city] = await Promise.all([load('city-night.glb')]);
    if (!hasSky) {
      scene.fog = new THREE.Fog(0x0a0f1c, 55, 220);
      scene.background = new THREE.Color(0x080c16);
      group.add(skyDome(0x04060d, 0x0a1226, 0x1c2848));
      group.add(disc(0xe8eefc, 9, [-180, 150, -210]));
    }
    group.add(groundDisc(0x0c1220, 320, -0.05));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      const r = 54 + rnd() * 12;
      addAt(group, hazeCopy(city, 30 + rnd() * 12, 0xd8dcf0, 1, true), Math.cos(a) * r, 0, Math.sin(a) * r, a + Math.PI / 2 + (rnd() - 0.5) * 0.4, 0.5 + rnd() * 0.16, 1, 0.5 + rnd() * 0.16);
    }
  }
  scene.add(group);
}
