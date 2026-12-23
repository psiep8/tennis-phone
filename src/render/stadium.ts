// Real spectators on the stands (see assets/CREDITS.md): scanned Renderpeople people
// (idle woman, walking man, business woman, standing man, mother with child) and eleven photo-scanned
// people by restore50 (CC BY 4.0, Bonku "Body Scans" collection) with their real clothes and skin colours:
// old man with a cane, seated gentleman, man in a denim jacket, man in a checkered suit, man on the phone,
// two men together, and so on. Also the umpire figure.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { QUALITY } from '../config.ts';
import type { QualityTier } from './quality.ts';
import type { Slot } from './stands.ts';

export type StadiumView = {
  update(dt: number): void;
  setQuality(tier: QualityTier): void; // low: flat cards crowd; medium: fewer real spectators; high: all
};

type SkinnedKind = 'sophia' | 'nathan';
type StaticKind =
  | 'fabienne'
  | 'dennis'
  | 'cane'
  | 'seated'
  | 'burgundy'
  | 'denim'
  | 'windowpane'
  | 'casual'
  | 'phone'
  | 'stride'
  | 'groom'
  | 'leather'
  | 'hands';
type Kind = SkinnedKind | StaticKind;

/** Static scans: file, target bounding-box height (m) and how far the feet drop below the slot (m). */
const STATIC: Record<StaticKind, { file: string; h: number; drop: number }> = {
  fabienne: { file: 'models/people/fabienne.glb', h: 1.68, drop: 0 }, // mother carrying a child (scan includes the child)
  dennis: { file: 'models/people/dennis.glb', h: 1.8, drop: 0 },
  cane: { file: 'models/people/cane.glb', h: 1.72, drop: 0 }, // elderly man with a white walking cane
  seated: { file: 'models/people/seated.glb', h: 1.36, drop: 0.44 }, // gentleman in a suede jacket sitting, hands clasped
  burgundy: { file: 'models/people/burgundy.glb', h: 1.8, drop: 0 }, // hotel staff in a burgundy vest and trousers
  denim: { file: 'models/people/denim.glb', h: 1.78, drop: 0 }, // man in a denim jacket and plaid shirt
  windowpane: { file: 'models/people/windowpane.glb', h: 1.36, drop: 0.44 }, // man in a checkered suit sitting with crossed legs
  casual: { file: 'models/people/casual.glb', h: 1.74, drop: 0 }, // man in a black leather jacket and white tee
  phone: { file: 'models/people/phone.glb', h: 1.38, drop: 0.44 }, // man sitting with a knee up, looking at his phone
  stride: { file: 'models/people/stride.glb', h: 1.8, drop: 0 }, // man walking in shorts
  groom: { file: 'models/people/groom.glb', h: 1.82, drop: 0 }, // man in a grey suit with a boutonniere
  leather: { file: 'models/people/leather.glb', h: 1.36, drop: 0.44 }, // man in a brown leather jacket sitting with crossed legs
  hands: { file: 'models/people/hands.glb', h: 1.82, drop: 0 }, // two men standing together
};

/** Spectator mix per venue (52 people): mostly adults, old people, seated gentlemen, mothers with a child and couples. */
const PLAN: Kind[] = [
  ...Array<Kind>(4).fill('sophia'),
  ...Array<Kind>(3).fill('nathan'),
  ...Array<Kind>(2).fill('fabienne'),
  ...Array<Kind>(2).fill('dennis'),
  ...Array<Kind>(3).fill('cane'),
  ...Array<Kind>(3).fill('seated'),
  ...Array<Kind>(2).fill('burgundy'),
  ...Array<Kind>(2).fill('denim'),
  ...Array<Kind>(1).fill('windowpane'),
  ...Array<Kind>(2).fill('casual'),
  ...Array<Kind>(2).fill('phone'),
  ...Array<Kind>(1).fill('stride'),
  ...Array<Kind>(2).fill('groom'),
  ...Array<Kind>(1).fill('leather'),
  ...Array<Kind>(2).fill('hands'),
  // Extra 20 spectators so the stand pieces from the other arenas (soccer, Sndoor, Houston, UFC) are not empty.
  ...Array<Kind>(1).fill('nathan'),
  ...Array<Kind>(2).fill('cane'),
  ...Array<Kind>(2).fill('seated'),
  ...Array<Kind>(2).fill('denim'),
  ...Array<Kind>(2).fill('casual'),
  ...Array<Kind>(2).fill('phone'),
  ...Array<Kind>(1).fill('windowpane'),
  ...Array<Kind>(2).fill('burgundy'),
  ...Array<Kind>(1).fill('groom'),
  ...Array<Kind>(1).fill('leather'),
  ...Array<Kind>(1).fill('stride'),
  ...Array<Kind>(1).fill('hands'),
  ...Array<Kind>(1).fill('fabienne'),
  ...Array<Kind>(1).fill('dennis'),
];

const UMPIRE_HEIGHT = 1.75; // m
const UMPIRE_FACE_FIX = 0.85;

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function setShadows(root: THREE.Object3D, cast: boolean, receive: boolean): void {
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

/** Bounding box of a loaded skinned figure in its own root space (uses the skeleton, not the bind pose). */
function skinnedBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  root.traverse((n) => {
    const sm = n as THREE.SkinnedMesh;
    if (sm.isSkinnedMesh) {
      sm.skeleton.update();
      sm.computeBoundingBox();
      if (sm.boundingBox) box = sm.boundingBox.clone().applyMatrix4(sm.matrixWorld);
    }
  });
  return box;
}

/** Give every clone its own slightly different brightness and tint so identical scans do not look copied. */
function tintClone(person: THREE.Object3D, rnd: () => number): void {
  const t = 0.92 + rnd() * 0.14;
  const r = t * (0.98 + rnd() * 0.04);
  const g = t * (0.95 + rnd() * 0.07);
  const b = t * (0.92 + rnd() * 0.1);
  person.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color.multiply(new THREE.Color(r, g, b));
      m.material = mat;
    }
  });
}

// Flat impostor card crowd for the low quality tier: one InstancedMesh of coloured person silhouettes on the seats.
function cardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(32, 14, 8.5, 0, Math.PI * 2); // head
  g.fill();
  g.beginPath();
  g.moveTo(9, 64);
  g.quadraticCurveTo(10, 27, 32, 25);
  g.quadraticCurveTo(54, 27, 55, 64);
  g.closePath();
  g.fill(); // shoulders and torso
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const CARD_COLORS = [0x2f6fb5, 0xc94f4f, 0xe8e2d4, 0xe0b23c, 0x3f8f6a, 0x6a5b8f, 0xd97b2b, 0x4d5a6b];

function cardsCrowd(slots: Slot[], rnd: () => number): THREE.InstancedMesh {
  const n = Math.min(slots.length, QUALITY.bassa.crowdCount);
  const geo = new THREE.PlaneGeometry(0.5, 0.76);
  geo.translate(0, 0.38, 0);
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.MeshBasicMaterial({ map: cardTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }),
    Math.max(1, n),
  );
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const C = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);
  const step = slots.length / Math.max(1, n);
  for (let i = 0; i < n; i++) {
    const s = slots[Math.floor(i * step) % slots.length]!;
    const k = 0.86 + rnd() * 0.24;
    P.set(s.x, s.y, s.z);
    Q.setFromAxisAngle(Y, s.face);
    S.set(k, k, k);
    M.compose(P, Q, S);
    mesh.setMatrixAt(i, M);
    mesh.setColorAt(i, C.setHex(CARD_COLORS[Math.floor(rnd() * CARD_COLORS.length)]!));
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'audience-cards';
  return mesh;
}

export async function dressAudience(court: THREE.Group, base: string, slots: Slot[], tier: QualityTier = 'media'): Promise<StadiumView> {
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const staticIds = Object.keys(STATIC) as StaticKind[];
  const [sophiaGltf, nathanGltf, umpireGltf, ...staticGltfs] = await Promise.all([
    load('models/people/sophia.glb'),
    load('models/people/nathan.glb'),
    load('models/stadium/umpire-figure-sf.glb'),
    ...staticIds.map((id) => load(STATIC[id].file)),
  ]);
  const mixers: { mixer: THREE.AnimationMixer; rate: number }[] = [];
  const real = new THREE.Group(); // all real spectators: hidden on the low tier in favour of the cards
  real.name = 'audience-real';
  court.add(real);
  const people: THREE.Object3D[] = [];
  const rnd = seeded(4411 + slots.length * 17);
  const v3 = new THREE.Vector3();

  // Shuffle the spectator mix and give out one kind per slot (people left over when slots run out are not placed).
  for (let i = PLAN.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [PLAN[i], PLAN[j]] = [PLAN[j]!, PLAN[i]!];
  }
  // Spread the audience over EVERY stand piece: shuffle the slots inside each piece, then hand out slots
  // round-robin, so even the smallest piece gets spectators and the big stands get the most.
  const byPiece = new Map<string, Slot[]>();
  for (const s of slots) {
    const arr = byPiece.get(s.piece);
    if (arr) arr.push(s);
    else byPiece.set(s.piece, [s]);
  }
  const pools: Slot[][] = [];
  for (const arr of byPiece.values()) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    }
    pools.push(arr.reverse()); // pop() takes from the front of the shuffled list
  }
  const chosen: Slot[] = [];
  let more = true;
  while (more && chosen.length < PLAN.length) {
    more = false;
    for (const pool of pools) {
      if (chosen.length >= PLAN.length) break;
      const s = pool.pop();
      if (s) {
        chosen.push(s);
        more = true;
      }
    }
  }
  const byKind: Record<Kind, Slot[]> = {} as Record<Kind, Slot[]>;
  for (const kind of ['sophia', 'nathan', ...staticIds] as Kind[]) byKind[kind] = [];
  chosen.forEach((slot, i) => {
    const kind = PLAN[i];
    if (kind) byKind[kind].push(slot);
  });

  // ---- Renderpeople scans that come with their own skeleton ----
  const skinned = (
    gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] } | null,
    height: number,
    list: Slot[],
    animated: boolean,
  ): void => {
    if (!gltf || list.length === 0) return;
    const raw = gltf.scene;
    const box = skinnedBox(raw);
    const kSp = height / Math.max(0.01, box.getSize(v3).y);
    const feetDrop = box.min.y * kSp;
    const clip = gltf.animations[0] ?? null;
    for (const slot of list) {
      const person = cloneSkinned(raw);
      person.scale.setScalar(kSp);
      person.position.set(slot.x, slot.y - feetDrop, slot.z);
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.4;
      tintClone(person, rnd);
      setShadows(person, false, false);
      real.add(person);
      people.push(person);
      if (clip) {
        if (animated) {
          const mixer = new THREE.AnimationMixer(person);
          const action = mixer.clipAction(clip);
          action.play();
          action.time = rnd() * clip.duration;
          mixers.push({ mixer, rate: 0.85 + rnd() * 0.3 });
        } else {
          // Freeze each walker at a different moment of the walk cycle so every pose differs.
          const mixer = new THREE.AnimationMixer(person);
          const action = mixer.clipAction(clip);
          action.play();
          action.time = rnd() * clip.duration;
          mixer.update(0);
        }
      }
    }
  };
  skinned(sophiaGltf, 1.66, byKind.sophia, true);
  skinned(nathanGltf, 1.78, byKind.nathan, false);

  // ---- Static photo scans (normalised to 1.9 m tall, facing +z): plain clones, one draw call per mesh ----
  const staticClone = (gltf: { scene: THREE.Group } | null, height: number, drop: number, list: Slot[]): void => {
    if (!gltf || list.length === 0) return;
    const raw = gltf.scene;
    raw.updateMatrixWorld(true);
    // Scale to the target height and keep the feet on the slot (seated scans sink by `drop` so they sit on the row).
    const box = new THREE.Box3().setFromObject(raw);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const k = height / Math.max(0.01, size.y);
    const wrap = new THREE.Group();
    wrap.add(raw);
    raw.position.set(-center.x, -box.min.y, -center.z);
    wrap.scale.setScalar(k);
    wrap.updateMatrixWorld(true);
    for (const slot of list) {
      const person = wrap.clone(true);
      person.position.set(slot.x, slot.y - drop, slot.z);
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.4;
      tintClone(person, rnd);
      setShadows(person, false, false);
      real.add(person);
      people.push(person);
    }
  };
  staticIds.forEach((id, i) => {
    const s = STATIC[id];
    staticClone(staticGltfs[i] ?? null, s.h, s.drop, byKind[id]);
  });

  // ---- Umpire figure standing beside the umpire chair (chair centre is at z = 7.9). ----
  if (umpireGltf) {
    const o = umpireGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(v3);
    const k = UMPIRE_HEIGHT / Math.max(0.01, size.y);
    o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.position.set(0.9, 0, 8.9);
    holder.rotation.y = UMPIRE_FACE_FIX;
    setShadows(holder, true, false);
    court.add(holder);
  }

  // ---- Low tier crowd: flat cards on a sample of the seat slots (the umpire stays a real figure) ----
  const cards = cardsCrowd(slots, rnd);
  court.add(cards);

  const applyTier = (t: QualityTier): void => {
    real.visible = t !== 'bassa';
    cards.visible = t === 'bassa';
    const max = QUALITY[t].realCrowd;
    for (let i = 0; i < people.length; i++) people[i]!.visible = i < max;
  };
  applyTier(tier);

  return {
    setQuality: applyTier,
    update(dt: number) {
      if (!real.visible) return;
      for (const m of mixers) m.mixer.update(dt * m.rate);
    },
  };
}
