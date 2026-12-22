// Venue builder: one different set of stands around the court for each surface, all close to the court
// ("circoscritti al campo"): no covered court behind, no extra fields, no far empty ground.
// Every stand model comes from Sketchfab (CC BY 4.0, see assets/CREDITS.md); the arena ring and the
// multi-colour seat rows were already in the project. Also places floodlight towers and the scoreboard.
// The front (low edge with the seats) of every stand is detected from a height map of the model, so each
// stand is turned to face the court whichever side of the model its seats were modelled on.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SurfaceName } from '../sim/ball.ts';

export type Slot = { x: number; y: number; z: number; face: number; piece: string }; // piece: stand id the slot belongs to
export type VenueView = { slots: Slot[] };

type StandId =
  | 'racetrack'
  | 'studio'
  | 'oak'
  | 'red'
  | 'white'
  | 'chairs'
  | 'lifty'
  | 'rows2'
  | 'rows2roof'
  | 'rows3'
  | 'rows3roof'
  | 'rows4'
  | 'rows4roof'
  | 'rows5roof'
  // Pieces cut out of the five stadium venues (both rings where present): see assets/CREDITS.md.
  | 'soccerBowl'
  | 'soccerCorner'
  | 'ufcGrand'
  | 'ufcUpper'
  | 'ufcFloor'
  | 'sndoorStand'
  | 'sndoorEnd'
  | 'houA'
  | 'houB'
  | 'rocaFrame'
  | 'rocaChairs';
const STAND_FILES: Record<StandId, string> = {
  racetrack: 'models/stands/stands-racetrack.glb', // covered stand, blue seats (Race Track/Stadium Viewing Stand, william.p7)
  studio: 'models/stands/stands-studio.glb', // TV studio stand, dark steps with blue seats (Studiobühne Tribüne, Rob_Rott)
  oak: 'models/stands/stands-oak.glb', // wooden stand (Tribune, StefanD)
  red: 'models/stands/stands-red.glb', // large grey stand with red seats (Tribune, Fridqeir)
  white: 'models/stands/stands-white.glb', // white stepped stand (tribune, wayress)
  chairs: 'models/stands/stands-chairs.glb', // rows of blue chairs (Studiobühne Tribüne Bestuhlung, Rob_Rott)
  lifty: 'models/stands/stands-lifty.glb', // roofed stand with railings (Tribune, liftybones)
  rows2: 'models/stands/stands-rows2.glb', // small bleacher, 2 rows (iyaroslavm)
  rows2roof: 'models/stands/stands-rows2roof.glb', // small roofed bleacher (iyaroslavm)
  rows3: 'models/stands/stands-rows3.glb', // bleacher, 3 rows (iyaroslavm)
  rows3roof: 'models/stands/stands-rows3roof.glb', // roofed bleacher, 3 rows (iyaroslavm)
  rows4: 'models/stands/stands-rows4.glb', // bleacher, 4 rows (iyaroslavm)
  rows4roof: 'models/stands/stands-rows4roof.glb', // roofed bleacher, 4 rows (iyaroslavm)
  rows5roof: 'models/stands/stands-rows5roof.glb', // large roofed bleacher (iyaroslavm)
  soccerBowl: 'models/pieces/soccer-bowl.glb', // double-deck stand with rails (Soccer Stadium, R-LAB)
  soccerCorner: 'models/pieces/soccer-corner.glb', // curved corner double-deck stand (Soccer Stadium, R-LAB)
  ufcGrand: 'models/pieces/ufc-grand.glb', // steep corner grandstand, lower bowl (UFC Octagon Stadium, migueltaran)
  ufcUpper: 'models/pieces/ufc-upper.glb', // upper ring tier (UFC Octagon Stadium, migueltaran)
  ufcFloor: 'models/pieces/ufc-floor.glb', // floor bleacher chairs (UFC Octagon Stadium, migueltaran)
  sndoorStand: 'models/pieces/sndoor-stand.glb', // two-tier stand block with railings (Sndoor Stadium, NGUYENNGHIAKK)
  sndoorEnd: 'models/pieces/sndoor-end.glb', // end stand with side walls (Sndoor Stadium, NGUYENNGHIAKK)
  houA: 'models/pieces/hou-stand-a.glb', // stacked seat blocks, +v side (Houston Rockets Basketball Stadium, alplaleli)
  houB: 'models/pieces/hou-stand-b.glb', // stacked seat blocks, -v side (Houston Rockets Basketball Stadium, alplaleli)
  rocaFrame: 'models/pieces/roca-frame.glb', // bleacher steel frame truss (Estadio Parque Roca, A1905)
  rocaChairs: 'models/pieces/roca-chairs.glb', // courtside chair row (Estadio Parque Roca, A1905)
};
const ARENA_RING_FILE = 'models/arena/arena-stands.glb'; // oval bleacher ring, already in the project (Tennis Arena, xabokhlo)
const SEAT_ROW_FILE = 'models/stadium/seats-sf-arena.glb'; // 7-seat row module, already in the project
const SCOREBOARD_FILE = 'models/stadium/scoreboard-3dassets.glb';
const TOWER_FILE = 'models/stadium/stand-vinish-stadium-floodlight-tower.glb';

const SCOREBOARD_HEIGHT = 3.0; // m, board height
const TOWER_HEIGHT = 27; // m
const ROW_HEIGHT = 1.02; // seat-row module height (m)
const ROW_RISE = 0.42; // height of one row above the previous
const ROW_BACK = 0.72; // distance of one row behind the previous
const ROW_MODULES = 6; // 7-seat modules per row on each side in the arena venue

/**
 * One stand placed around the court. `front` is the world (x, z) of the middle of the front edge (the low edge
 * of the seats) and `yaw` is the direction the seats look at (0 = toward +z). Model facing, length and depth are
 * measured from the loaded model, so only height and position are needed here.
 */
type Placement = {
  id: StandId;
  h: number; // stand height in metres
  front: [number, number]; // world (x, z) of the centre of the front edge
  yaw: number; // rotation around y: front faces this way (0 = toward +z)
  seats?: number | null; // recolor the seat material (RAL 3018 plastic or the 'seats' role of a piece) to this colour
  frame?: number | null; // recolor the metal frame material (RAL 5010 paint or the 'frame' role of a piece) to this colour
  rail?: number | null; // recolor the 'rail' role of a piece
  facing?: [number, number]; // local facing override for pieces where the height map cannot tell (flat chair rows)
  rows?: number; // spectator rows on the first rows of the stand (default 3)
  pitch?: number; // depth step between rows in metres (default 0.95)
  rise?: number; // height step between rows in metres (default 0.46)
};

/** Arena ring tuning for the hard-court venue: inner opening 47 x 24 m so it wraps only the court and its stands. */
const RING = { sx: 53 / 78, sy: 5.0 / 8, sz: 24 / 38.4, cx: -3.8 };

const Y = new THREE.Vector3(0, 1, 0);

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function setShadows(root: THREE.Object3D, cast: boolean, receive: boolean): void {
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

/**
 * Local direction the seats of a stand look at, from a height map of its vertices: the tallest step is at the
 * back, the low edge is at the front, so the least-squares slope of the max height points toward the back.
 * Returns a unit vector on local x/z (e.g. (+1, 0) when the front faces local +x, (0, +1) when it faces local +z).
 */
function detectFacing(o: THREE.Object3D, box: THREE.Box3): { fx: number; fz: number } {
  const sx = box.max.x - box.min.x;
  const sz = box.max.z - box.min.z;
  const cell = Math.max(sx, sz) / 28;
  const nx = Math.max(1, Math.ceil(sx / cell));
  const nz = Math.max(1, Math.ceil(sz / cell));
  const hm = new Float32Array(nx * nz).fill(-Infinity);
  const v = new THREE.Vector3();
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      const ix = Math.min(nx - 1, Math.max(0, Math.floor((v.x - box.min.x) / cell)));
      const iz = Math.min(nz - 1, Math.max(0, Math.floor((v.z - box.min.z) / cell)));
      const k = ix * nz + iz;
      if (v.y > hm[k]!) hm[k] = v.y;
    }
  });
  // Least-squares plane y = a + b*x + c*z through the height-map cells (normal equations, 3x3).
  let n = 0;
  let mx = 0;
  let mz = 0;
  let my = 0;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const h = hm[ix * nz + iz]!;
      if (!Number.isFinite(h)) continue;
      n++;
      mx += (ix + 0.5) * cell;
      mz += (iz + 0.5) * cell;
      my += h;
    }
  }
  if (n < 3) return { fx: 0, fz: 1 };
  mx /= n;
  mz /= n;
  my /= n;
  let sxx = 0;
  let sxz = 0;
  let szz = 0;
  let sxy = 0;
  let szy = 0;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const h = hm[ix * nz + iz]!;
      if (!Number.isFinite(h)) continue;
      const dx = (ix + 0.5) * cell - mx;
      const dz = (iz + 0.5) * cell - mz;
      const dy = h - my;
      sxx += dx * dx;
      sxz += dx * dz;
      szz += dz * dz;
      sxy += dx * dy;
      szy += dz * dy;
    }
  }
  const det = sxx * szz - sxz * sxz;
  if (Math.abs(det) < 1e-9) return { fx: 0, fz: 1 };
  const bx = (sxy * szz - szy * sxz) / det;
  const bz = (szy * sxx - sxy * sxz) / det;
  // Height grows toward the back, so the front looks the opposite way.
  if (Math.abs(bx) >= Math.abs(bz)) return { fx: bx > 0 ? -1 : 1, fz: 0 };
  return { fx: 0, fz: bz > 0 ? -1 : 1 };
}

/** Slots on the first rows of a stand, in world space, facing the court. */
function standSlots(p: Placement, len: number, rnd: () => number, out: Slot[], density = 0.5): void {
  // Front direction (world), length direction along the front and step-back direction.
  const along = new THREE.Vector2(Math.cos(p.yaw), -Math.sin(p.yaw));
  const back = new THREE.Vector2(-Math.sin(p.yaw), -Math.cos(p.yaw));
  const cols = Math.max(2, Math.floor(len / 1.7));
  const rows = p.rows ?? 3;
  const pitch = p.pitch ?? 0.95;
  const rise = p.rise ?? 0.46;
  for (let r = 0; r < rows; r++) {
    const depth = (0.85 * pitch) / 0.95 + r * pitch;
    const y = 0.34 + r * rise;
    for (let c = 0; c < cols; c++) {
      if (rnd() > density) continue;
      const off = ((c + 0.5) / cols - 0.5) * (len - 1.4) + (rnd() - 0.5) * 0.3;
      out.push({
        x: p.front[0] + back.x * depth + along.x * off,
        y,
        z: p.front[1] + back.y * depth + along.y * off,
        face: p.yaw + (rnd() - 0.5) * 0.35,
        piece: p.id,
      });
    }
  }
}

/** Recolor the seat plastic and the metal frame of a stand copy so the same model family looks different in each venue. */
function recolor(holder: THREE.Object3D, seats: number | null | undefined, frame: number | null | undefined, rail?: number | null): void {
  if (seats == null && frame == null && rail == null) return;
  holder.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial;
    if (Array.isArray(src) || !src.isMeshStandardMaterial) return;
    const name = src.name ?? '';
    let target: number | null = null;
    if (seats != null && /3018/i.test(name)) target = seats;
    else if (seats != null && /^seats$/i.test(name)) target = seats;
    else if (frame != null && /MetalPaint|riffl|frame/i.test(name)) target = frame;
    else if (rail != null && /^rail$/i.test(name)) target = rail;
    if (target == null) return;
    const mat = src.clone();
    // Drop the baked RAL photo texture so the new paint reads clean; a piece's seat photo stays, tinted by the colour.
    mat.map = /^seats$/i.test(name) ? src.map : null;
    mat.color.set(target);
    m.material = mat;
  });
}

function placeStand(court: THREE.Group, gltf: { scene: THREE.Group } | null, p: Placement, slots: Slot[], rnd: () => number): number {
  if (!gltf) return 0;
  const o = gltf.scene.clone(true); // clone: the same model can be placed on two sides
  o.position.set(0, 0, 0);
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = p.h / Math.max(0.01, size.y);
  const facing = p.facing ?? detectFacing(o, box);
  const fx = Array.isArray(facing) ? facing[0] : facing.fx;
  const fz = Array.isArray(facing) ? facing[1] : facing.fz;
  const axisX = Math.abs(fx) > 0.5; // seats step back along local x
  const len = (axisX ? size.z : size.x) * k; // length along the front (perpendicular to the facing)
  const depth = (axisX ? size.x : size.z) * k; // front to back (along the facing)
  o.position.set(-center.x, -box.min.y, -center.z);
  const holder = new THREE.Group();
  holder.add(o);
  holder.scale.setScalar(k);
  const phi = Math.atan2(fx, fz); // local yaw of the seat direction
  holder.rotation.y = p.yaw - phi; // local facing now points to `p.yaw` in world
  const back = new THREE.Vector2(-Math.sin(p.yaw), -Math.cos(p.yaw));
  holder.position.set(p.front[0] + back.x * (depth / 2), 0, p.front[1] + back.y * (depth / 2));
  holder.name = `stand-${p.id}`;
  recolor(holder, p.seats, p.frame, p.rail);
  setShadows(holder, false, true);
  holder.traverse((n) => {
    const m = n as THREE.Mesh;
    const mat = m.isMesh ? (m.material as THREE.MeshStandardMaterial) : null;
    if (mat && mat.isMeshStandardMaterial) {
      mat.roughness = Math.min(1, Math.max(0.75, mat.roughness));
      mat.metalness = 0;
    }
  });
  court.add(holder);
  standSlots(p, len, rnd, slots);
  return len;
}

/** Multi-colour seat rows (7-seat module, instanced): the "populaire" rows of the grass court and the rinkside rows of the arena. */
function placeSeatRows(
  court: THREE.Group,
  gltf: { scene: THREE.Group } | null,
  rows: { frontX: number; frontZ: number; yaw: number; modules: number; rows: number }[],
  slots: Slot[],
  rnd: () => number,
  // Four shell colours by share (50 / 22 / 15 / 13 %); null keeps the model's own paint.
  shellColors: (string | number | null)[] = [null, '#2456ad', '#c8611c', '#1f867a'],
): void {
  if (!gltf) return;
  const seats = gltf.scene;
  seats.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(seats);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = ROW_HEIGHT / Math.max(0.01, size.y);
  const rowLen = Math.max(size.x, size.z) * k;
  const longAxis = size.x > size.z ? Math.PI / 2 : 0;
  const rowPitch = rowLen / 7;
  // Normalise the module once in a helper group (centre x/z, feet at y = 0, height = ROW_HEIGHT); part transforms include it.
  const wrap = new THREE.Group();
  wrap.add(seats);
  seats.position.set(-center.x, -box.min.y, -center.z);
  wrap.scale.setScalar(k);
  wrap.updateMatrixWorld(true);
  const parts: { geo: THREE.BufferGeometry; mat: THREE.Material; local: THREE.Matrix4; shell: boolean }[] = [];
  seats.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    parts.push({
      geo: m.geometry,
      mat: m.material as THREE.Material,
      local: m.matrixWorld.clone(),
      shell: (m.material as THREE.Material).name === '0021_DarkRed',
    });
  });
  wrap.remove(seats);
  const localFix = new THREE.Matrix4().makeRotationY(longAxis);
  const modM: THREE.Matrix4[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  for (const row of rows) {
    const out = new THREE.Vector3(Math.cos(row.yaw), 0, -Math.sin(row.yaw));
    const along = new THREE.Vector3(Math.sin(row.yaw), 0, Math.cos(row.yaw));
    for (let r = 0; r < row.rows; r++) {
      for (let m = 0; m < row.modules; m++) {
        const off = (m - (row.modules - 1) / 2) * rowLen;
        q.setFromAxisAngle(up, row.yaw);
        const tmp = new THREE.Matrix4().compose(
          new THREE.Vector3(row.frontX + out.x * r * ROW_BACK + along.x * off, r * ROW_RISE, row.frontZ + out.z * r * ROW_BACK + along.z * off),
          q,
          new THREE.Vector3(1, 1, 1),
        );
        modM.push(new THREE.Matrix4().multiplyMatrices(tmp, localFix));
      }
      // Spectator slots on this row (3 seats per module, spaced by seat pitch).
      for (let m = 0; m < row.modules; m++) {
        const offMod = (m - (row.modules - 1) / 2) * rowLen;
        for (let s = 0; s < 3; s++) {
          if (rnd() > 0.42) continue;
          const off = offMod + (s - 1) * rowPitch;
          const back = 0.2 + rnd() * 0.08;
          slots.push({
            x: row.frontX + out.x * (r * ROW_BACK + back) + along.x * off + (rnd() - 0.5) * 0.06,
            y: r * ROW_RISE + 0.44,
            z: row.frontZ + out.z * (r * ROW_BACK + back) + along.z * off + (rnd() - 0.5) * 0.06,
            face: row.yaw + (rnd() - 0.5) * 0.3,
            piece: 'seatRows',
          });
        }
      }
    }
  }
  if (modM.length === 0) return;
  const shell = parts.find((p) => p.shell);
  const extra = shellColors.map((c) => {
    if (c === null) return shell!.mat;
    const m = (shell!.mat as THREE.MeshStandardMaterial).clone();
    m.color.set(c);
    return m;
  });
  const place = (im: THREE.InstancedMesh, modules: number[], local: THREE.Matrix4, vary: boolean) => {
    const M = new THREE.Matrix4();
    const c = new THREE.Color();
    modules.forEach((mi, i) => {
      im.setMatrixAt(i, M.multiplyMatrices(modM[mi]!, local));
      if (vary) im.setColorAt(i, c.setScalar(0.86 + rnd() * 0.2));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    court.add(im);
  };
  const palette = modM.map(() => {
    const r = rnd();
    return r < 0.5 ? 0 : r < 0.72 ? 1 : r < 0.87 ? 2 : 3;
  });
  const all = modM.map((_, i) => i);
  for (const part of parts) {
    if (part.shell && shell) {
      for (let p = 0; p < extra.length; p++) {
        const mine = all.filter((i) => palette[i] === p);
        if (mine.length > 0) place(new THREE.InstancedMesh(part.geo, extra[p]!, mine.length), mine, part.local, true);
      }
    } else {
      place(new THREE.InstancedMesh(part.geo, part.mat, modM.length), all, part.local, false);
    }
  }
}

/** Oval bleacher ring (arena-stands.glb): one ring around the whole hard-court venue, with people on the inner steps. */
function placeRing(court: THREE.Group, gltf: { scene: THREE.Group } | null, slots: Slot[], rnd: () => number, density: number): void {
  if (!gltf) return;
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  setShadows(o, false, true);
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    const mat = m.isMesh ? (m.material as THREE.MeshStandardMaterial) : null;
    if (mat && mat.isMeshStandardMaterial) {
      mat.roughness = 1;
      mat.metalness = 0;
    }
  });
  const holder = new THREE.Group();
  holder.name = 'arenaRing';
  holder.add(o);
  holder.scale.set(RING.sx, RING.sy, RING.sz);
  holder.position.set(RING.cx, 0.02, 0);
  court.add(holder);
  // Inner steps: open half along x from -30.3 to 22.7, along z from -12 to 12.
  const x0 = RING.cx - 39 * RING.sx, x1 = RING.cx + 39 * RING.sx;
  const z0 = 19.2 * RING.sz;
  const add = (x: number, z: number, y: number) => {
    if (rnd() > density) return;
    slots.push({ x: x + (rnd() - 0.5) * 0.25, y, z, face: Math.atan2(-x, -z) + (rnd() - 0.5) * 0.3, piece: 'ring' });
  };
  for (let r = 0; r < 3; r++) {
    const y = 0.36 + r * 0.48;
    for (const side of [-1, 1]) {
      for (let x = x0 + 1.4; x <= x1 - 1.4; x += 1.75) add(x, side * (z0 + 0.75 + r * 0.95), y);
    }
    for (let z = -z0 + 1.2; z <= z0 - 1.2; z += 1.75) add(x1 - 0.75 - r * 0.95, z, y);
    for (let z = -z0 + 1.2; z <= z0 - 1.2; z += 1.75) add(x0 + 0.75 + r * 0.95, z, y);
  }
}

function placeTowers(court: THREE.Group, gltf: { scene: THREE.Group } | null, spots: [number, number][]): void {
  if (!gltf || spots.length === 0) return;
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = TOWER_HEIGHT / Math.max(0.01, size.y);
  const parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    g.translate(-center.x, -box.min.y, -center.z);
    parts.push({ geo: g, mat: m.material as THREE.Material });
  });
  const mats = spots.map(([x, z]) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(-x, -z)),
      new THREE.Vector3(k, k, k),
    ),
  );
  for (const part of parts) {
    const im = new THREE.InstancedMesh(part.geo, part.mat, mats.length);
    mats.forEach((M, i) => im.setMatrixAt(i, M));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = false;
    im.computeBoundingSphere();
    court.add(im);
  }
}

function placeScoreboard(court: THREE.Group, gltf: { scene: THREE.Group } | null, x: number, y: number, z: number, yaw: number, pole: boolean): void {
  if (!gltf) return;
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const k = SCOREBOARD_HEIGHT / Math.max(0.01, size.y);
  o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const holder = new THREE.Group();
  holder.add(o);
  holder.scale.setScalar(k);
  holder.rotation.y = yaw;
  holder.position.set(x, y, z);
  setShadows(holder, false, false);
  court.add(holder);
  if (pole) {
    const poleH = Math.max(0.5, y - 0.4);
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, poleH, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.7, metalness: 0.3 }),
    );
    post.position.set(x, poleH / 2, z);
    court.add(post);
  }
}

/** Build the venue of the selected surface and return the spectator slots on its stands. */
export async function dressVenue(court: THREE.Group, base: string, surface: SurfaceName): Promise<VenueView> {
  const indoor = surface === 'indoor';
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const ids: StandId[] = surface === 'hard' ? ['ufcGrand', 'houA', 'rocaChairs']
    : surface === 'indoor' ? ['studio', 'chairs', 'lifty', 'rows2roof', 'oak', 'sndoorStand', 'soccerCorner', 'soccerBowl', 'ufcFloor', 'rocaChairs']
    : surface === 'clay' ? ['red', 'white', 'rows3', 'racetrack', 'rows5roof', 'rows4', 'soccerBowl', 'soccerCorner', 'houA', 'ufcUpper', 'ufcGrand', 'rocaChairs', 'rocaFrame']
    : ['white', 'oak', 'rows2', 'rows4roof', 'ufcUpper', 'sndoorStand', 'soccerCorner', 'houA', 'houB', 'rocaFrame'];
  const [arenaRing, seatRow, scoreboard, tower, ...standGltfs] = await Promise.all([
    surface === 'hard' ? load(ARENA_RING_FILE) : Promise.resolve(null),
    surface === 'hard' || surface === 'grass' ? load(SEAT_ROW_FILE) : Promise.resolve(null),
    load(SCOREBOARD_FILE),
    indoor ? Promise.resolve(null) : load(TOWER_FILE),
    ...ids.map((id) => load(STAND_FILES[id])),
  ]);
  const model: Partial<Record<StandId, { scene: THREE.Group } | null>> = {};
  ids.forEach((id, i) => (model[id] = standGltfs[i] ?? null));

  const rnd = seeded(9173 + surface.length * 131);
  const slots: Slot[] = [];

  if (surface === 'hard') {
    // Arena: oval bleacher ring around the whole court + mixed-colour seat rows on both sides.
    placeRing(court, arenaRing, slots, rnd, 0.36);
    placeSeatRows(
      court,
      seatRow,
      [
        { frontX: 0, frontZ: -10.15, yaw: Math.PI / 2, modules: ROW_MODULES, rows: 3 },
        { frontX: 0, frontZ: 10.15, yaw: -Math.PI / 2, modules: ROW_MODULES, rows: 3 },
      ],
      slots,
      rnd,
    );
    // Pieces cut from other arenas fill both ends of the court inside the ring, plus courtside chair rows.
    placeStand(court, model.ufcGrand ?? null, { id: 'ufcGrand', h: 5.0, front: [-19.4, 0], yaw: Math.PI / 2, frame: 0x39424e, rows: 4, pitch: 0.7, rise: 0.4 }, slots, rnd);
    placeStand(court, model.houA ?? null, { id: 'houA', h: 2.4, front: [16.2, 0], yaw: -Math.PI / 2, seats: 0x2f7fb8, rows: 2, pitch: 0.6, rise: 0.4 }, slots, rnd);
    for (const side of [1, -1]) {
      // rows: 0 -> no spectator slots: standing scans would float on the chair row, and seated ones sit too low
      placeStand(court, model.rocaChairs ?? null, { id: 'rocaChairs', h: 0.95, front: [0, side * 6.55], yaw: side > 0 ? Math.PI : 0, seats: 0x2b3440, facing: [0, 1], rows: 0 }, slots, rnd);
    }
    placeScoreboard(court, scoreboard, 21.4, 6.6, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-32, -21.5], [-32, 21.5], [30.5, -21.5], [30.5, 21.5]]);
  } else if (surface === 'indoor') {
    // Hall: studio stand at the far end, rows of blue chairs on +z, roofed stand and a small roofed bleacher on -z,
    // wooden stand behind the camera. Steel frames painted dark charcoal.
    placeStand(court, model.studio ?? null, { id: 'studio', h: 4.8, front: [19.4, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeStand(court, model.chairs ?? null, { id: 'chairs', h: 4.4, front: [0, 10.4], yaw: Math.PI }, slots, rnd);
    placeStand(court, model.lifty ?? null, { id: 'lifty', h: 4.8, front: [-1, -10.4], yaw: 0 }, slots, rnd);
    placeStand(court, model.rows2roof ?? null, { id: 'rows2roof', h: 4.4, front: [9.5, -10.4], yaw: 0, seats: 0x2a5aa0, frame: 0x24272e }, slots, rnd);
    placeStand(court, model.oak ?? null, { id: 'oak', h: 4.8, front: [-25.5, 0], yaw: Math.PI / 2 }, slots, rnd);
    // Pieces from the octagon arena, the football stadium and the Sndoor stadium fill the other corners and sides.
    placeStand(court, model.sndoorStand ?? null, { id: 'sndoorStand', h: 6.0, front: [-18.6, -10.6], yaw: 0, seats: 0x2a5aa0, frame: 0x24272e, rail: 0xb8c0cc, rows: 4, pitch: 0.7, rise: 0.4 }, slots, rnd);
    placeStand(court, model.soccerCorner ?? null, { id: 'soccerCorner', h: 5.4, front: [-15.5, 10.6], yaw: Math.PI, seats: 0x2a5aa0, frame: 0x24272e, rail: 0xb8c0cc }, slots, rnd);
    placeStand(court, model.soccerBowl ?? null, { id: 'soccerBowl', h: 5.6, front: [19.8, 10.6], yaw: Math.PI, seats: 0x2a5aa0, frame: 0x24272e, rail: 0xb8c0cc }, slots, rnd);
    placeStand(court, model.ufcFloor ?? null, { id: 'ufcFloor', h: 0.55, front: [18.5, -10.8], yaw: 0, seats: 0x2a5aa0, rows: 2, pitch: 0.6, rise: 0.35 }, slots, rnd);
    for (const side of [1, -1]) {
      placeStand(court, model.rocaChairs ?? null, { id: 'rocaChairs', h: 0.95, front: [0, side * 6.55], yaw: side > 0 ? Math.PI : 0, seats: 0x2f3f52, facing: [0, 1], rows: 0 }, slots, rnd);
    }
    placeScoreboard(court, scoreboard, 30, 6.2, 0, -Math.PI / 2, false); // hung above the studio stand
  } else if (surface === 'clay') {
    // Clay: large red-seat stand behind the far baseline (Fridqeir), white stand on +z with two small cream-seat bleachers
    // behind it, covered stand on -z with a teal roofed bleacher behind it, two orange-seat bleachers behind the camera.
    placeStand(court, model.red ?? null, { id: 'red', h: 3.2, front: [19.6, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeStand(court, model.white ?? null, { id: 'white', h: 5.0, front: [0, 10.6], yaw: Math.PI }, slots, rnd);
    for (const x of [-3.1, 3.1]) {
      placeStand(court, model.rows3 ?? null, { id: 'rows3', h: 2.4, front: [x, 20.5], yaw: Math.PI, seats: 0xf3e9d2, frame: 0x3a3129, rows: 3, pitch: 0.7, rise: 0.42 }, slots, rnd);
    }
    placeStand(court, model.racetrack ?? null, { id: 'racetrack', h: 5.0, front: [0, -10.6], yaw: 0 }, slots, rnd);
    placeStand(court, model.rows5roof ?? null, { id: 'rows5roof', h: 4.8, front: [0, -16.6], yaw: 0, seats: 0x1f6f8b, frame: 0x3a3129 }, slots, rnd);
    for (const x of [-9.4, 9.4]) {
      placeStand(court, model.rows4 ?? null, { id: 'rows4', h: 2.4, front: [x, -10.6], yaw: 0, seats: 0xd9642a, frame: 0x3a3129, rows: 4, pitch: 0.62, rise: 0.42 }, slots, rnd);
    }
    // Behind the camera the big double-deck piece of the football stadium; the four corners get pieces from the
    // octagon arena, the basketball arena and the football stadium corner, all recoloured in clay-venue colours.
    placeStand(court, model.soccerBowl ?? null, { id: 'soccerBowl', h: 6.0, front: [-24.6, 0], yaw: Math.PI / 2, seats: 0xf3e9d2, frame: 0x6e2f22, rail: 0xf3e9d2, rows: 4, pitch: 0.7, rise: 0.42 }, slots, rnd);
    placeStand(court, model.soccerCorner ?? null, { id: 'soccerCorner', h: 5.6, front: [-15.6, 13.4], yaw: 2.41, seats: 0xf3e9d2, frame: 0x6e2f22, rail: 0xf3e9d2 }, slots, rnd);
    placeStand(court, model.houA ?? null, { id: 'houA', h: 3.0, front: [12.4, 13.8], yaw: -2.41, seats: 0x1f6f8b, rows: 2, pitch: 0.6, rise: 0.4 }, slots, rnd);
    placeStand(court, model.ufcUpper ?? null, { id: 'ufcUpper', h: 5.2, front: [12.3, -16.2], yaw: -0.68, frame: 0x3a3129, rows: 4, pitch: 0.7, rise: 0.4 }, slots, rnd);
    placeStand(court, model.ufcGrand ?? null, { id: 'ufcGrand', h: 5.4, front: [-13.6, -13.2], yaw: 0.8, frame: 0x3a3129, rows: 4, pitch: 0.7, rise: 0.4 }, slots, rnd);
    placeStand(court, model.rocaFrame ?? null, { id: 'rocaFrame', h: 2.6, front: [-10.2, 21.0], yaw: Math.PI, frame: 0x3a2a24, rows: 0 }, slots, rnd);
    for (const side of [1, -1]) {
      placeStand(court, model.rocaChairs ?? null, { id: 'rocaChairs', h: 0.95, front: [0, side * 6.55], yaw: side > 0 ? Math.PI : 0, seats: 0x4a3626, facing: [0, 1], rows: 0 }, slots, rnd);
    }
    placeScoreboard(court, scoreboard, 19.2, 7.3, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-25.5, -21.5], [-25.5, 21.5], [25, -21.5], [25, 21.5]]);
  } else {
    // Grass: white stand behind the far baseline, mixed-colour seat rows with the wooden stand behind them on +z,
    // three small green-seat bleachers with a cream roofed bleacher behind them on -z, blue-grey roofed bleacher behind
    // the camera. The iyaroslavm bleachers get white frames and green / cream / blue seats, like a classic grass-court arena.
    placeStand(court, model.white ?? null, { id: 'white', h: 5.0, front: [19.6, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeSeatRows(court, seatRow, [{ frontX: 0, frontZ: 10.2, yaw: -Math.PI / 2, modules: 5, rows: 3 }], slots, rnd, [0x2f6b3c, 0xf0ead2, 0xd9772b, 0x1f867a]);
    placeStand(court, model.oak ?? null, { id: 'oak', h: 5.0, front: [0, 13.4], yaw: Math.PI }, slots, rnd);
    for (const x of [-4.15, 0, 4.15]) {
      placeStand(court, model.rows2 ?? null, { id: 'rows2', h: 1.5, front: [x, -10.4], yaw: 0, seats: 0x2f6b3c, frame: 0xeef0e8, rows: 2, pitch: 0.62, rise: 0.42 }, slots, rnd);
    }
    placeStand(court, model.rows4roof ?? null, { id: 'rows4roof', h: 4.8, front: [0, -13.2], yaw: 0, seats: 0xf0ead2, frame: 0xeef0e8 }, slots, rnd);
    // Pieces from the octagon arena (upper ring), Sndoor stadium, football stadium and basketball arena fill the
    // camera end, the two far corners and the two near corners, in white/green/cream grass-venue colours.
    placeStand(court, model.ufcUpper ?? null, { id: 'ufcUpper', h: 4.8, front: [-25.4, 0], yaw: Math.PI / 2, seats: 0xf0ead2, frame: 0xeef0e8, rows: 4, pitch: 0.7, rise: 0.4 }, slots, rnd);
    placeStand(court, model.sndoorStand ?? null, { id: 'sndoorStand', h: 5.8, front: [-13.4, 11.6], yaw: 2.28, seats: 0xf0ead2, frame: 0xeef0e8, rail: 0x2f6b3c }, slots, rnd);
    placeStand(court, model.soccerCorner ?? null, { id: 'soccerCorner', h: 5.8, front: [-12.6, -10.9], yaw: 0.86, seats: 0x2f6b3c, frame: 0xeef0e8, rail: 0xf0ead2 }, slots, rnd);
    placeStand(court, model.houA ?? null, { id: 'houA', h: 3.2, front: [14.2, 12.6], yaw: -2.30, seats: 0x1f867a, rows: 2, pitch: 0.6, rise: 0.4 }, slots, rnd);
    placeStand(court, model.houB ?? null, { id: 'houB', h: 3.2, front: [14.2, -12.6], yaw: -0.845, seats: 0xd9772b, rows: 2, pitch: 0.6, rise: 0.4 }, slots, rnd);
    placeStand(court, model.rocaFrame ?? null, { id: 'rocaFrame', h: 2.2, front: [0, 22.6], yaw: Math.PI, frame: 0x2f4a35, rows: 0 }, slots, rnd);
    placeScoreboard(court, scoreboard, 19.2, 7.2, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-25.5, -21], [-25.5, 20], [26, -20], [26, 20]]);
  }

  // Shuffle the slots with the seeded generator so the spectator kinds spread over all the stands.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  return { slots };
}
