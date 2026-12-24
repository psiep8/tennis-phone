// Live crowd (MD 3.2, step S2): light 3D fans in the first rows of the lower tier. Low-poly figures built here
// (torso, head with hair, bare arms, legs) and drawn as five InstancedMeshes in 3-4 dress colours per venue,
// on medium and high quality only (they live in the real-audience group, hidden on the low tier). Their heads
// turn toward the ball; when a point ends they stand up and clap. Far rows stay photo cards (crowd.ts) and the
// scanned people (stadium.ts) sit among them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Slot } from './bowl.ts';

export const FAN_ROWS = 3; // lower-tier rows with light 3D people
export const TURN_MAX = 1.05; // head turn limit left/right of the body facing (rad)
const TURN_RATE = 7.5; // how quickly a head reaches the ball direction (1/s)
const RISE = 0.28; // standing up time (s)
const SIT = 0.3; // sitting back down time (s)
const HOLD = 0.9; // applause base duration (s) + 0.4 * strength
const OV_DELAY = 0.36; // spread of the start times inside an ovation (s)
const CLAP_HZ = 2.9; // clap beat base (claps per second) + 0.5 * strength
const PHI_SEAT = 0.58; // arm pitch when seated: hands resting on the thighs (rad)
const PHI_CLAP = 2.05; // arm pitch when clapping: hands up in front (rad)
const HEAD_Y = 0.56; // neck base above the hips (m)
const ARM_Y = 0.47; // shoulder line above the hips (m)
const LEG_LEN = 0.88; // hip to sole when standing (m)
const DROP = 0.43; // hip to sole when seated (m)
const SEAT_HIP = 0.42; // hips above the step on a plastic seat (m)
const BENCH_HIP = 0.04; // hips above the stone bench top (m)
const DEFAULT_COLORS = [0x27406b, 0xe6e0d2, 0xa63c34, 0x5b7fa6];
const TROUSERS = [0x27303f, 0x3b3f46, 0x6b6252, 0x4a5a6e];
const SKINS = [0xe9bb92, 0xcf9569, 0x9a6544, 0xf0cba8, 0x6f4a33];

/** Pick the fans' seats: lower-tier rows 0..FAN_ROWS-1, about three seats in four, none where someone already sits. */
export function pickFanSlots(slots: Slot[], rnd: () => number): Slot[] {
  const out: Slot[] = [];
  for (const s of slots) {
    if (s.taken || !s.piece.startsWith('lower') || s.row >= FAN_ROWS) continue;
    const keep = s.row === 0 ? 0.84 : s.row === 1 ? 0.78 : 0.62;
    if (rnd() < keep) {
      s.taken = true;
      out.push(s);
    }
  }
  return out;
}

/** Head yaw relative to the fan's body that points at (tx, tz), limited to +-maxTurn. */
export function fanLookYaw(fanYaw: number, fx: number, fz: number, tx: number, tz: number, maxTurn = TURN_MAX): number {
  const d = Math.atan2(tx - fx, tz - fz) - fanYaw;
  const w = Math.atan2(Math.sin(d), Math.cos(d));
  return Math.max(-maxTurn, Math.min(maxTurn, w));
}

/** Ovation timeline of one fan `t` seconds after the cheer: rise 0 sitting..1 standing, clap 0..1 clapping wave. */
export function fanOvation(t: number, strength: number): { rise: number; clap: number } {
  if (t <= 0) return { rise: 0, clap: 0 };
  const hold = RISE + HOLD + 0.4 * Math.max(0, strength) + SIT;
  if (t >= hold) return { rise: 0, clap: 0 };
  const raw = t < RISE ? t / RISE : t < hold - SIT ? 1 : Math.max(0, (hold - t) / SIT);
  const clapping = t > RISE * 0.6 && t < hold - SIT * 0.4;
  const clap = clapping ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (CLAP_HZ + 0.5 * strength)) : 0;
  return { rise: raw * raw * (3 - 2 * raw), clap };
}

// ---- Low-poly geometry (vertex colours; white parts take the per-instance colour) ----
function colored(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return g;
}

function box(w: number, h: number, d: number, x: number, y: number, z: number, color: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return colored(g, color);
}

/** Torso, shoulders and hips; origin at the hips, dress colour from the instance colour. */
function torsoGeo(): THREE.BufferGeometry {
  const body = new THREE.CylinderGeometry(0.195, 0.15, 0.5, 6, 1, true); // open tube: caps sit inside shoulders and hips
  body.scale(1, 1, 0.62);
  body.translate(0, 0.27, 0);
  const shoulders = new THREE.SphereGeometry(0.2, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.5);
  shoulders.scale(1, 0.55, 0.62);
  shoulders.translate(0, 0.5, 0);
  const hips = new THREE.SphereGeometry(0.17, 6, 2);
  hips.scale(1, 0.55, 0.8);
  hips.translate(0, 0.02, 0);
  return merge([colored(body, 0xffffff), colored(shoulders, 0xffffff), colored(hips, 0xffffff)]);
}

/** Neck, head and hair; origin at the neck base so the head turns around it. Skin from the instance colour. */
function headGeo(): THREE.BufferGeometry {
  const neck = new THREE.CylinderGeometry(0.055, 0.062, 0.1, 6, 1, true);
  neck.translate(0, 0.04, 0);
  const skull = new THREE.SphereGeometry(0.105, 6, 3);
  skull.scale(0.92, 1.08, 1);
  skull.translate(0, 0.165, 0.005);
  const hair = new THREE.SphereGeometry(0.112, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.45); // cap above the face
  hair.scale(0.95, 1.02, 1.02);
  hair.translate(0, 0.172, -0.012);
  return merge([colored(neck, 0xffffff), colored(skull, 0xffffff), colored(hair, 0x2a211b)]);
}

/** Bare arms and hands hanging from the shoulder line (origin between the shoulders); skin from the instance colour. */
function armsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.058, 0.045, 0.5, 4, 1, true);
    arm.translate(0, -0.25, 0);
    arm.rotateZ(-s * 0.2); // hands come inward toward the lap
    arm.translate(s * 0.2, 0, 0);
    parts.push(colored(arm, 0xffffff));
    // Diet S4: no separate hand meshes (16 triangles per fan less); the sleeve end is the hand.
  }
  return merge(parts);
}

/** Seated legs: thighs forward, shins down to the step, dark shoes; origin at the hips. Trousers from the instance colour. */
function legsSeatGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(box(0.135, 0.13, 0.42, s * 0.085, -0.015, 0.14, 0xffffff));
    parts.push(box(0.11, 0.4, 0.11, s * 0.085, -0.23, 0.35, 0xffffff));
    parts.push(box(0.115, 0.07, 0.24, s * 0.085, -0.395, 0.42, 0x141417));
  }
  return merge(parts);
}

/** Standing legs: straight from the hips down to the soles (LEG_LEN); origin at the hips. */
function legsStandGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.CylinderGeometry(0.088, 0.062, 0.81, 5, 1, true);
    leg.scale(1, 1, 1.1);
    leg.translate(s * 0.09, -0.405, 0.02);
    parts.push(colored(leg, 0xffffff));
    parts.push(box(0.115, 0.07, 0.25, s * 0.09, -0.845, 0.06, 0x141417));
  }
  return merge(parts);
}

export type FanLook = { colors?: number[]; dim?: number; bench?: boolean };
export type Fans = {
  group: THREE.Group;
  cheer(strength: number): void;
  update(dt: number, ball: { x: number; y: number; z: number } | null): void;
};

type Fan = { x: number; hipY: number; z: number; yaw: number; k: number; liftW: number; delay: number; look: number };

/** Build the light 3D fans on the given seats. Returns null when there are no seats. */
export function createFans(slots: Slot[], rnd: () => number, look: FanLook = {}): Fans | null {
  const n = slots.length;
  if (n === 0) return null;
  const colors = look.colors && look.colors.length >= 3 ? look.colors.slice(0, 4) : DEFAULT_COLORS;
  const dim = look.dim ?? 1;
  const hipH = look.bench ? BENCH_HIP : SEAT_HIP;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const torso = new THREE.InstancedMesh(torsoGeo(), mat, n);
  const head = new THREE.InstancedMesh(headGeo(), mat, n);
  const arms = new THREE.InstancedMesh(armsGeo(), mat, n);
  const legsSeat = new THREE.InstancedMesh(legsSeatGeo(), mat, n);
  const legsStand = new THREE.InstancedMesh(legsStandGeo(), mat, n);
  torso.name = 'fans-torso';
  head.name = 'fans-head';
  arms.name = 'fans-arms';
  legsSeat.name = 'fans-legs-seat';
  legsStand.name = 'fans-legs-stand';
  for (const m of [torso, head, arms, legsSeat, legsStand]) {
    m.castShadow = false;
    m.receiveShadow = false;
  }

  const fans: Fan[] = [];
  const C = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const s = slots[i]!;
    const child = rnd() < 0.07;
    const k = child ? 0.7 + rnd() * 0.06 : 0.93 + rnd() * 0.1;
    fans.push({
      x: s.x, hipY: s.y + hipH, z: s.z, yaw: s.face + (rnd() - 0.5) * 0.14, k,
      liftW: (LEG_LEN - DROP) * k, delay: rnd() * OV_DELAY, look: 0,
    });
    torso.setColorAt(i, C.setHex(colors[Math.floor(rnd() * colors.length)]!).multiplyScalar(dim * (0.88 + rnd() * 0.2)));
    const skin = C.setHex(SKINS[Math.floor(rnd() * SKINS.length)]!).multiplyScalar(dim * (0.88 + rnd() * 0.16));
    head.setColorAt(i, skin);
    arms.setColorAt(i, skin);
    const tr = C.setHex(TROUSERS[Math.floor(rnd() * TROUSERS.length)]!).multiplyScalar(dim * (0.85 + rnd() * 0.25));
    legsSeat.setColorAt(i, tr);
    legsStand.setColorAt(i, tr);
  }
  for (const m of [torso, head, arms, legsSeat, legsStand]) if (m.instanceColor) m.instanceColor.needsUpdate = true;

  // ---- Matrices: base hip frame, then per-part local offsets ----
  const B = new THREE.Matrix4();
  const L = new THREE.Matrix4();
  const M = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const base = (f: Fan, lift: number): THREE.Matrix4 =>
    B.compose(P.set(f.x, f.hipY + lift, f.z), Q.setFromAxisAngle(Y, f.yaw), S.set(f.k, f.k, f.k));

  const writeHead = (i: number, f: Fan, lift: number): void => {
    base(f, lift);
    L.makeRotationY(f.look);
    L.setPosition(0, HEAD_Y, 0.01);
    head.setMatrixAt(i, M.multiplyMatrices(B, L));
  };
  const writeBody = (i: number, f: Fan, rise: number, clap: number): void => {
    const lift = rise * f.liftW;
    torso.setMatrixAt(i, base(f, lift));
    const phi = PHI_SEAT + (PHI_CLAP - PHI_SEAT) * rise;
    L.makeRotationX(phi);
    L.scale(S.set(1 - 0.58 * rise * clap, 1, 1));
    L.setPosition(0, ARM_Y, 0.02);
    arms.setMatrixAt(i, M.multiplyMatrices(B, L));
    legsSeat.setMatrixAt(i, rise < 0.55 ? base(f, 0) : ZERO);
    legsStand.setMatrixAt(i, rise >= 0.55 ? base(f, lift) : ZERO);
  };

  const rise = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    writeHead(i, fans[i]!, 0);
    writeBody(i, fans[i]!, 0, 0);
  }
  torso.computeBoundingSphere();
  const ball = torso.boundingSphere;
  for (const m of [torso, head, arms, legsSeat, legsStand]) {
    m.instanceMatrix.needsUpdate = true;
    // One shared culling sphere over all the fans, with room for the standing lift and raised arms; the standing
    // legs start at zero scale, so they cannot compute a sphere of their own.
    m.boundingSphere = ball ? new THREE.Sphere(ball.center.clone(), ball.radius + 1.5) : null;
  }

  const group = new THREE.Group();
  group.name = 'audience-fans';
  group.add(torso, head, arms, legsSeat, legsStand);

  let ovT = -1;
  let ovAmp = 1;
  const ovEnd = (amp: number): number => OV_DELAY + RISE + HOLD + 0.4 * Math.max(0, amp) + SIT;

  const update = (dt: number, ball: { x: number; y: number; z: number } | null): void => {
    if (!group.visible) return;
    const a = 1 - Math.exp(-Math.max(0, dt) * TURN_RATE);
    let headsDirty = false;
    for (let i = 0; i < n; i++) {
      const f = fans[i]!;
      const tgt = ball ? fanLookYaw(f.yaw, f.x, f.z, ball.x, ball.z) : 0;
      const d = tgt - f.look;
      if (Math.abs(d) > 1e-4) {
        f.look += d * a;
        headsDirty = true;
      }
    }
    if (ovT >= 0) {
      ovT += dt;
      for (let i = 0; i < n; i++) {
        const f = fans[i]!;
        const ov = fanOvation(ovT - f.delay, ovAmp);
        if (ov.rise !== rise[i] || ov.rise > 0) {
          rise[i] = ov.rise;
          writeBody(i, f, ov.rise, ov.clap);
        }
      }
      for (const m of [torso, arms, legsSeat, legsStand]) m.instanceMatrix.needsUpdate = true;
      headsDirty = true;
      if (ovT >= ovEnd(ovAmp)) {
        ovT = -1;
        for (let i = 0; i < n; i++) {
          rise[i] = 0;
          writeBody(i, fans[i]!, 0, 0);
        }
        for (const m of [torso, arms, legsSeat, legsStand]) m.instanceMatrix.needsUpdate = true;
      }
    }
    if (headsDirty) {
      for (let i = 0; i < n; i++) writeHead(i, fans[i]!, rise[i]! * fans[i]!.liftW);
      head.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    group,
    cheer(strength) {
      ovAmp = Math.max(0.4, Math.min(1.4, strength));
      ovT = 0;
    },
    update,
  };
}
