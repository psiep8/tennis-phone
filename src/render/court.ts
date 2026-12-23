// Court floor drawn into one texture, at exact ITF sizes, in four surfaces: outdoor cement (hard),
// clay, grass and indoor cement. Also holds the procedural net and the imported net/chair (see assets/CREDITS.md).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { COURT } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';

const TEXTURE_W = 4096;
const TEXTURE_H = 2048;

const worldW = COURT.length + 2 * COURT.runBack;
const worldD = COURT.doublesWidth + 2 * COURT.runSide;

type Palette = { surround: string; court: string; line: string; ground: number };

const PALETTES: Record<SurfaceName, Palette> = {
  hard: { surround: '#2e6b57', court: '#2f62ab', line: '#f4f6f2', ground: 0x23443a }, // outdoor cement, blue court
  clay: { surround: '#b0503a', court: '#ba5a40', line: '#f6f0e7', ground: 0x4d3324 }, // red clay
  grass: { surround: '#417c3d', court: '#4a8a44', line: '#f4f6f0', ground: 0x2c5230 }, // grass
  indoor: { surround: '#57606c', court: '#3a6a8c', line: '#f2f4f6', ground: 0x1b2026 }, // indoor cement, blue-grey hall
};

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawCourt(surface: SurfaceName): HTMLCanvasElement {
  const pal = PALETTES[surface];
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_W;
  canvas.height = TEXTURE_H;
  const g = canvas.getContext('2d')!;
  const m = TEXTURE_W / worldW; // pixels per metre (same on both axes)
  const px = (x: number) => (x + worldW / 2) * m;
  const py = (z: number) => (z + worldD / 2) * m;
  const rnd = seeded(20261222);

  const half = COURT.length / 2;
  const sw = COURT.singlesWidth / 2;
  const dw = COURT.doublesWidth / 2;
  const sl = COURT.serviceLine;

  // Surround and playing area.
  g.fillStyle = pal.surround;
  g.fillRect(0, 0, TEXTURE_W, TEXTURE_H);

  if (surface === 'grass') {
    // Mown stripes across the whole lawn (bands along z), lighter inside the playing area.
    const bands = 16;
    const bh = TEXTURE_H / bands;
    for (let i = 0; i < bands; i++) {
      const light = i % 2 === 0;
      g.fillStyle = light ? '#478542' : '#3c7439';
      g.fillRect(0, i * bh, TEXTURE_W, bh);
      g.fillStyle = light ? '#53964c' : '#488745';
      g.fillRect(px(-half), i * bh, COURT.length * m, bh);
    }
    // Worn grass around both baselines and behind the centre.
    for (const bx of [-half, half]) {
      for (const bz of [0, -2.6, 2.6]) {
        const r = 1.55 * m;
        const cx = px(bx);
        const cy = py(bz);
        const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, 'rgba(146,132,82,0.42)');
        grad.addColorStop(0.55, 'rgba(128,120,74,0.22)');
        grad.addColorStop(1, 'rgba(128,120,74,0)');
        g.fillStyle = grad;
        g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
    }
  } else if (surface === 'clay') {
    // Lighter swept playing area, darker untouched surround.
    g.fillStyle = pal.court;
    g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);
    // Brush streaks (raked clay).
    for (let i = 0; i < 220; i++) {
      const z = (rnd() * 2 - 1) * (worldD / 2);
      const y = py(z);
      const lighter = rnd() < 0.5;
      g.fillStyle = lighter ? 'rgba(255,205,170,0.05)' : 'rgba(60,20,10,0.05)';
      g.fillRect(0, y, TEXTURE_W, (1.5 + rnd() * 4) * (m / 40));
    }
    // Grain speckles.
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * TEXTURE_H;
      const s = 1 + rnd() * 3;
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,210,180,0.09)' : 'rgba(70,25,15,0.09)';
      g.fillRect(x, y, s, s);
    }
    // Scuffed, lighter zones near both baselines.
    for (const bx of [-half, half]) {
      const r = 2.2 * m;
      const cx = px(bx);
      const cy = py(0);
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, 'rgba(255,200,160,0.16)');
      grad.addColorStop(1, 'rgba(255,200,160,0)');
      g.fillStyle = grad;
      g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
  } else if (surface === 'indoor') {
    // Indoor acrylic/cement: clean court, faint floor-panel seams.
    g.fillStyle = pal.court;
    g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);
    g.fillStyle = 'rgba(0,0,0,0.07)';
    for (let x = -half; x <= half + 0.01; x += 2.86) g.fillRect(px(x), 0, 2, TEXTURE_H);
    for (let z = -dw; z <= dw + 0.01; z += 2.74) g.fillRect(0, py(z), TEXTURE_W, 2);
    // Soft sheen in the middle of the court.
    const grad = g.createRadialGradient(px(0), py(0), 0, px(0), py(0), 9 * m);
    grad.addColorStop(0, 'rgba(255,255,255,0.07)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, TEXTURE_W, TEXTURE_H);
  } else {
    // Outdoor cement: flat blue court, slightly worn.
    g.fillStyle = pal.court;
    g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);
    for (let i = 0; i < 5000; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * TEXTURE_H;
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
      g.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }

  // Lines (centred on their nominal position).
  g.fillStyle = pal.line;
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

/**
 * Transparent overlay for the photo-based clay and grass grounds (see `nature.ts`): mowing stripes or raked clay
 * streaks, worn patches and the white court lines. The base colour comes from photographed PBR ground textures,
 * so this canvas only adds the markings on top (alpha 0 = the photo below shows through).
 */
export function drawMarkings(surface: 'clay' | 'grass'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_W;
  canvas.height = TEXTURE_H;
  const g = canvas.getContext('2d')!;
  const m = TEXTURE_W / worldW; // pixels per metre (same on both axes)
  const px = (x: number) => (x + worldW / 2) * m;
  const py = (z: number) => (z + worldD / 2) * m;
  const rnd = seeded(surface === 'clay' ? 7719 : 8831);
  const half = COURT.length / 2;
  const sw = COURT.singlesWidth / 2;
  const dw = COURT.doublesWidth / 2;
  const sl = COURT.serviceLine;

  if (surface === 'grass') {
    // Mown stripes across the whole lawn (16 bands along z), roughly 2.3 m each.
    const bands = 16;
    const bh = TEXTURE_H / bands;
    for (let i = 0; i < bands; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(236,255,214,0.07)' : 'rgba(10,30,8,0.075)';
      g.fillRect(0, i * bh, TEXTURE_W, bh);
      // soft seam between two bands (the mower roll line)
      g.fillStyle = 'rgba(0,0,0,0.05)';
      g.fillRect(0, i * bh - 1, TEXTURE_W, 2);
    }
    // Worn grass: dusty tan patches where the players slide and serve (both baselines), lighter at the centre.
    for (const bx of [-half, half]) {
      for (const [bz, k] of [[0, 1], [-2.5, 0.56], [2.5, 0.56]] as [number, number][]) {
        const r = 1.95 * m * k;
        const cx = px(bx);
        const cy = py(bz);
        const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, 'rgba(150,124,70,0.5)');
        grad.addColorStop(0.45, 'rgba(134,118,68,0.3)');
        grad.addColorStop(1, 'rgba(120,110,70,0)');
        g.fillStyle = grad;
        g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
    }
    // Dry / thin specks all over, mostly outside the lines.
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * TEXTURE_H;
      const r = (0.12 + rnd() * 0.35) * m * 0.1;
      g.fillStyle = rnd() < 0.5 ? 'rgba(165,140,78,0.14)' : 'rgba(30,60,20,0.12)';
      g.beginPath();
      g.ellipse(x, y, r, r * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Raked clay: long thin brushing lines along the court (x), lighter and darker, spread over the whole field.
    for (let i = 0; i < 340; i++) {
      const z = (rnd() * 2 - 1) * (worldD / 2);
      const y = py(z);
      const x0 = rnd() * TEXTURE_W * 0.5;
      const w = TEXTURE_W * (0.25 + rnd() * 0.75);
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,214,176,0.07)' : 'rgba(66,22,10,0.07)';
      g.fillRect(x0, y, w, (0.5 + rnd() * 2.4) * (m / 44));
    }
    // Scuffed, paler zones near both baselines where the clay is drier and thinner.
    for (const bx of [-half, half]) {
      for (const [bz, k] of [[0, 1], [-2.7, 0.5], [2.7, 0.5]] as [number, number][]) {
        const r = 2.5 * m * k;
        const cx = px(bx);
        const cy = py(bz);
        const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, 'rgba(255,206,168,0.2)');
        grad.addColorStop(0.5, 'rgba(250,196,156,0.1)');
        grad.addColorStop(1, 'rgba(250,190,150,0)');
        g.fillStyle = grad;
        g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
    }
    // Grain speckles (crushed brick light and dark grains) over the whole field.
    for (let i = 0; i < 14000; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * TEXTURE_H;
      const s = 1 + rnd() * 3;
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,214,184,0.11)' : 'rgba(58,18,8,0.11)';
      g.fillRect(x, y, s, s);
    }
  }

  // White lines, centred on their nominal position.
  g.fillStyle = surface === 'clay' ? '#f7efe3' : '#f5f7f2';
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
  mesh.name = 'netMesh'; // procedural net sheet (hidden when an imported net mesh is used)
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

export function createCourt(surface: SurfaceName = 'hard'): THREE.Group {
  const group = new THREE.Group();
  const pal = PALETTES[surface];

  const tex = new THREE.CanvasTexture(drawCourt(surface));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(worldW, worldD),
    new THREE.MeshStandardMaterial({ map: tex, roughness: surface === 'indoor' ? 0.55 : 0.92, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.groundLayer = true; // hidden when a photographed ground takes over (clay, grass: see nature.ts)
  group.add(floor);

  // Dark ground beyond the surround, just wide enough for the venue ring of stands and the indoor hall (no empty far spaces).
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 84),
    new THREE.MeshStandardMaterial({ color: pal.ground, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  ground.userData.groundLayer = true;
  group.add(ground);

  const net = createNet();
  net.userData.proceduralNet = true;
  group.add(net);
  return group;
}

const loader = new GLTFLoader();

/** Net, umpire chair and imported net meshes: the net sheet comes from "Tennis Arena" (Sketchfab, CC BY 4.0), reshaped to the ITF catenary between our posts; tape, posts and centre strap stay procedural. */
export async function dressCourt(court: THREE.Group, base: string, chairFile = 'umpire-chair/chair-mint.glb'): Promise<void> {
  const [arenaNetGltf, netGltf, chairGltf] = await Promise.all([
    loader.loadAsync(`${base}models/arena/arena-net.glb`).catch(() => null),
    loader.loadAsync(`${base}models/net/net-3dassets.glb`).catch(() => null),
    loader.loadAsync(`${base}models/${chairFile}`).catch(() => null),
  ]);
  // Arena net sheet: raw model spans z -5.935..+5.935 m and is 1.06 m tall, straight. Stretch it across our two posts
  // and bend its height to the same catenary as the procedural net (centre 0.914 m, posts 1.07 m).
  let arenaNetUsed = false;
  if (arenaNetGltf) {
    const zPost = COURT.doublesWidth / 2 + COURT.netPostOffset;
    const heightAt = (z: number) => COURT.netCentre + (COURT.netPost - COURT.netCentre) * (z / zPost) ** 2;
    const RAW_HALF = 5.935;
    const RAW_TOP = 1.06;
    const kz = zPost / RAW_HALF;
    arenaNetGltf.scene.updateMatrixWorld(true);
    const holder = new THREE.Group();
    arenaNetGltf.scene.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
      geo.deleteAttribute('uv');
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i) * kz;
        pos.setXYZ(i, pos.getX(i), (pos.getY(i) / RAW_TOP) * heightAt(z), z);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.side = THREE.DoubleSide;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true; // real net shadow on the court
      mesh.receiveShadow = true;
      holder.add(mesh);
    });
    if (holder.children.length > 0) {
      court.add(holder);
      arenaNetUsed = true;
      // Keep the procedural tape, posts and centre strap; hide only the procedural net sheet.
      for (const c of court.children) {
        if (!c.userData.proceduralNet) continue;
        c.visible = true;
        c.traverse((n) => {
          if ((n as THREE.Mesh).name === 'netMesh') (n as THREE.Mesh).visible = false;
        });
      }
    }
  }
  if (netGltf && !arenaNetUsed) {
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
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true; // real net shadow on the court (alpha-tested mesh keeps the holes open)
        m.receiveShadow = true;
      }
    });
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
