// Court floor drawn into one texture, at exact ITF sizes, in four surfaces: outdoor cement (hard),
// clay, grass and indoor cement. Also holds the procedural net and the imported chair (see assets/CREDITS.md).
// G4: the cement floor is acrylic: sand grain as a tiled normal map, non-uniform roughness map, rubber
// scuff streaks at the baselines, faint foot wear and lint are painted in the 4K court texture.
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
import { COURT } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { createNet, type NetView } from './net.ts';

const TEXTURE_W = 4096;
const TEXTURE_H = 2048;

const worldW = COURT.length + 2 * COURT.runBack;
const worldD = COURT.doublesWidth + 2 * COURT.runSide;

type Palette = { surround: string; court: string; line: string; ground: number };

const PALETTES: Record<SurfaceName, Palette> = {
  hard: { surround: '#a84a39', court: '#1f5f8a', line: '#f4f6f2', ground: 0x33231f }, // outdoor cement: teal-blue court, brick-red surround
  clay: { surround: '#b0503a', court: '#ba5a40', line: '#f6f0e7', ground: 0x4d3324 }, // red clay
  grass: { surround: '#417c3d', court: '#4a8a44', line: '#f4f6f0', ground: 0x2c5230 }, // grass
  indoor: { surround: '#1f2e50', court: '#2e3a48', line: '#f2f4f6', ground: 0x121826 }, // indoor cement at night: dark slate court, deep navy surround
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
    // Indoor acrylic/cement at night: dark slate court, deep navy surround, faint floor-panel seams.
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
    // Outdoor acrylic cement: flat acrylic colours, soft mottling, fine sand grain, rubber scuff marks near
    // both baselines and the slide zones, faint foot wear, lint specks.
    g.fillStyle = pal.court;
    g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);
    // Broad, soft tonal patches (roller marks and wear) over court and surround.
    for (let i = 0; i < 34; i++) {
      const onCourt = i % 2 === 0;
      const x = onCourt ? px((rnd() * 2 - 1) * half) : rnd() * TEXTURE_W;
      const y = onCourt ? py((rnd() * 2 - 1) * dw) : rnd() * TEXTURE_H;
      const r = (1.4 + rnd() * 2.6) * m;
      const light = rnd() < 0.5;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, light ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.055)');
      grad.addColorStop(1, light ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // Fine sand grain of the acrylic surface all over.
    for (let i = 0; i < 16000; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * TEXTURE_H;
      const s = 1 + rnd() * 2;
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      g.fillRect(x, y, s, s);
    }
    // Rubber scuffs: dark curved brake marks and short streaks near both baselines.
    g.lineCap = 'round';
    for (const bx of [-half, half]) {
      for (let i = 0; i < 46; i++) {
        const side = rnd() < 0.5 ? -1 : 1; // in front of / behind the baseline
        const z = (rnd() * 2 - 1) * (dw - 0.2);
        const x = bx + side * (0.15 + rnd() * 2.4);
        if (Math.abs(x) > half + 2.0) continue;
        const len = (0.25 + rnd() * 0.9) * m;
        const w = (0.025 + rnd() * 0.05) * m;
        g.strokeStyle = `rgba(24,28,32,${(0.06 + rnd() * 0.1).toFixed(3)})`;
        g.lineWidth = w;
        g.beginPath();
        const sweep = 1.6 + rnd() * 2.2;
        g.arc(px(x), py(z), len, rnd() * Math.PI, rnd() * Math.PI + sweep * (rnd() < 0.5 ? 1 : -0.5));
        g.stroke();
      }
      // Faint lighter wear in front of the baseline (feet brushing the acrylic) and short dark streaks.
      const r = 2.4 * m;
      const cx = px(bx + 0.5);
      const cy = py(0);
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, 'rgba(235,240,238,0.10)');
      grad.addColorStop(1, 'rgba(235,240,238,0)');
      g.fillStyle = grad;
      g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      for (let k = 0; k < 14; k++) {
        const z = -2.4 + rnd() * 4.8;
        const x = bx + (rnd() < 0.5 ? 1 : -1) * (0.3 + rnd() * 1.8);
        g.strokeStyle = `rgba(20,24,28,${(0.05 + rnd() * 0.07).toFixed(3)})`;
        g.lineWidth = (0.03 + rnd() * 0.04) * m;
        g.beginPath();
        g.moveTo(px(x), py(z));
        g.lineTo(px(x + (rnd() - 0.5) * 0.35), py(z + (rnd() - 0.5) * 0.35));
        g.stroke();
      }
    }
    // Lint: a few tiny pale fibres and specks.
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(255,255,255,${(0.06 + rnd() * 0.1).toFixed(3)})`;
      g.fillRect(rnd() * TEXTURE_W, rnd() * TEXTURE_H, 1 + rnd() * 2, 1);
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

/**
 * Tileable acrylic grain for the hard court (G4): a tiled normal map (sand grain bumps) and a roughness map
 * with values 0.72..0.96 (polished and rougher patches), both data maps (linear, no sRGB). 128 x 128 px,
 * repeated over the floor: normal every ~2 m, roughness every ~6 m.
 */
function hardGrain(): { normal: THREE.DataTexture; rough: THREE.DataTexture } {
  const S = 128;
  const rnd = seeded(91731);
  const h = new Float32Array(S * S);
  for (let i = 0; i < h.length; i++) h[i] = rnd();
  const sm = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += h[((y + dy + S) % S) * S + ((x + dx + S) % S)]!;
      sm[y * S + x] = sum / 9;
    }
  }
  const nData = new Uint8Array(S * S * 4);
  const rData = new Uint8Array(S * S * 4);
  const at = (x: number, y: number): number => sm[((y + S) % S) * S + ((x + S) % S)]!;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 6;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 6;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * S + x) * 4;
      nData[o] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      nData[o + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      nData[o + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      nData[o + 3] = 255;
      const rough = Math.max(0.6, Math.min(0.98, 0.72 + 0.2 * sm[y * S + x]! + 0.04 * Math.sin(x * 0.21 + y * 0.17)));
      rData[o] = rData[o + 1] = rData[o + 2] = Math.round(rough * 255);
      rData[o + 3] = 255;
    }
  }
  const normal = new THREE.DataTexture(nData, S, S);
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(18, 9);
  normal.anisotropy = 4;
  normal.needsUpdate = true;
  const rough = new THREE.DataTexture(rData, S, S);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(6, 3);
  rough.anisotropy = 4;
  rough.needsUpdate = true;
  return { normal, rough };
}

export type CourtView = { group: THREE.Group; net: NetView };

export function createCourt(surface: SurfaceName = 'hard'): CourtView {
  const group = new THREE.Group();
  const pal = PALETTES[surface];

  const tex = new THREE.CanvasTexture(drawCourt(surface));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const floorMat = new THREE.MeshStandardMaterial({ map: tex, roughness: surface === 'indoor' ? 0.55 : 0.92, metalness: 0 });
  if (surface === 'hard') {
    // Acrylic sand grain (G4): normal map for relief in the sun, roughness map for non-uniform sheen.
    const grain = hardGrain();
    floorMat.normalMap = grain.normal;
    floorMat.normalScale.set(0.45, 0.45);
    floorMat.roughnessMap = grain.rough;
    floorMat.roughness = 1;
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.groundLayer = true; // hidden when a photographed ground takes over (clay, grass: see nature.ts)
  group.add(floor);

  // Dark ground beyond the surround: wide enough for the oval bowl, the indoor hall and their backdrop (no empty far spaces).
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 110),
    new THREE.MeshStandardMaterial({ color: pal.ground, roughness: 1 }),
  );
  ground.name = 'court-ground'; // gets the concrete photo in the Grande catino (pbr.ts, dressApron)
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  ground.userData.groundLayer = true;
  group.add(ground);

  // Net, tape and posts built in code (src/render/net.ts): fine alpha-textured mesh, folded white tape, centre
  // strap, real posts with crank; mesh, tape and posts move on hits.
  const net = createNet();
  group.add(net.group);
  return { group, net };
}

const loader = gltfLoader();

/**
 * Umpire chair from Sketchfab (CC BY 4.0, see assets/CREDITS.md). `chairTint` multiplies the chair texture so
 * every venue tints its chair (the choice of model and tint is in courtsideKit.ts, chairFor).
 * The net is built in code (src/render/net.ts).
 */
export async function dressCourt(court: THREE.Group, base: string, chairFile = 'umpire-chair/chair-mint.glb', chairTint = 0xffffff): Promise<void> {
  const chairGltf = await loader.loadAsync(`${base}models/${chairFile}`).catch(() => null);
  if (chairGltf) {
    const o = chairGltf.scene;
    const tint = new THREE.Color(chairTint);
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (chairTint !== 0xffffff && mat && mat.color) mat.color.multiply(tint);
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
