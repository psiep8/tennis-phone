// A1 — impugnatura e racchetta: geometria pura (nessun three.js) di manico, socket e dita.
// Sistema di riferimento della mano (modello "hands.glb", vedi tools/hands/build_hands.py):
//   origine = articolazione del polso, +Y verso le dita, +Z normale del palmo, +X verso il pollice (destra).
// Per la mano sinistra X è specchiato (pollice a -X). Unità in metri, mano normalizzata lunga 0.19 m.
// Il manico (raggio 1.75 cm, circonferenza ~11 cm) attraversa il palmo in diagonale: il tappo sporge dal lato
// mignolo contro il tallone della mano, il fusto esce fra pollice e indice. Il punto di presa (8 cm sopra il
// tappo) è il centro del socket: lì si aggancia la racchetta (origine del GLB racchetta = punto di presa).
import type { StrokeName } from '../sim/stroke.ts';
import type { SwingType } from '../net/protocol.ts';

export type HandSide = 'R' | 'L';
export type V3 = { x: number; y: number; z: number };
export type FingerName = 'index' | 'middle' | 'ring' | 'pinky' | 'thumb';
export type GripName = 'continental' | 'eastern' | 'semiWestern' | 'easternBackhand' | 'twoHandBack';

export const HANDLE_R = 0.0175; // raggio nominale del manico (circonferenza ~11 cm)
export const HANDLE_APOTHEM = 0.0162; // manico a 8 facce (A2): distanza centro-faccia, ~10,7 cm di giro
export const HANDLE_FACES = 8;
export const HANDLE_T0 = -0.044; // fondo del tappo lungo l'asse dal punto di presa (m)
export const HANDLE_T1 = 0.14; // cima dell'impugnatura (dove comincia la gola)
export const GRIP_LENGTH = 0.04; // tappo -> punto di presa: il tappo sporge appena sotto il mignolo, contro il tallone
export const RACKET_REACH = 0.455; // punto di presa -> centro del piatto corde (il centro corde e' a 0.495 dal tappo)
export const HAND_LENGTH = 0.19; // polso -> punta del medio della mano normalizzata
export const HAND_SCALE = 0.74; // lunghezza della mano / lunghezza dell'avambraccio (proporzione reale)
export const LEFT_HANDLE_OFFSET = 0.045; // due mani: palmo sinistro 4.5 cm sopra il destro, sul manico
export const HAND_TUCK = 0.03; // A2: il polso del template mano è infilato 3 cm dentro l'avambraccio (copre il taglio del polso)

// Manico nel riferimento della mano destra: c = punto di presa, h = asse verso la testa della racchetta.
// A2: il manico attraversa il palmo lungo la linea delle nocche (come un martello): tappo dal lato mignolo,
// fusto che esce fra pollice e indice. Prima correva quasi lungo le dita e le dita non potevano avvolgerlo.
export const HANDLE: Record<HandSide, { c: V3; h: V3 }> = {
  R: { c: { x: -0.002, y: 0.076, z: 0.036 }, h: { x: 0.940376, y: 0.300120, z: 0.160064 } },
  L: { c: { x: 0.002, y: 0.076, z: 0.036 }, h: { x: -0.940376, y: 0.300120, z: 0.160064 } },
};

// Bevel (numerazione di TennisBevels.jpg, vista dal tappo, destrorso): il bevel è la faccia del manico su cui
// poggia la nocca dell'indice. 1 = rovescio classico, 2 = continental, 3 = diritto classico, 4 = semi-western.
export const GRIP_BEVEL: Record<GripName, number> = {
  continental: 2,
  eastern: 3,
  semiWestern: 4,
  easternBackhand: 1,
  twoHandBack: 2, // destra continental; la sinistra sta 4.5 cm più in alto sul manico (LEFT_HANDLE_OFFSET)
};

/** Impugnatura per un colpo: si cambia in preparazione (doc A1). */
export function gripFor(stroke: StrokeName, shot?: SwingType): GripName {
  switch (stroke) {
    case 'serve':
    case 'smash':
    case 'volleyFh':
    case 'volleyBh':
    case 'forehandSlice':
    case 'backhandSlice':
      return 'continental';
    case 'backhand1':
      return 'easternBackhand';
    case 'backhand2':
      return 'twoHandBack';
    case 'forehand':
      return shot === undefined || shot === 'topspin' ? 'semiWestern' : 'eastern';
    default:
      return 'continental'; // recover: si torna in attesa col continental
  }
}

/**
 * Rotazione della racchetta attorno all'asse del manico rispetto al socket (quaternione, solo Y):
 * il bevel b è a 45 gradi dal bevel 1 (vista dal tappo, verso la testa).
 */
export function racketQuat(grip: GripName): { x: number; y: number; z: number; w: number } {
  const phi = (-Math.PI / 4) * (GRIP_BEVEL[grip] - 1);
  return { x: 0, y: Math.sin(phi / 2), z: 0, w: Math.cos(phi / 2) };
}

// --- vettori ---
export const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a: V3, k: number): V3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
export const len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));

// --- giunti a riposo della mano destra (dal modello normalizzato) ---
type FingerChain = { joints: V3[]; tip: number }; // tip: estensione della punta oltre l'ultimo giunto (pollice)
const R3 = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const HAND_JOINTS: Record<FingerName, FingerChain> = {
  index: { joints: [R3(0.0206, 0.088, 0.0061), R3(0.0202, 0.1299, 0.0071), R3(0.015, 0.155, 0.0145), R3(0.0098, 0.1717, 0.0192)], tip: 0.008 },
  middle: { joints: [R3(0.0044, 0.0875, 0.0074), R3(0.0005, 0.128, 0.0027), R3(-0.0065, 0.1571, 0.0145), R3(-0.011, 0.1756, 0.0203)], tip: 0.008 },
  ring: { joints: [R3(-0.0073, 0.0868, 0.0062), R3(-0.0179, 0.1235, 0.0024), R3(-0.025, 0.1525, 0.0144), R3(-0.0292, 0.1693, 0.0194)], tip: 0.007 },
  pinky: { joints: [R3(-0.0272, 0.084, 0.0097), R3(-0.0364, 0.1181, 0.0071), R3(-0.0414, 0.1423, 0.0149), R3(-0.0429, 0.1549, 0.0186)], tip: 0.006 },
  thumb: { joints: [R3(0.0194, 0.0819, 0.0076), R3(0.0468, 0.0987, 0.0294), R3(0.0769, 0.1148, 0.0386)], tip: 0.022 },
};

/** Giunto a riposo nella mano `side` (la sinistra è specchiata in X). */
export function restJoint(side: HandSide, finger: FingerName, k: number): V3 {
  const j = HAND_JOINTS[finger].joints[k]!;
  return side === 'R' ? j : { x: -j.x, y: j.y, z: j.z };
}

// Posa chiusa attorno al manico a 8 facce, risolta da tools/hands/build_hands.py sulla pelle vera delle dita (A2:
// giunti fuori dal manico, punte appoggiate; sulla pelle ogni dito lo tocca e affonda al massimo ~5 mm). Angoli in radianti, rispetto al riposo.
// Dita: [abduzione Z, flessione MCP, PIP, DIP]; pollice: [CMC rx, ry, rz, MCP rx, ry, IP rx]. La sinistra è lo specchio.
export const GRIP_POSE: Record<HandSide, Record<FingerName, number[]>> = {
  R: {
    index: [0.0112, -0.0397, 1.5424, 0.629], middle: [-0.0023, 0.9251, 0.9, 0.883], ring: [-0.0008, 0.9059, 0.9829, 0.8238],
    pinky: [0.0119, 1.3366, 0.6683, 1.2406], thumb: [-0.6108, -0.0395, -1.6003, 1.2007, -0.8951, 1.2004],
  },
  L: {
    index: [-0.0112, -0.0397, 1.5424, 0.629], middle: [0.0023, 0.9251, 0.9, 0.883], ring: [0.0008, 0.9059, 0.9829, 0.8238],
    pinky: [-0.0119, 1.3366, 0.6683, 1.2406], thumb: [-0.6108, 0.0395, 1.6003, 1.2007, 0.8951, 1.2004],
  },
};

type Q = { x: number; y: number; z: number; w: number };
const qx = (a: number): Q => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
const qy = (a: number): Q => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const qz = (a: number): Q => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
const qmul = (a: Q, b: Q): Q => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});
const qrot = (q: Q, v: V3): V3 => {
  const u = { x: q.x, y: q.y, z: q.z };
  const t = mul(cross(u, v), 2);
  return add(add(v, mul(t, q.w)), cross(u, t));
};

/** Rotazioni locali dei giunti delle dita nella posa chiusa (per ossa *R1..R4, *L1..L4). */
export function gripRotations(side: HandSide): { bone: string; q: Q }[] {
  const out: { bone: string; q: Q }[] = [];
  const p = GRIP_POSE[side];
  for (const f of ['index', 'middle', 'ring', 'pinky'] as const) {
    const [abd, mcp, pip, dip] = p[f] as [number, number, number, number];
    out.push({ bone: f + side + '1', q: qmul(qx(mcp), qz(abd)) });
    out.push({ bone: f + side + '2', q: qx(pip) });
    out.push({ bone: f + side + '3', q: qx(dip) });
    out.push({ bone: f + side + '4', q: { x: 0, y: 0, z: 0, w: 1 } });
  }
  const [a, b, c, m1, m2, m3] = p.thumb as [number, number, number, number, number, number];
  out.push({ bone: 'thumb' + side + '1', q: qmul(qz(c), qmul(qy(b), qx(a))) });
  out.push({ bone: 'thumb' + side + '2', q: qmul(qy(m2), qx(m1)) });
  out.push({ bone: 'thumb' + side + '3', q: qx(m3) });
  return out;
}

/** Posizioni (riferimento mano) dei giunti di un dito nella posa chiusa, punta compresa. */
export function curledFinger(side: HandSide, finger: FingerName): V3[] {
  const chain = HAND_JOINTS[finger];
  const base = chain.joints.map((_, k) => restJoint(side, finger, k));
  const p = GRIP_POSE[side][finger]!;
  const pts: V3[] = [base[0]!];
  let q: Q = { x: 0, y: 0, z: 0, w: 1 };
  if (finger === 'thumb') {
    q = qmul(qz(p[2]!), qmul(qy(p[1]!), qx(p[0]!)));
    pts.push(add(pts[0]!, qrot(q, sub(base[1]!, base[0]!))));
    q = qmul(q, qmul(qy(p[4]!), qx(p[3]!)));
    pts.push(add(pts[1]!, qrot(q, sub(base[2]!, base[1]!))));
    q = qmul(q, qx(p[5]!));
    pts.push(add(pts[2]!, qrot(q, { x: 0, y: chain.tip, z: 0 })));
    return pts;
  }
  q = qmul(qx(p[1]!), qz(p[0]!));
  pts.push(add(pts[0]!, qrot(q, sub(base[1]!, base[0]!))));
  q = qmul(q, qx(p[2]!));
  pts.push(add(pts[1]!, qrot(q, sub(base[2]!, base[1]!))));
  q = qmul(q, qx(p[3]!));
  const last = add(pts[2]!, qrot(q, sub(base[3]!, base[2]!)));
  pts.push(last);
  pts.push(add(last, qrot(q, { x: 0, y: chain.tip, z: 0 }))); // punta del dito
  return pts;
}

/** Distanza di un punto dall'asse del manico e quota lungo l'asse (0 = punto di presa, negativa verso il tappo). */
export function handleDistance(side: HandSide, p: V3): { d: number; t: number } {
  const { c, h } = HANDLE[side];
  const v = sub(p, c);
  const t = dot(v, h);
  return { d: len(sub(v, mul(h, t))), t };
}

/**
 * Distanza con segno dalla superficie del manico a 8 facce (A2): positiva fuori, negativa dentro.
 * Le facce sono a 22,5° + 45°·k dalla X del socket, così il bevel (45° per passo) non cambia la forma;
 * il manico è finito: tappo a HANDLE_T0 e cima a HANDLE_T1.
 */
export function handleClearance(side: HandSide, p: V3): number {
  const { c, h } = HANDLE[side];
  const b = socketBasis(side);
  const v = sub(p, c);
  const t = dot(v, h);
  const q = sub(v, mul(h, t));
  let lateral = -Infinity;
  for (let k = 0; k < HANDLE_FACES; k++) {
    const a = (Math.PI * (2 * k + 1)) / HANDLE_FACES; // 22,5° + 45°·k
    const n = add(mul(b.x, Math.cos(a)), mul(b.z, Math.sin(a)));
    lateral = Math.max(lateral, dot(q, n));
  }
  const cl = lateral - HANDLE_APOTHEM;
  const over = Math.max(HANDLE_T0 - t, t - HANDLE_T1, 0); // oltre i due estremi del manico
  if (over <= 0) return cl;
  return cl > 0 ? Math.hypot(cl, over) : over;
}

/** Base ortonormale del socket nel riferimento della mano: Y = asse del manico, X = verso la nocca dell'indice. */
export function socketBasis(side: HandSide): { origin: V3; x: V3; y: V3; z: V3 } {
  const { c, h } = HANDLE[side];
  const knuckle = restJoint(side, 'index', 0);
  const toK = sub(knuckle, c);
  const x = norm(sub(toK, mul(h, dot(toK, h))));
  const z = cross(x, h);
  return { origin: c, x, y: h, z };
}

/** Tappo del manico e punto a `s` metri dal punto di presa lungo l'asse (negativo verso il tappo). */
export function handlePoint(side: HandSide, s: number): V3 {
  const { c, h } = HANDLE[side];
  return add(c, mul(h, s));
}
export const buttPoint = (side: HandSide): V3 => handlePoint(side, -GRIP_LENGTH);
