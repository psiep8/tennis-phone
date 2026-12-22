// Procedural humanoid rig: one joint layout for every character, vertex-coloured parts, one shared material.
// Canonical frame: +x forward, +y up, +z right. Size follows the 1.8 m reference; the variant scales it.
import * as THREE from 'three';
import { ARM, BODY, LEG, type Pose } from './anim.ts';

export type RigVariant = {
  height: number; // metres
  build: number; // girth factor around 1
  skin: number;
  hair: number;
  shirt: number;
  shorts: number;
  shoes: number;
  band: number; // headband, wristbands, cap
  racket: number;
  hairStyle: 'short' | 'band' | 'cap';
};

export type Rig = { root: THREE.Group; apply(pose: Pose): void; triangles: number };

// One material for every character: clothing colours come from vertex colours.
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });

function paint(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, hex: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(paint(geo, hex), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// Total length of a capsule = len + 2 * r.
const capsule = (r: number, len: number, radial = 8) => new THREE.CapsuleGeometry(r, len, 3, radial);
const sphere = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
const cyl = (rt: number, rb: number, h: number, radial = 10) => new THREE.CylinderGeometry(rt, rb, h, radial);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const torus = (radius: number, tube: number) => new THREE.TorusGeometry(radius, tube, 8, 20);

export function createRig(v: RigVariant, x: number, facing: 1 | -1): Rig {
  const B = v.build;
  const root = new THREE.Group();
  root.position.set(x, 0, 0);
  root.rotation.y = facing === -1 ? Math.PI : 0;
  root.scale.setScalar(v.height / 1.8);
  const body = new THREE.Group();
  root.add(body);

  // Shorts (pelvis) stay with the body; the torso pivots above them.
  const shorts = add(body, cyl(0.16 * B, 0.175 * B, 0.24, 12), v.shorts, 0, BODY.hipY + 0.02, 0);
  shorts.scale.x = 0.74;

  const torso = new THREE.Group();
  torso.position.set(0, BODY.hipY, 0);
  torso.rotation.order = 'YXZ'; // Ry(-twist) * Rx(roll) * Rz(-lean), same as rotTorso in anim.ts
  body.add(torso);

  // Shirt torso (slightly flattened front to back), neck and head.
  const shirt = add(torso, capsule(0.155 * B, 0.16, 12), v.shirt, 0, 0.295, 0);
  shirt.scale.x = 0.72;
  add(torso, cyl(0.045, 0.052, 0.1, 8), v.skin, 0, 0.55, 0);

  const head = new THREE.Group();
  head.position.set(0, 0.56, 0);
  torso.add(head);
  add(head, sphere(0.115, 14, 10), v.skin, 0, 0.1, 0);
  add(head, sphere(0.014, 6, 4), 0x1c1c22, 0.105, 0.115, 0.042); // eyes
  add(head, sphere(0.014, 6, 4), 0x1c1c22, 0.105, 0.115, -0.042);
  // Hair: a cap tilted back so the face stays free.
  const hairCap = new THREE.SphereGeometry(0.123, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  hairCap.rotateZ(0.32);
  add(head, hairCap, v.hair, -0.012, 0.105, 0);
  if (v.hairStyle === 'band') {
    const band = add(head, torus(0.114, 0.021), v.band, 0, 0.148, 0);
    band.rotation.x = Math.PI / 2;
  } else if (v.hairStyle === 'cap') {
    add(head, cyl(0.122, 0.126, 0.045, 12), v.band, 0, 0.18, 0);
    add(head, box(0.16, 0.016, 0.17), v.band, 0.17, 0.166, 0);
  }

  // Arms: shoulder (yaw, tilt) -> elbow (bend) -> hand; the right arm carries the racket.
  const buildArm = (side: 1 | -1): { shoulder: THREE.Group; elbow: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, BODY.shoulderUp, side * BODY.shoulderZ);
    shoulder.rotation.order = 'YXZ'; // Ry(yaw) * Rx(tilt)
    torso.add(shoulder);
    add(shoulder, sphere(0.06 * B, 8, 6), v.shirt, 0, 0, 0);
    add(shoulder, capsule(0.058 * B, 0.1), v.shirt, 0, -0.06, 0);
    add(shoulder, capsule(0.047 * B, 0.2), v.skin, 0, -0.148, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -ARM.upper, 0);
    shoulder.add(elbow);
    add(elbow, capsule(0.04 * B, 0.176), v.skin, 0, -0.13, 0);
    add(elbow, cyl(0.046 * B, 0.046 * B, 0.055, 8), v.band, 0, -0.215, 0);
    add(elbow, sphere(0.042 * B, 8, 6), v.skin, 0, -0.265, 0);
    return { shoulder, elbow };
  };
  const armR = buildArm(1);
  const armL = buildArm(-1);

  // Racket in the right hand: handle, throat, frame and strings; the sweet spot is 0.42 m past the hand.
  const racket = new THREE.Group();
  racket.position.set(0, -0.265, 0);
  armR.elbow.add(racket);
  add(racket, cyl(0.016, 0.019, 0.22, 8), 0x23272e, 0, -0.07, 0);
  add(racket, cyl(0.016, 0.026, 0.085, 8), 0x23272e, 0, -0.2225, 0);
  add(racket, torus(0.155, 0.016), v.racket, 0, -0.42, 0);
  add(racket, box(0.006, 0.28, 0.006), 0xf2f2f2, 0, -0.42, 0);
  add(racket, box(0.28, 0.006, 0.006), 0xf2f2f2, 0, -0.42, 0);

  // Legs: hip (pitch, roll) -> knee (bend) -> shin, sock and shoe.
  const buildLeg = (side: 1 | -1): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(0, BODY.hipY, side * LEG.hipZ);
    body.add(hip);
    add(hip, capsule(0.07 * B, 0.3), v.skin, 0, -0.22, 0);
    add(hip, cyl(0.082 * B, 0.09 * B, 0.18, 10), v.shorts, 0, -0.09, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -LEG.thigh, 0);
    hip.add(knee);
    add(knee, capsule(0.052 * B, 0.326), v.skin, 0, -0.215, 0);
    add(knee, cyl(0.045, 0.04, 0.1, 8), 0xf2f2f2, 0, -0.335, 0);
    add(knee, box(0.25, 0.085, 0.1), v.shoes, 0.055, -0.46, 0);
    return { hip, knee };
  };
  const legR = buildLeg(1);
  const legL = buildLeg(-1);

  let triangles = 0;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      const g = mesh.geometry;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
  });

  return {
    root,
    triangles,
    apply(pose: Pose) {
      body.position.y = pose.rootY;
      torso.rotation.set(pose.torsoRoll, -pose.torsoTwist, -pose.torsoLean);
      head.rotation.set(0, -pose.headYaw, pose.headPitch);
      armR.shoulder.rotation.set(pose.armR.tilt, pose.armR.yaw, 0);
      armR.elbow.rotation.x = pose.armR.elbow;
      armL.shoulder.rotation.set(pose.armL.tilt, pose.armL.yaw, 0);
      armL.elbow.rotation.x = pose.armL.elbow;
      legR.hip.rotation.set(pose.legR.roll, 0, pose.legR.hip);
      legR.knee.rotation.z = -pose.legR.knee;
      legL.hip.rotation.set(pose.legL.roll, 0, pose.legL.hip);
      legL.knee.rotation.z = -pose.legL.knee;
    },
  };
}
