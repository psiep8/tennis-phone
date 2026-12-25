// A1 — mira di contatto nello spazio del rig: centro del piatto sulla palla, polso naturale (A2), mano sinistra
// sul manico nel rovescio a due mani. Per le palle alte, se la clavicola non basta, si piega anche il busto verso
// la palla (spalle/busto) e la destra si ri-mira: la sinistra resta sul manico senza cambiare la posa del mocap.
import * as THREE from 'three';
import { HANDLE, HAND_TUCK, LEFT_HANDLE_OFFSET, RACKET_REACH, socketBasis } from './grip.ts';

const V = THREE.Vector3;
type Q = THREE.Quaternion;
const Q = THREE.Quaternion;

// Mani articolate (hands.ts): frame mano -> modello a riposo, scala (unità modello per metro di mano), raggi.
export type HandRig = { axisR: THREE.Vector3; quatR: THREE.Quaternion; quatL: THREE.Quaternion; km: number; mw: number };
/** Mira in spazio modello (unità del modello): target null = nessuna mira alla racchetta; twoHand = mano sinistra sul manico. */
export type AimTarget = { target: [number, number, number] | null; w: number; twoHand: boolean };

/** Ossa e trasformazioni del retargeter che servono alla mira. */
export type AimRig = {
  model: THREE.Object3D;
  readonly hand: HandRig | null;
  bone(name: string): THREE.Object3D;
  dir(a: string, b: string): THREE.Vector3;
  len(a: string, b: string): number;
  deltaOf(name: string): Q | undefined;
  set(name: string, d: Q): void;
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
  const pv = pole.clone().sub(S);
  const perp = pv.addScaledVector(dir, -pv.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0).addScaledVector(dir, dir.y);
  if (perp.lengthSq() < 1e-8) perp.set(1, 0, 0);
  perp.normalize();
  return { elbow: S.clone().addScaledVector(dir, l1 * cosA).addScaledVector(perp, l1 * sinA), wrist };
}

// Gira il punto `pt` attorno a `origin` verso il punto mancante `def` (lunghezza `need`): lo sposta di 1,2 volte il
// deficit, a passi di `step` unità del modello, al massimo `left` radianti. null se è già allineato.
function turnTo(origin: THREE.Vector3, pt: THREE.Vector3, def: THREE.Vector3, need: number, step: number, left: number): { q: Q; turn: number } | null {
  const raw = pt.clone().sub(origin);
  const cl = raw.length();
  const cur = raw.divideScalar(cl);
  const tgt = cur.clone().addScaledVector(def, Math.min(need * 1.2, step) / (cl * need)).normalize();
  const ang = cur.angleTo(tgt);
  if (ang <= 1e-4) return null;
  const turn = Math.min(ang, left);
  return { q: new Q().setFromUnitVectors(cur, cur.clone().lerp(tgt, turn / ang).normalize()), turn };
}

// Manico nel frame della mano (origine = polso): asse h, punto di presa c (dove stringono le dita, A2).
// c = presa nel frame del polso del template; la mano è infilata HAND_TUCK nell'avambraccio (hands.ts), quindi
// rispetto all'osso del palmo del personaggio la presa è c.y - HAND_TUCK.
const hR = HANDLE.R.h, cR = { x: HANDLE.R.c.x, y: HANDLE.R.c.y - HAND_TUCK, z: HANDLE.R.c.z };
const hL = HANDLE.L.h, cL = { x: HANDLE.L.c.x, y: HANDLE.L.c.y - HAND_TUCK, z: HANDLE.L.c.z };
// A2: verso della nocca dell'indice nel frame di ogni mano (per il bevel 6 della mano sinistra a due mani).
const kR = socketBasis('R').x, kL = socketBasis('L').x;
const v3 = (v: { x: number; y: number; z: number }): THREE.Vector3 => new V(v.x, v.y, v.z);

const CLAV_MAX = 0.6; // rad dalla posa del mocap (~34°): protrazione della spalla sinistra
const TORSO_MAX = 0.6; // rad dalla posa del mocap (~34°): piegata del busto verso la palla
const CLAV_STEP = 0.036; // unità del modello per giro (~4 cm sul giocatore)
const TORSO_STEP = 0.05; // unità del modello per giro (~5 cm sul giocatore)
const SPINE = ['Spine02', 'Spine01', 'Spine'] as const;
const ABOVE_HIPS = ['neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];

/** Restituisce la funzione di mira `aim(a)` legata alle ossa del retargeter. */
export function createAimer(rig: AimRig): (a: AimTarget) => void {
  const posM = (n: string): THREE.Vector3 => rig.model.worldToLocal(rig.bone(n).getWorldPosition(new V()));
  const update = (): void => { rig.model.updateWorldMatrix(true, true); };
  const frameOf = (d: Q, side: 'Left' | 'Right'): Q => d.clone().multiply(side === 'Right' ? rig.hand!.quatR : rig.hand!.quatL); // frame mano -> modello
  // A2: bevel 6 — la nocca dell'indice sinistro sta dalla parte opposta di quella destra, attorno al manico `axle`.
  const rollLeft = (d: Q, fR: Q, axle: THREE.Vector3): Q => {
    const fL = frameOf(d, 'Left');
    const kRw = v3(kR).applyQuaternion(fR);
    const want = kRw.addScaledVector(axle, -kRw.dot(axle)).normalize().negate();
    const cur = v3(kL).applyQuaternion(fL);
    cur.addScaledVector(axle, -cur.dot(axle)).normalize();
    const ang = Math.atan2(new V().crossVectors(cur, want).dot(axle), cur.dot(want));
    return new Q().setFromAxisAngle(axle, ang).multiply(d);
  };
  return (a: AimTarget): void => {
    if (!rig.hand) return;
    const hr = rig.hand;
    const km = hr.km;
    const T = a.target ? new V(a.target[0], a.target[1], a.target[2]) : null;
    let dArm = rig.deltaOf('RightArm') ?? new Q();
    let dFore = rig.deltaOf('RightForeArm') ?? new Q();
    let dHand = rig.deltaOf('RightHand') ?? new Q();
    const L1 = rig.len('RightArm', 'RightForeArm'), L2 = rig.len('RightForeArm', 'RightHand');
    // A2: presa naturale — la mano ruota attorno al manico finché il suo asse +Y (dita) resta nel piano
    // dell'avambraccio (proiezione perpendicolare al manico allineata a quella dell'avambraccio). Si applica già
    // alla posa del mocap: la rotazione attorno al manico ereditata dal mocap sceglieva lei la soluzione dell'IK.
    const naturalRoll = (d: Q, E: THREE.Vector3, W: THREE.Vector3): Q => {
      const f = frameOf(d, 'Right');
      const s = v3(hR).applyQuaternion(f).normalize();
      const hy = new V(0, 1, 0).applyQuaternion(f);
      const yp = hy.clone().addScaledVector(s, -hy.dot(s));
      const u = W.clone().sub(E).normalize();
      const up = u.clone().addScaledVector(s, -u.dot(s));
      if (yp.lengthSq() < 1e-6 || up.lengthSq() < 1e-6) return d;
      const ang = Math.atan2(new V().crossVectors(yp, up).dot(s), yp.dot(up));
      return new Q().setFromAxisAngle(s, ang).multiply(d);
    };
    // Destra: polso verso il punto che porta il centro del piatto sul bersaglio; l'asse del manico resta puntato lì.
    const aimRight = (): void => {
      if (!T) return;
      const target = T;
      for (let it = 0; it < 14; it++) {
        const S = posM('RightArm');
        const W = posM('RightHand');
        const E = posM('RightForeArm');
        const f0 = frameOf(dHand, 'Right');
        const head = W.clone().addScaledVector(v3(cR).applyQuaternion(f0), km)
          .addScaledVector(v3(hR).applyQuaternion(f0), RACKET_REACH * hr.mw);
        const want = W.clone().addScaledVector(target.clone().sub(head), a.w);
        const ik = twoBone(S, want, L1, L2, E);
        const dArmN = new Q().setFromUnitVectors(rig.dir('RightArm', 'RightForeArm').applyQuaternion(dArm), ik.elbow.clone().sub(S).normalize()).multiply(dArm);
        const dForeN = new Q().setFromUnitVectors(rig.dir('RightForeArm', 'RightHand').applyQuaternion(dFore), ik.wrist.clone().sub(ik.elbow).normalize()).multiply(dFore);
        let dHandN = dForeN.clone().multiply(dFore.clone().invert()).multiply(dHand); // la mano segue l'avambraccio
        const fN = frameOf(dHandN, 'Right');
        const shaft = v3(hR).applyQuaternion(fN);
        const soc = v3(cR).applyQuaternion(fN).multiplyScalar(km);
        const shaftWant = target.clone().sub(ik.wrist).sub(soc).normalize();
        dHandN = new Q().setFromUnitVectors(shaft, shaftWant).multiply(dHandN);
        dHandN = naturalRoll(dHandN, ik.elbow, ik.wrist);
        rig.set('RightArm', dArmN);
        rig.set('RightForeArm', dForeN);
        rig.set('RightHand', dHandN);
        dArm = dArmN; dFore = dForeN; dHand = dHandN;
        update();
      }
    };
    aimRight();
    // Sinistra: palmo sul manico 4.5 cm sopra la destra, stesso asse del manico e nocca dell'indice sul bevel 6,
    // cioè dalla parte opposta alla nocca della destra (bevel 2): le due mani avvolgono il manico da lati opposti.
    if (!a.twoHand) return;
    let dLA = rig.deltaOf('LeftArm') ?? new Q();
    let dLF = rig.deltaOf('LeftForeArm') ?? new Q();
    let dLH = rig.deltaOf('LeftHand') ?? new Q();
    const L1L = rig.len('LeftArm', 'LeftForeArm'), L2L = rig.len('LeftForeArm', 'LeftHand');
    let clavAng = 0, torsoAng = 0;
    for (let it = 0; it < (T ? 26 : 4); it++) {
      const SL = posM('LeftArm');
      const fR = frameOf(dHand, 'Right');
      const axle = v3(hR).applyQuaternion(fR).normalize();
      const palmT = posM('RightHand').addScaledVector(v3(cR).applyQuaternion(fR), km)
        .addScaledVector(axle, LEFT_HANDLE_OFFSET * hr.mw);
      const fL0 = frameOf(dLH, 'Left');
      const shaftL = v3(hL).applyQuaternion(fL0);
      dLH = rollLeft(new Q().setFromUnitVectors(shaftL, axle).multiply(dLH), fR, axle);
      const fLN = frameOf(dLH, 'Left');
      const offL = v3(cL).applyQuaternion(fLN).multiplyScalar(km);
      const wristWant = palmT.clone().sub(offL);
      // A2: gomito dalla parte del polso della mano (cuffia, -Y della mano): l'avambraccio entra nella mano
      // invece di attraversarla di lato.
      const cuffL = new V(0, -1, 0).applyQuaternion(fLN);
      const ikL = twoBone(SL, wristWant, L1L, L2L, wristWant.clone().addScaledVector(cuffL, 0.3));
      // Fuori portata: avvicina la spalla sinistra al punto mancante. Prima la clavicola, poi il busto.
      const def = wristWant.clone().sub(ikL.wrist), need = def.length();
      if (T && need > 0.001) {
        if (CLAV_MAX - clavAng > 1e-4) {
          const r = turnTo(posM('LeftShoulder'), SL, def, need, CLAV_STEP, CLAV_MAX - clavAng);
          if (r) {
            rig.set('LeftShoulder', r.q.multiply(rig.deltaOf('LeftShoulder') ?? new Q()));
            clavAng += r.turn;
            update();
            continue;
          }
        }
        if (TORSO_MAX - torsoAng > 1e-4) {
          // Busto verso la palla: Spine02, Spine01, Spine si piegano a 1/3, 2/3, 1 del giro; tutto ciò che sta
          // sopra (collo, testa, spalle, braccia) segue, poi la destra si ri-mira sul bersaglio.
          const r = turnTo(posM('Spine02'), SL, def, need, TORSO_STEP, TORSO_MAX - torsoAng);
          if (r) {
            for (let i = 0; i < SPINE.length; i++) {
              const d = rig.deltaOf(SPINE[i]!);
              if (d) rig.set(SPINE[i]!, new Q().slerpQuaternions(new Q(), r.q, (i + 1) / SPINE.length).multiply(d));
            }
            for (const n of ABOVE_HIPS) {
              const d = rig.deltaOf(n);
              if (d) rig.set(n, r.q.clone().multiply(d));
            }
            dArm = r.q.clone().multiply(dArm); dFore = r.q.clone().multiply(dFore); dHand = r.q.clone().multiply(dHand);
            dLA = r.q.clone().multiply(dLA); dLF = r.q.clone().multiply(dLF); dLH = r.q.clone().multiply(dLH);
            torsoAng += r.turn;
            update();
            aimRight();
            continue;
          }
        }
      }
      const dLAN = new Q().setFromUnitVectors(rig.dir('LeftArm', 'LeftForeArm').applyQuaternion(dLA), ikL.elbow.clone().sub(SL).normalize()).multiply(dLA);
      const dLFN = new Q().setFromUnitVectors(rig.dir('LeftForeArm', 'LeftHand').applyQuaternion(dLF), ikL.wrist.clone().sub(ikL.elbow).normalize()).multiply(dLF);
      dLH = dLFN.clone().multiply(dLF.clone().invert()).multiply(dLH);
      const fL2 = frameOf(dLH, 'Left');
      dLH = rollLeft(new Q().setFromUnitVectors(v3(hL).applyQuaternion(fL2), axle).multiply(dLH), fR, axle);
      rig.set('LeftArm', dLAN);
      rig.set('LeftForeArm', dLFN);
      rig.set('LeftHand', dLH);
      dLA = dLAN; dLF = dLFN;
      update();
    }
  };
}
