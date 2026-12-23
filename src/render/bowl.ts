// Parametric stadium bowl around the court: one octagonal ring of concrete terraces with plastic seats,
// crowd slots, front-wall ad boards, railings, back walls and flags. Same builder for all four venues;
// row counts and palette change per surface. Slots feed the audience (real scans + card crowd).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { SurfaceName } from '../sim/ball.ts';

export type Slot = { x: number; y: number; z: number; face: number; piece: string; taken?: boolean };

type Upper = { rows: number; setback: number; fascia: number };
type Spec = {
  rows: number;
  rise: number;
  tread: number;
  wallH: number;
  concrete: number;
  wall: number;
  rail: number;
  seats: [number, number][]; // colour, weight
  banners: [string, string][];
  flags: number[];
  upper?: Upper;
};

// Inner opening of the bowl (front wall line): just behind the court surround (18.3 x 9.1 m).
const HX = 19.0;
const HZ = 10.1;
const CHAMFER = 5.4;
const SEAT_PITCH = 0.52;
const AISLE_EVERY = 13;

const SPECS: Record<SurfaceName, Spec> = {
  clay: {
    rows: 11, rise: 0.42, tread: 0.82, wallH: 0.9,
    concrete: 0xd6c0b0, wall: 0x9a4a31, rail: 0x2e4a3a,
    seats: [[0xf3e9d2, 0.6], [0xc4593e, 0.25], [0x8f2f24, 0.15]],
    banners: [['TERRA ROSSA', '#9a4a31'], ['FAIR PLAY', '#f1e5d2'], ['SUNSET CUP', '#2e4a3a'], ['TENNIS', '#b5663f']],
    flags: [0xf1e5d2, 0xc4593e, 0x2e4a3a, 0xe0b23c],
  },
  grass: {
    rows: 9, rise: 0.42, tread: 0.84, wallH: 0.85,
    concrete: 0xe1e5da, wall: 0x1f4a32, rail: 0xf2f1e8,
    seats: [[0x1f5a38, 0.72], [0xf0ead2, 0.28]],
    banners: [['THE LAWN', '#1f4a32'], ['FAIR PLAY', '#f2f1e8'], ['ERBA', '#2c6a48'], ['TENNIS', '#b58a24']],
    flags: [0xf2f1e8, 0x1f5a38, 0x2c6a48, 0xe0b23c],
  },
  hard: {
    rows: 12, rise: 0.42, tread: 0.82, wallH: 0.9,
    concrete: 0xb6c0ca, wall: 0x1f417e, rail: 0xe9eef3,
    seats: [[0x2f6fc4, 0.5], [0x38a3cf, 0.16], [0xf2c130, 0.14], [0xdfe5ec, 0.2]],
    banners: [['TENNIS PHONE', '#1f417e'], ['FAIR PLAY', '#2a7f9e'], ['CENTRE COURT', '#d99a1e'], ['MATCH', '#24506b']],
    flags: [0x2f6fc4, 0xf2c130, 0xdfe5ec, 0x1f417e],
  },
  indoor: {
    rows: 10, rise: 0.42, tread: 0.82, wallH: 0.9,
    upper: { rows: 7, setback: 2.0, fascia: 1.5 },
    concrete: 0x39414b, wall: 0x16273f, rail: 0x9fb0c2,
    seats: [[0x27457e, 0.62], [0x3f7fc4, 0.22], [0xe0b23c, 0.16]],
    banners: [['INDOOR OPEN', '#16273f'], ['FAIR PLAY', '#2d4d7a'], ['NIGHT SESSION', '#b5892a'], ['TENNIS PHONE', '#16273f']],
    flags: [],
  },
};

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Edge = {
  ax: number; az: number; bx: number; bz: number; // start and end of the edge
  nx: number; nz: number; // outward normal
  len: number;
  mx: number; mz: number; // midpoint
  face: number; // yaw so a seat (local +z) faces the court
  boxYaw: number; // yaw so a box's local x runs along the edge
  straight: boolean;
};

/** The 8 edges (4 straights + 4 chamfered corners) of the octagon at `offset` metres from the inner opening. */
function octagon(offset: number): Edge[] {
  const hx = HX + offset;
  const hz = HZ + offset;
  const c = CHAMFER + (2 - Math.SQRT2) * offset;
  const s = Math.SQRT1_2;
  const raw: [number, number, number, number, number, number, boolean][] = [
    [hx, -(hz - c), hx, hz - c, 1, 0, true],
    [hx, hz - c, hx - c, hz, s, s, false],
    [hx - c, hz, -(hx - c), hz, 0, 1, true],
    [-(hx - c), hz, -hx, hz - c, -s, s, false],
    [-hx, hz - c, -hx, -(hz - c), -1, 0, true],
    [-hx, -(hz - c), -(hx - c), -hz, -s, -s, false],
    [-(hx - c), -hz, hx - c, -hz, 0, -1, true],
    [hx - c, -hz, hx, -(hz - c), s, -s, false],
  ];
  return raw.map(([ax, az, bx, bz, nx, nz, straight]) => {
    const len = Math.hypot(bx - ax, bz - az);
    return {
      ax, az, bx, bz, nx, nz, len,
      mx: (ax + bx) / 2, mz: (az + bz) / 2,
      face: Math.atan2(-nx, -nz),
      boxYaw: Math.atan2(-(bz - az) / len, (bx - ax) / len),
      straight,
    };
  });
}

function addBox(list: THREE.BufferGeometry[], w: number, h: number, d: number, x: number, y: number, z: number, yaw = 0): void {
  const g = new THREE.BoxGeometry(w, h, d);
  if (yaw !== 0) g.rotateY(yaw);
  g.translate(x, y, z);
  list.push(g);
}

/** One octagonal strip (box per edge) at offset `off` of the bowl. */
function addRing(list: THREE.BufferGeometry[], off: number, h: number, d: number, y: number, pad: number): void {
  for (const e of octagon(off)) {
    addBox(list, e.len + pad, h, d, e.mx, y, e.mz, e.boxYaw);
  }
}

/** Solid terraces for one tier: one box per row and edge (their inner faces are the risers). Returns the top y. */
function addTerraces(steps: THREE.BufferGeometry[], base: number, yBase: number, rows: number, rise: number, tread: number): number {
  let top = yBase;
  for (let r = 0; r < rows; r++) {
    top = yBase + r * rise;
    const off = base + r * tread + tread / 2;
    for (const e of octagon(off)) {
      addBox(steps, e.len + (e.straight ? 0.4 : tread * 0.9), top, tread + 0.02, e.mx, top / 2, e.mz, e.boxYaw);
    }
  }
  return top;
}

/** Front-wall ad boards: generic words, repeated along every edge of the front wall. */
function addBanners(court: THREE.Group, spec: Spec, wallH: number): void {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const n = spec.banners.length;
  spec.banners.forEach(([text, bg], i) => {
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
  const panel = 2.5; // metres per panel on the wall
  for (const e of octagon(-0.03)) {
    const t = tex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, Math.round(e.len / (panel * n))) * n, 1);
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(e.len, wallH - 0.06), mat);
    plane.position.set(e.mx, (wallH - 0.06) / 2 + 0.03, e.mz);
    plane.rotation.y = e.face;
    plane.receiveShadow = true;
    court.add(plane);
  }
}

/** Small waving flags (two-colour bands, not real flags) on poles along the top of the bowl. */
function addFlags(court: THREE.Group, spec: Spec, backOff: number, yBase: number, rnd: () => number): void {
  if (spec.flags.length === 0) return;
  const poles: THREE.BufferGeometry[] = [];
  let k = 0;
  const edges = octagon(backOff + 0.15);
  // Edges +x, +z and -z: the -x edge sits between the far camera (Lontana) and the court, so no flags there.
  for (const idx of [0, 2, 6]) {
    const e = edges[idx]!;
    const count = Math.max(3, Math.round(e.len / 7));
    const tx = (e.bx - e.ax) / e.len;
    const tz = (e.bz - e.az) / e.len;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const px = e.ax + (e.bx - e.ax) * t;
      const pz = e.az + (e.bz - e.az) * t;
      addBox(poles, 0.07, 4.0, 0.07, px, yBase + 2.0, pz);
      const c1 = spec.flags[k % spec.flags.length]!;
      const c2 = spec.flags[(k + 1) % spec.flags.length]!;
      k++;
      const fw = 1.7;
      const fh = 1.05;
      const geo = new THREE.PlaneGeometry(fw, fh, 8, 2);
      const pos = geo.attributes.position!;
      const phase = rnd() * 6;
      for (let j = 0; j < pos.count; j++) {
        const u = (pos.getX(j) + fw / 2) / fw; // 0 at the pole, 1 at the loose edge
        pos.setZ(j, Math.sin(u * 5 + phase) * 0.13 * u);
        pos.setY(j, pos.getY(j) - u * 0.08);
      }
      geo.computeVertexNormals();
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 40;
      const g = cv.getContext('2d')!;
      g.fillStyle = `#${c1.toString(16).padStart(6, '0')}`;
      g.fillRect(0, 0, 64, 40);
      g.fillStyle = `#${c2.toString(16).padStart(6, '0')}`;
      g.fillRect(0, 13, 64, 14);
      const ft = new THREE.CanvasTexture(cv);
      ft.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.85 }));
      // Hoist edge on the pole (plane centre half a flag along the wall direction).
      flag.position.set(px + tx * (fw / 2), yBase + 3.15, pz + tz * (fw / 2));
      flag.rotation.y = Math.atan2(-tz, tx);
      court.add(flag);
    }
  }
  const merged = mergeGeometries(poles);
  if (merged) {
    court.add(new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: 0xb9c2c9, roughness: 0.5, metalness: 0.4 })));
    for (const p of poles) p.dispose();
  }
}

export type BowlResult = { slots: Slot[]; topY: number; outer: { x: number; z: number } }; // outer: back wall line

/** Build the stands of one venue and return every seat as a spectator slot. */
export function buildBowl(court: THREE.Group, surface: SurfaceName): BowlResult {
  const spec = SPECS[surface];
  const { rows, rise, tread, wallH } = spec;
  const rnd = seeded(1201 + surface.length * 53);
  const steps: THREE.BufferGeometry[] = [];
  const walls: THREE.BufferGeometry[] = [];
  const rails: THREE.BufferGeometry[] = [];
  const slots: Slot[] = [];

  const seatGeo = mergeGeometries([
    new THREE.BoxGeometry(0.42, 0.05, 0.38).translate(0, 0.43, 0.03),
    new THREE.BoxGeometry(0.42, 0.36, 0.05).translate(0, 0.62, -0.17),
    new THREE.BoxGeometry(0.07, 0.43, 0.07).translate(0, 0.215, -0.14),
  ])!;
  const seats: { x: number; y: number; z: number; face: number }[] = [];

  const totalWeight = spec.seats.reduce((s, [, w]) => s + w, 0);
  const pickSeat = (): number => {
    let r = rnd() * totalWeight;
    for (const [c, w] of spec.seats) {
      r -= w;
      if (r <= 0) return c;
    }
    return spec.seats[0]![0];
  };

  /** One tier: terraces, back wall, railings, seats and slots. Returns the top step height. */
  const tier = (base: number, yBase: number, n: number, frontRail: boolean, piece: string): number => {
    const top = addTerraces(steps, base, yBase, n, rise, tread);
    const lastTop = yBase + (n - 1) * rise;
    const backOff = base + n * tread;
    addRing(walls, backOff + 0.15, lastTop + 1.05, 0.3, (lastTop + 1.05) / 2, 0.34);
    if (frontRail) {
      // Front rail on the first row, with posts down to the step.
      const railY = yBase + 0.94;
      const line = octagon(base + tread * 0.22);
      for (const e of line) {
        addBox(rails, e.len + 0.2, 0.06, 0.06, e.mx, railY, e.mz, e.boxYaw);
        const posts = Math.max(2, Math.round(e.len / 3.2));
        for (let p = 0; p <= posts; p++) {
          const t = p / posts;
          addBox(rails, 0.05, railY - yBase, 0.05, e.ax + (e.bx - e.ax) * t, yBase + (railY - yBase) / 2, e.az + (e.bz - e.az) * t);
        }
      }
    }
    // Seats and slots along each row.
    for (let r = 0; r < n; r++) {
      const y = yBase + r * rise;
      const edges = octagon(base + r * tread + tread * 0.62);
      edges.forEach((e, ei) => {
        // Piece tag: s = straight, c = corner, b = the -x straight (behind the far camera, seen only in replays).
        const tag = (e.straight ? 's' : 'c') + (ei === 4 ? 'b' : '');
        let cursor = 0.5;
        let inSection = 0;
        while (cursor < e.len - 0.45) {
          const t = cursor / e.len;
          const x = e.ax + (e.bx - e.ax) * t;
          const z = e.az + (e.bz - e.az) * t;
          seats.push({ x, y, z, face: e.face + (rnd() - 0.5) * 0.08 });
          if (rnd() < 0.92) slots.push({ x, y, z, face: e.face, piece: piece + tag });
          cursor += SEAT_PITCH;
          inSection++;
          if (inSection === AISLE_EVERY) {
            cursor += 0.72; // aisle gap
            inSection = 0;
          }
        }
      });
    }
    return top;
  };

  const lowerTop = tier(0, wallH, rows, true, 'lower');
  let topY = lowerTop;
  let outerOff = rows * tread;
  if (spec.upper) {
    const u = spec.upper;
    const upperBase = rows * tread + u.setback;
    const yF = lowerTop + u.fascia;
    // Concourse fascia wall between the two tiers.
    addRing(walls, rows * tread + u.setback * 0.5, yF, u.setback + 0.4, yF / 2, 0.34);
    topY = tier(upperBase, yF, u.rows, true, 'upper');
    outerOff = upperBase + u.rows * tread;
  }

  // Material meshes (one draw call per material).
  const concrete = new THREE.Mesh(mergeGeometries(steps)!, new THREE.MeshStandardMaterial({ color: spec.concrete, roughness: 0.94, metalness: 0 }));
  concrete.receiveShadow = true;
  concrete.name = 'bowl-steps';
  court.add(concrete);
  const wallMesh = new THREE.Mesh(mergeGeometries(walls)!, new THREE.MeshStandardMaterial({ color: spec.wall, roughness: 0.85, metalness: 0.05 }));
  wallMesh.receiveShadow = true;
  wallMesh.name = 'bowl-walls';
  court.add(wallMesh);
  const railMesh = new THREE.Mesh(mergeGeometries(rails)!, new THREE.MeshStandardMaterial({ color: spec.rail, roughness: 0.45, metalness: 0.35 }));
  railMesh.name = 'bowl-rails';
  court.add(railMesh);
  for (const g of [...steps, ...walls, ...rails]) g.dispose();

  // Seats: one instanced mesh, colour picked by weight with a small brightness variation.
  const im = new THREE.InstancedMesh(seatGeo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }), seats.length);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const C = new THREE.Color();
  seats.forEach((s, i) => {
    Q.setFromAxisAngle(Y, s.face);
    M.compose(new THREE.Vector3(s.x, s.y, s.z), Q, new THREE.Vector3(1, 1, 1));
    im.setMatrixAt(i, M);
    const v = 0.88 + rnd() * 0.2;
    im.setColorAt(i, C.setHex(pickSeat()).multiplyScalar(v));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = true;
  im.name = 'bowl-seats';
  im.computeBoundingSphere();
  court.add(im);

  addBanners(court, spec, wallH);
  addFlags(court, spec, outerOff, topY + 1.05, rnd);
  return { slots, topY, outer: { x: HX + outerOff, z: HZ + outerOff } };
}
