// F10 — modular character: realistic CC0 skeleton (player.glb / opponent.glb, same bone names) with
// separate body, clothes, hair and accessories built as rigid parts on its bones. Colours are material
// tints (vertex colours, one shared material). Clothes are larger shells than the skin they cover,
// so skin never pokes through. Parts follow the bones, so every pose and mocap clip works.
import * as THREE from 'three';
import { BOTTOM_COLORS, HAIR_COLORS, HEAD_COLORS, RACKET_COLORS, SHIRT_COLORS, SHOES_COLORS, SKIN_COLORS, type Character } from '../character/character.ts';

export type AvatarRig = {
  /** Rest-pose position of a bone in model space (metres). */
  joint(name: string): THREE.Vector3;
  /** Attach a part, already placed in model space at rest, to a bone so it follows it. */
  attach(mesh: THREE.Mesh, bone: string): void;
};

/** Radii and sizes (metres) — exported so tests can check that clothes cover the skin. */
export const AVATAR_SIZE = {
  armR: 0.042, sleeveR: 0.058, thighR: 0.076, shortsR: 0.094,
  skirtHemR: 0.34, skirtLen: 0.36, shinR: 0.05, sockR: 0.055,
  headRx: 0.86, hairCap: 0.97, hatDome: 1.04, // head and hair radii are multiples of the head half-length
};

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 });
const SIDES: readonly ('Left' | 'Right')[] = ['Left', 'Right'];
const WHITE = '#f4f4f4';
const EYE = '#141210';

function paint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.attributes.position!.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Build the whole character on the rig. Returns the number of parts and triangles (budget: 20k). */
export function buildAvatar(rig: AvatarRig, c: Character): { meshes: number; triangles: number } {
  const J: Record<string, THREE.Vector3> = {};
  const j = (n: string): THREE.Vector3 => (J[n] ??= rig.joint(n));
  const skin = SKIN_COLORS[c.skin]!;
  const hairCol = HAIR_COLORS[c.hairColor]!;
  const shirtCol = SHIRT_COLORS[c.shirt]!;
  const bottomCol = BOTTOM_COLORS[c.bottomColor]!;
  const shoesCol = SHOES_COLORS[c.shoes]!;
  const headCol = HEAD_COLORS[c.headColor]!;
  let meshes = 0;
  let triangles = 0;

  const add = (geo: THREE.BufferGeometry, color: string, bone: string, pos?: THREE.Vector3, quat?: THREE.Quaternion): void => {
    paint(geo, color);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, MAT);
    m.castShadow = true;
    m.frustumCulled = false;
    if (pos) m.position.copy(pos);
    if (quat) m.quaternion.copy(quat);
    rig.attach(m, bone);
    meshes++;
    triangles += (geo.index ? geo.index.count : geo.attributes.position!.count) / 3;
  };
  const ell = (rx: number, ry: number, rz: number, color: string, bone: string, pos: THREE.Vector3, quat?: THREE.Quaternion): void =>
    add(new THREE.SphereGeometry(1, 16, 12).scale(rx, ry, rz), color, bone, pos, quat);
  const ball = (r: number, color: string, bone: string, pos: THREE.Vector3): void => add(new THREE.SphereGeometry(r, 12, 10), color, bone, pos);
  const along = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: string, bone: string): void => {
    const d = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
    add(new THREE.CapsuleGeometry(r, Math.max(0.01, d.length()), 4, 10), color, bone, a.clone().add(b).multiplyScalar(0.5), q);
  };
  const lerp = (a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 => a.clone().lerp(b, t);

  const hips = j('Hips');
  const neck = j('neck');
  const head = j('Head');
  const headEnd = j('head_end');
  const sw = j('LeftArm').distanceTo(j('RightArm'));
  const torso = lerp(hips, neck, 0.52);

  // ---- Body under the clothes (kept inside the cloth shells) ----
  along(neck, head, 0.05, skin, 'neck');
  ell(sw * 0.56, (neck.y - hips.y) * 0.62, sw * 0.39, skin, 'Spine', torso);
  for (const s of SIDES) {
    const arm = j(`${s}Arm`), fore = j(`${s}ForeArm`), hand = j(`${s}Hand`);
    along(arm, fore, AVATAR_SIZE.armR, skin, `${s}Arm`);
    along(fore, hand, AVATAR_SIZE.armR * 0.88, skin, `${s}ForeArm`);
    ball(AVATAR_SIZE.armR * 1.12, skin, `${s}Hand`, lerp(fore, hand, 1.12));
    const hip = j(`${s}UpLeg`), knee = j(`${s}Leg`), ankle = j(`${s}Foot`), toe = j(`${s}ToeBase`);
    const shortEnd = lerp(hip, knee, c.bottom === 'gonna' ? 0.2 : 0.58);
    if (c.bottom === 'pantaloncini') along(hip, shortEnd, AVATAR_SIZE.shortsR, bottomCol, `${s}UpLeg`);
    along(hip, knee, AVATAR_SIZE.thighR, skin, `${s}UpLeg`);
    along(knee, ankle, AVATAR_SIZE.shinR, skin, `${s}Leg`);
    along(lerp(knee, ankle, 0.66), ankle, AVATAR_SIZE.sockR, WHITE, `${s}Leg`);
    // Shoe: ellipsoid along the foot, white sole below.
    const dir = toe.clone().sub(ankle);
    dir.y = 0;
    dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(Z, dir);
    const mid = lerp(ankle, toe, 0.55);
    const centre = new THREE.Vector3(mid.x, toe.y + 0.018, mid.z);
    ell(0.058, 0.055, ankle.distanceTo(toe) * 0.62, shoesCol, `${s}Foot`, centre, q);
    ell(0.061, 0.02, ankle.distanceTo(toe) * 0.64, WHITE, `${s}Foot`, centre.clone().setY(centre.y - 0.04), q);
  }
  if (c.bottom === 'gonna') {
    // Flared A-line skirt on the hips: wide hem so legs never poke out in normal poses.
    ell(sw * 0.58, 0.11, sw * 0.41, bottomCol, 'Hips', hips.clone().setY(hips.y + 0.025));
    const topY = hips.y + 0.055;
    const g = new THREE.CylinderGeometry(sw * 0.64, AVATAR_SIZE.skirtHemR, AVATAR_SIZE.skirtLen, 22, 2, false);
    g.scale(1, 1, 0.86);
    add(g, bottomCol, 'Hips', new THREE.Vector3(hips.x, topY - AVATAR_SIZE.skirtLen / 2, hips.z));
  } else {
    ell(sw * 0.57, 0.135, sw * 0.41, bottomCol, 'Hips', hips.clone().setY(hips.y + 0.02));
  }

  // ---- Shirt: torso shell, shoulder caps, short sleeves over the upper arm skin ----
  ell(sw * 0.59, (neck.y - hips.y) * 0.66, sw * 0.43, shirtCol, 'Spine', torso);
  for (const s of SIDES) {
    const arm = j(`${s}Arm`), fore = j(`${s}ForeArm`);
    ball(AVATAR_SIZE.sleeveR * 1.02, shirtCol, `${s}Shoulder`, arm.clone());
    along(arm, lerp(arm, fore, 0.5), AVATAR_SIZE.sleeveR, shirtCol, `${s}Arm`);
  }

  // ---- Head: skin, eyes, hair (5 styles per sex) and headwear ----
  const hc = lerp(head, headEnd, 0.5);
  const hr = head.distanceTo(headEnd) * 0.5;
  ell(hr * AVATAR_SIZE.headRx, hr * 1.06, hr * 0.92, skin, 'Head', hc);
  for (const x of [-1, 1]) ball(hr * 0.1, EYE, 'Head', new THREE.Vector3(hc.x + x * hr * 0.34, hc.y + hr * 0.12, hc.z + hr * 0.83));
  const capR = hr * AVATAR_SIZE.hairCap;
  const top = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(capR * 0.95, capR * 1.08, capR);
  add(top, hairCol, 'Head', new THREE.Vector3(hc.x, hc.y + hr * 0.14, hc.z - hr * 0.06));
  const h = (x: number, y: number, z: number, rx: number, ry: number, rz: number): void =>
    ell(rx * hr, ry * hr, rz * hr, hairCol, 'Head', new THREE.Vector3(hc.x + x * hr, hc.y + y * hr, hc.z + z * hr));
  if (c.sex === 'uomo') {
    if (c.hair === 1) for (const [x, y, z] of [[-0.6, 0.8, -0.1], [0.6, 0.8, -0.1], [0, 1.05, 0.1], [-0.35, 0.7, -0.6], [0.35, 0.7, -0.6]]) h(x, y, z, 0.4, 0.4, 0.4);
    else if (c.hair === 2) h(0, 0.98, 0.48, 0.5, 0.34, 0.42);
    else if (c.hair === 3) { h(0, -0.1, -0.55, 0.8, 0.85, 0.48); h(0, -0.75, -0.5, 0.55, 0.6, 0.32); }
    else if (c.hair === 4) for (let i = 0; i < 4; i++) h(0, 1.28 - i * 0.02, -0.55 + i * 0.25, 0.22, 0.34 - i * 0.04, 0.24);
  } else {
    if (c.hair === 0) h(0, 0.62, -0.82, 0.42, 0.42, 0.42);
    else if (c.hair === 1) { h(0, 0.3, -0.92, 0.3, 0.3, 0.3); h(0, -0.35, -0.98, 0.26, 0.62, 0.26); h(0, -1.05, -1.02, 0.2, 0.35, 0.2); }
    else if (c.hair === 2) { h(0, -0.55, -0.5, 0.86, 1.3, 0.48); h(0, -1.35, -0.45, 0.6, 0.55, 0.34); }
    else if (c.hair === 3) for (const [x, y, z] of [[-0.72, 0.15, -0.3], [0.72, 0.15, -0.3], [-0.55, -0.55, -0.55], [0.55, -0.55, -0.55], [0, -0.2, -0.85], [-0.45, 0.55, -0.62], [0.45, 0.55, -0.62]]) h(x, y, z, 0.42, 0.42, 0.42);
    else { h(0, -0.2, -0.18, 0.86, 0.8, 0.9); h(-0.78, -0.4, -0.15, 0.24, 0.62, 0.55); h(0.78, -0.4, -0.15, 0.24, 0.62, 0.55); }
  }
  if (c.head === 'fascia') {
    const ring = new THREE.TorusGeometry(capR * 1.0, hr * 0.14, 8, 24);
    add(ring, headCol, 'Head', new THREE.Vector3(hc.x, hc.y + hr * 0.34, hc.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
  } else if (c.head === 'cappellino') {
    const r = hr * AVATAR_SIZE.hatDome;
    const dome = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(r * 0.96, r * 1.0, r);
    add(dome, headCol, 'Head', new THREE.Vector3(hc.x, hc.y + hr * 0.2, hc.z - hr * 0.04));
    ell(hr * 0.72, hr * 0.075, hr * 0.56, headCol, 'Head', new THREE.Vector3(hc.x, hc.y + hr * 0.36, hc.z + hr * 0.82));
  }
  return { meshes, triangles };
}

export { RACKET_COLORS };
