// Advertising boards, shared by the bowl front wall and the courtside boards: invented sponsor panels
// (no real brands) with gradients, emblems and lettering. LED panels get a dot matrix and glow at night.
import * as THREE from 'three';
import { loop } from './bowlPlan.ts';
import type { VenueSpec } from './venues/types.ts';

export const PANEL_ASPECT = 3; // panel width / height

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Darker (k < 1) or lighter (k > 1) copy of a '#rrggbb' colour. */
export function shade(hex: string, k: number): string {
  const [r, g, b] = rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `rgb(${r},${g},${b})`;
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Complementary accent for a background colour (gold for neutral greys). */
function accent(bg: string): string {
  const [r, g, b] = rgb(bg).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (s < 0.18) return '#f2c130';
  let h = 0;
  if (max === r) h = ((g - b) / d + 6) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  const hue = ((h / 6 + 0.42) % 1) * 360;
  const c = (1 - Math.abs(2 * 0.58 - 1)) * 0.72;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = 0.58 - c / 2;
  const seg = Math.floor(hue / 60) % 6;
  const p: [number, number, number] =
    seg === 0 ? [c, x, 0] : seg === 1 ? [x, c, 0] : seg === 2 ? [0, c, x] : seg === 3 ? [0, x, c] : seg === 4 ? [x, 0, c] : [c, 0, x];
  return `rgb(${p.map((v) => Math.round((v + m) * 255)).join(',')})`;
}

function fitFont(g: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: number): void {
  let s = size;
  g.font = `${weight} ${s}px Arial, Helvetica, sans-serif`;
  while (s > 10 && g.measureText(text).width > maxW) {
    s -= 2;
    g.font = `${weight} ${s}px Arial, Helvetica, sans-serif`;
  }
}

/**
 * Draw one sponsor panel into the rectangle (x, y, w, h): four layouts by `variant`, invented text only.
 * LED panels add a dot-matrix scan; every panel gets a dark cabinet frame with side seams.
 */
export function drawAdPanel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  bg: string,
  variant: number,
  led: boolean,
): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const ink = luminance(bg) > 0.62 ? '#16202b' : '#f8f5ec';
  const acc = accent(bg);
  const grad = g.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, shade(bg, 1.16));
  grad.addColorStop(0.55, shade(bg, 0.96));
  grad.addColorStop(1, shade(bg, 0.72));
  g.fillStyle = grad;
  g.fillRect(x, y, w, h);
  g.textBaseline = 'middle';
  const pad = h * 0.16;
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) {
    // Centred word between two accent rules, soft glow behind it.
    const gr = g.createRadialGradient(x + w / 2, y + h / 2, h * 0.1, x + w / 2, y + h / 2, w * 0.55);
    gr.addColorStop(0, 'rgba(255,255,255,0.18)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.fillStyle = acc;
    g.fillRect(x + pad, y + h * 0.2, w - pad * 2, h * 0.05);
    g.fillRect(x + pad, y + h * 0.75, w - pad * 2, h * 0.05);
    g.fillStyle = ink;
    g.textAlign = 'center';
    fitFont(g, text, w - pad * 1.8, h * 0.44, 900);
    g.fillText(text, x + w / 2, y + h * 0.51);
  } else if (v === 1) {
    // Slanted accent band on the left, word right-aligned.
    g.fillStyle = acc;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.3, y);
    g.lineTo(x + w * 0.22, y + h);
    g.lineTo(x, y + h);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.24)';
    g.beginPath();
    g.moveTo(x + w * 0.3, y);
    g.lineTo(x + w * 0.33, y);
    g.lineTo(x + w * 0.25, y + h);
    g.lineTo(x + w * 0.22, y + h);
    g.closePath();
    g.fill();
    g.fillStyle = ink;
    for (let i = 0; i < 3; i++) g.fillRect(x + w * 0.055, y + h * (0.3 + i * 0.15), w * 0.075, h * 0.055);
    g.textAlign = 'right';
    fitFont(g, text, w * 0.66, h * 0.46, 900);
    g.fillText(text, x + w - pad, y + h * 0.53);
  } else if (v === 2) {
    // Ring emblem on the left, word on the right, dark lips top and bottom.
    const cx = x + h * 0.95;
    const cy = y + h * 0.5;
    const r = h * 0.29;
    g.lineWidth = h * 0.075;
    g.strokeStyle = acc;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = acc;
    g.beginPath();
    g.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink;
    g.textAlign = 'left';
    fitFont(g, text, w - h * 2.15, h * 0.44, 900);
    g.fillText(text, x + h * 1.62, y + h * 0.52);
    g.fillStyle = shade(bg, 0.6);
    g.fillRect(x, y, w, h * 0.075);
    g.fillRect(x, y + h * 0.925, w, h * 0.075);
  } else {
    // Word on top, accent band below with a row of dots and a thin stripe.
    g.fillStyle = acc;
    g.fillRect(x, y + h * 0.585, w, h * 0.05);
    g.fillStyle = shade(bg, 0.64);
    g.fillRect(x, y + h * 0.635, w, h * 0.365);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(x + w - pad - i * h * 0.17, y + h * 0.82, h * 0.04, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = acc;
    g.fillRect(x + pad, y + h * 0.795, w * 0.26, h * 0.05);
    g.fillStyle = ink;
    g.textAlign = 'center';
    fitFont(g, text, w - pad * 1.6, h * 0.36, 900);
    g.fillText(text, x + w / 2, y + h * 0.31);
  }
  if (led) {
    // Dot matrix: a fine dark grid like LED cabinets.
    g.fillStyle = 'rgba(0,0,0,0.13)';
    const step = h / 16;
    for (let gx = x; gx < x + w; gx += step) g.fillRect(gx, y, 1.4, h);
    for (let gy = y; gy < y + h; gy += step) g.fillRect(x, gy, w, 1.4);
  }
  // Cabinet frame: dark top and bottom lips, side seams between panels.
  g.fillStyle = led ? '#07090c' : 'rgba(0,0,0,0.55)';
  g.fillRect(x, y, w, h * 0.055);
  g.fillRect(x, y + h * 0.945, w, h * 0.055);
  const seam = Math.max(2, w * 0.008);
  g.fillRect(x, y, seam, h);
  g.fillRect(x + w - seam, y, seam, h);
  g.restore();
}

/** Board face material: matte printed board by day, slightly glowing LED panel when `led` is true. */
export function panelMaterial(tex: THREE.Texture, led: boolean, roughness = 0.78): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: led ? 0.5 : roughness,
    metalness: led ? 0.05 : 0,
    emissive: new THREE.Color(led ? 0xffffff : 0x000000),
    emissiveMap: led ? tex : null,
    emissiveIntensity: led ? 0.5 : 0,
  });
}

/** Front-wall ad ribbon round the bowl: one strip mesh, UVs running along the front wall, panels repeated. */
export function addBanners(court: THREE.Group, spec: VenueSpec, wallH: number): void {
  const n = spec.style.banners.length;
  if (n === 0) return;
  const led = spec.style.led ?? false;
  const PW = 768;
  const PH = 256;
  const cv = document.createElement('canvas');
  cv.width = PW * n;
  cv.height = PH;
  const g = cv.getContext('2d')!;
  spec.style.banners.forEach(([text, bg], i) => drawAdPanel(g, i * PW, 0, PW, PH, text, bg, i, led));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  const es = loop(spec.plan, -0.03);
  const total = es.reduce((s, e) => s + e.len, 0);
  const y0 = 0.035;
  const y1 = wallH - 0.035;
  const blocks = Math.max(1, Math.round(total / ((y1 - y0) * PANEL_ASPECT * n)));
  const pos: number[] = [];
  const uv: number[] = [];
  for (const e of es) {
    // Text must read left to right for a viewer on the court: u grows along the viewer's right.
    const flip = (e.bz - e.az) * e.nx - (e.bx - e.ax) * e.nz > 0;
    const uA = (e.at / total) * blocks;
    const uB = ((e.at + e.len) / total) * blocks;
    const [u0, u1] = flip ? [uA, uB] : [uB, uA];
    pos.push(e.ax, y0, e.az, e.bx, y0, e.bz, e.bx, y1, e.bz, e.ax, y0, e.az, e.bx, y1, e.bz, e.ax, y1, e.az);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const strip = new THREE.Mesh(geo, panelMaterial(tex, led));
  strip.name = 'bowl-banners';
  strip.receiveShadow = true;
  court.add(strip);
}
