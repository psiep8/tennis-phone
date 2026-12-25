// A1 — impugnatura e racchetta: geometria del manico e del socket, bevel, dita attorno al manico, mira a contatto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  GRIP_BEVEL, GRIP_LENGTH, GRIP_POSE, HANDLE, HANDLE_APOTHEM, HANDLE_FACES, HANDLE_R, HANDLE_T0, HANDLE_T1, HAND_TUCK, HAND_JOINTS, LEFT_HANDLE_OFFSET, RACKET_REACH,
  buttPoint, cross, curledFinger, dot, gripFor, gripRotations, handleClearance, handleDistance, handlePoint, norm, racketQuat, restJoint, socketBasis, sub, type FingerName, type GripName,
} from '../src/render/grip.ts';
import { createRetargeter } from '../src/render/retarget.ts';
import { sampleStroke, type ClipSet } from '../src/render/mocapClips.ts';
import { contactTarget } from '../src/render/anim.ts';
import { SERVE } from '../src/config.ts';

const FINGERS: FingerName[] = ['index', 'middle', 'ring', 'pinky', 'thumb'];

test('A2 manico: 8 facce (~11 cm di giro), attraverso il palmo lungo le nocche, tappo e presa nel palmo', () => {
  assert.ok(Math.abs(2 * Math.PI * HANDLE_R - 0.11) < 0.002, 'giro del manico ~11 cm');
  assert.ok(HANDLE_FACES === 8 && Math.abs(8 * 2 * HANDLE_APOTHEM * Math.tan(Math.PI / 8) - 0.1074) < 0.002, 'manico a 8 facce, ~10,7 cm di giro');
  assert.ok(GRIP_LENGTH >= 0.03 && GRIP_LENGTH <= 0.06, 'tappo 3-6 cm sotto la presa (appena sotto il mignolo)');
  for (const side of ['R', 'L'] as const) {
    const { h, c } = HANDLE[side];
    assert.ok(Math.abs(Math.hypot(h.x, h.y, h.z) - 1) < 1e-5, 'asse del manico unitario');
    assert.ok(Math.abs(c.x) < 0.03 && c.y > 0.045 && c.y < 0.09 && c.z > 0.02 && c.z < 0.05, 'presa nel palmo');
    // A2: il manico attraversa il palmo lungo la linea delle nocche (asse X della mano), non lungo le dita (Y).
    assert.ok(Math.abs(h.x) > 0.85 && h.y < 0.4, 'manico di traverso nel palmo (come un martello), non lungo le dita');
    // Il manico non è il prolungamento dell'avambraccio (che sta lungo -Y dal polso).
    assert.ok(Math.acos(Math.abs(h.y)) > 0.25, 'asse del manico inclinato rispetto all avambraccio');
    // Manico a 8 facce: centro a una apotema dentro, punto al centro di una faccia a 0; il bevel non cambia la forma.
    const sb = socketBasis(side);
    const fn = { x: sb.x.x * Math.cos(Math.PI / 8) + sb.z.x * Math.sin(Math.PI / 8), y: sb.x.y * Math.cos(Math.PI / 8) + sb.z.y * Math.sin(Math.PI / 8), z: sb.x.z * Math.cos(Math.PI / 8) + sb.z.z * Math.sin(Math.PI / 8) };
    const face = { x: c.x + fn.x * HANDLE_APOTHEM, y: c.y + fn.y * HANDLE_APOTHEM, z: c.z + fn.z * HANDLE_APOTHEM };
    assert.ok(Math.abs(handleClearance(side, c) + HANDLE_APOTHEM) < 1e-9, 'centro del manico dentro di una apotema');
    assert.ok(Math.abs(handleClearance(side, handlePoint(side, 0)) + HANDLE_APOTHEM) < 1e-9, 'punto di presa sull asse');
    assert.ok(Math.abs(handleClearance(side, face)) < 1e-6, 'faccia piana a apotema dal centro');
    // Girando di 45° (un bevel) la faccia successiva è ancora a apotema: l'ottagono non cambia con l'impugnatura.
    const fn2 = { x: sb.x.x * Math.cos(3 * Math.PI / 8) + sb.z.x * Math.sin(3 * Math.PI / 8), y: sb.x.y * Math.cos(3 * Math.PI / 8) + sb.z.y * Math.sin(3 * Math.PI / 8), z: sb.x.z * Math.cos(3 * Math.PI / 8) + sb.z.z * Math.sin(3 * Math.PI / 8) };
    assert.ok(Math.abs(handleClearance(side, { x: c.x + fn2.x * HANDLE_APOTHEM, y: c.y + fn2.y * HANDLE_APOTHEM, z: c.z + fn2.z * HANDLE_APOTHEM })) < 1e-6, 'faccia a 45° a apotema');
    const b = socketBasis(side);
    assert.ok(Math.abs(dot(b.x, b.y)) < 1e-6 && Math.abs(dot(b.x, b.z)) < 1e-6 && Math.abs(dot(b.y, b.z)) < 1e-6, 'assi del socket ortogonali');
    assert.ok(dot(cross(b.x, b.y), b.z) > 0.999, 'base destrorsa');
    // Tappo dalla parte del mignolo, al tallone della mano; testa 45,5 cm sopra la presa.
    const butt = buttPoint(side);
    const pinky = restJoint(side, 'pinky', 0), index = restJoint(side, 'index', 0);
    assert.ok(Math.hypot(butt.x - pinky.x, butt.y - pinky.y, butt.z - pinky.z) < Math.hypot(butt.x - index.x, butt.y - index.y, butt.z - index.z), 'tappo piu vicino al mignolo che all indice');
    assert.ok(butt.x * Math.sign(h.x) < -0.03, 'tappo dal lato mignolo (fuori dal palmo)');
    assert.ok(handleDistance(side, butt).d < 1e-6);
    assert.ok(Math.abs(handleDistance(side, butt).t + GRIP_LENGTH) < 1e-6 && HANDLE_T0 < -GRIP_LENGTH && HANDLE_T0 > -GRIP_LENGTH - 0.01, 'tappo sotto la presa, fino a HANDLE_T0');
    assert.ok(HANDLE_T1 > 0.1 && Math.abs(handleDistance(side, handlePoint(side, HANDLE_T1 - 0.001)).t - (HANDLE_T1 - 0.001)) < 1e-6, 'sopra la presa il manico continua verso la testa');
    const head = handlePoint(side, RACKET_REACH);
    assert.ok(Math.abs(handleDistance(side, head).t - RACKET_REACH) < 1e-6);
  }
});

test('A1 impugnature: bevel per colpo, racchetta ruotata attorno al manico, presa al centro del socket', () => {
  assert.deepEqual(
    { fhTop: gripFor('forehand', 'topspin'), fhFlat: gripFor('forehand', 'flat'), bh1: gripFor('backhand1'), bh2: gripFor('backhand2') },
    { fhTop: 'semiWestern', fhFlat: 'eastern', bh1: 'easternBackhand', bh2: 'twoHandBack' },
  );
  for (const s of ['serve', 'smash', 'volleyFh', 'volleyBh', 'forehandSlice', 'backhandSlice', 'recover'] as const) assert.equal(gripFor(s), 'continental', s);
  assert.deepEqual(GRIP_BEVEL, { continental: 2, eastern: 3, semiWestern: 4, easternBackhand: 1, twoHandBack: 2 });
  assert.ok(LEFT_HANDLE_OFFSET > 0.03 && LEFT_HANDLE_OFFSET < 0.06, 'mano sinistra sopra la destra sul manico');
  for (const g of Object.keys(GRIP_BEVEL) as GripName[]) {
    const q = racketQuat(g);
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    // Solo rotazione attorno all'asse del manico: l'origine della racchetta resta nel socket (presa).
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
    assert.ok(axis.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-9, 'bevel = rotazione attorno al manico');
    assert.ok(Math.hypot(q.x, q.z) < 1e-12);
    // La nocca dell'indice (X del socket) cade sul bevel b: vista dalla racchetta, Ry(45 gradi * (b - 1)) X.
    const knuckleInRacket = new THREE.Vector3(1, 0, 0).applyQuaternion(quat.clone().invert());
    const phi = (Math.PI / 4) * (GRIP_BEVEL[g] - 1);
    const bevelDir = new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi)); // Ry(+phi) * X
    assert.ok(knuckleInRacket.distanceTo(bevelDir) < 1e-9, `${g}: nocca sul bevel ${GRIP_BEVEL[g]}`);
  }
});

test('A2 dita: chiuse attorno al manico a 8 facce senza attraversarlo, indice staccato, pollice opposto', () => {
  for (const side of ['R', 'L'] as const) {
    for (const f of FINGERS) {
      const pts = curledFinger(side, f);
      const joints = f === 'thumb' ? pts.slice(0, 3) : pts.slice(0, 4);
      const tip = pts[pts.length - 1]!;
      for (const p of joints) assert.ok(handleClearance(side, p) >= 0.006, `${side} ${f}: giunto fuori dal manico (${(handleClearance(side, p) * 1000).toFixed(1)} mm)`);
      assert.ok(handleClearance(side, tip) >= 0.002, `${side} ${f}: punta appoggiata sul manico, non dentro (${(handleClearance(side, tip) * 1000).toFixed(1)} mm)`);
    }
    // Dita in fila lungo il manico (come attorno a un martello): indice verso la testa, mignolo verso il tappo.
    // L'indice sta un po' staccato dal medio ("grilletto").
    const t = (f: FingerName): number => { const p = curledFinger(side, f).at(-1)!; return handleDistance(side, p).t; };
    assert.ok(t('index') - t('middle') > 0.02, `${side}: indice staccato dal medio (${((t('index') - t('middle')) * 100).toFixed(1)} cm)`);
    assert.ok(t('index') > t('middle') && t('middle') > t('ring') && t('ring') > t('pinky'), `${side}: dita in fila dal tappo alla testa`);
    // Pollice opposto: sta dall'altra parte del manico rispetto a medio, anulare e mignolo (su entrambe le mani).
    const perp = (f: FingerName, k: number): { x: number; y: number; z: number } => {
      const p = curledFinger(side, f)[k]!; const { t: tt } = handleDistance(side, p); const h = HANDLE[side].h;
      return norm(sub(p, { x: HANDLE[side].c.x + h.x * tt, y: HANDLE[side].c.y + h.y * tt, z: HANDLE[side].c.z + h.z * tt }));
    };
    for (const f of ['middle', 'ring', 'pinky'] as const) assert.ok(dot(perp('thumb', 1), perp(f, 2)) < -0.5, `${side}: pollice opposto a ${f}`);
    assert.ok(dot(perp('thumb', 2), perp('index', 2)) < -0.5, `${side}: pollice opposto all'indice`);
    // Tutte le dita stanno sulla lunghezza del manico (tappo HANDLE_T0 .. cima HANDLE_T1).
    for (const f of FINGERS) {
      const p = curledFinger(side, f).at(-1)!;
      const { t: tt } = handleDistance(side, p);
      assert.ok(tt > HANDLE_T0 && tt < HANDLE_T1 - 0.02, `${side} ${f}: punta sul manico (${(tt * 100).toFixed(1)} cm)`);
    }
    // Posa salvata: 4 angoli per le dita, 6 per il pollice.
    for (const f of ['index', 'middle', 'ring', 'pinky'] as const) assert.equal(GRIP_POSE[side][f]!.length, 4);
    assert.equal(GRIP_POSE[side].thumb.length, 6);
  }
  // La mano sinistra è lo specchio della destra, anche nella posa di presa.
  for (const f of FINGERS) for (let k = 0; k < HAND_JOINTS[f].joints.length; k++) {
    const r = restJoint('R', f, k), l = restJoint('L', f, k);
    assert.ok(Math.abs(r.x + l.x) < 1e-12 && r.y === l.y && r.z === l.z);
  }
  for (const f of FINGERS) {
    const a = curledFinger('R', f).at(-1)!, b = curledFinger('L', f).at(-1)!;
    assert.ok(Math.abs(a.x + b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && Math.abs(a.z - b.z) < 1e-9, `${f}: posa sinistra specchio della destra`);
  }
  // Le rotazioni delle dita sono quelle salvate: ossa *R1..R4 e *L1..L4, pollice su 3 ossa.
  for (const s of ['R', 'L'] as const) assert.equal(gripRotations(s).length, 19, `${s}: 4 dita x 4 ossa + pollice x 3`);
});

test('A1 manico lontano da polso e avambraccio', () => {
  for (const side of ['R', 'L'] as const) {
    const { c, h } = HANDLE[side];
    // Polso e osso del palmo.
    assert.ok(handleDistance(side, { x: 0, y: 0, z: 0 }).d >= HANDLE_R + 0.005, 'polso libero dal manico');
    const j = side === 'R' ? { x: 0.0005, y: 0.0713, z: 0.0027 } : { x: -0.0005, y: 0.0713, z: 0.0027 };
    assert.ok(handleDistance(side, j).d >= HANDLE_R + 0.005, 'palmo libero dal manico');
    // Linea dell'avambraccio: dal polso lungo -Y (continua il braccio). Distanza minima (rette sghembe) dall'asse del manico.
    const f = { x: 0, y: -1, z: 0 };
    const n = norm(cross(f, h));
    const dist = Math.abs(dot(c, n));
    assert.ok(dist >= HANDLE_R + 0.005, `avambraccio libero dal manico (${(dist * 1000).toFixed(1)} mm)`);
    // Il tappo non entra nel polso.
    const b = buttPoint(side);
    assert.ok(Math.hypot(b.x, b.y, b.z) > HANDLE_R + 0.01, 'tappo lontano dal polso');
  }
});

// --- Mira a contatto nello spazio del rig: scheletro sintetico con le proporzioni di player.glb ---
const REST: Record<string, [number, number, number]> = {
  Hips: [-0.004, 0.916, -0.001], Spine02: [-0.003, 1.024, -0.001], Spine01: [-0.002, 1.132, 0], Spine: [-0.002, 1.243, 0.001],
  neck: [-0.001, 1.301, 0.002], Head: [0, 1.382, 0.002], head_end: [0.017, 1.622, 0.028], headfront: [0, 1.382, 0.086],
  LeftShoulder: [0.03, 1.259, 0.001], LeftArm: [0.157, 1.259, -0.044], LeftForeArm: [0.285, 1.074, -0.029], LeftHand: [0.441, 0.928, 0.029],
  RightShoulder: [-0.031, 1.263, 0.001], RightArm: [-0.153, 1.263, -0.045], RightForeArm: [-0.295, 1.074, -0.03], RightHand: [-0.445, 0.928, 0.03],
  LeftUpLeg: [0.083, 0.83, -0.001], LeftLeg: [0.121, 0.487, 0.005], LeftFoot: [0.153, 0.149, -0.027], LeftToeBase: [0.194, 0.043, 0.059],
  RightUpLeg: [-0.09, 0.831, -0.001], RightLeg: [-0.128, 0.49, 0.005], RightFoot: [-0.164, 0.142, -0.019], RightToeBase: [-0.199, 0.043, 0.064],
};
const PARENT: Record<string, string> = {
  Spine02: 'Hips', Spine01: 'Spine02', Spine: 'Spine01', neck: 'Spine', Head: 'neck', head_end: 'Head', headfront: 'Head',
  LeftShoulder: 'Spine', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftArm', LeftHand: 'LeftForeArm',
  RightShoulder: 'Spine', RightArm: 'RightShoulder', RightForeArm: 'RightArm', RightHand: 'RightForeArm',
  LeftUpLeg: 'Hips', LeftLeg: 'LeftUpLeg', LeftFoot: 'LeftLeg', LeftToeBase: 'LeftFoot',
  RightUpLeg: 'Hips', RightLeg: 'RightUpLeg', RightFoot: 'RightLeg', RightToeBase: 'RightFoot',
};
const SCALE = 0.915; // unità modello per metro nel mondo (player.glb: 1.8 / 1.648, arrotondato)
// Mappatura mano -> modello di player.glb (attachHands): rotazione del frame mano nel modello a riposo, asse del
// manico nel modello a riposo, scala della mano (unità modello per unità mano del template).
const QUAT_HAND = new THREE.Quaternion(0.687075, 0.145465, 0.691983, -0.167118);
const AXIS_R = new THREE.Vector3(0.273825, -0.231196, 0.933578).normalize();
const KM = 0.791284;
function syntheticRig(): { model: THREE.Object3D; rig: ReturnType<typeof createRetargeter>; bones: Record<string, THREE.Object3D> } {
  const model = new THREE.Object3D();
  const bones: Record<string, THREE.Object3D> = {};
  for (const n of Object.keys(REST)) {
    const o = new THREE.Object3D();
    o.name = n;
    bones[n] = o;
    const p = REST[n]!;
    const par = PARENT[n];
    if (par) {
      bones[par]!.add(o);
      const q = REST[par]!;
      o.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    } else {
      o.position.set(p[0], p[1], p[2]);
      model.add(o);
    }
  }
  model.updateMatrixWorld(true);
  const rig = createRetargeter(model);
  // Mappatura mano -> modello a riposo di player.glb, letta da attachHands (hands.ts: dita della vecchia mano e
  // scala mano/avambraccio). Il manico nel template sta di traverso nel palmo, quindi l'asse a riposo del socket
  // non è la direzione avambraccio->mano: senza questa mappatura il rig non rappresenta il giocatore vero.
  rig.setHands({ axisR: AXIS_R, quatR: QUAT_HAND.clone(), quatL: QUAT_HAND.clone(), km: KM, mw: SCALE });
  return { model, rig, bones };
}
// Socket e centro del piatto ricostruiti dalle ossa, come nel modello vero: il socket sta nel palmo, in c
// (frame del polso, A2: prima era spostato di 7 cm in avanti dall'osso del palmo).
function socketPose(bones: Record<string, THREE.Object3D>, side: 'R' | 'L'): { p: THREE.Vector3; q: THREE.Quaternion } {
  const S = side === 'R' ? 'Right' : 'Left';
  const hand = bones[`${S}Hand`]!;
  // delta in spazio modello * frame mano->modello (QUAT_HAND, come quatR/quatL in attachHands).
  modelQ.copy(hand.getWorldQuaternion(new THREE.Quaternion())).multiply(QUAT_HAND);
  const c = HANDLE[side].c;
  // La mano è infilata HAND_TUCK nell'avambraccio: rispetto all'osso del palmo la presa è c.y - HAND_TUCK.
  const p = hand.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(c.x, c.y - HAND_TUCK, c.z).applyQuaternion(modelQ).multiplyScalar(KM));
  const b = socketBasis(side);
  const qs = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(b.x.x, b.x.y, b.x.z), new THREE.Vector3(b.y.x, b.y.y, b.y.z), new THREE.Vector3(b.z.x, b.z.y, b.z.z)));
  return { p, q: modelQ.clone().multiply(qs) };
}
const modelQ = new THREE.Quaternion();

test('A1 a contatto il centro del piatto colpisce la palla (mira nello spazio del rig, tutti i colpi)', () => {
  const set = JSON.parse(fs.readFileSync('public/mocap/strokes.json', 'utf8')) as ClipSet;
  const { model, rig, bones } = syntheticRig();
  const cases: { clip: string; bz: number; twoHand: boolean; ys: number[] }[] = [
    { clip: 'forehand', bz: 0.42, twoHand: false, ys: [0.9, 1.05, 1.4] },
    { clip: 'backhand1', bz: -0.42, twoHand: false, ys: [0.9, 1.0, 1.4] },
    { clip: 'backhand2', bz: -0.42, twoHand: true, ys: [0.9, 1.0, 1.4] },
    { clip: 'volleyFh', bz: 0.4, twoHand: false, ys: [0.9, 1.3] },
    { clip: 'volleyBh', bz: -0.35, twoHand: false, ys: [0.9, 1.3] },
    { clip: 'smash', bz: 0.3, twoHand: false, ys: [1.7, 1.9] },
  ];
  // Bersaglio in metri (personaggio eretto: x avanti, y su, z destra) -> spazio modello, come fa human.ts
  // (toM(v) / scale, con 1/scale = SCALE = unità modello per metro).
  const mt = (x: number, y: number, z: number): [number, number, number] => [-z * SCALE, y * SCALE, x * SCALE];
  let worst = 0, worstName = '';
  for (const c of cases) {
    const frame = sampleStroke(set, c.clip, 0); // istante di contatto
    for (const y of c.ys) {
      const old = structuredClone(frame);
      const ct = contactTarget(c.bz >= 0 ? 1 : -1, y, c.bz);
      const target = mt(ct.x, ct.y, ct.z);
      rig.apply(frame, { travel: false, aim: { target, w: 1, twoHand: c.twoHand } });
      model.updateMatrixWorld(true);
      const sock = socketPose(bones, 'R');
      const head = sock.p.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q), RACKET_REACH * SCALE);
      const err = head.distanceTo(new THREE.Vector3(target[0], target[1], target[2]));
      if (err > worst) { worst = err; worstName = `${c.clip} y=${y}`; }
      assert.ok(err < 0.01, `${c.clip} a y=${y} m: centro del piatto a ${(err * 100).toFixed(2)} cm dal bersaglio`);
      if (c.twoHand) {
        // Mano sinistra sul manico, 4.5 cm sopra la presa destra, con lo stesso asse del manico.
        const sockL = socketPose(bones, 'L');
        const axle = new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q);
        const want = sock.p.clone().addScaledVector(axle, LEFT_HANDLE_OFFSET * SCALE);
        // Fino a 1,0 m il palmo sinistro sta sul manico; più in alto la posa del mocap (in basso) lascia il braccio
        // sinistro corto: la mano resta allineata al manico e arriva il più vicino che può (limite noto, A2).
        const gapL = sockL.p.distanceTo(want);
        if (y <= 1.0) assert.ok(gapL < 0.012, `${c.clip} y=${y}: palmo sinistro sul manico (${(gapL * 100).toFixed(1)} cm)`);
        else assert.ok(gapL < 0.11, `${c.clip} y=${y}: mano sinistra vicina al manico (${(gapL * 100).toFixed(1)} cm)`);
        const axleL = new THREE.Vector3(0, 1, 0).applyQuaternion(sockL.q);
        assert.ok(axleL.dot(axle) > 0.97, 'mano sinistra allineata al manico');
        // A2: bevel 6 — la nocca dell'indice sinistro sta dalla parte opposta di quella destra (bevel 2).
        const knuckleR = new THREE.Vector3(1, 0, 0).applyQuaternion(sock.q);
        const knuckleL = new THREE.Vector3(1, 0, 0).applyQuaternion(sockL.q);
        assert.ok(knuckleR.dot(axle) < 0.05 && knuckleL.dot(axle) < 0.05, 'nocche perpendicolari al manico');
        assert.ok(knuckleL.dot(knuckleR) < -0.9, `${c.clip} y=${y}: nocca sinistra sul bevel 6 (${knuckleL.dot(knuckleR).toFixed(2)})`);
      }
      Object.assign(frame, old);
    }
  }
  assert.ok(worst < 0.01, `errore massimo ${(worst * 100).toFixed(2)} cm (${worstName})`);
  // Palla fuori portata (es. diritto altissimo): la racchetta punta alla palla e resta tesa verso di essa.
  const hi = sampleStroke(set, 'forehand', 0);
  const farM = contactTarget(1, 1.9, 0.42);
  const far = new THREE.Vector3(...mt(farM.x, farM.y, farM.z));
  rig.apply(hi, { travel: false, aim: { target: [far.x, far.y, far.z], w: 1, twoHand: false } });
  model.updateMatrixWorld(true);
  const sockHi = socketPose(bones, 'R');
  const shaft = new THREE.Vector3(0, 1, 0).applyQuaternion(sockHi.q);
  const toBall = far.clone().sub(sockHi.p).normalize();
  assert.ok(shaft.dot(toBall) > 0.999, 'palla fuori portata: il piatto guarda la palla');
  // Servizio: contatto a 0.3 m davanti, SERVE.hitHeight in alto, sulla linea centrale.
  const srv = sampleStroke(set, 'serve', 0);
  const srvT = mt(0.3, SERVE.hitHeight, 0);
  rig.apply(srv, { travel: false, aim: { target: srvT, w: 1, twoHand: false } });
  model.updateMatrixWorld(true);
  const sock = socketPose(bones, 'R');
  const head = sock.p.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q), RACKET_REACH * SCALE);
  const srvP = new THREE.Vector3(srvT[0], srvT[1], srvT[2]);
  assert.ok(head.distanceTo(srvP) < 0.01, `servizio: ${(head.distanceTo(srvP) * 100).toFixed(2)} cm`);
});

// --- A2: pelle delle dita (hands.glb) attorno al manico a 8 facce ---
// Carica il GLB delle mani senza texture (basta la geometria skin) e lo valuta nel frame del polso del template.
async function loadHandsScene(): Promise<THREE.Object3D> {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  const buf = fs.readFileSync('public/models/characters/hands.glb');
  const jl = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials ?? []) { delete m.pbrMetallicRoughness?.baseColorTexture; delete m.pbrMetallicRoughness?.metallicRoughnessTexture; delete m.normalTexture; }
  let js = Buffer.from(JSON.stringify(json));
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const tail = buf.subarray(20 + jl);
  const header = Buffer.alloc(20);
  header.write('glTF', 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(20 + js.length + tail.length, 8); header.writeUInt32LE(js.length, 12); header.write('JSON', 16);
  const ab = Buffer.concat([header, js, tail]);
  const scene = await new Promise<THREE.Object3D>((res, rej) => {
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.byteLength), '', (g) => res(g.scene), rej);
  });
  scene.updateMatrixWorld(true);
  return scene;
}

test('A2 pelle: ogni dito tocca il manico a 8 facce (schiacciata al massimo 6 mm), polso libero; destra e sinistra', async () => {
  const scene = await loadHandsScene();
  for (const side of ['R', 'L'] as const) {
    // Posa di presa sulle ossa del template (stesse rotazioni di hands.ts), poi pelle CPU.
    for (const r of gripRotations(side)) {
      const b = scene.getObjectByName(r.bone);
      assert.ok(b, `osso ${r.bone}`);
      b!.quaternion.set(r.q.x, r.q.y, r.q.z, r.q.w);
    }
    scene.updateMatrixWorld(true);
    const sm = scene.getObjectByName(side === 'R' ? 'mesh_0' : 'mesh_2') as THREE.SkinnedMesh;
    assert.ok(sm && sm.isSkinnedMesh, `mesh skin ${side}`);
    sm.skeleton.update();
    const names = sm.skeleton.bones.map((b) => b.name);
    const pos = sm.geometry.attributes.position as THREE.BufferAttribute;
    const si = sm.geometry.attributes.skinIndex as THREE.BufferAttribute;
    const sw = sm.geometry.attributes.skinWeight as THREE.BufferAttribute;
    const minCl: Record<string, number> = {}; let wristMin = Infinity; const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      let best = -1, bw = 0;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k) | 0; } }
      if (bw < 0.3) continue;
      const name = names[best] ?? '';
      const m = name.match(/^(index|middle|ring|pinky|thumb)([RL])\d$/);
      const isWrist = name === `wrist_${side}`;
      if ((!m || m[2] !== side) && !isWrist) continue;
      v.fromBufferAttribute(pos, i);
      sm.applyBoneTransform(i, v);
      v.applyMatrix4(sm.matrixWorld);
      const cl = handleClearance(side, { x: v.x, y: v.y, z: v.z });
      if (isWrist) wristMin = Math.min(wristMin, cl);
      else { const f = m![1]!; minCl[f] = Math.min(minCl[f] ?? Infinity, cl); }
    }
    for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb'] as const) {
      const cl = minCl[f];
      assert.ok(cl !== undefined, `${side} ${f}: vertici skin trovati`);
      // Tocco: almeno un punto della pelle arriva a contatto del manico (entro 4 mm) e non lo attraversa
      // (la pelle si schiaccia sul manico: tolleranza 6 mm di affondamento, come una presa stretta).
      assert.ok(cl <= 0.004, `${side} ${f}: dito a contatto con il manico (${(cl * 1000).toFixed(1)} mm)`);
      assert.ok(cl >= -0.006, `${side} ${f}: pelle non affonda nel manico (${(cl * 1000).toFixed(1)} mm)`);
    }
    assert.ok(wristMin >= 0.002, `${side}: polso libero dal manico (${(wristMin * 1000).toFixed(1)} mm)`);
  }
});
