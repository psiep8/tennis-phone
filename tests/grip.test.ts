// A1 — impugnatura e racchetta: geometria del manico e del socket, bevel, dita attorno al manico, mira a contatto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {
  GRIP_BEVEL, GRIP_POSE, HANDLE, HANDLE_R, HAND_JOINTS, LEFT_BEVEL_TWO_HAND, LEFT_HANDLE_OFFSET, RACKET_REACH,
  buttPoint, cross, curledFinger, dot, gripFor, handleDistance, handlePoint, norm, racketQuat, restJoint, socketBasis, sub, type FingerName, type GripName,
} from '../src/render/grip.ts';
import { createRetargeter } from '../src/render/retarget.ts';
import { sampleStroke, type ClipSet } from '../src/render/mocapClips.ts';
import { contactTarget } from '../src/render/anim.ts';
import { SERVE } from '../src/config.ts';

const FINGERS: FingerName[] = ['index', 'middle', 'ring', 'pinky', 'thumb'];

test('A1 manico: circonferenza ~11 cm, socket e tappo nel palmo, base ortonormale', () => {
  assert.ok(Math.abs(2 * Math.PI * HANDLE_R - 0.11) < 0.002, 'circonferenza del manico 11 cm');
  for (const side of ['R', 'L'] as const) {
    const { h } = HANDLE[side];
    assert.ok(Math.abs(Math.hypot(h.x, h.y, h.z) - 1) < 1e-5, 'asse del manico unitario');
    assert.ok(h.y > 0.9, 'il manico esce dal palmo verso le dita (in diagonale, non lungo l avambraccio)');
    // Il manico non è il prolungamento dell'avambraccio (che sta lungo -Y dal polso).
    assert.ok(Math.acos(Math.abs(h.y)) > 0.25, 'asse del manico inclinato rispetto all avambraccio');
    const b = socketBasis(side);
    assert.ok(Math.abs(dot(b.x, b.y)) < 1e-6 && Math.abs(dot(b.x, b.z)) < 1e-6 && Math.abs(dot(b.y, b.z)) < 1e-6, 'assi del socket ortogonali');
    assert.ok(dot(cross(b.x, b.y), b.z) > 0.999, 'base destrorsa');
    // Tappo dalla parte del mignolo, al tallone della mano; testa 42 cm sopra la presa.
    const butt = buttPoint(side);
    const pinky = restJoint(side, 'pinky', 0), index = restJoint(side, 'index', 0);
    assert.ok(Math.hypot(butt.x - pinky.x, butt.y - pinky.y, butt.z - pinky.z) < Math.hypot(butt.x - index.x, butt.y - index.y, butt.z - index.z), 'tappo piu vicino al mignolo che all indice');
    assert.ok(handleDistance(side, butt).d < 1e-6);
    assert.ok(handleDistance(side, butt).t < -0.079, 'tappo 8 cm sotto la presa');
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
  assert.equal(LEFT_BEVEL_TWO_HAND, 6, 'due mani: la sinistra sta sopra il bevel 6');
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

test('A1 dita: chiuse attorno al manico senza attraversarlo, indice staccato, pollice opposto', () => {
  for (const side of ['R', 'L'] as const) {
    for (const f of FINGERS) {
      const pts = curledFinger(side, f);
      const joints = f === 'thumb' ? pts.slice(0, 3) : pts.slice(0, 4);
      const tip = pts[pts.length - 1]!;
      for (const p of joints) assert.ok(handleDistance(side, p).d >= HANDLE_R + 0.006, `${side} ${f}: giunto fuori dal manico (${(handleDistance(side, p).d * 1000).toFixed(1)} mm)`);
      assert.ok(handleDistance(side, tip).d >= HANDLE_R + 0.003, `${side} ${f}: punta appoggiata sul manico, non dentro (${(handleDistance(side, tip).d * 1000).toFixed(1)} mm)`);
    }
    // Indice "grilletto": la punta dell'indice è staccata lungo il manico da quella del medio.
    const t = (f: FingerName): number => { const p = curledFinger(side, f).at(-1)!; return handleDistance(side, p).t; };
    assert.ok(Math.abs(t('index') - t('middle')) > 0.04, `${side}: indice staccato dal medio`);
    // Pollice opposto: sta dall'altra parte del manico rispetto alle dita (destra: medio/anulare/mignolo;
    // sinistra: indice, che è sopra il manico nel rovescio a due mani).
    const perp = (f: FingerName, k: number): { x: number; y: number; z: number } => {
      const p = curledFinger(side, f)[k]!; const { t: tt } = handleDistance(side, p); const h = HANDLE[side].h;
      return norm(sub(p, { x: HANDLE[side].c.x + h.x * tt, y: HANDLE[side].c.y + h.y * tt, z: HANDLE[side].c.z + h.z * tt }));
    };
    if (side === 'R') {
      for (const f of ['middle', 'ring', 'pinky'] as const) assert.ok(dot(perp('thumb', 1), perp(f, 2)) < -0.5, `pollice opposto a ${f}`);
    } else {
      assert.ok(dot(perp('thumb', 2), perp('index', 2)) < -0.5, 'pollice sinistro opposto all indice');
    }
    // Tutte le dita stanno sulla lunghezza del manico (tappo -8 cm .. testa).
    for (const f of FINGERS) {
      const p = curledFinger(side, f).at(-1)!;
      const { t: tt } = handleDistance(side, p);
      assert.ok(tt > -0.08 && tt < 0.2, `${side} ${f}: punta sul manico (${(tt * 100).toFixed(1)} cm)`);
    }
    // Posa salvata: 4 angoli per le dita, 6 per il pollice.
    for (const f of ['index', 'middle', 'ring', 'pinky'] as const) assert.equal(GRIP_POSE[side][f]!.length, 4);
    assert.equal(GRIP_POSE[side].thumb.length, 6);
  }
  // La mano sinistra è lo specchio della destra.
  for (const f of FINGERS) for (let k = 0; k < HAND_JOINTS[f].joints.length; k++) {
    const r = restJoint('R', f, k), l = restJoint('L', f, k);
    assert.ok(Math.abs(r.x + l.x) < 1e-12 && r.y === l.y && r.z === l.z);
  }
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
  rig.setHands({ axisR: new THREE.Vector3(0.3, -0.88, 0.36).normalize(), quatR: new THREE.Quaternion(), quatL: new THREE.Quaternion(), km: 0.847, mw: SCALE });
  return { model, rig, bones };
}
const JB = { R: { x: 0.0005, y: 0.0713, z: 0.0027 }, L: { x: -0.0005, y: 0.0713, z: 0.0027 } };
// Socket e centro del piatto ricostruiti dalle ossa, come nel modello vero (gripSocket sotto l'osso del palmo).
function socketPose(bones: Record<string, THREE.Object3D>, side: 'R' | 'L'): { p: THREE.Vector3; q: THREE.Quaternion } {
  const S = side === 'R' ? 'Right' : 'Left';
  const hand = bones[`${S}Hand`]!;
  modelQ.copy(hand.getWorldQuaternion(new THREE.Quaternion()));
  const c = HANDLE[side].c, j = JB[side];
  const p = hand.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(j.x + c.x, j.y + c.y, j.z + c.z).applyQuaternion(modelQ).multiplyScalar(0.847));
  const b = socketBasis(side);
  const qs = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(b.x.x, b.x.y, b.x.z), new THREE.Vector3(b.y.x, b.y.y, b.y.z), new THREE.Vector3(b.z.x, b.z.y, b.z.z)));
  return { p, q: modelQ.multiply(qs) };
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
  let worst = 0, worstName = '';
  for (const c of cases) {
    const frame = sampleStroke(set, c.clip, 0); // istante di contatto
    for (const y of c.ys) {
      const old = structuredClone(frame);
      const ct = contactTarget(c.bz >= 0 ? 1 : -1, y, c.bz);
      rig.apply(frame, { travel: false, aim: { target: [ct.x, ct.y, ct.z], w: 1, twoHand: c.twoHand } });
      model.updateMatrixWorld(true);
      const sock = socketPose(bones, 'R');
      const head = sock.p.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q), RACKET_REACH * SCALE);
      const err = head.distanceTo(new THREE.Vector3(ct.x, ct.y, ct.z));
      if (err > worst) { worst = err; worstName = `${c.clip} y=${y}`; }
      assert.ok(err < 0.01, `${c.clip} a y=${y} m: centro del piatto a ${(err * 100).toFixed(2)} cm dal bersaglio`);
      if (c.twoHand) {
        // Mano sinistra sul manico, 4.5 cm sopra la presa destra, con lo stesso asse del manico.
        const sockL = socketPose(bones, 'L');
        const axle = new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q);
        const want = sock.p.clone().addScaledVector(axle, LEFT_HANDLE_OFFSET * SCALE);
        assert.ok(sockL.p.distanceTo(want) < 0.012, `${c.clip} y=${y}: palmo sinistro sul manico (${(sockL.p.distanceTo(want) * 100).toFixed(1)} cm)`);
        const axleL = new THREE.Vector3(0, 1, 0).applyQuaternion(sockL.q);
        assert.ok(axleL.dot(axle) > 0.97, 'mano sinistra allineata al manico');
      }
      Object.assign(frame, old);
    }
  }
  assert.ok(worst < 0.01, `errore massimo ${(worst * 100).toFixed(2)} cm (${worstName})`);
  // Palla fuori portata (es. diritto altissimo): la racchetta punta alla palla e resta tesa verso di essa.
  const hi = sampleStroke(set, 'forehand', 0);
  const far = contactTarget(1, 1.9, 0.42);
  rig.apply(hi, { travel: false, aim: { target: [far.x, far.y, far.z], w: 1, twoHand: false } });
  model.updateMatrixWorld(true);
  const sockHi = socketPose(bones, 'R');
  const shaft = new THREE.Vector3(0, 1, 0).applyQuaternion(sockHi.q);
  const toBall = new THREE.Vector3(far.x, far.y, far.z).sub(sockHi.p).normalize();
  assert.ok(shaft.dot(toBall) > 0.999, 'palla fuori portata: il piatto guarda la palla');
  // Servizio: contatto a 0.3 m davanti, SERVE.hitHeight in alto, sulla linea centrale.
  const srv = sampleStroke(set, 'serve', 0);
  rig.apply(srv, { travel: false, aim: { target: [0.3, SERVE.hitHeight, 0], w: 1, twoHand: false } });
  model.updateMatrixWorld(true);
  const sock = socketPose(bones, 'R');
  const head = sock.p.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(sock.q), RACKET_REACH * SCALE);
  assert.ok(head.distanceTo(new THREE.Vector3(0.3, SERVE.hitHeight, 0)) < 0.01, `servizio: ${(head.distanceTo(new THREE.Vector3(0.3, SERVE.hitHeight, 0)) * 100).toFixed(2)} cm`);
});
