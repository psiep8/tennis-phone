// Palazzetto notturno (indoor), the hanging gear and the tunnel: cube screen with its 2 x 2 screen atlas,
// the LED halo ring around it (readable from the court and from outside) and the lit players' tunnel with
// sign, bright corridor end and light spilling onto the apron.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bg, CUBE, RING, TUN } from './palace.ts';

// ---- Canvas textures ----
function screenPanel(g: CanvasRenderingContext2D, x: number, y: number, top: string, bot: string, border: string): void {
  const grd = g.createLinearGradient(x, y, x, y + 512);
  grd.addColorStop(0, top);
  grd.addColorStop(1, bot);
  g.fillStyle = grd;
  g.fillRect(x, y, 512, 512);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(x + 16, y + 16, 480, 480);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
}

/** 2 x 2 atlas of the cube screen: title + score, night session, promo, indoor open emblem. */
function screenAtlas(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1024;
  const g = cv.getContext('2d')!;
  const cell = (col: number, row: number, top: string, bot: string, border: string, draw: () => void): void => {
    g.save();
    g.translate(col * 512, row * 512);
    screenPanel(g, 0, 0, top, bot, border);
    draw();
    g.restore();
  };
  cell(0, 0, '#12284e', '#081326', '#f2c130', () => {
    g.fillStyle = '#f2c130'; g.font = 'bold 40px Arial, Helvetica, sans-serif'; g.fillText('PALAZZETTO', 256, 104);
    g.fillStyle = '#ffffff'; g.font = 'bold 92px Arial, Helvetica, sans-serif'; g.fillText('NOTTURNO', 256, 198, 452);
    g.fillStyle = '#8fc4ff'; g.font = 'bold 38px Arial, Helvetica, sans-serif'; g.fillText('TENNIS PHONE', 256, 286);
    g.fillStyle = '#f2c130'; g.fillRect(96, 330, 320, 6);
    g.fillStyle = '#dfe9ff'; g.font = 'bold 70px Arial, Helvetica, sans-serif'; g.fillText('0 - 0', 256, 414);
  });
  cell(1, 0, '#1b1440', '#0b0a22', '#38b6ff', () => {
    g.fillStyle = '#38b6ff'; g.font = 'bold 42px Arial, Helvetica, sans-serif'; g.fillText('NIGHT', 256, 112);
    g.fillStyle = '#ffffff'; g.font = 'bold 84px Arial, Helvetica, sans-serif'; g.fillText('SESSION', 256, 204, 450);
    g.fillStyle = '#f2c130'; g.font = 'bold 48px Arial, Helvetica, sans-serif'; g.fillText('20:30', 256, 308);
    g.fillStyle = '#9fb4da'; g.font = 'bold 32px Arial, Helvetica, sans-serif'; g.fillText('CENTRE COURT', 256, 404);
  });
  cell(0, 1, '#0c2a31', '#061318', '#3fe0c5', () => {
    g.fillStyle = '#3fe0c5'; g.font = 'bold 50px Arial, Helvetica, sans-serif'; g.fillText('FAIR PLAY', 256, 116);
    g.fillStyle = '#ffffff'; g.font = 'bold 88px Arial, Helvetica, sans-serif'; g.fillText('TENNIS', 256, 226);
    g.fillText('PHONE', 256, 316, 440);
    g.fillStyle = '#f2c130'; g.fillRect(126, 372, 260, 8);
    g.fillStyle = '#cfe9e4'; g.font = 'bold 28px Arial, Helvetica, sans-serif'; g.fillText('PALAZZETTO NOTTURNO', 256, 432, 440);
  });
  cell(1, 1, '#2a1a0c', '#140c05', '#f2c130', () => {
    g.strokeStyle = '#f2c130'; g.lineWidth = 18; g.beginPath(); g.arc(256, 236, 104, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f2c130'; g.beginPath(); g.arc(256, 236, 44, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 50px Arial, Helvetica, sans-serif'; g.fillText('INDOOR', 256, 398);
    g.fillStyle = '#f2c130'; g.font = 'bold 32px Arial, Helvetica, sans-serif'; g.fillText('OPEN · 2026', 256, 448);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** LED band of the halo ring: four glowing word blocks with dot matrix and dark cabinet lips. */
function ringTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 128;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const acc = ['#f2c130', '#38b6ff', '#ffb04a', '#3fe0c5'];
  const words = ['PALAZZETTO NOTTURNO', 'TENNIS PHONE', 'NIGHT SESSION', 'FAIR PLAY'];
  const seg = W / 4;
  words.forEach((w, i) => {
    const x0 = i * seg;
    g.fillStyle = i % 2 ? '#12233f' : '#0e1b33';
    g.fillRect(x0, 0, seg, H);
    g.fillStyle = acc[i % acc.length]!;
    g.fillRect(x0, 0, 12, H);
    g.fillRect(x0 + seg - 12, 0, 12, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = i === 2 ? '#ffe08a' : '#ffffff';
    g.font = 'bold 62px Arial, Helvetica, sans-serif';
    g.fillText(w, x0 + seg / 2, H / 2 + 2, seg - 64);
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(x0 + 36 + k * 14, H - 20, 4, 0, Math.PI * 2);
      g.fill();
    }
  });
  g.fillStyle = 'rgba(0,0,0,0.16)';
  for (let x = 0; x < W; x += 8) g.fillRect(x, 0, 1.4, H);
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 1.4);
  g.fillStyle = '#05080d';
  g.fillRect(0, 0, W, 9);
  g.fillRect(0, H - 9, W, 9);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Lit sign above the tunnel mouth. */
function signTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 88;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#0b1018';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#f2c130';
  g.lineWidth = 5;
  g.strokeRect(6, 6, W - 12, H - 12);
  g.fillStyle = '#f6f3e8';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 54px Arial, Helvetica, sans-serif';
  g.fillText('PLAYERS', W / 2, H / 2 + 3);
  g.fillStyle = '#f2c130';
  for (const x of [46, W - 46]) {
    g.beginPath();
    g.arc(x, H / 2, 8, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Hanging cube screen over the court: four side screens and a bottom screen, one atlas. */
export function addCubeScreen(court: THREE.Group): void {
  const h = CUBE.h - 0.02;
  const { x, y, z } = CUBE;
  type F = { c: number; bl: [number, number, number]; r: [number, number, number]; u: [number, number, number] };
  const faces: F[] = [
    { c: 0, bl: [x + h, y - h, z + h], r: [0, 0, -1], u: [0, 1, 0] }, // +x
    { c: 2, bl: [x - h, y - h, z - h], r: [0, 0, 1], u: [0, 1, 0] }, // -x
    { c: 1, bl: [x - h, y - h, z + h], r: [1, 0, 0], u: [0, 1, 0] }, // +z
    { c: 3, bl: [x + h, y - h, z - h], r: [-1, 0, 0], u: [0, 1, 0] }, // -z
    { c: 2, bl: [x - h, y - h, z - h], r: [1, 0, 0], u: [0, 0, 1] }, // bottom
  ];
  const pos: number[] = [];
  const uv: number[] = [];
  for (const f of faces) {
    const col = f.c % 2;
    const row = Math.floor(f.c / 2);
    const u0 = col / 2;
    const u1 = u0 + 0.5;
    const v0 = 1 - (row + 1) / 2;
    const v1 = v0 + 0.5;
    const S = 2 * h;
    const P = (ru: number, rv: number): [number, number, number] => [
      f.bl[0] + f.r[0] * ru * S + f.u[0] * rv * S,
      f.bl[1] + f.r[1] * ru * S + f.u[1] * rv * S,
      f.bl[2] + f.r[2] * ru * S + f.u[2] * rv * S,
    ];
    const a = P(0, 0), b = P(1, 0), c = P(1, 1), d = P(0, 1);
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: screenAtlas(), side: THREE.DoubleSide }));
  m.name = 'palace-screens';
  court.add(m);
}

/** LED halo ring around the cube screen: elliptic band with glowing words, readable from outside and from the court. */
export function addLedRing(court: THREE.Group): void {
  const band = (s: number, tex: THREE.CanvasTexture, side: THREE.Side): THREE.Mesh => {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 72, 1, true);
    geo.scale(RING.rx * s, RING.h, RING.rz * s);
    geo.translate(RING.x, RING.y, RING.z);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side }));
  };
  const innerTex = ringTexture();
  innerTex.repeat.x = -1; // mirrored U so the words read left to right when seen from inside the ring
  innerTex.offset.x = 1;
  const outer = band(1, ringTexture(), THREE.FrontSide);
  outer.name = 'palace-ledring';
  const inner = band(0.99, innerTex, THREE.BackSide);
  inner.name = 'palace-ledring-in';
  court.add(outer, inner);
}

/** Warm light spilling out of the tunnel mouth onto the apron (additive gradient, bright at the mouth). */
function spillTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const along = g.createLinearGradient(0, 0, 128, 0);
  along.addColorStop(0, 'rgba(255,236,200,1)');
  along.addColorStop(0.4, 'rgba(255,224,170,0.5)');
  along.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = along;
  g.fillRect(0, 0, 128, 128);
  const across = g.createLinearGradient(0, 0, 0, 128);
  across.addColorStop(0, 'rgba(0,0,0,0)');
  across.addColorStop(0.28, 'rgba(0,0,0,1)');
  across.addColorStop(0.72, 'rgba(0,0,0,1)');
  across.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = across;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Bright corridor end inside the tunnel: white core fading to warm edges. */
function exitTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(32, 34, 2, 32, 32, 46);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.5, '#fff1d6');
  gr.addColorStop(1, '#e9b377');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lit players' tunnel behind the open end: dark portal, glowing light strips, bright exit wall and sign. */
export function addTunnel(court: THREE.Group): void {
  const xm = TUN.mouth;
  const xb = TUN.back;
  const hw = TUN.hw;
  const H = TUN.h;
  const L = xm - xb;
  const xc = (xm + xb) / 2;
  const dark = 0x0e141d;
  const trim = 0x0a0f16;
  const shellParts: THREE.BufferGeometry[] = [];
  shellParts.push(bg(L + 0.3, 0.3, 2 * hw + 0.7, xc, H + 0.15, 0, dark)); // roof
  for (const s of [-1, 1]) shellParts.push(bg(L, H, 0.32, xc, H / 2, s * (hw + 0.16), dark)); // side walls
  shellParts.push(bg(0.32, H + 0.3, 2 * hw + 0.9, xb - 0.16, (H + 0.3) / 2, 0, dark)); // closed back
  shellParts.push(bg(L, 0.05, 2 * hw, xc, 0.025, 0, 0x1a212b)); // floor
  for (const s of [-1, 1]) shellParts.push(bg(0.42, H + 0.1, 0.55, xm + 0.16, (H + 0.1) / 2, s * (hw + 0.28), trim)); // piers
  shellParts.push(bg(0.42, 0.5, 2 * hw + 1.1, xm + 0.16, H + 0.22, 0, trim)); // header
  const shell = mergeGeometries(shellParts);
  for (const p of shellParts) p.dispose();
  if (shell) {
    const m = new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide }));
    m.name = 'palace-tunnel-shell';
    m.receiveShadow = true;
    court.add(m);
  }
  const warm = 0xfff1cf;
  const cyan = 0x9fe8ff;
  const amber = 0xffc266;
  const glow: THREE.BufferGeometry[] = [];
  glow.push(bg(0.18, 0.2, 2 * hw + 1.4, xm + 0.44, H, 0, warm)); // portal LEDs
  for (const s of [-1, 1]) {
    glow.push(bg(0.18, H, 0.18, xm + 0.44, H / 2, s * (hw + 0.16), cyan));
    glow.push(bg(L - 1, 0.1, 0.08, xc, 0.85, s * (hw - 0.05), cyan)); // wall strips
    glow.push(bg(L - 1, 0.1, 0.08, xc, 1.65, s * (hw - 0.05), amber));
  }
  for (const z of [-1.15, 0, 1.15]) glow.push(bg(L - 1, 0.1, 0.24, xc, H - 0.1, z, warm)); // ceiling strips
  glow.push(bg(L - 1.2, 0.035, 0.34, xc, 0.06, 0, amber)); // floor guide strip
  const gm = mergeGeometries(glow);
  for (const p of glow) p.dispose();
  if (gm) {
    const m = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.name = 'palace-tunnel';
    court.add(m);
  }
  const signGeo = new THREE.PlaneGeometry(2.8, 0.42);
  signGeo.rotateY(Math.PI / 2);
  const sign = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: signTexture(), side: THREE.DoubleSide }));
  sign.position.set(xm + 0.39, H + 0.22, 0);
  sign.name = 'palace-tunnel-sign';
  court.add(sign);
  // Bright corridor end and warm light spilling onto the apron.
  const exitGeo = new THREE.PlaneGeometry(2 * hw - 0.2, H - 0.35);
  exitGeo.rotateY(Math.PI / 2);
  const exit = new THREE.Mesh(exitGeo, new THREE.MeshBasicMaterial({ map: exitTexture(), side: THREE.DoubleSide }));
  exit.position.set(xb + 0.07, (H - 0.35) / 2 + 0.05, 0);
  exit.name = 'palace-tunnel-exit';
  court.add(exit);
  const SW = 9;
  const spillGeo = new THREE.PlaneGeometry(SW, 2 * hw + 4.4);
  spillGeo.rotateX(-Math.PI / 2);
  const spill = new THREE.Mesh(spillGeo, new THREE.MeshBasicMaterial({ map: spillTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  spill.position.set(xm + SW / 2 + 0.02, 0.06, 0);
  spill.renderOrder = 2;
  spill.name = 'palace-tunnel-spill';
  court.add(spill);
}
