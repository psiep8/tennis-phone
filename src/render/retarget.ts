// Puts a captured frame (joint positions) on any humanoid GLB with the usual bone names.
// Only bone DIRECTIONS are copied, so the character keeps its own proportions; feet stay on the ground.
import * as THREE from 'three';
import type { Frame } from './mocapClips.ts';
import { HANDLE, HAND_TUCK, LEFT_HANDLE_OFFSET, RACKET_REACH, socketBasis } from './grip.ts';

const V = THREE.Vector3;
type Q = THREE.Quaternion;
type Side = 'Left' | 'Right';

// Mani articolate (hands.ts): frame mano -> modello a riposo, scala (unità modello per metro di mano), raggi.
export type HandRig = { axisR: THREE.Vector3; quatR: THREE.Quaternion; quatL: THREE.Quaternion; km: number; mw: number };
/** Mira in spazio modello (unità del modello): target null = nessuna mira alla racchetta; twoHand = mano sinistra sul manico. */
export type AimTarget = { target: [number, number, number] | null; w: number; twoHand: boolean };
const NAMES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end',
  ...(['Left', 'Right'] as Side[]).flatMap((s) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => s + n))];

export type Retargeter = {
  /** ankleRest: ankle height of the source skeleton when standing (m); aim: mira di contatto (A1). */
  apply(frame: Frame, opts?: { ankleRest?: number; travel?: boolean; aim?: AimTarget }): void;
  /** Mani articolate: l'asse del manico sostituisce la direzione avambraccio->mano e abilita la mira rig-space. */
  setHands(h: HandRig): void;
};

// IK a due ossa: gomito dalla parte di `pole`, polso il più vicino possibile a `want` (spazio modello).
function twoBone(S: THREE.Vector3, want: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3): { elbow: THREE.Vector3; wrist: THREE.Vector3 } {
  const d = want.clone().sub(S);
  const len = d.length() || 1e-6;
  const dir = d.divideScalar(len);
  const dist = Math.min(Math.max(len, Math.abs(l1 - l2) + 0.02), l1 + l2 - 0.004);
  const wrist = S.clone().addScaledVector(dir, dist);
  const cosA = Math.min(1, Math.max(-1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const perp = pole.clone().sub(S).addScaledVector(dir, -pole.clone().sub(S).dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0).addScaledVector(dir, dir.y);
  if (perp.lengthSq() < 1e-8) perp.set(1, 0, 0);
  perp.normalize();
  return { elbow: S.clone().addScaledVector(dir, l1 * cosA).addScaledVector(perp, l1 * sinA), wrist };
}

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
  // Manico nel frame della mano (origine = polso): asse h, punto di presa c (dove stringono le dita, A2).
  // c = presa nel frame del polso del template; la mano è infilata HAND_TUCK nell'avambraccio (hands.ts), quindi
  // rispetto all'osso del palmo del personaggio la presa è c.y - HAND_TUCK.
  const hR = HANDLE.R.h, cR = { x: HANDLE.R.c.x, y: HANDLE.R.c.y - HAND_TUCK, z: HANDLE.R.c.z };
  const hL = HANDLE.L.h, cL = { x: HANDLE.L.c.x, y: HANDLE.L.c.y - HAND_TUCK, z: HANDLE.L.c.z };
  // A2: verso della nocca dell'indice nel frame di ogni mano (per il bevel 6 della mano sinistra a due mani).
  const kR = socketBasis('R').x, kL = socketBasis('L').x;
  const v3 = (v: { x: number; y: number; z: number }): THREE.Vector3 => new V(v.x, v.y, v.z);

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

  // --- A1: mira nello spazio del rig (ossa vere, proporzioni del personaggio) ---
  const posM = (n: string): THREE.Vector3 => model.worldToLocal(bones[n]!.getWorldPosition(new V()));
  const frameOf = (d: THREE.Quaternion, side: Side): THREE.Quaternion => d.clone().multiply(side === 'Right' ? hand!.quatR : hand!.quatL); // frame mano -> modello
  function aim(a: AimTarget): void {
    if (!hand) return;
    const km = hand.km;
    const T = a.target ? new V(a.target[0], a.target[1], a.target[2]) : null;
    let dArm = delta.get(bones.RightArm) ?? new THREE.Quaternion();
    let dFore = delta.get(bones.RightForeArm) ?? new THREE.Quaternion();
    let dHand = delta.get(bones.RightHand) ?? new THREE.Quaternion();
    const S = posM('RightArm');
    const L1 = len('RightArm', 'RightForeArm'), L2 = len('RightForeArm', 'RightHand');
    // A2: presa naturale — la mano ruota attorno al manico finché il suo asse +Y (dita) resta nel piano
    // dell'avambraccio (proiezione perpendicolare al manico allineata a quella dell'avambraccio). Si applica già
    // alla posa del mocap: la rotazione attorno al manico ereditata dal mocap sceglieva lei la soluzione dell'IK.
    const naturalRoll = (d: THREE.Quaternion, E: THREE.Vector3, W: THREE.Vector3): THREE.Quaternion => {
      const f = frameOf(d, 'Right');
      const s = v3(hR).applyQuaternion(f).normalize();
      const hy = new V(0, 1, 0).applyQuaternion(f);
      const yp = hy.clone().addScaledVector(s, -hy.dot(s));
      const u = W.clone().sub(E).normalize();
      const up = u.clone().addScaledVector(s, -u.dot(s));
      if (yp.lengthSq() < 1e-6 || up.lengthSq() < 1e-6) return d;
      const ang = Math.atan2(new V().crossVectors(yp, up).dot(s), yp.dot(up));
      return new THREE.Quaternion().setFromAxisAngle(s, ang).multiply(d);
    };
    // Destra: polso verso il punto che porta il centro del piatto sul bersaglio; l'asse del manico resta puntato lì.
    for (let it = 0; T && it < 14; it++) {
      const W = posM('RightHand');
      const E = posM('RightForeArm');
      const f0 = frameOf(dHand, 'Right');
      const head = W.clone().addScaledVector(new V(cR.x, cR.y, cR.z).applyQuaternion(f0), km)
        .addScaledVector(new V(hR.x, hR.y, hR.z).applyQuaternion(f0), RACKET_REACH * hand.mw);
      const want = W.clone().addScaledVector(T.clone().sub(head), a.w);
      const ik = twoBone(S, want, L1, L2, E);
      const dArmN = new THREE.Quaternion().setFromUnitVectors(dir('RightArm', 'RightForeArm').applyQuaternion(dArm), ik.elbow.clone().sub(S).normalize()).multiply(dArm);
      const dForeN = new THREE.Quaternion().setFromUnitVectors(dir('RightForeArm', 'RightHand').applyQuaternion(dFore), ik.wrist.clone().sub(ik.elbow).normalize()).multiply(dFore);
      let dHandN = dForeN.clone().multiply(dFore.clone().invert()).multiply(dHand); // la mano segue l'avambraccio
      const fN = frameOf(dHandN, 'Right');
      const shaft = new V(hR.x, hR.y, hR.z).applyQuaternion(fN);
      const soc = new V(cR.x, cR.y, cR.z).applyQuaternion(fN).multiplyScalar(km);
      const shaftWant = T.clone().sub(ik.wrist).sub(soc).normalize();
      dHandN = new THREE.Quaternion().setFromUnitVectors(shaft, shaftWant).multiply(dHandN);
      dHandN = naturalRoll(dHandN, ik.elbow, ik.wrist);
      set('RightArm', dArmN);
      set('RightForeArm', dForeN);
      set('RightHand', dHandN);
      dArm = dArmN; dFore = dForeN; dHand = dHandN;
      model.updateWorldMatrix(true, true);
    }
    // Sinistra: palmo sul manico 4.5 cm sopra la destra, stesso asse del manico e nocca dell'indice sul bevel 6,
    // cioè dalla parte opposta alla nocca della destra (bevel 2): le due mani avvolgono il manico da lati opposti.
    if (!a.twoHand) return;
    let dLA = delta.get(bones.LeftArm) ?? new THREE.Quaternion();
    let dLF = delta.get(bones.LeftForeArm) ?? new THREE.Quaternion();
    let dLH = delta.get(bones.LeftHand) ?? new THREE.Quaternion();
    const L1L = len('LeftArm', 'LeftForeArm'), L2L = len('LeftForeArm', 'LeftHand');
    const rollLeft = (d: THREE.Quaternion, fR: THREE.Quaternion, axle: THREE.Vector3): THREE.Quaternion => {
      const fL = frameOf(d, 'Left');
      const kRn = v3(kR).applyQuaternion(fR).addScaledVector(axle, -v3(kR).applyQuaternion(fR).dot(axle)).normalize();
      const want = kRn.clone().negate();
      const cur = v3(kL).applyQuaternion(fL).addScaledVector(axle, -v3(kL).applyQuaternion(fL).dot(axle)).normalize();
      const ang = Math.atan2(new V().crossVectors(cur, want).dot(axle), cur.dot(want));
      return new THREE.Quaternion().setFromAxisAngle(axle, ang).multiply(d);
    };
    // A2: con la presa nel palmo la mano sinistra arriva al bersaglio solo se la spalla si protrae: la clavicola
    // ruota al massimo di CLAV_MAX (rad) verso il punto da raggiungere (come in un vero rovescio a due mani).
    const CLAV_MAX = 0.6; // ~34° dalla posa del mocap
    let clavAng = 0;
    for (let it = 0; it < (T ? 18 : 4); it++) {
      const SL = posM('LeftArm');
      const fR = frameOf(dHand, 'Right');
      const axle = new V(hR.x, hR.y, hR.z).applyQuaternion(fR).normalize();
      const palmT = posM('RightHand').addScaledVector(new V(cR.x, cR.y, cR.z).applyQuaternion(fR), km)
        .addScaledVector(axle, LEFT_HANDLE_OFFSET * hand.mw);
      const fL0 = frameOf(dLH, 'Left');
      const shaftL = new V(hL.x, hL.y, hL.z).applyQuaternion(fL0);
      dLH = rollLeft(new THREE.Quaternion().setFromUnitVectors(shaftL, axle).multiply(dLH), fR, axle);
      const fLN = frameOf(dLH, 'Left');
      const offL = new V(cL.x, cL.y, cL.z).applyQuaternion(fLN).multiplyScalar(km);
      const wristWant = palmT.clone().sub(offL);
      // A2: gomito dalla parte del polso della mano (cuffia, -Y della mano): l'avambraccio entra nella mano
      // invece di attraversarla di lato.
      const cuffL = new V(0, -1, 0).applyQuaternion(fLN);
      const ikL = twoBone(SL, wristWant, L1L, L2L, wristWant.clone().addScaledVector(cuffL, 0.3));
      // Fuori portata: avvicina la spalla sinistra al punto mancante (ruota la clavicola attorno alla sua base).
      const def = wristWant.clone().sub(ikL.wrist), need = def.length();
      if (T && need > 0.001 && CLAV_MAX - clavAng > 1e-4) {
        const base = posM('LeftShoulder');
        const cur = SL.clone().sub(base); const cl = cur.length(); cur.normalize();
        // Spalla verso il punto mancante: 1,2 volte il deficit, al massimo 3,6 cm per giro.
        const tgt = cur.clone().addScaledVector(def, Math.min(need * 1.2, 0.036) / (cl * need)).normalize();
        const ang = cur.angleTo(tgt);
        if (ang > 1e-4) {
          const turn = Math.min(ang, CLAV_MAX - clavAng);
          const step = cur.clone().lerp(tgt, turn / ang).normalize();
          const q = new THREE.Quaternion().setFromUnitVectors(cur, step);
          set('LeftShoulder', q.multiply(delta.get(bones.LeftShoulder) ?? new THREE.Quaternion()));
          clavAng += turn;
          model.updateWorldMatrix(true, true);
          continue;
        }
      }
      const dLAN = new THREE.Quaternion().setFromUnitVectors(dir('LeftArm', 'LeftForeArm').applyQuaternion(dLA), ikL.elbow.clone().sub(SL).normalize()).multiply(dLA);
      const dLFN = new THREE.Quaternion().setFromUnitVectors(dir('LeftForeArm', 'LeftHand').applyQuaternion(dLF), ikL.wrist.clone().sub(ikL.elbow).normalize()).multiply(dLF);
      dLH = dLFN.clone().multiply(dLF.clone().invert()).multiply(dLH);
      const fL2 = frameOf(dLH, 'Left');
      dLH = rollLeft(new THREE.Quaternion().setFromUnitVectors(new V(hL.x, hL.y, hL.z).applyQuaternion(fL2), axle).multiply(dLH), fR, axle);
      set('LeftArm', dLAN);
      set('LeftForeArm', dLFN);
      set('LeftHand', dLH);
      dLA = dLAN; dLF = dLFN;
      model.updateWorldMatrix(true, true);
    }
  }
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
