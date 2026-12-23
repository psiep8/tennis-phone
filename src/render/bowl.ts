// One parametric builder for every stadium (MD 3.2): it reads a VenueSpec (descriptions in venues/) and builds
// the bowl: terraces per side (rows, tiers, rise), fascia walls, railings, seats, ad boards, flags, the
// cantilever roof, and reports where the landmark pieces go. Same builder for all four venues.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INNER, OVAL_SPLIT, loop, ovalPoint, type E } from './bowlPlan.ts';
import { band, box, quad, tread, type Pts } from './bowlSweep.ts';
import { cantileverRoof, roofMaterial } from './bowlRoof.ts';
import type { SideName, VenueSpec } from './venues/types.ts';

export type Slot = { x: number; y: number; z: number; face: number; piece: string; taken?: boolean };
export type BowlResult = {
  slots: Slot[];
  topY: number; // height of the last row on the far side
  outer: { x: number; z: number }; // back wall line: far end (x) and long sides (z)
  towers: [number, number][]; // floodlight tower spots (x, z)
  screen: { x: number; y: number; z: number; yaw: number } | null; // big screen spot, bottom centre
};

const SIDES: SideName[] = ['near', 'far', 'left', 'right'];
const TREAD = 0.85; // step depth (m)
const SEAT_PITCH = 0.52;
const AISLE_EVERY = 13;
const WALL_UP = 1.05; // back wall above the last row (m)

type Tier = { base: number; y: number; rows: number; rise: number; top: number };

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hex(c: number): string {
  return `#${c.toString(16).padStart(6, '0')}`;
}

function planTiers(spec: VenueSpec, fascia: number, setback: number): Record<SideName, Tier[]> {
  const out = {} as Record<SideName, Tier[]>;
  for (const s of SIDES) {
    const side = spec[s];
    const list: Tier[] = [];
    let base = 0;
    let y = spec.wall.height;
    for (let t = 0; t < side.tiers; t++) {
      const rows = t === 0 ? side.rows : side.upperRows ?? side.rows;
      const top = y + (rows - 1) * side.rise;
      list.push({ base, y, rows, rise: side.rise, top });
      base += rows * TREAD + setback;
      y = top + fascia;
    }
    out[s] = list;
  }
  return out;
}

function addMesh(court: THREE.Group, pts: Pts, mat: THREE.Material, name: string, receive = true): THREE.Mesh | null {
  if (pts.length === 0) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.receiveShadow = receive;
  court.add(m);
  return m;
}

/** Front-wall ad boards: one strip round the front wall, generic words repeated along it. */
function addBanners(court: THREE.Group, spec: VenueSpec, wallH: number): void {
  const n = spec.style.banners.length;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  spec.style.banners.forEach(([text, bg], i) => {
    const w = 1024 / n;
    const light = bg === '#f1e5d2' || bg === '#f2f1e8';
    g.fillStyle = bg;
    g.fillRect(i * w, 0, w, 128);
    g.fillStyle = light ? '#24352b' : '#f4f1e6';
    g.font = 'bold 56px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, i * w + w / 2, 68, w - 24);
    g.fillRect(i * w + w - 4, 0, 4, 128); // panel divider
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  const es = loop(spec.plan, -0.03);
  const total = es.reduce((s, e) => s + e.len, 0);
  const blocks = Math.max(1, Math.round(total / (2.5 * n)));
  const pos: number[] = [];
  const uv: number[] = [];
  const y0 = 0.03;
  const y1 = wallH - 0.03;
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
  const strip = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0 }));
  strip.name = 'bowl-banners';
  strip.receiveShadow = true;
  court.add(strip);
}

/** Small waving flags (two-colour bands, not real flags) on poles along the top of the bowl; one mesh, one atlas. */
function addFlags(court: THREE.Group, spec: VenueSpec, backOff: number, yBase: number, rnd: () => number): void {
  const colors = spec.style.flags;
  if (colors.length === 0) return;
  const n = colors.length;
  const cv = document.createElement('canvas');
  cv.width = 64 * n;
  cv.height = 40;
  const g = cv.getContext('2d')!;
  for (let i = 0; i < n; i++) {
    g.fillStyle = hex(colors[i]!);
    g.fillRect(i * 64, 0, 64, 40);
    g.fillStyle = hex(colors[(i + 1) % n]!);
    g.fillRect(i * 64, 13, 64, 14);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const es = loop(spec.plan, backOff + 0.15);
  const spots: { x: number; z: number; tx: number; tz: number }[] = [];
  const push = (e: E, t: number) => {
    const tx = (e.bx - e.ax) / e.len;
    const tz = (e.bz - e.az) / e.len;
    spots.push({ x: e.ax + (e.bx - e.ax) * t, z: e.az + (e.bz - e.az) * t, tx, tz });
  };
  if (spec.plan === 'oval') {
    // One pole every ~7.5 m on the tall arc only: none between the cameras and the court.
    let next = 4.5;
    for (const e of es) {
      if (e.side === 'near') {
        next = Math.max(next, e.at + e.len + 4.5);
        continue;
      }
      while (next < e.at + e.len) {
        push(e, (next - e.at) / e.len);
        next += 7.5;
      }
    }
  } else {
    for (const idx of [0, 2, 6]) {
      const e = es[idx]!;
      const count = Math.max(3, Math.round(e.len / 7));
      for (let i = 0; i < count; i++) push(e, (i + 0.5) / count);
    }
  }
  const poles: Pts = [];
  const fw = 1.7;
  const fh = 1.05;
  const geos: THREE.BufferGeometry[] = [];
  spots.forEach((s, k) => {
    box(poles, 0.07, 4.0, 0.07, s.x, yBase + 2.0, s.z);
    const geo = new THREE.PlaneGeometry(fw, fh, 8, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const phase = rnd() * 6;
    const cell = k % n;
    for (let j = 0; j < pos.count; j++) {
      const u = (pos.getX(j) + fw / 2) / fw; // 0 at the pole, 1 at the loose edge
      pos.setZ(j, Math.sin(u * 5 + phase) * 0.13 * u);
      pos.setY(j, pos.getY(j) - u * 0.08);
      uv.setX(j, (cell + uv.getX(j)) / n);
    }
    geo.computeVertexNormals();
    geo.rotateY(Math.atan2(-s.tz, s.tx));
    geo.translate(s.x + s.tx * (fw / 2), yBase + 3.15, s.z + s.tz * (fw / 2));
    geos.push(geo);
  });
  const merged = mergeGeometries(geos);
  if (merged) {
    const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 }));
    m.name = 'bowl-flags';
    court.add(m);
    for (const geo of geos) geo.dispose();
  }
  addMesh(court, poles, new THREE.MeshStandardMaterial({ color: 0xb9c2c9, roughness: 0.5, metalness: 0.4 }), 'bowl-flagpoles', false);
}

/** Build the stands of one venue and return every seat as a spectator slot. */
export function buildBowl(court: THREE.Group, spec: VenueSpec): BowlResult {
  const st = spec.style;
  const plan = spec.plan;
  const fascia = st.fascia ?? 1.6;
  const setback = st.setback ?? 1.8;
  const rnd = seeded(1201 + spec.name.length * 53);
  const tiers = planTiers(spec, fascia, setback);
  const steps: Pts = [];
  const walls: Pts = [];
  const rails: Pts = [];
  const slots: Slot[] = [];
  const seats: { x: number; y: number; z: number; face: number }[] = [];

  const cache = new Map<string, E[]>();
  const ring = (off: number): E[] => {
    const k = off.toFixed(3);
    let l = cache.get(k);
    if (!l) {
      l = loop(plan, off);
      cache.set(k, l);
    }
    return l;
  };
  const part = (off: number, side: SideName): E[] => ring(off).filter((e) => e.side === side);

  const totalWeight = st.seats.reduce((s, [, w]) => s + w, 0);
  const pickSeat = (): number => {
    let r = rnd() * totalWeight;
    for (const [c, w] of st.seats) {
      r -= w;
      if (r <= 0) return c;
    }
    return st.seats[0]![0];
  };

  const maxTiers = Math.max(...SIDES.map((s) => spec[s].tiers));
  for (let t = 0; t < maxTiers; t++) {
    for (const side of SIDES) {
      const T = tiers[side][t];
      if (!T) continue;
      const { base, y, rows, rise } = T;
      // Front rail of the tier, with posts down to the first step.
      const railY = y + 0.94;
      for (const e of part(base + TREAD * 0.22, side)) {
        box(rails, e.len + 0.04, 0.06, 0.06, e.mx, railY, e.mz, e.yaw);
        const posts = Math.max(2, Math.round(e.len / 3.2));
        for (let p = 0; p <= posts; p++) {
          const u = p / posts;
          const h = railY - y;
          box(rails, 0.05, h, 0.05, e.ax + (e.bx - e.ax) * u, y + h / 2, e.az + (e.bz - e.az) * u);
        }
      }
      for (let r = 0; r < rows; r++) {
        const off = base + r * TREAD;
        const top = y + r * rise;
        const low = r === 0 ? (t === 0 ? 0 : y - fascia) : y + (r - 1) * rise;
        const es = part(off, side);
        band(steps, es, low, top); // riser
        tread(steps, es, part(off + TREAD, side), top); // tread
        // Seats and spectator slots along the row.
        for (const e of part(off + TREAD * 0.62, side)) {
          // Piece tag: s = straight, c = corner, b = behind the cameras (seen only in replays).
          const tag = (e.straight ? 's' : 'c') + (e.side === 'near' && e.straight ? 'b' : '');
          const piece = (t === 0 ? 'lower' : 'upper') + tag;
          let cursor = 0.5;
          let inSection = 0;
          while (cursor < e.len - 0.45) {
            const u = cursor / e.len;
            const x = e.ax + (e.bx - e.ax) * u;
            const z = e.az + (e.bz - e.az) * u;
            seats.push({ x, y: top, z, face: e.face + (rnd() - 0.5) * 0.08 });
            if (rnd() < 0.92) slots.push({ x, y: top, z, face: e.face, piece });
            cursor += SEAT_PITCH;
            inSection++;
            if (inSection === AISLE_EVERY) {
              cursor += 0.72; // aisle gap
              inSection = 0;
            }
          }
        }
      }
      // Back wall of the tier, and the fascia wall up to the next tier on the same side.
      const backOff = base + rows * TREAD;
      band(walls, part(backOff + 0.15, side), 0, T.top + WALL_UP);
      const next = tiers[side][t + 1];
      if (next) band(walls, part(backOff + setback * 0.5, side), 0, next.y);
    }
  }

  // Oval only: close the ends of the tall rings where they drop to the low ring behind the cameras.
  if (plan === 'oval') {
    const lowTop = tiers.near[0]!.top;
    for (const th of [OVAL_SPLIT, -OVAL_SPLIT]) {
      const side: SideName = th > 0 ? 'left' : 'right';
      for (let t = 0; t < tiers[side].length; t++) {
        const T = tiers[side][t]!;
        for (let r = 0; r < T.rows; r++) {
          const top = T.y + r * T.rise;
          if (top <= lowTop + 0.01) continue; // the lower rows continue into the near ring
          const A = ovalPoint(T.base + r * TREAD, th);
          const B = ovalPoint(T.base + (r + 1) * TREAD, th);
          quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]]);
        }
        const next = tiers[side][t + 1];
        if (next) {
          const A = ovalPoint(T.base + T.rows * TREAD, th);
          const B = ovalPoint(next.base, th);
          quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], T.top, B[1]], [A[0], T.top, A[1]]);
        }
        const A = ovalPoint(T.base + T.rows * TREAD, th);
        const B = ovalPoint(T.base + T.rows * TREAD + 0.3, th);
        quad(walls, [A[0], T.top, A[1]], [B[0], T.top, B[1]], [B[0], T.top + WALL_UP, B[1]], [A[0], T.top + WALL_UP, A[1]]);
      }
    }
  }

  addMesh(court, steps, new THREE.MeshStandardMaterial({ color: st.concrete, roughness: 0.94, metalness: 0, side: THREE.DoubleSide }), 'bowl-steps');
  addMesh(court, walls, new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.wall.material), roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide }), 'bowl-walls');
  addMesh(court, rails, new THREE.MeshStandardMaterial({ color: st.rail, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }), 'bowl-rails', false);

  // Seats: one instanced mesh, colour picked by weight with a small brightness variation.
  const seatGeo = mergeGeometries([
    new THREE.BoxGeometry(0.42, 0.05, 0.38).translate(0, 0.43, 0.03),
    new THREE.BoxGeometry(0.42, 0.36, 0.05).translate(0, 0.62, -0.17),
    new THREE.BoxGeometry(0.07, 0.43, 0.07).translate(0, 0.215, -0.14),
  ])!;
  const im = new THREE.InstancedMesh(seatGeo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }), Math.max(1, seats.length));
  im.count = seats.length;
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const C = new THREE.Color();
  seats.forEach((s, i) => {
    Q.setFromAxisAngle(Y, s.face);
    M.compose(new THREE.Vector3(s.x, s.y, s.z), Q, new THREE.Vector3(1, 1, 1));
    im.setMatrixAt(i, M);
    im.setColorAt(i, C.setHex(pickSeat()).multiplyScalar(0.88 + rnd() * 0.2));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = true;
  im.name = 'bowl-seats';
  im.computeBoundingSphere();
  court.add(im);

  const last = (s: SideName): Tier => tiers[s][tiers[s].length - 1]!;
  const outerFar = last('far').base + last('far').rows * TREAD;
  const outerZ = Math.max(last('left').base + last('left').rows * TREAD, last('right').base + last('right').rows * TREAD);
  const topY = last('far').top;
  const outer = { x: INNER.x + outerFar, z: INNER.z + outerZ };

  // Cantilever roof over one long side of the oval.
  const roofPts: Pts = [];
  if (plan === 'oval') {
    for (const side of SIDES) {
      if (spec[side].roof !== 'cantilever') continue;
      const L = last(side);
      cantileverRoof(roofPts, L.base + L.rows * TREAD, L.top);
    }
  }
  addMesh(court, roofPts, roofMaterial(st.roof ?? 0x9aa7b4), 'bowl-roof', false);

  addBanners(court, spec, spec.wall.height);
  addFlags(court, spec, Math.max(outerFar, outerZ), topY + WALL_UP, rnd);

  // Landmark spots for stands.ts.
  const towers: [number, number][] = [];
  if (spec.landmarks.includes('floodlights')) {
    if (plan === 'oval') {
      const off = Math.max(outerFar, outerZ) + 2.6;
      for (const th of [0.8, -0.8, Math.PI - 0.8, -(Math.PI - 0.8)]) towers.push(ovalPoint(off, th));
    } else {
      towers.push([-33, -23], [-33, 23], [33, -23], [33, 23]);
    }
  }
  const screen = spec.landmarks.includes('screen') ? { x: outer.x + 0.75, y: topY + WALL_UP, z: 0, yaw: -Math.PI / 2 } : null;
  return { slots, topY, outer, towers, screen };
}
