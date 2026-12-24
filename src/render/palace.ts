// Palazzetto notturno (indoor): the hall around the horseshoe bowl — dark outer walls, closed gabled roof
// with exposed steel trusses and purlins, glazed night-city wall behind the open end, warm glass suites
// between the two rings. Invented architecture, generated here: one merged mesh per material (~6 draw calls).
// The hanging cube screen, the LED ring and the tunnel live in palaceGear.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loop } from './bowlPlan.ts';
import { box, quad, tube, type Pts } from './bowlSweep.ts';
import type { VenueSpec } from './venues/types.ts';

export type PalaceInfo = { outerOff: number; wallTop: number; outer: { x: number; z: number } };

const X_NEAR = -48.6; // near gable wall, 3.6 m behind the Lontana camera (x = -45): every camera is inside
const Y_RIDGE = 18.4; // roof ridge over the court centre line
export const CUBE = { x: 1.0, y: 6.6, z: 0, h: 2.2 }; // hanging cube screen: half side 2.2 m, bottom at 4.4 m
export const RING = { x: 1.0, y: 6.05, z: 0, rx: 7.2, rz: 5.0, h: 0.7 }; // LED halo ring around the cube
export const TUN = { mouth: -19.6, back: -27.6, hw: 2.2, h: 2.3 }; // low players' tunnel behind the open end (keeps the court clear)
const TREAD = 0.85;
const WALL_UP = 1.05;

function paint(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

/** Vertex-coloured box, optionally turned around y and then x. */
export function bg(w: number, h: number, d: number, x: number, y: number, z: number, color: number, ry = 0, rx = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return paint(g, color);
}

/** Pentagonal gable wall (full height) at x, extruded flat across z. */
function gable(x: number, zh: number, yE: number, yR: number, color: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-zh, 0);
  s.lineTo(zh, 0);
  s.lineTo(zh, yE);
  s.lineTo(0, yR);
  s.lineTo(-zh, yE);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateY(Math.PI / 2);
  g.translate(x, 0, 0);
  return paint(g, color);
}

/** Triangular wall above the eave at x (near gable, over the glazed wall). */
function triGable(x: number, zh: number, yE: number, yR: number, color: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-zh, yE);
  s.lineTo(zh, yE);
  s.lineTo(0, yR);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateY(Math.PI / 2);
  g.translate(x, 0, 0);
  return paint(g, color);
}

/** Box tilted around x, appended to a flat triangle list (truss chords and diagonals in the yz plane). */
function sloped(out: Pts, w: number, h: number, len: number, x: number, y: number, z: number, rx: number): void {
  const c = Math.cos(rx);
  const s = Math.sin(rx);
  const P = (lx: number, ly: number, lz: number): [number, number, number] => [x + lx, y + ly * c - lz * s, z + ly * s + lz * c];
  const hw = w / 2;
  const hh = h / 2;
  const hl = len / 2;
  const a = P(-hw, -hh, -hl), b = P(hw, -hh, -hl), cc = P(hw, -hh, hl), d = P(-hw, -hh, hl);
  const e = P(-hw, hh, -hl), f = P(hw, hh, -hl), g = P(hw, hh, hl), hh2 = P(-hw, hh, hl);
  quad(out, a, b, cc, d);
  quad(out, e, f, g, hh2);
  quad(out, a, b, f, e);
  quad(out, b, cc, g, f);
  quad(out, cc, d, hh2, g);
  quad(out, d, a, e, hh2);
}

/** Warm lit interior of the glass suites: four bays with lamps, back windows, tables and seated silhouettes. */
function suiteTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 128;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#5a3c1e');
  grd.addColorStop(0.45, '#2c1d14');
  grd.addColorStop(1, '#140e0c');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  for (let b = 0; b < 4; b++) {
    const x0 = b * 256;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(x0, 0, 9, H);
    const lg = g.createRadialGradient(x0 + 128, 14, 2, x0 + 128, 20, 76);
    lg.addColorStop(0, 'rgba(255,238,186,0.95)');
    lg.addColorStop(0.4, 'rgba(255,190,90,0.5)');
    lg.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = lg;
    g.fillRect(x0 + 20, 0, 216, 120);
    g.fillStyle = 'rgba(255,214,150,0.3)';
    g.fillRect(x0 + 40, 32, 176, 52);
    g.fillStyle = '#5a3418';
    g.fillRect(x0 + 62, 100, 132, 16);
    g.fillStyle = '#ffd27a';
    g.fillRect(x0 + 92, 86, 7, 16);
    g.fillRect(x0 + 146, 86, 7, 16);
    g.fillStyle = '#0f0b0a';
    for (let p = 0; p < 3; p++) {
      const px = x0 + 68 + p * 60 + ((b * 37 + p * 19) % 12);
      g.beginPath();
      g.arc(px, 76, 11, 0, Math.PI * 2);
      g.fill();
      g.fillRect(px - 16, 86, 32, 42);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Hall shell, closed roof with exposed trusses, glazing, suites and the hanging gear of cube and ring. */
export function addPalace(court: THREE.Group, spec: VenueSpec, info: PalaceInfo): void {
  const X_FAR = info.outer.x + 0.7;
  const Z_HALF = info.outer.z + 0.7;
  const Y_EAVE = info.wallTop + 0.75;
  const Y_BOT = Y_EAVE + 0.55; // truss bottom chord
  const Lx = X_FAR - X_NEAR;
  const XM = (X_FAR + X_NEAR) / 2;
  const alpha = Math.atan((Y_RIDGE - Y_EAVE) / Z_HALF);
  const roofY = (z: number): number => Y_RIDGE - Math.abs(z) * Math.tan(alpha);
  const COL = { wall: 0x151c27, roof: 0x1f2732, trim: 0x0b1017 };

  const parts: THREE.BufferGeometry[] = [];
  parts.push(gable(X_FAR, Z_HALF, Y_EAVE, Y_RIDGE, COL.wall)); // far gable
  parts.push(triGable(X_NEAR, Z_HALF, Y_EAVE, Y_RIDGE, COL.wall)); // near gable above the glazing
  const GZ = 13.5;
  const GY0 = 1.2;
  const GY1 = 9.4;
  parts.push(bg(0.45, GY0, 2 * Z_HALF, X_NEAR, GY0 / 2, 0, COL.wall));
  parts.push(bg(0.45, Y_EAVE - GY1, 2 * Z_HALF, X_NEAR, (Y_EAVE + GY1) / 2, 0, COL.wall));
  for (const s of [-1, 1]) {
    parts.push(bg(0.45, Y_EAVE, Z_HALF - GZ, X_NEAR, Y_EAVE / 2, s * (GZ + Z_HALF) / 2, COL.wall)); // near piers
    parts.push(bg(Lx, Y_EAVE, 0.45, XM, Y_EAVE / 2, s * Z_HALF, COL.wall)); // side walls
    const slope = Math.hypot(Z_HALF, Y_RIDGE - Y_EAVE) + 0.4;
    parts.push(bg(Lx, 0.24, slope, XM, (Y_RIDGE + Y_EAVE) / 2 + 0.02, s * Z_HALF / 2, COL.roof, 0, s * alpha)); // roof slab
  }
  parts.push(bg(Lx, 0.3, 0.95, XM, Y_RIDGE + 0.12, 0, COL.trim)); // ridge cap
  for (let z = -GZ; z <= GZ + 0.01; z += 3) parts.push(bg(0.28, GY1 - GY0, 0.22, X_NEAR + 0.12, (GY0 + GY1) / 2, z, COL.trim));
  for (const y of [3.9, 6.6]) parts.push(bg(0.28, 0.2, 2 * GZ, X_NEAR + 0.12, y, 0, COL.trim));

  // ---- Exposed steel trusses, purlins and the hangers of cube and ring ----
  const truss: Pts = [];
  const stations: number[] = [];
  // No truss between the Lontana camera (x = -45) and the court: the roof over the near concourse stays clear.
  for (let x = -16; x <= X_FAR - 2.5; x += 6) stations.push(x);
  stations.unshift(-47); // one truss in front of the night-city glass wall, behind the camera
  for (const x of stations) {
    box(truss, 0.34, 0.44, 2 * (Z_HALF - 0.7), x, Y_BOT, 0); // bottom chord
    for (const s of [-1, 1]) {
      const zA = s * (Z_HALF - 0.5);
      const yA = roofY(zA) - 0.42;
      const yB = roofY(0) - 0.42;
      sloped(truss, 0.3, 0.36, Math.hypot(zA, yB - yA), x, (yA + yB) / 2, zA / 2, Math.atan2(-(yB - yA), -zA));
      const fr = [0.1, 0.3, 0.52, 0.74, 0.92];
      for (const f of fr) {
        const z = s * Z_HALF * f;
        const yT = roofY(z) - 0.55;
        if (yT - Y_BOT > 0.35) box(truss, 0.2, yT - Y_BOT, 0.2, x, (Y_BOT + yT) / 2, z);
      }
      for (let k = 0; k < fr.length - 1; k++) {
        const flip = k % 2 === 1;
        const fLo = flip ? fr[k + 1]! : fr[k]!;
        const fHi = flip ? fr[k]! : fr[k + 1]!;
        const z1 = s * Z_HALF * fLo;
        const z2 = s * Z_HALF * fHi;
        const y1 = Y_BOT + 0.1;
        const y2 = roofY(z2) - 0.55;
        if (y2 - y1 > 0.4) {
          sloped(truss, 0.16, 0.2, Math.hypot(z2 - z1, y2 - y1), x, (y1 + y2) / 2, (z1 + z2) / 2, Math.atan2(-(y2 - y1), z2 - z1));
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const f of [0.2, 0.4, 0.6, 0.8]) {
      const z = s * Z_HALF * f;
      box(truss, Lx, 0.2, 0.16, XM, roofY(z) - 0.5, z); // purlins along the roof
    }
  }
  box(truss, Lx, 0.22, 0.18, XM, roofY(0) - 0.52, 0);

  const { x: cx, y: cy, z: cz, h: ch } = CUBE;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) box(truss, 0.16, 2 * ch, 0.16, cx + sx * ch, cy, cz + sz * ch);
  }
  for (const sy of [-1, 1]) {
    for (const s of [-1, 1]) {
      box(truss, 2 * ch + 0.16, 0.16, 0.16, cx, cy + sy * ch, cz + s * ch);
      box(truss, 0.16, 0.16, 2 * ch + 0.16, cx + s * ch, cy + sy * ch, cz);
    }
  }
  box(truss, 2.4, 0.34, 2.4, cx, cy + ch + 0.25, cz); // collar above the cube
  const station = (x: number): number => stations.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), stations[0]!);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = cx + sx * (ch - 0.3);
      const z0 = cz + sz * (ch - 0.3);
      tube(truss, [x0, cy + ch + 0.05, z0], [station(x0), Y_BOT + 0.1, z0], 0.035, 6);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const x0 = RING.x + Math.cos(a) * RING.rx * 0.96;
    const z0 = RING.z + Math.sin(a) * RING.rz * 0.96;
    tube(truss, [x0, RING.y + RING.h / 2, z0], [station(x0), Y_BOT + 0.1, z0], 0.03, 6);
  }

  // ---- Glazing: near curtain wall and the glass suites between the two rings ----
  const glass: Pts = [];
  quad(glass, [X_NEAR + 0.05, GY0, -GZ], [X_NEAR + 0.05, GY0, GZ], [X_NEAR + 0.05, GY1, GZ], [X_NEAR + 0.05, GY1, -GZ]);
  const suitePos: number[] = [];
  const suiteUv: number[] = [];
  if (spec.style.skyboxes) {
    const rows = spec.far.rows;
    const rise = spec.far.rise;
    const lowTop = spec.wall.height + (rows - 1) * rise;
    const upY = lowTop + (spec.style.fascia ?? 1.6);
    const yB = lowTop + WALL_UP - 0.02;
    const yT = upY + 0.95;
    const offG = rows * TREAD + 0.35;
    const offB = rows * TREAD + (spec.style.setback ?? 1.8) * 0.5 - 0.04;
    for (const side of ['far', 'left', 'right'] as const) {
      for (const e of loop('horseshoe', offG).filter((q) => q.side === side)) {
        quad(glass, [e.ax, yB, e.az], [e.bx, yB, e.bz], [e.bx, yT, e.bz], [e.ax, yT, e.az]);
        parts.push(bg(e.len + 0.06, 0.13, 0.14, e.mx, yT + 0.07, e.mz, COL.trim, e.yaw));
        parts.push(bg(e.len + 0.06, 0.09, 0.12, e.mx, yB - 0.03, e.mz, COL.trim, e.yaw));
        const n = Math.max(1, Math.round(e.len / 2.3));
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          parts.push(bg(0.09, yT - yB, 0.12, e.ax + (e.bx - e.ax) * t, (yB + yT) / 2, e.az + (e.bz - e.az) * t, COL.trim, e.yaw));
        }
      }
      for (const e of loop('horseshoe', offB).filter((q) => q.side === side)) {
        const y0 = yB + 0.05;
        const y1 = yT - 0.07;
        const u0 = e.at / 13;
        const u1 = (e.at + e.len) / 13;
        suitePos.push(e.ax, y0, e.az, e.bx, y0, e.bz, e.bx, y1, e.bz, e.ax, y0, e.az, e.bx, y1, e.bz, e.ax, y1, e.az);
        suiteUv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
      }
    }
  }

  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (merged) {
    const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.06, side: THREE.DoubleSide }));
    m.name = 'palace-shell';
    court.add(m);
  }
  if (truss.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(truss, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x9aa7ba, roughness: 0.5, metalness: 0.32, side: THREE.DoubleSide }));
    m.name = 'palace-trusses';
    court.add(m);
  }
  if (glass.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x9fb6d0, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    m.name = 'palace-glass';
    m.renderOrder = 2;
    court.add(m);
  }
  if (suitePos.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(suitePos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(suiteUv, 2));
    g.computeVertexNormals();
    const tex = suiteTexture();
    tex.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    m.name = 'palace-skyboxes';
    court.add(m);
  }
}
