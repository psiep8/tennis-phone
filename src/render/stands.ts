// Venue builder: one different set of stands around the court for each surface, all close to the court
// ("circoscritti al campo"): no covered court behind, no extra fields, no far empty ground.
// Every stand model comes from Sketchfab (CC BY 4.0, see assets/CREDITS.md); the arena ring and the
// multi-colour seat rows were already in the project. Also places floodlight towers and the scoreboard.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SurfaceName } from '../sim/ball.ts';

export type Slot = { x: number; y: number; z: number; face: number };
export type VenueView = { slots: Slot[] };

type StandId = 'racetrack' | 'studio' | 'oak' | 'red' | 'white' | 'chairs';
const STAND_FILES: Record<StandId, string> = {
  racetrack: 'models/stands/stands-racetrack.glb', // covered stand, blue seats (Race Track/Stadium Viewing Stand, william.p7)
  studio: 'models/stands/stands-studio.glb', // TV studio stand, dark steps with blue seats (Studiobühne Tribüne, Rob_Rott)
  oak: 'models/stands/stands-oak.glb', // wooden stand (Tribune, StefanD)
  red: 'models/stands/stands-red.glb', // large grey stand with red seats (Tribune, Fridqeir)
  white: 'models/stands/stands-white.glb', // white stepped stand (tribune, wayress)
  chairs: 'models/stands/stands-chairs.glb', // rows of blue chairs (Studiobühne Tribüne Bestuhlung, Rob_Rott)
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

/** Stand models: the front faces local +z, the length of the front runs along local x (size.x), the rows step back toward local -z (size.z). */
type Placement = {
  id: StandId;
  h: number; // stand height in metres
  front: [number, number]; // world (x, z) of the centre of the front edge
  yaw: number; // rotation around y: front faces this way (0 = toward +z)
  flip?: boolean; // model whose seats face local -z instead of +z (white, racetrack)
};
/** Stands whose seats face local -z. */
const FLIPPED: Partial<Record<StandId, boolean>> = { white: true, racetrack: true };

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

/** Slots on the first rows of a stand, in world space, facing the court. */
function standSlots(p: Placement, len: number, rnd: () => number, out: Slot[], density = 0.5): void {
  // Front direction (world), length direction along the front and step-back direction.
  const along = new THREE.Vector2(Math.cos(p.yaw), -Math.sin(p.yaw));
  const back = new THREE.Vector2(-Math.sin(p.yaw), -Math.cos(p.yaw));
  const cols = Math.max(2, Math.floor(len / 1.7));
  for (let r = 0; r < 3; r++) {
    const depth = 0.85 + r * 0.95;
    const y = 0.34 + r * 0.46;
    for (let c = 0; c < cols; c++) {
      if (rnd() > density) continue;
      const off = ((c + 0.5) / cols - 0.5) * (len - 1.4) + (rnd() - 0.5) * 0.3;
      out.push({
        x: p.front[0] + back.x * depth + along.x * off,
        y,
        z: p.front[1] + back.y * depth + along.y * off,
        face: p.yaw + (rnd() - 0.5) * 0.35,
      });
    }
  }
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
  const len = size.x * k; // length along the front (local x)
  const depth = size.z * k; // front to back (local z)
  o.position.set(-center.x, -box.min.y, -center.z);
  const holder = new THREE.Group();
  holder.add(o);
  holder.scale.setScalar(k);
  const flip = p.flip ?? FLIPPED[p.id] ?? false;
  holder.rotation.y = p.yaw + (flip ? Math.PI : 0); // front always faces `yaw` in world
  const back = new THREE.Vector2(-Math.sin(p.yaw), -Math.cos(p.yaw));
  holder.position.set(p.front[0] + back.x * (depth / 2), 0, p.front[1] + back.y * (depth / 2));
  holder.name = `stand-${p.id}`;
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
          });
        }
      }
    }
  }
  if (modM.length === 0) return;
  const shell = parts.find((p) => p.shell);
  const extra = ['#2456ad', '#c8611c', '#1f867a'].map((c) => {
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
    return r < 0.5 ? -1 : r < 0.72 ? 0 : r < 0.87 ? 1 : 2;
  });
  const all = modM.map((_, i) => i);
  for (const part of parts) {
    if (part.shell && shell) {
      for (let p = -1; p < extra.length; p++) {
        const mine = all.filter((i) => palette[i] === p);
        if (mine.length > 0) place(new THREE.InstancedMesh(part.geo, p < 0 ? part.mat : extra[p]!, mine.length), mine, part.local, true);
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
    slots.push({ x: x + (rnd() - 0.5) * 0.25, y, z, face: Math.atan2(-x, -z) + (rnd() - 0.5) * 0.3 });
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
  const ids: StandId[] = surface === 'hard' ? ['racetrack', 'studio', 'oak', 'red', 'white', 'chairs'].filter(() => false) as StandId[]
    : surface === 'indoor' ? ['studio', 'chairs', 'oak']
    : surface === 'clay' ? ['red', 'white', 'racetrack', 'oak']
    : ['white', 'oak', 'chairs', 'racetrack'];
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
    placeScoreboard(court, scoreboard, 21.4, 6.6, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-32, -21.5], [-32, 21.5], [30.5, -21.5], [30.5, 21.5]]);
  } else if (surface === 'indoor') {
    // Hall: TV studio stand at the far end, rows of blue chairs on the sides, wooden stand behind the camera.
    placeStand(court, model.studio ?? null, { id: 'studio', h: 4.6, front: [19.4, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeStand(court, model.oak ?? null, { id: 'oak', h: 4.8, front: [-25.5, 0], yaw: Math.PI / 2 }, slots, rnd);
    placeStand(court, model.chairs ?? null, { id: 'chairs', h: 4.6, front: [0, 10.4], yaw: Math.PI }, slots, rnd);
    placeStand(court, model.chairs ?? null, { id: 'chairs', h: 4.6, front: [0, -10.4], yaw: 0 }, slots, rnd);
    placeScoreboard(court, scoreboard, 30, 6.0, 0, -Math.PI / 2, false); // hung above the studio stand
  } else if (surface === 'clay') {
    // Clay: shallow red-seat terrace behind the far baseline, white stand on the +z side, covered stand on -z, wooden stand behind the camera.
    placeStand(court, model.red ?? null, { id: 'red', h: 3.0, front: [19.6, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeStand(court, model.white ?? null, { id: 'white', h: 5.4, front: [0, 10.6], yaw: Math.PI }, slots, rnd);
    placeStand(court, model.racetrack ?? null, { id: 'racetrack', h: 5.0, front: [0, -10.6], yaw: 0 }, slots, rnd);
    placeStand(court, model.oak ?? null, { id: 'oak', h: 5.0, front: [-28.5, 0], yaw: Math.PI / 2 }, slots, rnd);
    placeScoreboard(court, scoreboard, 19.3, 7.3, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-25.5, -21.5], [-25.5, 21.5], [25, -21.5], [25, 21.5]]);
  } else {
    // Grass: white stand behind the far baseline, wooden stand on +z, blue chairs on -z, covered stand behind the camera,
    // plus three rows of mixed-colour seats on the +z side in front of the wooden stand.
    placeStand(court, model.white ?? null, { id: 'white', h: 5.4, front: [19.6, 0], yaw: -Math.PI / 2 }, slots, rnd);
    placeStand(court, model.oak ?? null, { id: 'oak', h: 5.0, front: [-2, 12.6], yaw: Math.PI }, slots, rnd);
    placeStand(court, model.chairs ?? null, { id: 'chairs', h: 4.4, front: [0, -10.2], yaw: 0 }, slots, rnd);
    placeStand(court, model.racetrack ?? null, { id: 'racetrack', h: 6.0, front: [-28.5, 0], yaw: Math.PI / 2 }, slots, rnd);
    placeSeatRows(court, seatRow, [{ frontX: 0, frontZ: 10.2, yaw: -Math.PI / 2, modules: 5, rows: 3 }], slots, rnd);
    placeScoreboard(court, scoreboard, 27, 7.4, 0, -Math.PI / 2, true);
    placeTowers(court, tower, [[-25.5, -21], [-25.5, 20], [26, -20], [26, 20]]);
  }

  // Shuffle the slots with the seeded generator so the spectator kinds spread over all the stands.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  return { slots };
}
