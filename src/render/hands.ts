// A1 — mani articolate (GLB "hands.glb", CC BY 4.0 Rogue Developer, vedi assets/CREDITS.md) agganciate allo scheletro
// dei personaggi. Le ossa delle dita (wrist/hand/dita) vengono messe sotto RightHand/LeftHand del personaggio; le mesh
// skin hanno bind identità (skin = osso.matrixWorld * IBM * vertice) e vanno aggiunte alla scena dal chiamante
// (scene.add(hands.root)). Il socket del manico (gripSocketR/L) è figlio dell'osso del palmo: la racchetta si aggancia
// lì, non al polso.
import * as THREE from 'three';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { gltfLoader } from './gltf.ts';
import { HANDLE, HAND_LENGTH, HAND_SCALE, HAND_TUCK, gripRotations, racketQuat, socketBasis, type GripName, type HandSide } from './grip.ts';
import type { HandRig } from './retarget.ts';

export type HandPose = 'grip' | 'open';
export type HandsInfo = {
  root: THREE.Group; // mesh skin delle mani: da aggiungere alla scena con scene.add(hands.root)
  socket: Record<HandSide, THREE.Object3D>; // gripSocketR / gripSocketL (figli di hand_R / hand_L)
  /** Aggancia la racchetta al socket destro: origine nel punto di presa, bevel dell'impugnatura attorno all'asse. */
  holdRacket(racket: THREE.Object3D, grip: GripName): void;
  /** Cambia impugnatura (bevel): ruota la racchetta attorno al manico. */
  setGrip(grip: GripName): void;
  /** Chiude le dita attorno al manico ('grip') o le lascia aperte ('open'). */
  setPose(side: HandSide, pose: HandPose): void;
  /** Dati della mano per il retarget (retarget.ts): asse del manico a riposo, frame mano->modello, scale. */
  rest: HandRig;
};

const TEMPLATE = 'models/characters/hands.glb';
let template: Promise<THREE.Group> | null = null;

/** Carica una sola volta il GLB delle mani (rest pose, frame canonico). */
function loadHandsTemplate(): Promise<THREE.Group> {
  if (!template) {
    template = gltfLoader().loadAsync(TEMPLATE).then((g) => {
      g.scene.updateMatrixWorld(true);
      return g.scene;
    }).catch((e) => {
      template = null; // un errore di rete non resta in cache per sempre
      throw e;
    });
  }
  return template;
}

// Lettura di un attributo (anche interleaved): three denormalizza già i valori normalizzati in getX/getY/getZ/getW.
function attrReader(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): (i: number, k: number) => number {
  return (i, k) => (k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i));
}

/** Peso delle vecchie mani (0..1) di ogni vertice, letto da skinIndex/skinWeight. */
function handWeights(mesh: THREE.SkinnedMesh, names: Set<string>): Float32Array {
  const geo = mesh.geometry;
  const si = geo.attributes.skinIndex!, sw = geo.attributes.skinWeight!;
  const rj = attrReader(si), rw = attrReader(sw);
  const isHand = mesh.skeleton.bones.map((b) => names.has(b.name));
  const out = new Float32Array(si.count);
  for (let i = 0; i < si.count; i++) {
    let h = 0;
    for (let k = 0; k < 4; k++) if (isHand[rj(i, k) | 0]) h += rw(i, k);
    out[i] = h;
  }
  return out;
}

/** Toglie dal personaggio le vecchie mani (triangoli con peso medio sulle ossa Hand > 0.6): restano i polsi. */
function stripOldHands(model: THREE.Object3D): void {
  const names = new Set(['LeftHand', 'RightHand']);
  model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.geometry.attributes.skinIndex) return;
    const idx = mesh.geometry.index;
    if (!idx) return;
    const hw = handWeights(mesh, names);
    const src = idx.array;
    const kept: number[] = [];
    for (let t = 0; t < src.length; t += 3) {
      const a = src[t]!, b = src[t + 1]!, d = src[t + 2]!;
      if ((hw[a]! + hw[b]! + hw[d]!) / 3 <= 0.6) kept.push(a, b, d);
    }
    if (kept.length !== src.length) {
      // Stesso tipo di indice del file originale (Uint16 o Uint32): i valori restano quelli di prima.
      mesh.geometry.setIndex(new THREE.BufferAttribute(src instanceof Uint32Array ? new Uint32Array(kept) : new Uint16Array(kept), 1));
    }
  });
}

// Direzione delle dita nella posa a riposo: dal polso verso la parte più lontana della vecchia mano (spazio mondo).
function fingersDir(model: THREE.Object3D, joint: THREE.Vector3, side: 'Left' | 'Right'): THREE.Vector3 | null {
  const names = new Set([`${side}Hand`]);
  const pts: { d: number; p: THREE.Vector3 }[] = [];
  const v = new THREE.Vector3();
  model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.geometry.attributes.skinIndex) return;
    const hw = handWeights(mesh, names);
    const pos = mesh.geometry.attributes.position!;
    const rp = attrReader(pos);
    for (let i = 0; i < pos.count; i++) {
      if (hw[i]! < 0.6) continue;
      v.set(rp(i, 0), rp(i, 1), rp(i, 2)).applyMatrix4(mesh.matrixWorld);
      pts.push({ d: v.distanceTo(joint), p: v.clone() });
    }
  });
  if (pts.length < 8) return null;
  pts.sort((a, b) => b.d - a.d);
  const n = Math.max(3, Math.floor(pts.length * 0.05));
  const cen = new THREE.Vector3();
  for (let i = 0; i < n; i++) cen.add(pts[i]!.p);
  cen.multiplyScalar(1 / n);
  const dir = cen.sub(joint);
  return dir.lengthSq() > 1e-6 ? dir.normalize() : null;
}

export type AttachOptions = {
  scale: number; // scala radice del personaggio (metri / unità modello)
  tint?: number; // colore pelle (moltiplica la texture della mano)
};

/**
 * Aggancia le due mani al personaggio in posa a riposo e toglie le vecchie mani del GLB. `model` è la scena GLB
 * del personaggio (già dentro il suo holder). Va chiamata prima di animare; le mesh delle mani vanno aggiunte alla
 * scena dal chiamante (scene.add(hands.root)) e tolte insieme al personaggio quando non serve più.
 */
export async function attachHands(model: THREE.Object3D, opts: AttachOptions): Promise<HandsInfo> {
  model.updateMatrixWorld(true);
  // Modelli con mani native e dita articolate proprie (atleta MPFB): si tengono le loro mani, niente template.
  const native = !!model.getObjectByName('RightHandIndex1');
  const all: Record<string, THREE.Object3D> = {};
  if (!native) {
    const tpl = await loadHandsTemplate();
    const clone = skeletonClone(tpl);
    clone.traverse((o) => (all[o.name] = o));
  }
  const modelQInv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const bone = (n: string): THREE.Object3D => {
    const o = model.getObjectByName(n);
    if (!o) throw new Error(`hand bone missing: ${n}`);
    return o;
  };

  const root = new THREE.Group();
  root.name = 'Hands';

  const socket = {} as Record<HandSide, THREE.Object3D>;
  const rest: HandRig = { axisR: new THREE.Vector3(0, 1, 0), quatR: new THREE.Quaternion(), quatL: new THREE.Quaternion(), km: 1, mw: 1 };
  let k = 1;

  for (const side of ['R', 'L'] as HandSide[]) {
    const S = side === 'R' ? 'Right' : 'Left';
    const handBone = bone(`${S}Hand`);
    const foreBone = bone(`${S}ForeArm`);
    const joint = handBone.getWorldPosition(new THREE.Vector3());
    const lower = joint.distanceTo(foreBone.getWorldPosition(new THREE.Vector3())); // avambraccio in metri (mondo)
    k = (HAND_SCALE * lower) / HAND_LENGTH; // mano = 0.74 x avambraccio (proporzione reale)
    const boneScale = handBone.getWorldScale(new THREE.Vector3()).x; // unità modello -> metri nel mondo all'osso mano
    const f = fingersDir(model, joint, S) ?? joint.clone().sub(foreBone.getWorldPosition(new THREE.Vector3())).normalize();
    const side0 = new THREE.Vector3(side === 'R' ? 1 : -1, 0, 0); // palmo verso il corpo nella posa A
    const palm = side0.addScaledVector(f, -side0.dot(f));
    if (palm.lengthSq() < 0.05) palm.set(0, 0, side === 'R' ? 1 : -1);
    palm.normalize();
    const thumbAxis = new THREE.Vector3().crossVectors(f, palm).normalize(); // asse +X del modello mano, nel mondo
    const qMapWorld = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(thumbAxis, f, palm));
    const qMapModel = modelQInv.clone().multiply(qMapWorld); // frame mano -> modello a riposo
    const handRestModelQ = modelQInv.clone().multiply(handBone.getWorldQuaternion(new THREE.Quaternion()));

    if (!native) {
      // Radici del template: Hand_R / Hand_L -> [wrist_X, nodi mesh skin, nodi mesh unghie].
      const wrist = all[`wrist_${side}`]!;
      const handRoot = all[`Hand_${side}`]!;
      for (const ch of [...handRoot.children]) {
        if (ch === wrist) continue;
        ch.removeFromParent();
        root.add(ch); // le mesh restano nella scena: bind invariato, la skin la muovono le ossa
      }
      // Polso sotto l'osso Hand del personaggio; hand_R/L e le dita restano figli del polso.
      handBone.add(wrist);
      // A2: la mano entra nell'avambraccio di HAND_TUCK (il taglio del vecchio polso nel modello del personaggio
      // cade prima del giunto: senza questo la cuffia del template resta staccata e se ne vede l'interno).
      wrist.position.set(0, -HAND_TUCK, 0);
      wrist.quaternion.copy(handRestModelQ.invert().multiply(qMapModel));
      wrist.scale.setScalar(k / boneScale); // mano a misura reale nel mondo (le ossa del personaggio possono essere in cm)
    }

    // Socket del manico: figlio dell'osso del palmo, Y = asse del manico, X = verso la nocca dell'indice.
    // grip.ts misura nel frame del polso (origine = articolazione del polso): qui si toglie lo spostamento
    // dell'osso del palmo (A2: prima il socket finiva 7 cm fuori dal palmo, lontano dalle dita che stringono).
    const b = socketBasis(side);
    const sock = new THREE.Object3D();
    sock.name = `gripSocket${side}`;
    const qb = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
      new THREE.Vector3(b.x.x, b.x.y, b.x.z), new THREE.Vector3(b.y.x, b.y.y, b.y.z), new THREE.Vector3(b.z.x, b.z.y, b.z.z),
    ));
    if (native) {
      // Mano nativa: il polso del modello È il frame del polso. Presa in metri nel mondo, poi nello spazio dell'osso mano.
      const origin = joint.clone().add(new THREE.Vector3(b.origin.x, b.origin.y - HAND_TUCK, b.origin.z).multiplyScalar(k).applyQuaternion(qMapWorld));
      const world = new THREE.Matrix4().compose(origin, qMapWorld.clone().multiply(qb), new THREE.Vector3(k, k, k));
      handBone.matrixWorld.clone().invert().multiply(world).decompose(sock.position, sock.quaternion, sock.scale);
      handBone.add(sock);
    } else {
      const handLocal = all[`hand_${side}`]!.position;
      sock.position.set(b.origin.x - handLocal.x, b.origin.y - HAND_TUCK - handLocal.y, b.origin.z - handLocal.z);
      sock.quaternion.copy(qb);
      all[`hand_${side}`]!.add(sock);
    }
    socket[side] = sock;

    const H = HANDLE[side];
    if (side === 'R') {
      rest.quatR.copy(qMapModel);
      rest.axisR.set(H.h.x, H.h.y, H.h.z).applyQuaternion(qMapModel).normalize();
    } else rest.quatL.copy(qMapModel);
  }
  rest.km = k / opts.scale;
  rest.mw = 1 / opts.scale; // unità modello per metro nel mondo (la racchetta è in metri veri)

  // Mesh: ombre, niente culling, tinta pelle.
  const tint = opts.tint;
  const mats = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = true;
    if (tint === undefined) return;
    const src = Array.isArray(m.material) ? m.material : [m.material];
    const out = src.map((mat) => {
      let c = mats.get(mat);
      if (!c) {
        const copy = (mat as THREE.MeshStandardMaterial).clone();
        if (mat.name === 'HandSkin') copy.color.setHex(tint);
        mats.set(mat, copy);
        c = copy;
      }
      return c;
    });
    m.material = Array.isArray(m.material) ? out : out[0]!;
  });

  // Posa delle dita: chiusa attorno al manico o aperta (riposo).
  const finger = (name: string): THREE.Object3D | undefined => all[name];
  const setPose = (side: HandSide, pose: HandPose): void => {
    if (native) return; // le dita native stanno nella posa morbida del modello
    if (pose === 'open') {
      for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (let j = 1; j <= 4; j++) finger(f + side + j)?.quaternion.identity();
      return;
    }
    for (const r of gripRotations(side)) finger(r.bone)?.quaternion.set(r.q.x, r.q.y, r.q.z, r.q.w);
  };
  setPose('R', 'grip');
  setPose('L', 'open');
  if (!native) stripOldHands(model);

  let racketRef: THREE.Object3D | null = null;
  const setGrip = (grip: GripName): void => {
    if (!racketRef) return;
    const q = racketQuat(grip);
    racketRef.quaternion.set(q.x, q.y, q.z, q.w);
  };
  return {
    root,
    socket,
    rest,
    setPose,
    setGrip,
    holdRacket(racket, grip) {
      if (racketRef && racketRef !== racket) racketRef.removeFromParent(); // una racchetta sola per volta
      racketRef = racket;
      socket.R.add(racket);
      racket.position.set(0, 0, 0);
      racket.scale.setScalar(1 / k); // il mondo della mano è in metri k: la racchetta resta a misura reale
      setGrip(grip);
    },
  };
}
