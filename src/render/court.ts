// Flat hard court at exact ITF sizes, drawn into one texture, plus a simple net.
// dressCourt() then swaps in the imported net and adds the umpire chair (CC0, see assets/CREDITS.md).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COURT } from '../config.ts';

const TEXTURE_W = 4096;
const TEXTURE_H = 2048;

const worldW = COURT.length + 2 * COURT.runBack;
const worldD = COURT.doublesWidth + 2 * COURT.runSide;

function drawCourt(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_W;
  canvas.height = TEXTURE_H;
  const g = canvas.getContext('2d')!;
  const m = TEXTURE_W / worldW; // pixels per metre (same on both axes)
  const px = (x: number) => (x + worldW / 2) * m;
  const py = (z: number) => (z + worldD / 2) * m;

  // Surround and playing area.
  g.fillStyle = '#2e6b57';
  g.fillRect(0, 0, TEXTURE_W, TEXTURE_H);
  const half = COURT.length / 2;
  const sw = COURT.singlesWidth / 2;
  const dw = COURT.doublesWidth / 2;
  const sl = COURT.serviceLine;

  g.fillStyle = '#2f62ab';
  g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);

  // Lines (centred on their nominal position).
  g.fillStyle = '#f4f6f2';
  const W = COURT.lineWidth;
  const line = (x: number, z: number, w: number, d: number) => {
    g.fillRect(px(x - w / 2), py(z - d / 2), w * m, d * m);
  };
  line(-half, 0, W, COURT.doublesWidth + W); // baselines
  line(half, 0, W, COURT.doublesWidth + W);
  line(0, -sw, COURT.length + W, W); // singles sidelines
  line(0, sw, COURT.length + W, W);
  line(0, -dw, COURT.length + W, W); // doubles sidelines
  line(0, dw, COURT.length + W, W);
  line(-sl, 0, W, COURT.singlesWidth + W); // service lines
  line(sl, 0, W, COURT.singlesWidth + W);
  line(0, 0, 2 * sl, W); // centre service line
  line(-half + COURT.centreMark / 2, 0, COURT.centreMark, W); // centre marks
  line(half - COURT.centreMark / 2, 0, COURT.centreMark, W);

  return canvas;
}

function netTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#0f171d';
  for (let i = 0; i < 64; i += 8) {
    g.fillRect(i, 0, 2, 64);
    g.fillRect(0, i, 64, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vertical strip along z between z = -zPost and +zPost, from bottom(z) to top(z). */
function makeStrip(
  zPost: number,
  bottom: (z: number) => number,
  top: (z: number) => number,
  material: THREE.Material,
  cell = 0.3,
): THREE.Mesh {
  const N = 32;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const z = -zPost + (2 * zPost * i) / N;
    const u = z / cell;
    pos.push(0, bottom(z), z, 0, top(z), z);
    uv.push(u, bottom(z) / cell, u, top(z) / cell);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function createNet(): THREE.Group {
  const group = new THREE.Group();
  const zPost = COURT.doublesWidth / 2 + COURT.netPostOffset;
  const height = (z: number) => COURT.netCentre + (COURT.netPost - COURT.netCentre) * (z / zPost) ** 2;

  const mesh = makeStrip(zPost, () => 0.04, height, new THREE.MeshStandardMaterial({
    map: netTexture(),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
  }));
  group.add(mesh);

  const tape = makeStrip(zPost, height, (z) => height(z) + 0.055, new THREE.MeshStandardMaterial({
    color: 0xf2f4f0,
    side: THREE.DoubleSide,
    roughness: 0.7,
  }));
  group.add(tape);

  const postMat = new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: 0.5, metalness: 0.2 });
  const postGeo = new THREE.CylinderGeometry(0.045, 0.045, COURT.netPost, 12);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(0, COURT.netPost / 2, side * zPost);
    post.castShadow = true;
    group.add(post);
  }
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, COURT.netCentre, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xf2f4f0, roughness: 0.7 }),
  );
  strap.position.set(0, COURT.netCentre / 2, 0);
  group.add(strap);
  return group;
}

export function createCourt(): THREE.Group {
  const group = new THREE.Group();

  const tex = new THREE.CanvasTexture(drawCourt());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(worldW, worldD),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Dark ground beyond the surround so its edges do not meet the sky.
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 90),
    new THREE.MeshStandardMaterial({ color: 0x23443a, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  group.add(ground);

  const net = createNet();
  net.userData.proceduralNet = true;
  group.add(net);
  return group;
}

const loader = new GLTFLoader();

/** Replace the procedural net with the imported one and put the umpire chair beside the net post. */
export async function dressCourt(court: THREE.Group, base: string, chairFile = 'umpire-chair/chair-mint.glb'): Promise<void> {
  const [netGltf, chairGltf] = await Promise.all([
    loader.loadAsync(`${base}models/net/net-3dassets.glb`).catch(() => null),
    loader.loadAsync(`${base}models/${chairFile}`).catch(() => null),
  ]);
  if (netGltf) {
    const o = netGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const k = (2 * (COURT.doublesWidth / 2 + COURT.netPostOffset)) / Math.max(size.x, size.z); // net spans the two posts
    o.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-1);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.position.y = (size.y * k) / 2; // bottom on the ground
    holder.rotation.y = size.x >= size.z ? Math.PI / 2 : 0; // long axis across the court (z)
    court.add(holder);
    for (const c of court.children) if (c.userData.proceduralNet) c.visible = false;
  }
  if (chairGltf) {
    const o = chairGltf.scene;
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (m.isMesh) m.castShadow = true;
    });
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const k = 2.35 / size.y; // total chair height in metres
    o.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-1);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.position.set(0, (size.y * k) / 2, COURT.doublesWidth / 2 + COURT.netPostOffset + 1.5);
    holder.rotation.y = Math.PI + 0.4;
    court.add(holder);
  }
}
