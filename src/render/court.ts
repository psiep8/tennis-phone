// Court floor drawn into one texture, at exact ITF sizes, in four surfaces: outdoor cement (hard),
// clay, grass and indoor cement. Also holds the procedural net and the imported chair (see assets/CREDITS.md).
// Tappa 2: KTX2 asphalt photo base (floorDetail.ts) + painted canvas with rubber scuff streaks at the baselines,
// faint foot wear and lint; the live state map adds real footfalls, slides and bounce marks (stateMap.ts).
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
import { COURT, courtWorld } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { createNet, type NetView } from './net.ts';
import { tarpLine } from './tarps.ts';

const TEXTURE_W = 4096; // pixels along the court; same pixels per metre across it (A6: run-off per venue)

type Palette = { surround: string; court: string; line: string; ground: number };

const PALETTES: Record<SurfaceName, Palette> = {
  // Tappa 2: less saturated paint. Muted slate-blue court and dusty terracotta surround (hard), brick-red clay,
  // deep green lawn, dark slate court with a subdued blue-grey surround indoors.
  hard: { surround: '#8b5a4d', court: '#3c5f73', line: '#e9ece7', ground: 0x332823 },
  clay: { surround: '#9c5443', court: '#a55c48', line: '#efe9e0', ground: 0x4a3324 },
  grass: { surround: '#3d6a3c', court: '#43713e', line: '#eef0ea', ground: 0x2a4a2d },
  indoor: { surround: '#252e40', court: '#343e4b', line: '#eef0f2', ground: 0x121826 },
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
  const { w: worldW, d: worldD } = courtWorld(surface); // A6: court world of this venue (playing area + run-off)
  const H = Math.round((TEXTURE_W * worldD) / worldW); // canvas height: same pixels per metre on both axes
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_W;
  canvas.height = H;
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
  g.fillRect(0, 0, TEXTURE_W, H);

  if (surface === 'grass') {
    // Mown stripes across the whole lawn (bands along z), lighter inside the playing area.
    const bands = 16;
    const bh = H / bands;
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
      const y = rnd() * H;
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
    for (let x = -half; x <= half + 0.01; x += 2.86) g.fillRect(px(x), 0, 2, H);
    for (let z = -dw; z <= dw + 0.01; z += 2.74) g.fillRect(0, py(z), TEXTURE_W, 2);
    // Soft sheen in the middle of the court.
    const grad = g.createRadialGradient(px(0), py(0), 0, px(0), py(0), 9 * m);
    grad.addColorStop(0, 'rgba(255,255,255,0.07)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, TEXTURE_W, H);
  } else {
    // Outdoor acrylic cement: flat acrylic colours, soft mottling, fine sand grain, rubber scuff marks near
    // both baselines and the slide zones, faint foot wear, lint specks.
    g.fillStyle = pal.court;
    g.fillRect(px(-half), py(-dw), COURT.length * m, COURT.doublesWidth * m);
    // Broad, soft tonal patches (roller marks and wear) over court and surround.
    for (let i = 0; i < 34; i++) {
      const onCourt = i % 2 === 0;
      const x = onCourt ? px((rnd() * 2 - 1) * half) : rnd() * TEXTURE_W;
      const y = onCourt ? py((rnd() * 2 - 1) * dw) : rnd() * H;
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
      const y = rnd() * H;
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
      g.fillRect(rnd() * TEXTURE_W, rnd() * H, 1 + rnd() * 2, 1);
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
  const { w: worldW, d: worldD } = courtWorld(surface); // A6: same court world as drawCourt
  const H = Math.round((TEXTURE_W * worldD) / worldW);
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_W;
  canvas.height = H;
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
    const bh = H / bands;
    for (let i = 0; i < bands; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(236,255,214,0.035)' : 'rgba(10,30,8,0.04)'; // Tappa 2: softer mowing stripes
      g.fillRect(0, i * bh, TEXTURE_W, bh);
      // soft seam between two bands (the mower roll line)
      g.fillStyle = 'rgba(0,0,0,0.03)';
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
      const y = rnd() * H;
      const r = (0.12 + rnd() * 0.35) * m * 0.1;
      g.fillStyle = rnd() < 0.5 ? 'rgba(165,140,78,0.14)' : 'rgba(30,60,20,0.12)';
      g.beginPath();
      g.ellipse(x, y, r, r * (0.5 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Raked clay, Tappa 4 revision: hand-brushed passes, never ruler-straight. Wide soft drag-mat sweeps curve
    // gently across the field; thin bristle strokes are shorter, broken, wavy and uneven in strength.
    g.lineCap = 'round';
    const wavy = (x0: number, z0: number, len: number, amp: number, freq: number, ph: number) => {
      g.beginPath();
      const steps = 14;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = x0 + len * t;
        const z = z0 + amp * Math.sin(ph + t * freq) + 0.12 * amp * Math.sin(ph * 1.7 + t * freq * 2.6);
        if (s === 0) g.moveTo(px(x), py(z));
        else g.lineTo(px(x), py(z));
      }
      g.stroke();
    };
    for (let i = 0; i < 24; i++) {
      const light = rnd() < 0.5;
      g.strokeStyle = light
        ? `rgba(255,214,176,${(0.022 + rnd() * 0.02).toFixed(3)})`
        : `rgba(66,22,10,${(0.02 + rnd() * 0.018).toFixed(3)})`;
      g.lineWidth = (0.3 + rnd() * 0.55) * m;
      const z0 = (rnd() * 2 - 1) * (worldD / 2);
      const x0 = -worldW / 2 - 1 + rnd() * 3;
      wavy(x0, z0, worldW + 2 - rnd() * 5, (0.1 + rnd() * 0.32) * (rnd() < 0.5 ? 1 : -1), 1.4 + rnd() * 2.2, rnd() * 6.28);
    }
    for (let i = 0; i < 460; i++) {
      const light = rnd() < 0.5;
      g.strokeStyle = light
        ? `rgba(255,214,176,${(0.03 + rnd() * 0.045).toFixed(3)})`
        : `rgba(66,22,10,${(0.03 + rnd() * 0.045).toFixed(3)})`;
      g.lineWidth = (0.018 + rnd() * 0.048) * m;
      const z0 = (rnd() * 2 - 1) * (worldD / 2);
      const x0 = (rnd() * 2 - 1) * (worldW / 2) - 1.5;
      const amp = (0.04 + rnd() * 0.26) * (rnd() < 0.5 ? 1 : -1);
      wavy(x0, z0, 1.2 + rnd() * 4.8, amp, 2 + rnd() * 3.4, rnd() * 6.28);
      if (rnd() < 0.4) wavy(x0 + 0.1, z0 + (0.03 + rnd() * 0.05) * (rnd() < 0.5 ? 1 : -1), 1 + rnd() * 3.2, amp * 0.7, 1.7 + rnd() * 2.6, rnd() * 6.28);
    }
    // Turning arcs where the drag mat or broom was lifted and swung around.
    for (let i = 0; i < 34; i++) {
      const cx = (rnd() * 2 - 1) * (worldW / 2 - 2);
      const cz = (rnd() < 0.5 ? -1 : 1) * (worldD / 2 - 0.2 - rnd() * 1.2);
      const rad = (0.5 + rnd() * 1.3) * m;
      const a0 = rnd() * Math.PI * 2;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(255,214,176,0.032)' : 'rgba(66,22,10,0.03)';
      g.lineWidth = (0.04 + rnd() * 0.08) * m;
      g.beginPath();
      g.arc(px(cx), py(cz), rad, a0, a0 + 0.5 + rnd() * 1.1);
      g.stroke();
    }
    // Scuffed, paler zones near both baselines where the clay is drier and thinner.
    for (const bx of [-half, half]) {
      for (const [bz, k] of [[0, 1], [-2.7, 0.5], [2.7, 0.5]] as [number, number][]) {
        const r = 2.5 * m * k;
        const cx = px(bx);
        const cy = py(bz);
        const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, 'rgba(255,206,168,0.14)');
        grad.addColorStop(0.5, 'rgba(250,196,156,0.07)');
        grad.addColorStop(1, 'rgba(250,190,150,0)');
        g.fillStyle = grad;
        g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
    }
    // Painted wear behind both baselines (Tappa 4 revision): the strip where players stand, brake and slide is
    // paler and scraped, with darker trodden patches, curved shoe slides and cleat dents. Only behind the line.
    for (const side of [-1, 1]) {
      const bx = px(side * half);
      // Irregular pale and trodden patches, densest within 1.2 m of the line.
      for (let i = 0; i < 54; i++) {
        const d = 0.12 + rnd() * rnd() * 3.2;
        const z = (rnd() * 2 - 1) * (dw + 0.5);
        const rx = (0.3 + rnd() * 0.8) * m;
        const rz = (0.45 + rnd() * 1.4) * m;
        const pale = rnd() < 0.7;
        const a = pale ? 0.07 + rnd() * 0.11 : 0.05 + rnd() * 0.08;
        g.save();
        g.translate(bx + side * d * m, py(z));
        g.rotate((rnd() - 0.5) * 0.8);
        g.scale(1, rz / rx);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        grad.addColorStop(0, pale ? `rgba(255,210,172,${a.toFixed(3)})` : `rgba(84,30,18,${a.toFixed(3)})`);
        grad.addColorStop(1, pale ? 'rgba(255,210,172,0)' : 'rgba(84,30,18,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(0, 0, rx, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      // Sliding smears: pairs of curved shoe tracks dragged back from the baseline, soft pale dusting under a
      // worn groove with a light pushed-up ridge along one side.
      for (let i = 0; i < 14; i++) {
        const z0 = (rnd() * 2 - 1) * (dw - 0.3);
        const dz = (0.7 + rnd() * 1.8) * (rnd() < 0.5 ? 1 : -1);
        const d0 = 0.18 + rnd() * 0.8;
        const d1 = d0 + 0.6 + rnd() * 1.6;
        const bow = (rnd() - 0.5) * 0.9;
        const w = (0.07 + rnd() * 0.06) * m;
        const track = (pair: number, style: string, width: number, shift: number) => {
          g.strokeStyle = style;
          g.lineWidth = width;
          g.beginPath();
          for (let s = 0; s <= 8; s++) {
            const t = s / 8;
            const x = bx + side * ((d0 + (d1 - d0) * t) * m + shift);
            const z = py(z0 + dz * t + bow * Math.sin(Math.PI * t) + pair * (0.11 + 0.04 * s / 8));
            if (s === 0) g.moveTo(x, z);
            else g.lineTo(x, z);
          }
          g.stroke();
        };
        // soft dusting first, then groove and ridge for each of the two shoes
        for (const pair of [-1, 1]) track(pair, 'rgba(255,214,180,0.045)', w * 3.2, 0);
        for (const pair of [-1, 1]) {
          track(pair, `rgba(80,28,16,${(0.06 + rnd() * 0.05).toFixed(3)})`, w, 0);
          track(pair, 'rgba(255,214,180,0.09)', w * 0.45, -side * w * 0.8);
        }
      }
      // Cleat marks and footprints: small dark dents with a pale kicked-up rim, denser at the centre and corners.
      for (let i = 0; i < 150; i++) {
        const nearCentre = rnd() < 0.35;
        const d = 0.08 + rnd() * rnd() * 3.1;
        const z = nearCentre ? (rnd() * 2 - 1) * 1.6 : (rnd() * 2 - 1) * (dw + 0.3);
        const cx = bx + side * d * m;
        const cy = py(z);
        const rx = (0.045 + rnd() * 0.075) * m;
        const ry = rx * (0.45 + rnd() * 0.4);
        const rot = rnd() * Math.PI;
        g.fillStyle = `rgba(255,212,178,${(0.07 + rnd() * 0.07).toFixed(3)})`;
        g.beginPath();
        g.ellipse(cx - side * 0.02 * m, cy + 0.02 * m, rx * 1.25, ry * 1.25, rot, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = `rgba(70,24,14,${(0.09 + rnd() * 0.1).toFixed(3)})`;
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Grain speckles (crushed brick light and dark grains) over the whole field.
    for (let i = 0; i < 14000; i++) {
      const x = rnd() * TEXTURE_W;
      const y = rnd() * H;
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

export type CourtView = { group: THREE.Group; net: NetView };

export function createCourt(surface: SurfaceName = 'hard'): CourtView {
  const group = new THREE.Group();
  const pal = PALETTES[surface];

  const tex = new THREE.CanvasTexture(drawCourt(surface));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // Indoor: glossy acrylic sports floor (physical clear coat over the dark slate paint) that picks up the hall lights
  // and the cube screen in its reflections; outdoor: matte acrylic.
  const floorMat: THREE.MeshStandardMaterial =
    surface === 'indoor'
      ? new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.7, metalness: 0, clearcoat: 0.16, clearcoatRoughness: 0.36, envMapIntensity: 1.0 })
      : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
  // Tappa 2: the acrylic micro-detail and the state map are attached by dressFloorDetail (floorDetail.ts) from the
  // KTX2 asphalt photo base, in two UV scales: no tiled procedural noise that can read as a pattern.
  const { w: worldW, d: worldD } = courtWorld(surface); // A6: floor plane covers the whole run-off
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldD), floorMat);
  floor.name = 'court-floor';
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

  // Net, tape and posts built in code (src/render/net.ts): bold cord grid, white tape, centre strap; grid, tape
  // and posts bend on hits.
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
export async function dressCourt(court: THREE.Group, base: string, chairFile = 'umpire-chair/chair-mint.glb', chairTint = 0xffffff, surface: SurfaceName = 'hard'): Promise<void> {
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
    // A6: beside the net but at the tarpaulin, 0.8 m inside the cloth, clear of the running lane.
    holder.position.set(0, (size.y * k) / 2, tarpLine(surface).z - 0.8);
    holder.rotation.y = Math.PI + 0.4;
    court.add(holder);
  }
}
