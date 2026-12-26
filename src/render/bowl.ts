// One parametric builder for every stadium (MD 3.2): it reads a VenueSpec (descriptions in venues/) and builds
// the bowl: terraces per side (rows, tiers, rise), fascia walls, glass or steel railings, molded seats or stone
// benches, ad boards, flags, the roof (cantilever wing or pitched canopy), and reports where the landmarks go.
// Plans: oval (Grande catino), rectangle with open corners (Club del giardino), horseshoe with the open end
// behind the cameras (Palazzetto notturno), club (Circolo dei Pini: low wall, no stands, a few courtside
// spectators) and the old octagon plan (kept in bowlPlan for tests).
import * as THREE from 'three';
import { innerOf, OVAL_SPLIT, loop, ovalPoint, type E } from './bowlPlan.ts';
import { band, box, quad, tread, type Pts } from './bowlSweep.ts';
import { cantileverRoof, gableCanopy, roofMaterial } from './bowlRoof.ts';
import { addBanners } from './ads.ts';
import { addFlags } from './flags.ts';
import { addTierRail } from './rails.ts';
import { seatGeometry } from './seat.ts';
import { boxUV, pbrMaterial, PBR_TILES, type PbrLibrary } from './pbr.ts';
import type { SideName, VenueSpec } from './venues/types.ts';

export type Slot = { x: number; y: number; z: number; face: number; piece: string; row: number; taken?: boolean };
export type BowlResult = {
  slots: Slot[];
  topY: number; // height of the last row on the far side
  wallTop: number; // top of the back wall on the far side (topY + the back wall above the last row)
  outer: { x: number; z: number }; // back wall line: far end (x) and long sides (z)
  outerOff: number; // back wall offset of the tall sides (m from the front wall line)
  towers: [number, number][]; // floodlight tower spots (x, z)
  screen: { x: number; y: number; z: number; yaw: number } | null; // big screen spot, bottom centre
};

const SIDES: SideName[] = ['near', 'far', 'left', 'right'];
const TREAD = 0.85; // step depth (m)
const SEAT_PITCH = 0.52;
const AISLE_EVERY = 13;
const WALL_UP = 1.05; // back wall above the last row (m)
const SEAT_BACK = 0.16; // steel seat beam sits this far behind the seat centre (m)
const BENCH_H = 0.42; // stone bench seat height above the step (m)

type Tier = { base: number; y: number; rows: number; rise: number; top: number };

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function planTiers(spec: VenueSpec, fascia: number, setback: number): Record<SideName, Tier[]> {
  const out = {} as Record<SideName, Tier[]>;
  for (const s of SIDES) {
    const side = spec[s];
    const list: Tier[] = [];
    if (side.rows <= 0) {
      out[s] = list; // open side: front wall only (horseshoe near end)
      continue;
    }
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

function addMesh(court: THREE.Group, pts: Pts, mat: THREE.Material, name: string, receive = true, tile = 0): THREE.Mesh | null {
  if (pts.length === 0) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  if (tile > 0) g.setAttribute('uv', new THREE.BufferAttribute(boxUV(pts, tile), 2)); // PBR photos (pbr.ts)
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.receiveShadow = receive;
  court.add(m);
  return m;
}

/** Build the stands of one venue and return every seat as a spectator slot. `lib` = PBR photos (flat colours when empty). */
export function buildBowl(court: THREE.Group, spec: VenueSpec, lib: PbrLibrary = {}): BowlResult {
  const st = spec.style;
  const plan = spec.plan;
  const inner = innerOf(plan); // front wall line of this venue (A6)
  // ---- Circolo dei Pini (plan 'club'): no stands. A low plastered wall with a pale stone cap round the court,
  // printed club boards on its face, and a few standing spectators at courtside behind the wall. ----
  if (plan === 'club') {
    const h = spec.wall.height;
    const TH = 0.3; // wall thickness (m)
    const wallPts: Pts = [];
    const capPts: Pts = [];
    for (const e of loop('club', 0)) {
      const cx = e.mx + e.nx * (TH / 2);
      const cz = e.mz + e.nz * (TH / 2);
      box(wallPts, e.len + TH, h, TH, cx, h / 2, cz, e.yaw);
      box(capPts, e.len + TH + 0.05, 0.07, TH + 0.1, cx, h + 0.035, cz, e.yaw);
    }
    addMesh(court, wallPts, pbrMaterial(lib, 'concrete', { color: spec.wall.material, roughness: 0.92, side: THREE.DoubleSide, gain: 1.5 }), 'club-wall', true, PBR_TILES.concrete);
    addMesh(court, capPts, pbrMaterial(lib, 'concrete', { color: 0xe9dcc4, roughness: 0.86, gain: 1.45 }), 'club-wall-cap', true, PBR_TILES.concrete);
    addBanners(court, spec, h);
    const slots: Slot[] = [];
    const line = (x0: number, z0: number, x1: number, z1: number, n: number): void => {
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = x0 + (x1 - x0) * t;
        const z = z0 + (z1 - z0) * t;
        slots.push({ x, y: 0.01, z, face: Math.atan2(-x, -z), piece: 'lower-s', row: 0 });
      }
    };
    const off = 0.85; // metres behind the outer face of the wall
    line(inner.x + TH + off, -6.6, inner.x + TH + off, 6.6, 9); // far end, behind the wall: the main view of the club
    line(-inner.x - TH - off, -4.8, -inner.x - TH - off, 4.8, 6); // near end, behind the main camera
    line(-8.6, inner.z + TH + off, 8.6, inner.z + TH + off, 7); // both long sides
    line(-8.6, -inner.z - TH - off, 8.6, -inner.z - TH - off, 7);
    return { slots, topY: 0, wallTop: h, outer: { x: inner.x, z: inner.z }, outerOff: 0, towers: [], screen: null };
  }
  const fascia = st.fascia ?? 1.6;
  const setback = st.setback ?? 1.8;
  const glassRail = st.glassRail ?? false;
  const bench = st.bench ?? false; // stone benches along the rows instead of plastic seats
  const seatBase = bench ? BENCH_H : 0;
  const rnd = seeded(1201 + spec.name.length * 53);
  const tiers = planTiers(spec, fascia, setback);
  const steps: Pts = [];
  const walls: Pts = [];
  const steel: Pts = []; // railings, handrails, seat beams, wall trim
  const glass: Pts = [];
  const benches: Pts = [];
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
  // Stand edges of a side. Rectangle plan: only the middle straight edge carries stands; the short arms at the
  // corners belong to the front wall and the ad ribbon, so the four corners stay open (hedges, club house).
  const part = (off: number, side: SideName): E[] => {
    if (plan === 'horseshoe' && side === 'near') return []; // open end: no stands
    return ring(off).filter((e) => e.side === side && (plan !== 'rectangle' || e.straight));
  };
  const capEdges = (off: number, side: SideName): E[] => ring(off).filter((e) => e.side === side);

  const totalWeight = st.seats.reduce((s, [, w]) => s + w, 0);
  const pickSeat = (): number => {
    let r = rnd() * totalWeight;
    for (const [c, w] of st.seats) {
      r -= w;
      if (r <= 0) return c;
    }
    return st.seats[0]![0];
  };

  // Aluminium cap on top of the front-wall ad boards, all round the court.
  for (const side of SIDES) {
    for (const e of capEdges(-0.02, side)) box(steel, e.len + 0.05, 0.055, 0.08, e.mx, spec.wall.height + 0.005, e.mz, e.yaw);
  }

  const maxTiers = Math.max(...SIDES.map((s) => spec[s].tiers));
  for (let t = 0; t < maxTiers; t++) {
    for (const side of SIDES) {
      const T = tiers[side][t];
      if (!T) continue;
      const { base, y, rows, rise } = T;
      // Railing of the tier front: glass balustrade or painted steel tubes.
      addTierRail(steel, glass, part(base + TREAD * 0.22, side), y, glassRail);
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
            if (!bench) seats.push({ x, y: top, z, face: e.face + (rnd() - 0.5) * 0.08 });
            const pick = rnd() < 0.92;
            if (pick) slots.push({ x, y: top + seatBase, z, face: e.face, piece, row: r });
            cursor += SEAT_PITCH;
            inSection++;
            if (inSection === AISLE_EVERY) {
              cursor += 0.72; // aisle gap
              inSection = 0;
            }
          }
        }
        if (bench) {
          // Stone bench along the row (one block per edge); the spectators sit on its top.
          for (const e of part(off + TREAD * 0.5, side)) box(benches, e.len + 0.03, BENCH_H, 0.42, e.mx, top + BENCH_H / 2, e.mz, e.yaw);
        } else {
          // Steel beam under the seat shells with pedestals down to the step.
          for (const e of part(off + TREAD * 0.62 + SEAT_BACK, side)) {
            box(steel, e.len + 0.03, 0.10, 0.06, e.mx, top + 0.355, e.mz, e.yaw);
            const ped = Math.max(1, Math.round(e.len / 2.4));
            for (let p = 0; p < ped; p++) {
              const u = (p + 0.5) / ped;
              box(steel, 0.08, 0.31, 0.08, e.ax + (e.bx - e.ax) * u, top + 0.155, e.az + (e.bz - e.az) * u, e.yaw);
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

  // Close the ends of taller rows where they meet the lower near side: oval at +-120 deg, octagon at the two
  // corners beside the near side (so a steep single ring can also be cut low behind the cameras).
  const nearTop = tiers.near[0]?.top ?? 0; // horseshoe: no near stands
  const splits: [SideName, (off: number) => [number, number]][] = [];
  if (plan === 'oval') {
    splits.push(['left', (off) => ovalPoint(off, OVAL_SPLIT)], ['right', (off) => ovalPoint(off, -OVAL_SPLIT)]);
  } else if (plan === 'octagon') {
    // Split vertex between the left (edge 2) / right (edge 6) straight and the near corner, taken from the loop.
    splits.push(['left', (off) => { const e = loop(plan, off)[2]!; return [e.bx, e.bz]; }]);
    splits.push(['right', (off) => { const e = loop(plan, off)[6]!; return [e.ax, e.az]; }]);
  }
  for (const [side, pt] of splits) {
    for (let t = 0; t < tiers[side].length; t++) {
      const T = tiers[side][t]!;
      for (let r = 0; r < T.rows; r++) {
        const top = T.y + r * T.rise;
        if (top <= nearTop + 0.01) continue; // the lower rows continue into the near ring
        const A = pt(T.base + r * TREAD);
        const B = pt(T.base + (r + 1) * TREAD);
        quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]]);
      }
      const next = tiers[side][t + 1];
      if (next) {
        const A = pt(T.base + T.rows * TREAD);
        const B = pt(next.base);
        quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], T.top, B[1]], [A[0], T.top, A[1]]);
      }
      const A = pt(T.base + T.rows * TREAD);
      const B = pt(T.base + T.rows * TREAD + 0.3);
      quad(walls, [A[0], T.top, A[1]], [B[0], T.top, B[1]], [B[0], T.top + WALL_UP, B[1]], [A[0], T.top + WALL_UP, A[1]]);
    }
  }
  if (plan === 'horseshoe') {
    // Open near end of the horseshoe: the two long stands stop against the near wall line and are closed by
    // mitered stepped walls on the 45-degree plane (from the front-wall corner outward).
    for (const side of ['left', 'right'] as SideName[]) {
      const sz = side === 'left' ? 1 : -1;
      const At = (off: number): [number, number] => [-(inner.x + off), sz * (inner.z + off)];
      for (let t = 0; t < tiers[side].length; t++) {
        const T = tiers[side][t]!;
        for (let r = 0; r < T.rows; r++) {
          const top = T.y + r * T.rise;
          const A = At(T.base + r * TREAD);
          const B = At(T.base + (r + 1) * TREAD);
          quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]]);
        }
        const next = tiers[side][t + 1];
        if (next) {
          const A = At(T.base + T.rows * TREAD);
          const B = At(next.base);
          quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], T.top, B[1]], [A[0], T.top, A[1]]);
        }
        const A = At(T.base + T.rows * TREAD);
        const B = At(T.base + T.rows * TREAD + 0.3);
        quad(walls, [A[0], T.top, A[1]], [B[0], T.top, B[1]], [B[0], T.top + WALL_UP, B[1]], [A[0], T.top + WALL_UP, A[1]]);
      }
    }
  }
  if (plan === 'rectangle') {
    // Open corners: close both ends of every stand with stepped walls from the ground up to the top row.
    for (const side of SIDES) {
      for (let t = 0; t < tiers[side].length; t++) {
        const T = tiers[side][t]!;
        for (const e of part(T.base, side)) {
          for (const end of [0, 1]) {
            const ex = e.ax + (e.bx - e.ax) * end;
            const ez = e.az + (e.bz - e.az) * end;
            const At = (off: number): [number, number] => [ex + e.nx * off, ez + e.nz * off];
            for (let r = 0; r < T.rows; r++) {
              const top = T.y + r * T.rise;
              const A = At(T.base + r * TREAD);
              const B = At(T.base + (r + 1) * TREAD);
              quad(walls, [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], top, B[1]], [A[0], top, A[1]]);
            }
            const A = At(T.base + T.rows * TREAD);
            const B = At(T.base + T.rows * TREAD + 0.3);
            quad(walls, [A[0], T.top, A[1]], [B[0], T.top, B[1]], [B[0], T.top + WALL_UP, B[1]], [A[0], T.top + WALL_UP, A[1]]);
          }
        }
      }
    }
  }

  addMesh(court, steps, pbrMaterial(lib, 'concrete', { color: st.concrete, roughness: 0.94, side: THREE.DoubleSide, gain: 1.45 }), 'bowl-steps', true, PBR_TILES.concrete);
  // Walls: painted concrete in the modern venues, exposed terracotta brick in the Arena antica (wallTexture).
  const wallKind = st.wallTexture ?? 'concrete';
  const wallCol = new THREE.Color(spec.wall.material);
  if (wallKind === 'brick') wallCol.lerp(new THREE.Color(0xffffff), 0.55); // the brick photo is already red
  addMesh(
    court,
    walls,
    pbrMaterial(lib, wallKind, { color: wallCol, roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide, gain: wallKind === 'brick' ? 1.25 : 1.7 }),
    'bowl-walls',
    true,
    PBR_TILES[wallKind],
  );
  addMesh(court, steel, new THREE.MeshStandardMaterial({ color: st.rail, roughness: 0.32, metalness: 0.72, side: THREE.DoubleSide }), 'bowl-rails', false);
  if (glass.length > 0) {
    const gm = addMesh(
      court,
      glass,
      new THREE.MeshStandardMaterial({ color: 0xd6e9f4, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }),
      'bowl-glass',
      false,
    );
    if (gm) gm.renderOrder = 2;
  }

  if (benches.length > 0) {
    addMesh(court, benches, pbrMaterial(lib, 'concrete', { color: st.benchColor ?? st.seats[0]![0], roughness: 0.9, gain: 1.35 }), 'bowl-benches', true, PBR_TILES.concrete);
  }

  // Seats: one instanced mesh of molded shells, colour picked by weight with a small brightness variation.
  // Benches take their place in the venues whose style asks for stone (no instanced seats there).
  if (seats.length > 0) {
    const im = new THREE.InstancedMesh(
      seatGeometry(),
      new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: THREE.DoubleSide }),
      seats.length,
    );
    const M = new THREE.Matrix4();
    const Q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    const P = new THREE.Vector3();
    const S = new THREE.Vector3(1, 1, 1);
    const C = new THREE.Color();
    seats.forEach((s, i) => {
      Q.setFromAxisAngle(Y, s.face);
      P.set(s.x, s.y, s.z);
      M.compose(P, Q, S);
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
  }

  const last = (s: SideName): Tier => tiers[s][tiers[s].length - 1]!;
  const outerFar = last('far').base + last('far').rows * TREAD;
  const outerZ = Math.max(last('left').base + last('left').rows * TREAD, last('right').base + last('right').rows * TREAD);
  const topY = last('far').top;
  const wallTop = topY + WALL_UP;
  const outerOff = Math.max(outerFar, outerZ);
  const outer = { x: inner.x + outerFar, z: inner.z + outerZ };

  // Roofs: cantilever wing over one long side of the oval; pitched canopy on poles over the rectangle sides.
  const roofPts: Pts = [];
  if (plan === 'oval') {
    for (const side of SIDES) {
      if (spec[side].roof !== 'cantilever') continue;
      const L = last(side);
      cantileverRoof(roofPts, L.base + L.rows * TREAD, L.top);
    }
  } else if (plan === 'rectangle') {
    for (const side of SIDES) {
      if (spec[side].roof !== 'canopy') continue;
      const e = part(0, side)[0];
      const L = last(side);
      if (e) gableCanopy(roofPts, e, L.base + L.rows * TREAD, L.top, L.y);
    }
  }
  addMesh(court, roofPts, roofMaterial(st.roof ?? 0x9aa7b4, lib), 'bowl-roof', false, PBR_TILES.metal);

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
  const screen = spec.landmarks.includes('screen') ? { x: outer.x + 0.75, y: wallTop, z: 0, yaw: -Math.PI / 2 } : null;
  return { slots, topY, wallTop, outer, outerOff, towers, screen };
}
