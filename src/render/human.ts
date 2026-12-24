// Realistic human character: a rigged GLB (Grab3D, CC0; see assets/CREDITS.md) driven by the pure poses.
// Canonical frame: +x forward, +y up, +z right. The model itself faces +Z with its left side at +X.
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
import { ARM, BODY, type ArmPose, type LegPose, type Pose, type Vec3 } from './anim.ts';
import { loadRacket } from './racket.ts';
import { createRetargeter } from './retarget.ts';
import { buildAvatar } from './avatar.ts';
import type { Character } from '../character/character.ts';
import type { Frame } from './mocapClips.ts';

export type HumanOptions = { url: string; x: number; facing: 1 | -1; racket: number; racketUrl?: string; avatar?: Character };
export type Human = {
  root: THREE.Group;
  apply(pose: Pose, blend?: number): void;
  applyFrame(frame: Frame, blend?: number): void;
  /** Mix: u = 0 procedural pose, u = 1 mocap frame (used while running). */
  applyMix(pose: Pose, frame: Frame, u: number): void;
  triangles: number;
};

const HEIGHT = 1.8; // every character is scaled to the reference height the pose math assumes
const UP = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const A = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2); // canonical frame -> model frame
const A_INV = A.clone().invert();
const IDENTITY = new THREE.Quaternion();
const BONES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
// Bones driven by the mocap retargeter (includes the toes); used for the 0.12 s cross-fade.
const RIG_BONES = [...BONES, 'LeftToeBase', 'RightToeBase'];
// Bones that the procedural poses do not touch: reset to rest so a previous mocap frame cannot bend the torso.
const REST_BONES = ['Spine02', 'Spine01', 'Spine', 'LeftShoulder', 'RightShoulder', 'LeftToeBase', 'RightToeBase'];

// Torso delta in canonical space: lean forward, twist right, roll right, pitch head up.
function qc(lean: number, twist: number, roll: number, pitch = 0): THREE.Quaternion {
  return new THREE.Quaternion()
    .setFromAxisAngle(UP, -twist)
    .multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, roll))
    .multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, pitch - lean));
}
const qm = (lean: number, twist: number, roll: number, pitch = 0): THREE.Quaternion => A.clone().multiply(qc(lean, twist, roll, pitch)).multiply(A_INV);

const toM = (v: Vec3): THREE.Vector3 => new THREE.Vector3(-v.z, v.y, v.x); // canonical -> model frame
const dirArm = (yaw: number, tilt: number): Vec3 => ({ x: -Math.sin(tilt) * Math.sin(yaw), y: -Math.cos(tilt), z: -Math.sin(tilt) * Math.cos(yaw) });
const dirLeg = (hip: number, roll: number): Vec3 => ({ x: Math.sin(hip), y: -Math.cos(hip) * Math.cos(roll), z: -Math.cos(hip) * Math.sin(roll) });

export function makeRacket(color: number): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.85 });
  const strings = new THREE.MeshStandardMaterial({ color: 0xf1f1f1, roughness: 0.9 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, sx = 1, sy = 1): void => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, 0);
    m.scale.set(sx, sy, 1);
    m.castShadow = true;
    g.add(m);
  };
  add(new THREE.CylinderGeometry(0.017, 0.02, 0.2, 10), dark, 0, 0.03); // grip
  add(new THREE.CylinderGeometry(0.013, 0.017, 0.14, 8), frame, 0, 0.2); // shaft
  add(new THREE.TorusGeometry(0.13, 0.012, 8, 28), frame, 0, 0.42, 0.86, 1.18); // oval head around the sweet spot
  for (const x of [-0.055, 0, 0.055]) add(new THREE.BoxGeometry(0.004, x === 0 ? 0.3 : 0.26, 0.004), strings, x, 0.42);
  for (const y of [-0.08, 0, 0.08]) add(new THREE.BoxGeometry(y === 0 ? 0.22 : 0.19, 0.004, 0.004), strings, 0, 0.42 + y);
  return g;
}

export async function createHuman(scene: THREE.Scene, opts: HumanOptions): Promise<Human> {
  const gltf = await gltfLoader().loadAsync(opts.url);
  const model = gltf.scene;
  model.updateMatrixWorld(true);
  // Retargeter first: it needs the model in its rest pose, not yet added to any parent.
  const rig = createRetargeter(model);
  const box = new THREE.Box3().setFromObject(model);
  const scale = HEIGHT / (box.max.y - box.min.y);

  const bones: Record<string, THREE.Bone> = {};
  let triangles = 0;
  model.traverse((o) => {
    const b = o as THREE.Bone;
    if (b.isBone && BONES.includes(b.name)) bones[b.name] = b;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.frustumCulled = false; // the skinned bounds never follow the pose
      const g = mesh.geometry;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
  });
  for (const n of BONES) if (!bones[n]) throw new Error(`Bone ${n} not found in ${opts.url}`);

  // F10: the modular character replaces the baked single mesh (same skeleton, same bone names).
  let avatarTris = 0;
  if (opts.avatar) {
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.visible = false;
    });
    model.updateMatrixWorld(true);
    const built = buildAvatar({
      joint: (name) => (model.getObjectByName(name) ?? model).getWorldPosition(new THREE.Vector3()),
      attach: (mesh, bone) => {
        (model.getObjectByName(bone) as THREE.Object3D).attach(mesh);
      },
    }, opts.avatar);
    avatarTris = built.triangles;
  }

  // Rest pose in model space (unscaled, before the model goes into the holder).
  const restPos: Record<string, THREE.Vector3> = {};
  const restQ: Record<string, THREE.Quaternion> = {};
  for (const n of BONES) {
    restPos[n] = bones[n].getWorldPosition(new THREE.Vector3());
    restQ[n] = bones[n].getWorldQuaternion(new THREE.Quaternion());
  }
  const restObjs: THREE.Object3D[] = [];
  const restLocal: THREE.Quaternion[] = [];
  for (const n of REST_BONES) {
    const o = model.getObjectByName(n);
    if (o) {
      restObjs.push(o);
      restLocal.push(o.quaternion.clone());
    }
  }
  const armature = bones.Hips.parent as THREE.Object3D;
  const armatureRestQ = armature.getWorldQuaternion(new THREE.Quaternion());
  const armatureScale = armature.getWorldScale(new THREE.Vector3()).y;
  const hipsRestLocal = bones.Hips.position.clone();

  const seg = (a: string, b: string): { dir: THREE.Vector3; len: number } => {
    const d = restPos[b].clone().sub(restPos[a]);
    return { dir: d.clone().normalize(), len: d.length() };
  };
  const armSeg = (p: 'Left' | 'Right') => ({ upper: seg(`${p}Arm`, `${p}ForeArm`), lower: seg(`${p}ForeArm`, `${p}Hand`) });
  const legSeg = (p: 'Left' | 'Right') => ({ upper: seg(`${p}UpLeg`, `${p}Leg`), lower: seg(`${p}Leg`, `${p}Foot`) });
  const arms = { Left: armSeg('Left'), Right: armSeg('Right') };
  const legs = { Left: legSeg('Left'), Right: legSeg('Right') };

  const root = new THREE.Group();
  root.position.set(opts.x, 0, 0);
  root.rotation.y = opts.facing === 1 ? Math.PI / 2 : -Math.PI / 2; // model faces +Z -> face +x or -x
  root.scale.setScalar(scale);
  root.add(model);
  scene.add(root);

  let racket: THREE.Group;
  try {
    racket = opts.racketUrl ? await loadRacket(opts.racketUrl) : makeRacket(opts.racket);
  } catch {
    racket = makeRacket(opts.racket); // procedural fallback if the model file is missing
  }
  model.add(racket);

  // Pose a bone by its world-space delta rotation D (posed world quat = D * rest world quat).
  const setBone = (name: string, dParent: THREE.Quaternion, parentRestQ: THREE.Quaternion, d: THREE.Quaternion): void => {
    const parentWorld = dParent.clone().multiply(parentRestQ);
    bones[name].quaternion.copy(parentWorld.invert().multiply(d.clone().multiply(restQ[name])));
  };

  // Cross-fade helper: save local bone transforms and the racket, then blend toward the new pose.
  const rigBones = RIG_BONES.map((n) => model.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o);
  const saved = new Map<THREE.Object3D, { q: THREE.Quaternion; p: THREE.Vector3 }>();
  const oldRacketP = new THREE.Vector3();
  const oldRacketQ = new THREE.Quaternion();
  const capture = (): void => {
    for (const b of rigBones) saved.set(b, { q: b.quaternion.clone(), p: b.position.clone() });
    oldRacketP.copy(racket.position);
    oldRacketQ.copy(racket.quaternion);
  };
  const blendFrom = (u: number): void => {
    for (const b of rigBones) {
      const s = saved.get(b);
      if (!s) continue;
      b.quaternion.slerpQuaternions(s.q, b.quaternion, u);
      b.position.lerpVectors(s.p, b.position, u);
    }
    racket.position.lerpVectors(oldRacketP, racket.position, u);
    racket.quaternion.slerpQuaternions(oldRacketQ, racket.quaternion, u);
  };

  function setFrame(frame: Frame): void {
    rig.apply(frame, { travel: false });
    const { grip, dir } = rig.racket();
    racket.position.copy(grip);
    racket.quaternion.setFromUnitVectors(UP, dir);
  }
  function applyFrame(frame: Frame, blend = 1): void {
    if (blend < 1) capture();
    setFrame(frame);
    if (blend < 1) blendFrom(blend);
  }

  function setPose(pose: Pose): void {
      for (let i = 0; i < restObjs.length; i++) restObjs[i]!.quaternion.copy(restLocal[i]!);
      const { torsoLean: L, torsoTwist: T, torsoRoll: R, headPitch: HP, headYaw: HY } = pose;
      const drop = new THREE.Vector3(0, pose.rootY, 0);
      bones.Hips.position.copy(hipsRestLocal).add(drop.clone().applyQuaternion(armatureRestQ.clone().invert()).divideScalar(armatureScale));

      // The whole torso turns at the hips, exactly like the rigid torso the pose math assumes,
      // so the shoulders land where the arm IK expects them. Spine bones keep their rest pose.
      const dHips = qm(L, T, R);
      const dSp = dHips;
      const dNeck = dSp.clone().multiply(qm(0, HY * 0.4, 0, HP * 0.4));
      const dHead = dNeck.clone().multiply(qm(0, HY * 0.6, 0, HP * 0.6));
      setBone('Hips', IDENTITY, armatureRestQ, dHips);
      setBone('neck', dSp, restQ.Spine, dNeck);
      setBone('Head', dNeck, restQ.neck, dHead);

      // Arms: the canonical chain (the one the pose IK solved for) fixes where the racket goes.
      // The mesh shoulder and elbow are steered toward that chain, so the hand holds the grip and
      // the racket head lands exactly on the pose's sweet spot.
      const torsoQ = qc(L, T, R);
      const solveArm = (p: 'Left' | 'Right', a: ArmPose, side: 1 | -1): { wrist: THREE.Vector3; dir: THREE.Vector3 } => {
        const u1 = toM(new THREE.Vector3(dirArm(a.yaw, a.tilt).x, dirArm(a.yaw, a.tilt).y, dirArm(a.yaw, a.tilt).z).applyQuaternion(torsoQ));
        const u2 = toM(new THREE.Vector3(dirArm(a.yaw, a.tilt + a.elbow).x, dirArm(a.yaw, a.tilt + a.elbow).y, dirArm(a.yaw, a.tilt + a.elbow).z).applyQuaternion(torsoQ));
        // Canonical poses live in the 1.80 m reference space; model-local units are 1 / scale of that.
        const canonShoulder = toM(new THREE.Vector3(0, BODY.shoulderUp, side * BODY.shoulderZ).applyQuaternion(torsoQ).add(new THREE.Vector3(0, BODY.hipY + pose.rootY, 0))).divideScalar(scale);
        const canonElbow = canonShoulder.clone().addScaledVector(u1, ARM.upper / scale);
        const canonWrist = canonElbow.clone().addScaledVector(u2, ARM.lower / scale);

        const realShoulder = restPos.Hips.clone().add(drop).add(restPos[`${p}Arm`].clone().sub(restPos.Hips).applyQuaternion(dSp));
        // Roll the elbow around the shoulder-wrist axis toward the swinging side: open, readable arms.
        const axis = canonWrist.clone().sub(realShoulder).normalize();
        const raw = canonElbow.clone().sub(realShoulder);
        const optA = raw.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(axis, 0.55));
        const optB = raw.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(axis, -0.55));
        const pushed = side > 0 ? (optA.x < optB.x ? optA : optB) : optA.x > optB.x ? optA : optB; // model right is -x
        const toElbow = pushed.normalize();
        const dArm = new THREE.Quaternion().setFromUnitVectors(arms[p].upper.dir.clone().applyQuaternion(dSp), toElbow).multiply(dSp);
        setBone(`${p}Arm`, dSp, restQ[`${p}Shoulder`], dArm); // the clavicle is untouched, so its delta is dSp
        const realElbow = realShoulder.addScaledVector(toElbow, arms[p].upper.len);
        const toWrist = canonWrist.clone().sub(realElbow).normalize();
        const dFore = new THREE.Quaternion().setFromUnitVectors(arms[p].lower.dir.clone().applyQuaternion(dArm), toWrist).multiply(dArm);
        setBone(`${p}ForeArm`, dArm, restQ[`${p}Arm`], dFore);
        setBone(`${p}Hand`, dFore, restQ[`${p}ForeArm`], dFore); // hand continues the forearm
        return { wrist: canonWrist, dir: u2 };
      };
      const right = solveArm('Right', pose.armR, 1);
      solveArm('Left', pose.armL, -1);
      // The grip sits in the palm (the wrist) and the head centre (local y = 0.42) lands on the IK sweet spot.
      // The shaft follows the forearm and the string bed faces forward, like a real swing.
      racket.position.copy(right.wrist);
      const yAxis = right.dir.clone().normalize();
      const fwd = toM(new THREE.Vector3(1, 0, 0).applyQuaternion(torsoQ));
      const zAxis = fwd.addScaledVector(yAxis, -fwd.dot(yAxis));
      if (zAxis.lengthSq() < 0.04) zAxis.copy(UP).addScaledVector(yAxis, -yAxis.y);
      zAxis.normalize();
      const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
      racket.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));

      // Legs: thigh and shin follow the pose angles; the sole stays flat.
      const solveLeg = (p: 'Left' | 'Right', l: LegPose): void => {
        const u1 = toM(dirLeg(l.hip, l.roll)).applyQuaternion(dHips);
        const u2 = toM(dirLeg(l.hip - l.knee, l.roll)).applyQuaternion(dHips);
        const dUp = new THREE.Quaternion().setFromUnitVectors(legs[p].upper.dir.clone().applyQuaternion(dHips), u1).multiply(dHips);
        setBone(`${p}UpLeg`, dHips, restQ.Hips, dUp);
        const dLeg = new THREE.Quaternion().setFromUnitVectors(legs[p].lower.dir.clone().applyQuaternion(dUp), u2).multiply(dUp);
        setBone(`${p}Leg`, dUp, restQ[`${p}UpLeg`], dLeg);
        setBone(`${p}Foot`, dLeg, restQ[`${p}Leg`], IDENTITY);
      };
      solveLeg('Left', pose.legL);
      solveLeg('Right', pose.legR);
  }

  function apply(pose: Pose, blend = 1): void {
    if (blend < 1) capture();
    setPose(pose);
    if (blend < 1) blendFrom(blend);
  }

  return {
    root,
    triangles: opts.avatar ? avatarTris : triangles,
    applyFrame,
    apply,
    applyMix(pose, frame, u) {
      if (u <= 0) return apply(pose, 1);
      if (u >= 1) return applyFrame(frame, 1);
      capture(); // previous on-screen skeleton
      setPose(pose); // procedural target
      capture(); // cross-fade from the procedural pose toward the mocap frame
      setFrame(frame);
      blendFrom(u);
    },
  };
}
