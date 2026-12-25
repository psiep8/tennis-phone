// Club house with its clock tower and the clipped hedges of the open corners for "Club del giardino" (erba).
// Invented architecture, generated here: one vertex-coloured mesh for the building (cream walls, slate roof,
// green trim, windows, tower), one textured mesh for the two clock faces, one mesh for the corner hedges.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { INNERS, RECT_GAP } from './bowlPlan.ts';

const WALL = 0xfaf3e2; // bright cream render
const TRIM = 0x25483a; // dark club green (timber, ridge caps, door)
const ROOF = 0x5c6a78; // slate
const FASCIA = 0xfbf8f0; // white painted boards
const GLASS = 0x2c3c49;
const PLINTH = 0xa8977f;

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Non-indexed copy of a geometry with one colour per vertex (optional soft mottling for painted walls). */
function paint(geo: THREE.BufferGeometry, color: number, vary = 0): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    const k = vary ? 1 + vary * Math.sin(pos.getX(i) * 3.1 + pos.getY(i) * 2.3 + pos.getZ(i) * 2.7) : 1;
    col[i * 3] = c.r * k;
    col[i * 3 + 1] = c.g * k;
    col[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

function bx(w: number, h: number, d: number, x: number, y: number, z: number, color: number, vary = 0): THREE.BufferGeometry {
  return paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, vary);
}

/** Flat triangle in the XY plane at depth z (gable ends). */
function tri(ax: number, ay: number, bx2: number, by: number, cx: number, cy: number, z: number, color: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(ax, ay);
  s.lineTo(bx2, by);
  s.lineTo(cx, cy);
  s.closePath();
  return paint(new THREE.ShapeGeometry(s).translate(0, 0, z), color, 0.03);
}

/** Clock dial: cream face, dark green rim, gold inner line, minute ticks and hands at ten past ten. */
function clockTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  const c = S / 2;
  const R = S * 0.46;
  g.fillStyle = '#f3ecd8';
  g.beginPath();
  g.arc(c, c, R, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = S * 0.055;
  g.strokeStyle = '#244a3a';
  g.beginPath();
  g.arc(c, c, R - S * 0.028, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = S * 0.012;
  g.strokeStyle = '#b8913a';
  g.beginPath();
  g.arc(c, c, R - S * 0.075, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const big = i % 5 === 0;
    const r0 = R - S * (big ? 0.19 : 0.13);
    const r1 = R - S * 0.095;
    g.lineWidth = big ? S * 0.022 : S * 0.008;
    g.strokeStyle = '#1f3a2e';
    g.beginPath();
    g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0);
    g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1);
    g.stroke();
  }
  const hand = (a: number, len: number, w: number) => {
    g.lineWidth = w;
    g.lineCap = 'round';
    g.strokeStyle = '#16261f';
    g.beginPath();
    g.moveTo(c, c);
    g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len);
    g.stroke();
  };
  hand(((10 + 10 / 60) / 12) * Math.PI * 2, R * 0.5, S * 0.036);
  hand((10 / 60) * Math.PI * 2, R * 0.78, S * 0.024);
  g.fillStyle = '#b8913a';
  g.beginPath();
  g.arc(c, c, S * 0.032, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Club house with the clock tower behind the far stand, left of the centre line. */
export function addClubhouse(court: THREE.Group): void {
  const parts: THREE.BufferGeometry[] = [];
  // ---- Main pavilion ----
  const CX = 31.7;
  const CZ = 3.6;
  const DX = 7.0;
  const DZ = 14.0;
  const EAVE = 6.55;
  const RIDGE = 10.0;
  const x0 = CX - DX / 2;
  const x1 = CX + DX / 2;
  const z0 = CZ - DZ / 2 - 0.55;
  const z1 = CZ + DZ / 2 + 0.55;
  parts.push(bx(DX, EAVE, DZ, CX, EAVE / 2, CZ, WALL, 0.03));
  parts.push(bx(DX + 0.1, 0.9, DZ + 0.1, CX, 0.45, CZ, PLINTH)); // stone plinth
  // Slate roof: two slopes, eave overhang 0.5 m, gable overhang 0.55 m.
  const EA = 6.15;
  const OV = 0.5;
  const ang = Math.atan2(RIDGE - EA, OV);
  const L = Math.hypot(OV, RIDGE - EA) + 0.14;
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(L, 0.18, z1 - z0);
    g.rotateZ(-s * ang);
    g.translate(CX + (s * OV) / 2, (EA + RIDGE) / 2, (z0 + z1) / 2);
    parts.push(paint(g, ROOF, 0.05));
  }
  parts.push(bx(0.42, 0.14, z1 - z0 + 0.06, CX, RIDGE + 0.11, (z0 + z1) / 2, TRIM)); // ridge cap
  parts.push(bx(0.08, 0.24, z1 - z0, CX - DX / 2 - 0.47, EA - 0.03, (z0 + z1) / 2, FASCIA)); // fascia boards
  parts.push(bx(0.08, 0.24, z1 - z0, CX + DX / 2 + 0.47, EA - 0.03, (z0 + z1) / 2, FASCIA));
  parts.push(tri(x0, EAVE, x1, EAVE, CX, RIDGE - 0.04, CZ - DZ / 2, WALL)); // gable ends
  parts.push(tri(x0, EAVE, x1, EAVE, CX, RIDGE - 0.04, CZ + DZ / 2, WALL));
  // Chimneys on the ridge.
  for (const z of [-0.4, 6.2]) {
    parts.push(bx(0.75, 2.0, 0.95, CX, 9.6, z, WALL));
    parts.push(bx(0.95, 0.18, 1.15, CX, 10.65, z, PLINTH));
  }
  // Upper-floor sash windows on the court facade and on the right-hand gable end; door on the plinth.
  for (const z of [-1.9, 0.4, 2.7, 5.0, 7.3]) {
    parts.push(bx(0.07, 1.8, 1.02, x0 - 0.015, 4.9, z, FASCIA));
    parts.push(bx(0.07, 1.5, 0.7, x0 - 0.045, 4.9, z, GLASS));
    parts.push(bx(0.07, 0.06, 0.72, x0 - 0.075, 4.9, z, FASCIA)); // sash bar
  }
  for (const x of [CX - 1.6, CX + 1.6]) {
    parts.push(bx(1.02, 1.8, 0.07, x, 4.9, CZ - DZ / 2 - 0.015, FASCIA));
    parts.push(bx(0.7, 1.5, 0.07, x, 4.9, CZ - DZ / 2 - 0.045, GLASS));
  }
  parts.push(bx(0.1, 2.5, 1.5, x0 - 0.03, 2.15, 4.2, TRIM)); // club door
  // ---- Clock tower at the left end of the pavilion ----
  const TX = 30.4;
  const TZ = 10.9;
  const TW = 3.0;
  const TH = 14.8;
  parts.push(bx(TW + 0.3, 1.4, TW + 0.3, TX, 0.7, TZ, PLINTH));
  parts.push(bx(TW, TH, TW, TX, TH / 2, TZ, WALL, 0.03));
  parts.push(bx(TW + 0.14, 0.22, TW + 0.14, TX, 8.6, TZ, TRIM)); // green string courses
  parts.push(bx(TW + 0.16, 0.26, TW + 0.16, TX, 11.35, TZ, TRIM));
  parts.push(bx(TW + 0.34, 0.26, TW + 0.34, TX, TH - 0.1, TZ, FASCIA)); // white cornice
  const cap = new THREE.ConeGeometry((TW + 0.5) * Math.SQRT1_2, 3.2, 4, 1);
  cap.rotateY(Math.PI / 4);
  cap.translate(TX, TH + 1.6, TZ);
  parts.push(paint(cap, ROOF, 0.04));
  parts.push(bx(0.08, 1.1, 0.08, TX, TH + 3.7, TZ, TRIM)); // finial
  // Arrow-slit windows on the two court sides of the tower.
  parts.push(bx(0.06, 0.95, 0.3, TX - TW / 2 - 0.02, 9.95, TZ, GLASS));
  parts.push(bx(0.3, 0.95, 0.06, TX, 9.95, TZ - TW / 2 - 0.02, GLASS));
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (merged) {
    const mesh = new THREE.Mesh(
      merged,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide }),
    );
    mesh.name = 'club-house';
    mesh.receiveShadow = true;
    court.add(mesh);
  }
  // Clock faces on the two sides that look at the court (-x and -z).
  const face = new THREE.PlaneGeometry(2.1, 2.1);
  const clockGeo = mergeGeometries([
    face.clone().rotateY(-Math.PI / 2).translate(TX - TW / 2 - 0.03, 12.7, TZ),
    face.clone().rotateY(Math.PI).translate(TX, 12.7, TZ - TW / 2 - 0.03),
  ])!;
  face.dispose();
  const clock = new THREE.Mesh(
    clockGeo,
    new THREE.MeshStandardMaterial({ map: clockTexture(), roughness: 0.7, metalness: 0, alphaTest: 0.5 }),
  );
  clock.name = 'club-clock';
  court.add(clock);
}

/** Clipped hedges filling the four open corners: two runs beside the stand ends and the corner block. */
export function addHedges(court: THREE.Group): void {
  const rnd = seeded(9173);
  const hx = INNERS.rectangle.x; // Club del giardino front wall line (A6)
  const hz = INNERS.rectangle.z;
  const g = RECT_GAP;
  // Per corner, in the quadrant (sx, sz): [|x| centre, |z| centre, size along x, size along z, height].
  // The three blocks overlap a little so each corner is one continuous clipped hedge, with no seams.
  const local: [number, number, number, number, number][] = [
    [hx - g / 2 + 0.4, hz + 3.65, 4.5, 6.0, 2.45], // beside the long-side stand end
    [hx + 3.25, hz - g / 2 + 0.4, 5.5, 4.5, 2.45], // beside the end stand
    [hx + 2.65, hz + 2.825, 4.7, 4.95, 2.8], // the open corner itself
  ];
  const parts: THREE.BufferGeometry[] = [];
  const cLo = new THREE.Color(0x24452c);
  const cHi = new THREE.Color(0x4c7740);
  const c = new THREE.Color();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const [lx, lz, w, d, h] of local) {
        const src = new RoundedBoxGeometry(w, h, d, 4, 0.46);
        const geo = src.index ? src.toNonIndexed() : src;
        const pos = geo.attributes.position;
        const col = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          const py = pos.getY(i);
          const pz = pos.getZ(i);
          // Leafy relief: smooth 3D noise pushing the surface in and out a few centimetres.
          const n = Math.sin(px * 2.3 + py * 1.9 + rnd()) * Math.cos(pz * 2.7 - py * 1.3) + 0.5 * Math.sin(px * 5.2 + pz * 4.6 + py * 3.1);
          const k = 1 + 0.045 * n;
          pos.setXYZ(i, px * k, py + 0.03 * n, pz * k);
          const t = Math.max(0, Math.min(1, (py + h / 2) / h));
          c.copy(cLo).lerp(cHi, t * t * (3 - 2 * t)).multiplyScalar(1 + 0.09 * Math.sin(px * 7.1 + py * 4.3 + pz * 6.3));
          col[i * 3] = c.r;
          col[i * 3 + 1] = c.g;
          col[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.translate(sx * lx, h / 2 - 0.05, sz * lz);
        geo.computeVertexNormals();
        parts.push(geo);
      }
    }
  }
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (!merged) return;
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.name = 'club-hedges';
  mesh.receiveShadow = true;
  court.add(mesh);
}
