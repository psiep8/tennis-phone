// Puts a captured frame (joint positions) on any humanoid GLB with the usual bone names.
// Only bone DIRECTIONS are copied, so the character keeps its own proportions; feet stay on the ground.
import * as THREE from 'three';
import type { Frame } from './mocapClips.ts';
import { createAimer, type AimTarget, type HandRig } from './aim.ts';
export type { AimTarget, HandRig } from './aim.ts';
const V = THREE.Vector3;
type Q = THREE.Quaternion;
type Side = 'Left' | 'Right';

const NAMES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end',
  ...(['Left', 'Right'] as Side[]).flatMap((s) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => s + n))];

export type Retargeter = {
  /** ankleRest: ankle height of the source skeleton when standing (m); aim: mira di contatto (A1). */
  apply(frame: Frame, opts?: { ankleRest?: number; travel?: boolean; aim?: AimTarget }): void;
  /** Mani articolate: l'asse del manico sostituisce la direzione avambraccio->mano e abilita la mira rig-space. */
  setHands(h: HandRig): void;
};

// Orthonormal basis from a main axis and a second direction.
function basis(main: THREE.Vector3, second: THREE.Vector3): THREE.Quaternion {
  const y = main.clone().normalize();
  const z = second.clone().addScaledVector(y, -second.dot(y)).normalize();
  const x = new V().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
const swing = (parent: THREE.Quaternion, restDir: THREE.Vector3, dir: THREE.Vector3): THREE.Quaternion =>
  new THREE.Quaternion().setFromUnitVectors(restDir.clone().applyQuaternion(parent).normalize(), dir.clone().normalize()).multiply(parent);

/** `model` must be the loaded GLB scene in its rest pose, not yet added to any parent. */
export function createRetargeter(model: THREE.Object3D): Retargeter {
  model.updateMatrixWorld(true);
  const bones: Record<string, THREE.Object3D> = {};
  model.traverse((o) => {
    if (NAMES.includes(o.name)) bones[o.name] = o;
  });
  const missing = NAMES.filter((n) => !bones[n] && n !== 'head_end');
  if (missing.length) throw new Error(`Bones not found: ${missing.join(', ')}`);

  const restPos: Record<string, THREE.Vector3> = {};
  const restQ: Record<string, Q> = {};
  // Rest world quaternion of every node (the Armature included): never read the live world
  // transform at apply time, or a rotated/scaled holder would leak into the local bone quats.
  const restWorldQ = new Map<THREE.Object3D, Q>();
  model.traverse((o) => restWorldQ.set(o, o.getWorldQuaternion(new THREE.Quaternion())));
  for (const n of Object.keys(bones)) {
    restPos[n] = bones[n].getWorldPosition(new V());
    restQ[n] = restWorldQ.get(bones[n]) as Q;
  }
  const dir = (a: string, b: string): THREE.Vector3 => restPos[b].clone().sub(restPos[a]).normalize();
  const len = (a: string, b: string): number => restPos[a].distanceTo(restPos[b]);
  const hipsParent = bones.Hips.parent as THREE.Object3D;
  const toHipsLocal = hipsParent.matrixWorld.clone().invert();
  const pelvisRest = basis(dir('Hips', 'Spine'), dir('RightUpLeg', 'LeftUpLeg'));
  const chestRest = basis(dir('Spine', 'neck'), dir('RightArm', 'LeftArm'));
  const rigLeg = len('LeftUpLeg', 'LeftLeg') + len('LeftLeg', 'LeftFoot');
  let hand: HandRig | null = null;
  // Delta rotation (model space) of every posed bone; unposed bones follow their parent.
  const delta = new Map<THREE.Object3D, Q>();
  const parentDelta = (o: THREE.Object3D): THREE.Quaternion => {
    for (let p = o.parent; p && p !== model.parent; p = p.parent) {
      const d = delta.get(p);
      if (d) return d;
    }
    return new THREE.Quaternion();
  };
  const set = (name: string, d: THREE.Quaternion): void => {
    const bone = bones[name];
    const parent = bone.parent as THREE.Object3D;
    const parentRest = restQ[parent.name] ?? restWorldQ.get(parent) ?? new THREE.Quaternion();
    const parentPosed = (delta.get(parent) ?? parentDelta(bone)).clone().multiply(parentRest);
    bone.quaternion.copy(parentPosed.invert().multiply(d.clone().multiply(restQ[name])));
    delta.set(bone, d);
  };

  // --- A1: mira nello spazio del rig (aim.ts): piatto sulla palla, polso naturale, due mani, busto per le palle alte
  const aim = createAimer({
    model, get hand() { return hand; }, bone: (n) => bones[n]!, dir, len, deltaOf: (n) => delta.get(bones[n]!), set,
  });

  return {
    apply(frame, opts = {}) {
      delta.clear();
      // canonical (+x forward, +z right) -> model (+z forward, +x left)
      const p = (j: string): THREE.Vector3 => new V(-frame[j][2], frame[j][1], frame[j][0]);
      const d = (a: string, b: string): THREE.Vector3 => p(b).sub(p(a)).normalize();
      const srcLeg = p('lHip').distanceTo(p('lKnee')) + p('lKnee').distanceTo(p('lAnkle'));
      const k = rigLeg / srcLeg;

      const pelvis = basis(d('hips', 'chest'), d('rHip', 'lHip')).multiply(pelvisRest.clone().invert());
      const chest = basis(d('chest', 'neck'), d('rShoulder', 'lShoulder')).multiply(chestRest.clone().invert());
      set('Hips', pelvis);
      set('Spine02', pelvis.clone().slerp(chest, 0.34));
      set('Spine01', pelvis.clone().slerp(chest, 0.67));
      set('Spine', chest);
      const headDir = d('neck', 'head');
      const up = new V(0, 1, 0).applyQuaternion(chest);
      const neck = swing(chest, up, up.clone().add(headDir).normalize());
      set('neck', neck);
      set('Head', swing(neck, up.clone().applyQuaternion(chest.clone().invert()), headDir));

      // Upper + lower bone of a limb. The bend plane fixes the twist, which keeps shoulders and hips clean.
      const limb = (up0: string, lo: string, end: string, j: [string, string, string], parent: THREE.Quaternion, bendRest: THREE.Vector3): THREE.Quaternion => {
        const u = d(j[0], j[1]);
        const l = d(j[1], j[2]);
        const bend = l.clone().addScaledVector(u, -l.dot(u));
        const upper = swing(parent, dir(up0, lo), u);
        const w = THREE.MathUtils.smoothstep(bend.length(), 0.15, 0.55);
        if (w > 0) upper.slerp(basis(u, bend).multiply(basis(dir(up0, lo), bendRest).invert()), w);
        set(up0, upper);
        const lower = swing(upper, dir(lo, end), l);
        set(lo, lower);
        return lower;
      };
      for (const s of ['Left', 'Right'] as Side[]) {
        const c = s === 'Left' ? 'l' : 'r';
        // Clavicle: only the captured shrug/reach relative to a level shoulder line, at half strength.
        const level = new V(s === 'Left' ? 1 : -1, 0, 0).applyQuaternion(chest);
        const reach = d('neck', `${c}Shoulder`);
        const clav = new THREE.Quaternion().setFromUnitVectors(level, reach);
        const shoulder = new THREE.Quaternion().slerp(clav, 0.5).multiply(chest);
        set(`${s}Shoulder`, shoulder);
        const fore = limb(`${s}Arm`, `${s}ForeArm`, `${s}Hand`, [`${c}Shoulder`, `${c}Elbow`, `${c}Wrist`], shoulder, new V(0, 0, 1));
        // Right hand follows the captured wrist (racket shaft); left hand continues the forearm.
        // Con le mani articolate l'asse del manico (a riposo) sostituisce avambraccio->mano.
        const handDir = s === 'Right' && frame.rTip ? d('rWrist', 'rTip') : d(`${c}Elbow`, `${c}Wrist`);
        const restDir = s === 'Right' && hand ? hand.axisR : dir(`${s}ForeArm`, `${s}Hand`);
        set(`${s}Hand`, swing(fore, restDir, handDir));

        const shin = limb(`${s}UpLeg`, `${s}Leg`, `${s}Foot`, [`${c}Hip`, `${c}Knee`, `${c}Ankle`], pelvis, new V(0, 0, -1));
        // Foot: heading and pitch of the captured foot, measured from a flat foot.
        const rest = dir(`${s}Foot`, `${s}ToeBase`);
        const f = d(`${c}Ankle`, `${c}Toe`);
        const pitch = THREE.MathUtils.clamp(Math.asin(f.y) + 0.28 + Math.asin(rest.y), -1.3, 0.6);
        const flat = new V(f.x, 0, f.z).normalize().multiplyScalar(Math.cos(pitch));
        set(`${s}Foot`, swing(shin, rest, new V(flat.x, Math.sin(pitch), flat.z)));
      }

      // Root height: place the hips so that the lower ankle is as high above the ground as in the capture.
      const hipsDrop = (s: Side): number => {
        const at = (a: string, b: string): number => restPos[b].clone().sub(restPos[a]).applyQuaternion(delta.get(bones[a]) ?? pelvis).y;
        const hip = restPos[`${s}UpLeg`].clone().sub(restPos.Hips).applyQuaternion(pelvis).y;
        return hip + at(`${s}UpLeg`, `${s}Leg`) + at(`${s}Leg`, `${s}Foot`);
      };
      const ankle = opts.ankleRest ?? 0.08;
      const restAnkle = Math.min(restPos.LeftFoot.y, restPos.RightFoot.y);
      const y = Math.max(...(['Left', 'Right'] as Side[]).map((s) => restAnkle + (frame[s === 'Left' ? 'lAnkle' : 'rAnkle'][1] - ankle) * k - hipsDrop(s)));
      const travel = opts.travel === false ? 0 : k;
      const hips = new V(-frame.hips[2] * travel + restPos.Hips.x, y, frame.hips[0] * travel + restPos.Hips.z);
      bones.Hips.position.copy(hips.applyMatrix4(toHipsLocal));

      model.updateWorldMatrix(true, true);
      if (opts.aim && hand) aim(opts.aim);
    },
    setHands(h) {
      hand = h;
    },
  };

}
