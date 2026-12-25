// A1 — mira di contatto nello spazio del rig: centro del piatto sulla palla, polso naturale (A2), sinistra sul manico.
// Per le palle alte, se la clavicola non basta, si piega anche il busto e la destra si ri-mira. La mira entra con w senza salti.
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

// Parte di `v` perpendicolare a `d` (unitaria); se `v` è parallelo a `d` una perpendicolare qualsiasi.
const side = (v: THREE.Vector3, d: THREE.Vector3): THREE.Vector3 => {
  const p = v.clone().addScaledVector(d, -v.dot(d));
  if (p.lengthSq() > 1e-6) return p.normalize();
  const q = new V(0, 1, 0).cross(d);
  return q.lengthSq() > 1e-6 ? q.normalize() : new V(1, 0, 0).cross(d).normalize();
};

// IK a due ossa: gomito dalla parte di `pole`, polso il più vicino possibile a `want` (spazio modello).
function twoBone(S: THREE.Vector3, want: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3): { elbow: THREE.Vector3; wrist: THREE.Vector3 } {
  const d = want.clone().sub(S), len = d.length() || 1e-6, dir = d.divideScalar(len);
  const dist = Math.min(Math.max(len, Math.abs(l1 - l2) + 0.02), l1 + l2 - 0.004);
  const cosA = Math.min(1, Math.max(-1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const pv = pole.clone().sub(S), perp = pv.addScaledVector(dir, -pv.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0).addScaledVector(dir, dir.y);
  if (perp.lengthSq() < 1e-8) perp.set(1, 0, 0);
  perp.normalize();
  const elbow = S.clone().addScaledVector(dir, l1 * cosA).addScaledVector(perp, l1 * Math.sqrt(Math.max(0, 1 - cosA * cosA)));
  return { elbow, wrist: S.clone().addScaledVector(dir, dist) };
}

// Gira il punto `pt` attorno a `origin` verso il punto mancante `def` (lunghezza `need`): lo sposta di 1,2 volte il
// deficit, a passi di `step` unità del modello, al massimo `left` radianti. null se è già allineato.
function turnTo(origin: THREE.Vector3, pt: THREE.Vector3, def: THREE.Vector3, need: number, step: number, left: number): { q: Q; turn: number } | null {
  const raw = pt.clone().sub(origin), cl = raw.length(), cur = raw.divideScalar(cl);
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
// Gomito sinistro: vicino alla linea spalla-polso (componente perpendicolare voluta sotto ELBOW_LO) vale la
// direzione portata dal frame prima; sopra ELBOW_HI vale quella voluta. I gomiti ruotano al massimo di ELBOW_TURN
// per passo. Mira piena già a w = U_FULL (un passo prima del contatto: al contatto la posa mirata è esatta).
const ELBOW_LO = 0.25, ELBOW_HI = 0.65;
const ELBOW_TURN = 0.2; // rad (~11°) per passo di 1/240 s (~5 cm di gomito)
const ROLL_TURN = 0.3; // rad (~17°): passo massimo del rollio della mano verso quello naturale
const U_FULL = 0.96;

// Direzione del gomito sinistro perpendicolare a `dir` (spalla -> polso): segue `want`, ma vicino alla linea
// spalla-polso tiene la direzione portata dal frame prima (ELBOW_LO/HI); la rotazione è limitata a ELBOW_TURN.
function elbowDir(dir: THREE.Vector3, want: THREE.Vector3, prev: THREE.Vector3 | null): THREE.Vector3 {
  const wp = want.clone().addScaledVector(dir, -want.dot(dir)), wl = wp.length();
  const bp = prev ? prev.clone().addScaledVector(dir, -prev.dot(dir)) : null;
  const base = bp && bp.length() > 0.2 ? bp.normalize() : null;
  const k = THREE.MathUtils.smoothstep(wl, ELBOW_LO, ELBOW_HI);
  const cand = wl > 1e-3 ? wp.divideScalar(wl) : base ?? side(new V(0, -1, 0), dir);
  if (!base) return cand;
  const mix = base.clone().multiplyScalar(1 - k).addScaledVector(cand, k);
  const p = mix.lengthSq() > 1e-4 ? mix.normalize() : base.clone();
  const ang = base.angleTo(p);
  return ang > ELBOW_TURN ? base.clone().lerp(p, ELBOW_TURN / ang).normalize() : p;
}

// Rotazione da `a` verso `b` a peso t lungo l'arco più corto, stabile anche quasi opposti: il quarto di giro
// a -> (a+b) ha ampiezza ≤ 90°, quindi asse e angolo non si ribaltano.
function aimRot(a: THREE.Vector3, b: THREE.Vector3, t: number): Q {
  const m = a.clone().add(b);
  if (m.lengthSq() < 1e-8) {
    const ax = new V(0, 1, 0).cross(a);
    return new Q().setFromAxisAngle((ax.lengthSq() > 1e-6 ? ax : new V(1, 0, 0).cross(a)).normalize(), Math.PI * t);
  }
  const q = new Q().setFromUnitVectors(a, m.normalize()), s = Math.hypot(q.x, q.y, q.z);
  return s < 1e-8 ? new Q() : new Q().setFromAxisAngle(new V(q.x, q.y, q.z).divideScalar(s), 4 * Math.atan2(s, q.w) * t);
}
const aimPath = (a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 => a.clone().applyQuaternion(aimRot(a, b, t));

/** Restituisce la funzione di mira `aim(a)` legata alle ossa del retargeter. */
export function createAimer(rig: AimRig): (a: AimTarget) => void {
  const posM = (n: string): THREE.Vector3 => rig.model.worldToLocal(rig.bone(n).getWorldPosition(new V()));
  const update = (): void => { rig.model.updateWorldMatrix(true, true); };
  const frameOf = (d: Q, sd: 'Left' | 'Right'): Q => d.clone().multiply(sd === 'Right' ? rig.hand!.quatR : rig.hand!.quatL); // frame mano -> modello
  // A2: bevel 6 — la nocca dell'indice sinistro sta dalla parte opposta di quella destra, attorno al manico `axle`.
  const rollLeft = (d: Q, fR: Q, axle: THREE.Vector3): Q => {
    const kRw = v3(kR).applyQuaternion(fR), want = kRw.addScaledVector(axle, -kRw.dot(axle)).normalize().negate();
    const cur = v3(kL).applyQuaternion(frameOf(d, 'Left'));
    cur.addScaledVector(axle, -cur.dot(axle)).normalize();
    return new Q().setFromAxisAngle(axle, Math.atan2(new V().crossVectors(cur, want).dot(axle), cur.dot(want))).multiply(d);
  };
  const shaftOf = (d: Q): THREE.Vector3 => v3(hR).applyQuaternion(frameOf(d, 'Right')).normalize();
  // Stato tra un frame e l'altro: verso del giro del manico, rollio naturale, direzioni dei gomiti.
  const prev: { turn: Q | null; rollAng: number | null; rollRaw: number; rollOff: number; rollU: number; elbowR: THREE.Vector3 | null; elbowL: THREE.Vector3 | null } = { turn: null, rollAng: null, rollRaw: 0, rollOff: 0, rollU: 0, elbowR: null, elbowL: null };
  let open = false, prevW = 0, prevT: THREE.Vector3 | null = null, lastHy: THREE.Vector3 | null = null; // dita della mano del frame prima
  return (a: AimTarget): void => {
    if (!rig.hand) return;
    let carryR = prev.elbowR, carryL = prev.elbowL; // gomiti portati dal frame prima: un solo passo di limite per frame
    const hr = rig.hand, km = hr.km;
    const w = Math.min(1, Math.max(0, a.w));
    const T = a.target ? new V(a.target[0], a.target[1], a.target[2]) : null;
    const dArm0 = (rig.deltaOf('RightArm') ?? new Q()).clone(), dFore0 = (rig.deltaOf('RightForeArm') ?? new Q()).clone(), dHand0 = (rig.deltaOf('RightHand') ?? new Q()).clone();
    let dArm = dArm0.clone(), dFore = dFore0.clone(), dHand = dHand0.clone();
    let torsoQ = new Q(); // rotazione del busto accumulata nella mira
    if (!T || w <= 0) open = false;
    const L1 = rig.len('RightArm', 'RightForeArm'), L2 = rig.len('RightForeArm', 'RightHand');
    // A2: presa naturale — la mano ruota attorno al manico finché il suo asse +Y (dita) resta nel piano
    // dell'avambraccio (proiezione perpendicolare al manico allineata a quella dell'avambraccio), già sulla posa
    // del mocap: la rotazione attorno al manico ereditata dal mocap sceglieva lei la soluzione dell'IK.
    const naturalRoll = (d: Q, E: THREE.Vector3, W: THREE.Vector3): Q => {
      const f = frameOf(d, 'Right'), s = v3(hR).applyQuaternion(f).normalize();
      const hy = new V(0, 1, 0).applyQuaternion(f), yp = hy.clone().addScaledVector(s, -hy.dot(s));
      const u = W.clone().sub(E).normalize(), up = u.clone().addScaledVector(s, -u.dot(s));
      if (yp.lengthSq() < 1e-6 || up.lengthSq() < 1e-6) return d;
      return new Q().setFromAxisAngle(s, Math.atan2(new V().crossVectors(yp, up).dot(s), yp.dot(up))).multiply(d);
    };
    // Stato della mira all'inizio del frame (letto dalla destra a ogni ri-mira).
    const st0 = { turn: prev.turn, rollAng: prev.rollAng, rollRaw: prev.rollRaw, rollOff: prev.rollOff, rollU: prev.rollU, elbowR: prev.elbowR, open, prevW, prevT };
    // Destra: mira piena (w=1) con la solita iterazione dalla posa del mocap col busto già piegato: polso verso
    // il punto che porta il centro del piatto sul bersaglio, manico puntato lì, polso naturale. Sotto U_FULL la
    // mira entra per gradi (polso, gomito, manico e mano dal mocap alla posa mirata); da U_FULL in su vale
    // la posa mirata esatta.
    const aimRight = (): void => {
      if (!T || w <= 0) return;
      // La destra si ri-mira più volte nello stesso frame (busto piegato): lo stato portato avanti nel tempo
      // riparte ogni volta da quello del frame prima, così avanza di un passo per frame.
      prev.turn = st0.turn; prev.rollAng = st0.rollAng; prev.rollRaw = st0.rollRaw; prev.rollOff = st0.rollOff; prev.rollU = st0.rollU;
      prev.elbowR = st0.elbowR; open = st0.open; prevW = st0.prevW; prevT = st0.prevT; carryR = prev.elbowR;
      const target = T;
      const bArm = torsoQ.clone().multiply(dArm0), bFore = torsoQ.clone().multiply(dFore0), bHand = torsoQ.clone().multiply(dHand0);
      rig.set('RightArm', bArm); rig.set('RightForeArm', bFore); rig.set('RightHand', bHand); update();
      const S = posM('RightArm'), W0 = posM('RightHand'), E0 = posM('RightForeArm'), s0 = shaftOf(bHand);
      let aArm = bArm.clone(), aFore = bFore.clone(), aHand = bHand.clone();
      for (let it = 0; it < 14; it++) {
        const W = posM('RightHand'), E = posM('RightForeArm'), f0 = frameOf(aHand, 'Right');
        const head = W.clone().addScaledVector(v3(cR).applyQuaternion(f0), km).addScaledVector(v3(hR).applyQuaternion(f0), RACKET_REACH * hr.mw);
        const ik = twoBone(S, W.clone().add(target).sub(head), L1, L2, E);
        const dArmN = new Q().setFromUnitVectors(rig.dir('RightArm', 'RightForeArm').applyQuaternion(aArm), ik.elbow.clone().sub(S).normalize()).multiply(aArm);
        const dForeN = new Q().setFromUnitVectors(rig.dir('RightForeArm', 'RightHand').applyQuaternion(aFore), ik.wrist.clone().sub(ik.elbow).normalize()).multiply(aFore);
        let dHandN = dForeN.clone().multiply(aFore.clone().invert()).multiply(aHand); // la mano segue l'avambraccio
        const fN = frameOf(dHandN, 'Right');
        const shaftWant = target.clone().sub(ik.wrist).sub(v3(cR).applyQuaternion(fN).multiplyScalar(km)).normalize();
        dHandN = new Q().setFromUnitVectors(v3(hR).applyQuaternion(fN), shaftWant).multiply(dHandN);
        dHandN = naturalRoll(dHandN, ik.elbow, ik.wrist);
        rig.set('RightArm', dArmN); rig.set('RightForeArm', dForeN); rig.set('RightHand', dHandN);
        aArm = dArmN; aFore = dForeN; aHand = dHandN; update();
      }
      if (w >= U_FULL) {
        prev.elbowR = posM('RightForeArm').sub(S).normalize(); // la direzione portata resta quella mirata
        prev.rollAng = null; // il rollio riparte dalla posa mirata quando la mira scende
        lastHy = new V(0, 1, 0).applyQuaternion(frameOf(aHand, 'Right'));
        dArm = aArm; dFore = aFore; dHand = aHand; return;
      }
      const WF = posM('RightHand'), EF = posM('RightForeArm'), sF = shaftOf(aHand);
      // Nuova finestra se si riapre, se il bersaglio si sposta di oltre 0,6 o w salta di 0,5 in un frame.
      const fresh = !open || !prevT || prevT.distanceTo(T) > 0.6 || Math.abs(w - prevW) > 0.5;
      if (fresh) {
        prev.turn = null; prev.rollAng = null; prev.elbowR = null; prev.elbowL = null; carryR = null; carryL = null;
      }
      open = true; prevT = T.clone(); prevW = w;
      const u = Math.min(1, w / U_FULL), du = fresh ? 0 : u - prev.rollU; // passo di u (0 all'apertura)
      const rem = du > 1e-4 ? Math.max(1, (1 - u) / du) : 1e9; // passi che restano fino a mira piena
      const e0d = E0.clone().sub(S).normalize(), eFd = EF.clone().sub(S).normalize();
      // Polso: direzione dal mocap alla posa mirata lungo l'arco più corto (slerp con partenza morbida, t = u^1,5:
      // con t = u il gomito all'apertura salirebbe a 8,8 cm invece di 7,0); raggio dalla corda ma mai sotto 0,4·L1
      // (senza il minimo, con i polsi quasi opposti la corda passa vicino alla spalla: 1,8/−0,1 sale a 15,3 cm).
      const rW = W0.clone().lerp(WF, u).sub(S).length();
      const w0d = W0.clone().sub(S).normalize(), wFd = WF.clone().sub(S).normalize();
      const dirW = w0d.clone().applyQuaternion(aimRot(w0d, wFd, u * Math.sqrt(u)));
      const Wc = S.clone().addScaledVector(dirW, Math.max(rW, 0.4 * L1));
      // Gomito: il polo (perpendicolare a spalla->polso) va da quello del mocap a quello mirato passando per
      // l'asse del giro del polso (a = w0d × wFd) a metà salita, dove il giro non lo trascina. Lo insegue in 3D
      // con passo limitato (ELBOW_TURN), che vicino a mira piena cresce quanto basta a raggiungerlo entro u = 1.
      const ax = new V().crossVectors(w0d, wFd);
      if (ax.lengthSq() < 1e-6) ax.crossVectors(side(new V(0, 1, 0), w0d), w0d);
      ax.normalize();
      const wantPole = u < 0.5 ? aimPath(side(e0d, w0d), ax, 2 * u) : aimPath(ax, side(eFd, wFd), 2 * u - 1);
      const gap = carryR ? carryR.angleTo(wantPole) : 0;
      const cap = Math.max(ELBOW_TURN, gap / rem);
      const eP = !carryR || gap <= cap ? wantPole.clone() : carryR.clone().lerp(wantPole, cap / gap).normalize();
      const poleC = side(eP, dirW);
      prev.elbowR = poleC.clone();
      const ikC = twoBone(S, Wc, L1, L2, Wc.clone().addScaledVector(poleC, 0.5));
      // Manico: rotazione minima s0 -> sF, verso continuo, applicata per u.
      const qS = new Q().setFromUnitVectors(s0, sF);
      if (prev.turn && qS.dot(prev.turn) < 0) qS.set(-qS.x, -qS.y, -qS.z, -qS.w);
      prev.turn = qS;
      const vS = new V(qS.x, qS.y, qS.z), sS = vS.length();
      const turnQ = sS > 1e-8 ? new Q().setFromAxisAngle(vS.divideScalar(sS), 2 * Math.atan2(sS, qS.w) * u) : new Q();
      const sC = s0.clone().applyQuaternion(turnQ).normalize();
      // Mano: il manico gira per turnQ; il rollio (angolo attorno al manico) va da quello del mocap a quello
      // naturale (dita nel piano dell'avambraccio mirato). `rollAng` insegue il rollio naturale a passi limitati
      // e verso fine salita quanto basta a raggiungerlo entro u = 1; in discesa la mano torna indietro a u·rollAng
      // e riparte dalle dita del frame prima (lastHy).
      let h = turnQ.clone().multiply(bHand);
      const fH = frameOf(h, 'Right'), hy = new V(0, 1, 0).applyQuaternion(fH), yp = hy.addScaledVector(sC, -hy.dot(sC));
      const uF = WF.clone().sub(EF).normalize(), up = uF.addScaledVector(sC, -uF.dot(sC));
      let phi: number | null = null;
      if (up.length() > 0.02 && yp.lengthSq() > 1e-4) {
        const ang = Math.atan2(new V().crossVectors(yp, up).dot(sC), yp.dot(up));
        if (prev.rollAng === null) {
          // In discesa riparte dalle dita del frame prima (lastHy); lo scarto iniziale (1−u)·rollOff si annulla a u = 1.
          const yp0 = du < 0 && lastHy ? lastHy.clone().addScaledVector(sC, -lastHy.dot(sC)) : null;
          prev.rollAng = yp0 && yp0.lengthSq() > 1e-4 ? Math.atan2(new V().crossVectors(yp, yp0).dot(sC), yp.dot(yp0)) : ang;
          prev.rollRaw = ang + 2 * Math.PI * Math.round((prev.rollAng - ang) / (2 * Math.PI));
          prev.rollOff = -ang;
        } else {
          const raw = prev.rollRaw + Math.atan2(Math.sin(ang - prev.rollRaw), Math.cos(ang - prev.rollRaw));
          prev.rollRaw = raw;
          const lag = raw - prev.rollAng;
          const cap = Math.max(ROLL_TURN, Math.abs(lag) / rem); // vicino a mira piena cresce quanto basta a chiudere il ritardo
          if (du >= 0) prev.rollAng += Math.max(-cap, Math.min(cap, lag)); // in discesa la mano torna con u·rollAng
        }
        phi = du >= 0 ? prev.rollAng + (1 - u) * prev.rollOff : u * prev.rollAng;
      } else if (prev.rollAng !== null) {
        phi = du < 0 ? u * prev.rollAng : prev.rollAng + (1 - u) * prev.rollOff;
      }
      if (phi !== null) h = new Q().setFromAxisAngle(sC, phi).multiply(h);
      lastHy = new V(0, 1, 0).applyQuaternion(frameOf(h, 'Right'));
      prev.rollU = u;
      const cArm = new Q().setFromUnitVectors(rig.dir('RightArm', 'RightForeArm').applyQuaternion(bArm), ikC.elbow.clone().sub(S).normalize()).multiply(bArm);
      const cFore = new Q().setFromUnitVectors(rig.dir('RightForeArm', 'RightHand').applyQuaternion(bFore), ikC.wrist.clone().sub(ikC.elbow).normalize()).multiply(bFore);
      rig.set('RightArm', cArm); rig.set('RightForeArm', cFore); rig.set('RightHand', h); update();
      dArm = cArm; dFore = cFore; dHand = h;
    };
    aimRight();
    // Sinistra: palmo sul manico 4.5 cm sopra la destra, stesso asse del manico e nocca dell'indice sul bevel 6,
    // cioè dalla parte opposta alla nocca della destra (bevel 2): le due mani avvolgono il manico da lati opposti.
    if (!a.twoHand) return;
    let dLA = rig.deltaOf('LeftArm') ?? new Q(), dLF = rig.deltaOf('LeftForeArm') ?? new Q(), dLH = rig.deltaOf('LeftHand') ?? new Q();
    const L1L = rig.len('LeftArm', 'LeftForeArm'), L2L = rig.len('LeftForeArm', 'LeftHand');
    let clavAng = 0, torsoAng = 0;
    const clavMax = CLAV_MAX * w, torsoMax = TORSO_MAX * w; // l'aiuto entra con w come la mira
    for (let it = 0; it < (T ? 26 : 4); it++) {
      const SL = posM('LeftArm'), fR = frameOf(dHand, 'Right'), axle = v3(hR).applyQuaternion(fR).normalize();
      const palmT = posM('RightHand').addScaledVector(v3(cR).applyQuaternion(fR), km).addScaledVector(axle, LEFT_HANDLE_OFFSET * hr.mw);
      dLH = rollLeft(new Q().setFromUnitVectors(v3(hL).applyQuaternion(frameOf(dLH, 'Left')), axle).multiply(dLH), fR, axle);
      const fLN = frameOf(dLH, 'Left');
      const wristWant = palmT.sub(v3(cL).applyQuaternion(fLN).multiplyScalar(km));
      // A2: gomito dalla parte del polso della mano (cuffia, -Y della mano): l'avambraccio entra nella mano
      // invece di attraversarla di lato. La direzione è portata avanti senza scatti (vedi elbowDir).
      const poleL = elbowDir(wristWant.clone().sub(SL).normalize(), new V(0, -1, 0).applyQuaternion(fLN), carryL);
      prev.elbowL = poleL.clone();
      const ikL = twoBone(SL, wristWant, L1L, L2L, wristWant.clone().addScaledVector(poleL, 0.5));
      // Fuori portata: avvicina la spalla sinistra al punto mancante. Prima la clavicola, poi il busto.
      const def = wristWant.clone().sub(ikL.wrist), need = def.length(), reach = !!T && w > 0 && need > 0.001;
      const rCl = reach && clavMax - clavAng > 1e-4 ? turnTo(posM('LeftShoulder'), SL, def, need, CLAV_STEP, clavMax - clavAng) : null;
      if (rCl) {
        rig.set('LeftShoulder', rCl.q.multiply(rig.deltaOf('LeftShoulder') ?? new Q())); clavAng += rCl.turn; update(); continue;
      }
      // Busto verso la palla: Spine02, Spine01, Spine si piegano a 1/3, 2/3, 1 del giro; ciò che sta sopra segue.
      const rTo = reach && torsoMax - torsoAng > 1e-4 ? turnTo(posM('Spine02'), SL, def, need, TORSO_STEP, torsoMax - torsoAng) : null;
      if (rTo) {
        torsoQ = rTo.q.clone().multiply(torsoQ);
        SPINE.forEach((n, i) => { const d = rig.deltaOf(n); if (d) rig.set(n, new Q().slerpQuaternions(new Q(), rTo.q, (i + 1) / SPINE.length).multiply(d)); });
        for (const n of ABOVE_HIPS) { const d = rig.deltaOf(n); if (d) rig.set(n, rTo.q.clone().multiply(d)); }
        dArm = rTo.q.clone().multiply(dArm); dFore = rTo.q.clone().multiply(dFore); dHand = rTo.q.clone().multiply(dHand);
        dLA = rTo.q.clone().multiply(dLA); dLF = rTo.q.clone().multiply(dLF); dLH = rTo.q.clone().multiply(dLH);
        torsoAng += rTo.turn; update(); aimRight(); continue;
      }
      const dLAN = new Q().setFromUnitVectors(rig.dir('LeftArm', 'LeftForeArm').applyQuaternion(dLA), ikL.elbow.clone().sub(SL).normalize()).multiply(dLA);
      const dLFN = new Q().setFromUnitVectors(rig.dir('LeftForeArm', 'LeftHand').applyQuaternion(dLF), ikL.wrist.clone().sub(ikL.elbow).normalize()).multiply(dLF);
      dLH = dLFN.clone().multiply(dLF.clone().invert()).multiply(dLH);
      dLH = rollLeft(new Q().setFromUnitVectors(v3(hL).applyQuaternion(frameOf(dLH, 'Left')), axle).multiply(dLH), fR, axle);
      rig.set('LeftArm', dLAN); rig.set('LeftForeArm', dLFN); rig.set('LeftHand', dLH);
      dLA = dLAN; dLF = dLFN; update();
    }
  };
}
