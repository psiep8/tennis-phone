import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PLAYER } from '../src/config.ts';
import { contactTarget } from '../src/render/anim.ts';
import { gltfLoader } from '../src/render/gltf.ts';
import { LEFT_HANDLE_OFFSET, RACKET_REACH } from '../src/render/grip.ts';
import { attachHands } from '../src/render/hands.ts';
import type { ClipSet, Frame } from '../src/render/mocapClips.ts';
import { createMocapDriver } from '../src/render/mocapPlayer.ts';
import { createRetargeter } from '../src/render/retarget.ts';
import type { StrokeName } from '../src/sim/stroke.ts';

const load = (f: string): ClipSet => JSON.parse(readFileSync(new URL(`../public/mocap/${f}`, import.meta.url), 'utf8')) as ClipSet;
const strokes = load('strokes.json');

/** Distance from the left wrist to the grip point on the handle (12 cm above the right wrist). */
function leftHandToGrip(f: Frame): number {
  const W = f.rWrist!;
  const T = f.rTip!;
  const L = Math.hypot(T[0] - W[0], T[1] - W[1], T[2] - W[2]) || 1;
  const g = [W[0] + ((T[0] - W[0]) / L) * 0.12, W[1] + ((T[1] - W[1]) / L) * 0.12, W[2] + ((T[2] - W[2]) / L) * 0.12];
  const l = f.lWrist!;
  return Math.hypot(l[0] - g[0], l[1] - g[1], l[2] - g[2]);
}

test('mocap backhand two hands: the left hand stays on the handle from the preparation to the end of the swing', () => {
  const d = createMocapDriver(strokes);
  const X = -12.35;
  let t = 0;
  let bx = -7.4;
  const req = (over: Record<string, unknown> = {}) => ({ t, x: X, z: 0, facing: 1 as const, backhand: 2 as const, swingT: -1, serveT: -1, incoming: true, stroke: 'forehand' as const, ball: { x: bx, y: 1.0, z: -0.4 }, ...over });
  // Incoming ball on the left side: the preparation uses the two-handed backhand clip.
  const prep: Frame[] = [];
  for (let i = 0; i < 12; i++) {
    const r = d.update(req());
    if (r.frame) prep.push(r.frame);
    t += 0.02;
    bx -= 0.4; // incoming: x decreases toward the player
  }
  assert.ok(prep.length > 5, 'preparation frames');
  // Swing: the whole stroke, from just before impact to the follow-through end.
  const swing: Frame[] = [];
  for (const st of [0, 0.04, 0.08, 0.13, 0.2, 0.28, 0.36, 0.42]) {
    const r = d.update(req({ swingT: st, stroke: 'backhand2', incoming: false }));
    assert.ok(r.frame, `swing frame at swingT ${st}`);
    swing.push(r.frame);
  }
  const all = [...prep, ...swing];
  const worst = Math.max(...all.map(leftHandToGrip));
  assert.ok(worst < 0.03, `left hand on the handle for the whole stroke (worst gap ${(worst * 100).toFixed(1)} cm)`);
});

test('mocap backhand two hands: at contact the racket head reaches the ball target and the left hand stays on the handle', () => {
  const contactStep = Math.round(PLAYER.swing.contactSweet * 100);
  for (const [y, z] of [[0.6, -0.2], [1.0, -0.4], [1.3, -0.5], [1.7, -0.45]]) {
    const d = createMocapDriver(strokes);
    const X = -12.35;
    const ct = contactTarget(-1, y, z);
    const goal = [ct.x, ct.y, ct.z];
    let t = 0;
    let worstHand = 0;
    let gapAtContact = Infinity;
    for (let i = 0; i <= 50; i++) {
      const r = d.update({ t: (t += 0.01), x: X, z: 0, facing: 1, backhand: 2, swingT: i / 100, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
      if (!r.frame) continue;
      worstHand = Math.max(worstHand, leftHandToGrip(r.frame));
      if (i === contactStep) gapAtContact = Math.hypot(r.frame.rTip[0] - goal[0], r.frame.rTip[1] - goal[1], r.frame.rTip[2] - goal[2]);
    }
    assert.ok(gapAtContact < 0.01, `racket head at the contact target for ball y ${y} z ${z} (gap ${(gapAtContact * 100).toFixed(1)} cm)`);
    assert.ok(worstHand < 0.03, `left hand on the handle for the whole swing, ball y ${y} z ${z} (worst gap ${(worstHand * 100).toFixed(1)} cm)`);
  }
});

test('mocap backhand two hands: the right elbow follows the clip smoothly, without a flick before contact', () => {
  const d = createMocapDriver(strokes);
  const X = -12.35;
  const DT = 1 / 240; // one recorded sim step
  let t = 0;
  let prevEl: number[] | null = null;
  let worst = 0;
  let at = 0;
  for (let i = 0; i <= Math.round(0.6 * 240); i++) {
    const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y: 1.0, z: -0.4 } });
    if (!r.frame) continue;
    if (prevEl) {
      const e = r.frame.rElbow!;
      const step = Math.hypot(e[0] - prevEl[0], e[1] - prevEl[1], e[2] - prevEl[2]);
      if (step > worst) {
        worst = step;
        at = i * DT;
      }
    }
    prevEl = r.frame.rElbow!;
  }
  assert.ok(worst < 0.035, `right elbow moves at most 3.5 cm per step (worst ${(worst * 100).toFixed(1)} cm at swingT ${at.toFixed(3)})`);
});

test('mocap strokes: the elbows move smoothly through the contact aim in forehand, one-handed backhand, serve, smash and volleys', () => {
  const X = -12.35;
  const DT = 1 / 240;
  const cases: [StrokeName, number, number, 1 | 2][] = [
    ['forehand', 1.0, 0.4, 2], ['backhand1', 1.0, -0.4, 1], ['serve', 0, 0, 2], ['smash', 2.0, 0.3, 2],
    ['volleyFh', 1.0, 0.4, 2], ['volleyBh', 0.9, -0.15, 2], ['volleyBh', 1.2, -0.3, 2],
  ];
  for (const [stroke, y, z, bh] of cases) {
    const d = createMocapDriver(strokes);
    let t = 0;
    let prev: Frame | null = null;
    let worst = 0;
    let at = 0;
    for (let i = 0; i <= Math.round(0.6 * 240); i++) {
      const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: bh, swingT: i * DT, serveT: -1, incoming: false, stroke, ball: { x: X + 1, y, z } });
      const f = r.frame;
      if (!f) continue;
      if (prev) {
        const step = (j: 'rElbow' | 'lElbow'): number => Math.hypot(f[j]![0] - prev![j]![0], f[j]![1] - prev![j]![1], f[j]![2] - prev![j]![2]);
        const m = Math.max(step('rElbow'), step('lElbow'));
        if (m > worst) {
          worst = m;
          at = i * DT;
        }
      }
      prev = f;
    }
    assert.ok(worst < 0.05, `${stroke} (ball y ${y} z ${z}): elbows move at most 5 cm per step (worst ${(worst * 100).toFixed(1)} cm at swingT ${at.toFixed(3)})`);
  }
});

test('mocap backhand two hands: high balls (1.25 m and up) keep the racket head on the target and the left hand on the handle, with no elbow flick', () => {
  const DT = 1 / 240;
  const X = -12.35;
  const contactT = PLAYER.swing.contactSweet;
  const cases: [number, number, boolean][] = [
    [1.25, -0.4, true], [1.4, -0.1, true], [1.55, -0.3, true], [1.65, -0.1, true], [1.7, -0.1, true], [1.7, -0.5, true],
    [1.8, -0.3, false], // nel frame del driver la sinistra resta ~4 cm fuori; sul rig la mira chiude il vuoto col busto (A3)
  ];
  for (const [y, z, reachable] of cases) {
    const d = createMocapDriver(strokes);
    const ct = contactTarget(-1, y, z);
    const goal = [ct.x, ct.y, ct.z];
    let t = 0;
    let prev: Frame | null = null;
    let worstHand = 0;
    let worstRight = 0;
    let worstLeft = 0;
    for (let i = 0; i <= Math.round(0.6 * 240); i++) {
      const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
      const f = r.frame;
      if (!f) continue;
      const fi = i * DT - contactT;
      if (Math.abs(fi) < 0.1) worstHand = Math.max(worstHand, leftHandToGrip(f));
      if (prev && Math.abs(fi) < 0.105) {
        const step = (j: 'rElbow' | 'lElbow'): number => Math.hypot(f[j]![0] - prev![j]![0], f[j]![1] - prev![j]![1], f[j]![2] - prev![j]![2]);
        worstRight = Math.max(worstRight, step('rElbow'));
        worstLeft = Math.max(worstLeft, step('lElbow'));
      }
      prev = f;
    }
    const c = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: contactT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } }).frame!;
    const gap = Math.hypot(c.rTip![0] - goal[0], c.rTip![1] - goal[1], c.rTip![2] - goal[2]);
    const hand = leftHandToGrip(c);
    assert.ok(gap < 0.01, `racket head at the contact target for ball y ${y} z ${z} (gap ${(gap * 100).toFixed(1)} cm)`);
    assert.ok(hand < (reachable ? 0.03 : 0.06), `left hand on the handle at contact for ball y ${y} z ${z} (gap ${(hand * 100).toFixed(1)} cm)`);
    if (reachable) assert.ok(worstHand < 0.03, `left hand on the handle through the swing for ball y ${y} z ${z} (worst gap ${(worstHand * 100).toFixed(1)} cm)`);
    assert.ok(worstRight < 0.05, `right elbow moves at most 5 cm per step for ball y ${y} z ${z} (worst ${(worstRight * 100).toFixed(1)} cm)`);
    assert.ok(worstLeft < 0.08, `left elbow moves at most 8 cm per step for ball y ${y} z ${z} (worst ${(worstLeft * 100).toFixed(1)} cm)`);
  }
});

// GLB senza texture: in Node non si decodificano le immagini, ma la pelle e le ossa bastano al rig.
function strippedGlb(path: string): ArrayBuffer {
  const buf = readFileSync(path);
  const jl = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8')) as {
    images?: unknown[]; textures?: unknown[]; samplers?: unknown[];
    materials?: { pbrMetallicRoughness?: { baseColorTexture?: unknown; metallicRoughnessTexture?: unknown }; normalTexture?: unknown; emissiveTexture?: unknown; occlusionTexture?: unknown }[];
  };
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials ?? []) {
    if (m.pbrMetallicRoughness) {
      delete m.pbrMetallicRoughness.baseColorTexture;
      delete m.pbrMetallicRoughness.metallicRoughnessTexture;
    }
    delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture;
  }
  const js0 = Buffer.from(JSON.stringify(json));
  const js = Buffer.concat([js0, Buffer.alloc((4 - (js0.length % 4)) % 4, 0x20)]);
  const tail = buf.subarray(20 + jl);
  const header = Buffer.alloc(20);
  header.write('glTF', 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(20 + js.length + tail.length, 8); header.writeUInt32LE(js.length, 12); header.write('JSON', 16);
  const ab = Buffer.concat([header, js, tail]);
  return ab.buffer.slice(ab.byteOffset, ab.byteOffset + ab.byteLength) as ArrayBuffer;
}

// A3: percorso completo (driver -> retargeter -> player.glb con le mani vere). Il busto si piega verso la palla
// quando la clavicola sinistra non basta: il palmo sinistro resta sul manico anche nelle palle alte, in tutta la
// preparazione, la salita della mira (w da 0 a 1) e il contatto.
test('mocap backhand two hands: on the real rig the left palm stays on the handle up to 1.8 m, through the aim ramp and at contact', async () => {
  const base = 'http://local.test/';
  const files: Record<string, ArrayBuffer> = {
    'models/characters/hands.glb': strippedGlb('public/models/characters/hands.glb'),
    'models/player.glb': strippedGlb('public/models/player.glb'),
  };
  const g = globalThis as unknown as { fetch: unknown; Request: unknown; ProgressEvent: unknown };
  const realFetch = g.fetch, RealRequest = g.Request, RealProgress = g.ProgressEvent;
  g.fetch = async (u: unknown): Promise<Response> => {
    const url = typeof u === 'string' ? u : (u as { url: string }).url;
    const key = Object.keys(files).find((k) => url.endsWith(k));
    if (!key) throw new Error(`fetch inattesa: ${url}`);
    return new Response(files[key]!.slice(0));
  };
  g.Request = class extends (RealRequest as new (input: string | Request, init?: RequestInit) => Request) {
    constructor(input: string | Request, init?: RequestInit) {
      super(typeof input === 'string' && !/^[a-z]+:/i.test(input) ? base + input : input, init);
    }
  };
  g.ProgressEvent = class extends Event {
    constructor(type: string, init?: Record<string, unknown>) { super(type); Object.assign(this, init); }
  };
  try {
    const model = (await gltfLoader().loadAsync(`${base}models/player.glb`)).scene;
    model.updateMatrixWorld(true);
    const rig = createRetargeter(model);
    const box = new THREE.Box3().setFromObject(model);
    const mw = (box.max.y - box.min.y) / 1.8; // unità modello per metro
    const hands = await attachHands(model, { scale: 1 / mw });
    rig.setHands(hands.rest);
    const toModel = (x: number, y: number, z: number): [number, number, number] => [-z * mw, y * mw, x * mw];
    const measure = (): { gap: number; head: THREE.Vector3 } => {
      const pR = hands.socket.R.getWorldPosition(new THREE.Vector3());
      const pL = hands.socket.L.getWorldPosition(new THREE.Vector3());
      const axle = new THREE.Vector3(0, 1, 0).applyQuaternion(hands.socket.R.getWorldQuaternion(new THREE.Quaternion())).normalize();
      return { gap: pL.distanceTo(pR.clone().addScaledVector(axle, LEFT_HANDLE_OFFSET * mw)), head: pR.clone().addScaledVector(axle, RACKET_REACH * mw) };
    };
    const DT = 1 / 240;
    const X = -12.35, contactT = PLAYER.swing.contactSweet;
    // [altezza, lato, piatto sul bersaglio entro 1 cm]; l'angolo più estremo (1,8 m, -0,55 m) arriva entro ~2 cm.
    const cases: [number, number, boolean][] = [
      [0.9, -0.42, true], [1.2, -0.42, true], [1.4, -0.42, true], [1.6, -0.42, true], [1.7, -0.42, true], [1.8, -0.42, true],
      [1.4, -0.1, true], [1.7, -0.1, true], [1.8, -0.1, true], [1.8, -0.3, true], [1.0, -0.2, true],
      [1.8, -0.55, false],
    ];
    for (const [y, z, exact] of cases) {
      const d = createMocapDriver(strokes);
      let t = 0, bx = X + 4;
      const apply = (r: ReturnType<typeof d.update>): void => {
        if (!r.frame) return;
        const aim = r.aim && { ...r.aim, target: r.aim.target ? toModel(r.aim.target[0], r.aim.target[1], r.aim.target[2]) : null };
        rig.apply(r.frame, { travel: false, aim });
        model.updateMatrixWorld(true);
      };
      // Preparazione: palla in arrivo a 6 m/s, si usa il clip del rovescio a due mani.
      let frames = 0, worst = 0;
      for (let i = 0; i < 30; i++) {
        const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: -1, serveT: -1, incoming: true, stroke: 'backhand2', ball: { x: (bx -= 6 * DT), y, z } });
        apply(r);
        if (!r.frame) continue;
        frames++;
        worst = Math.max(worst, measure().gap);
      }
      assert.ok(frames > 10, `preparation frames for ball y ${y} z ${z} (${frames})`);
      // Colpo: dalla preparazione alla fine del movimento, passo 1/240 s come il gioco.
      const ct = contactTarget(-1, y, z);
      const goal = new THREE.Vector3(...toModel(ct.x, ct.y, ct.z));
      const iContact = Math.round(contactT / DT);
      let headAtContact = Infinity;
      for (let i = 0; i <= Math.round(0.6 * 240); i++) {
        const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
        apply(r);
        if (!r.frame) continue;
        const s = measure();
        worst = Math.max(worst, s.gap);
        if (i === iContact) headAtContact = s.head.distanceTo(goal);
      }
      assert.ok(worst < 0.012, `left palm on the handle for the whole stroke, ball y ${y} z ${z} (worst gap ${(worst * 100).toFixed(2)} cm)`);
      assert.ok(headAtContact < (exact ? 0.01 : 0.025), `racket head at the contact target, ball y ${y} z ${z} (${(headAtContact * 100).toFixed(2)} cm)`);
    }
  } finally {
    g.fetch = realFetch; g.Request = RealRequest; g.ProgressEvent = RealProgress;
  }
});

// A3: la mira entra gradualmente. All'apertura della finestra (w≈0) mano e gomiti non saltano; lungo la salita i
// gomiti si muovono a piccoli passi. Prima: mano 103-179°, gomiti 7-27 cm in un solo passo di 1/240 s, e il
// gomito sinistro fino a 40 cm lungo la salita. Soglie sul misurato (12 palle): apertura mano 3.6-7.0°, gomito
// destro 4.5-7.0 cm, sinistro 1.5-2.9 cm. Finestra: mano 32-65°, tranne i 133.1° di 1.8/-0.55 (la posa mirata
// vicino al contatto si ribalta di 133° nel solver, che non si tocca; la discesa la segue, al massimo 59.0° per
// passo: il rollio del follow-through); gomito destro 12.4 cm su 1.8/-0.1 (metà salita: la corda passa a ~10 cm
// dalla spalla e lì il mocap stesso muove il gomito destro di ~13 cm per passo) e 10.3 cm su 1.7/-0.1, altrimenti
// ≤ 7.7 cm; gomito sinistro ≤ 7.0 cm.
test('mocap backhand two hands: the aim enters without a jump (hand and elbows) on the real rig', async () => {
  const base = 'http://local.test/';
  const files: Record<string, ArrayBuffer> = {
    'models/characters/hands.glb': strippedGlb('public/models/characters/hands.glb'),
    'models/player.glb': strippedGlb('public/models/player.glb'),
  };
  const g = globalThis as unknown as { fetch: unknown; Request: unknown; ProgressEvent: unknown };
  const realFetch = g.fetch, RealRequest = g.Request, RealProgress = g.ProgressEvent;
  g.fetch = async (u: unknown): Promise<Response> => {
    const url = typeof u === 'string' ? u : (u as { url: string }).url;
    const key = Object.keys(files).find((k) => url.endsWith(k));
    if (!key) throw new Error(`fetch inattesa: ${url}`);
    return new Response(files[key]!.slice(0));
  };
  g.Request = class extends (RealRequest as new (input: string | Request, init?: RequestInit) => Request) {
    constructor(input: string | Request, init?: RequestInit) {
      super(typeof input === 'string' && !/^[a-z]+:/i.test(input) ? base + input : input, init);
    }
  };
  g.ProgressEvent = class extends Event {
    constructor(type: string, init?: Record<string, unknown>) { super(type); Object.assign(this, init); }
  };
  try {
    const model = (await gltfLoader().loadAsync(`${base}models/player.glb`)).scene;
    model.updateMatrixWorld(true);
    const rig = createRetargeter(model);
    const box = new THREE.Box3().setFromObject(model);
    const mw = (box.max.y - box.min.y) / 1.8;
    const hands = await attachHands(model, { scale: 1 / mw });
    rig.setHands(hands.rest);
    const toModel = (x: number, y: number, z: number): [number, number, number] => [-z * mw, y * mw, x * mw];
    const bones: Record<string, THREE.Bone> = {};
    model.traverse((o) => { if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone; });
    const pose = (): { qR: THREE.Quaternion; eR: THREE.Vector3; eL: THREE.Vector3 } => ({
      qR: bones.RightHand!.getWorldQuaternion(new THREE.Quaternion()),
      eR: bones.RightForeArm!.getWorldPosition(new THREE.Vector3()),
      eL: bones.LeftForeArm!.getWorldPosition(new THREE.Vector3()),
    });
    const rot = (a: THREE.Quaternion, b: THREE.Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b))));
    const DT = 1 / 240;
    const X = -12.35;
    const cases: [number, number][] = [
      [0.9, -0.42], [1.2, -0.42], [1.4, -0.42], [1.6, -0.42], [1.7, -0.42], [1.8, -0.42],
      [1.4, -0.1], [1.7, -0.1], [1.8, -0.1], [1.8, -0.3], [1.0, -0.2], [1.8, -0.55],
    ];
    for (const [y, z] of cases) {
      const d = createMocapDriver(strokes);
      let t = 0, bx = X + 4;
      const apply = (r: ReturnType<typeof d.update>): void => {
        if (!r.frame) return;
        const aim = r.aim && { ...r.aim, target: r.aim.target ? toModel(r.aim.target[0], r.aim.target[1], r.aim.target[2]) : null };
        rig.apply(r.frame, { travel: false, aim });
        model.updateMatrixWorld(true);
      };
      for (let i = 0; i < 30; i++) apply(d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: -1, serveT: -1, incoming: true, stroke: 'backhand2', ball: { x: (bx -= 6 * DT), y, z } }));
      // [rotazione mano, spostamento gomito destro, spostamento gomito sinistro] in un passo di 1/240 s.
      let prev = pose(), hadTarget = false;
      const open = { rot: 0, eR: 0, eL: 0 };
      const win = { rot: 0, eR: 0, eL: 0 };
      for (let i = 0; i <= Math.round(0.26 * 240); i++) {
        const r = d.update({ t: (t += DT), x: X, z: 0, facing: 1, backhand: 2, swingT: i * DT, serveT: -1, incoming: false, stroke: 'backhand2', ball: { x: X + 1, y, z } });
        apply(r);
        if (!r.frame) continue;
        const cur = pose();
        const step = { rot: (rot(prev.qR, cur.qR) * 180) / Math.PI, eR: prev.eR.distanceTo(cur.eR), eL: prev.eL.distanceTo(cur.eL) };
        const hasTarget = !!r.aim?.target && r.aim.w > 0;
        if (hasTarget && !hadTarget) { open.rot = step.rot; open.eR = step.eR; open.eL = step.eL; }
        if (hasTarget) { win.rot = Math.max(win.rot, step.rot); win.eR = Math.max(win.eR, step.eR); win.eL = Math.max(win.eL, step.eL); }
        prev = cur; hadTarget = hasTarget;
      }
      const at = `ball y ${y} z ${z}`;
      assert.ok(win.rot > 0, `aim window seen, ${at}`);
      assert.ok(open.rot < 10, `hand rotation at the aim opening, ${at} (${open.rot.toFixed(1)}°)`);
      assert.ok(open.eR < 0.08, `right elbow step at the aim opening, ${at} (${(open.eR * 100).toFixed(1)} cm)`);
      assert.ok(open.eL < 0.04, `left elbow step at the aim opening, ${at} (${(open.eL * 100).toFixed(1)} cm)`);
      assert.ok(win.eR < 0.13, `right elbow steps through the aim window, ${at} (${(win.eR * 100).toFixed(1)} cm)`);
      assert.ok(win.eL < 0.09, `left elbow steps through the aim window, ${at} (${(win.eL * 100).toFixed(1)} cm)`);
      assert.ok(win.rot < 145, `hand rotation through the aim window, ${at} (${win.rot.toFixed(0)}°)`);
    }
  } finally {
    g.fetch = realFetch; g.Request = RealRequest; g.ProgressEvent = RealProgress;
  }
});
