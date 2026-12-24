// Real spectators on the stands (see assets/CREDITS.md): scanned Renderpeople people
// (idle woman, walking man, business woman, standing man, mother with child) and eleven photo-scanned
// people by restore50 (CC BY 4.0, Bonku "Body Scans" collection) with their real clothes and skin colours:
// old man with a cane, seated gentleman, man in a denim jacket, man in a checkered suit, man on the phone,
// two men together, and so on. Also the umpire figure.
// Diet S4: the two animated scans stay cloned skinned figures; the 13 photo-scanned kinds are one InstancedMesh
// per kind (13 draw calls instead of 47 mesh clones) and their GLB files are decimated.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { QualityTier } from './quality.ts';
import { bakedGeometry, gltfLoader } from './gltf.ts';
import { ATLAS, createCrowd, cheerDelay, cheerJump, type Spectators } from './crowd.ts';
import { createFans, pickFanSlots } from './fans.ts';
import type { Slot } from './stands.ts';

export type StadiumView = {
  update(dt: number, ball?: { x: number; y: number; z: number }): void;
  setQuality(tier: QualityTier): void; // low: flat cards crowd; medium: real scans and light fans; high: all
  cheer(strength: number): void; // the audience stands, claps and jumps when a point ends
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

/** Spectator mix per venue (72 people): mostly adults, old people, seated gentlemen, mothers with a child and couples. */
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
function tintClone(person: THREE.Object3D, rnd: () => number, dim = 1): void {
  const t = 0.92 + rnd() * 0.14;
  const r = t * (0.98 + rnd() * 0.04) * dim;
  const g = t * (0.95 + rnd() * 0.07) * dim;
  const b = t * (0.92 + rnd() * 0.1) * dim;
  person.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color.multiply(new THREE.Color(r, g, b));
      m.material = mat;
    }
  });
}

/** One instanced photo-scanned kind: the shared mesh plus where each of its people sits, faces and starts. */
type Kind3D = {
  mesh: THREE.InstancedMesh;
  start: number; // index of its first person in the audience order
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  yaw: Float32Array;
  lift: Float32Array; // cheer lift written into the instance matrices
};

export async function dressAudience(
  court: THREE.Group,
  base: string,
  slots: Slot[],
  tier: QualityTier = 'media',
  look: { dim?: number; flashes?: boolean; colors?: number[]; bench?: boolean } = {},
): Promise<StadiumView> {
  const dim = look.dim ?? 1;
  const loader = gltfLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const staticIds = Object.keys(STATIC) as StaticKind[];
  const texLoader = new THREE.TextureLoader();
  const [sophiaGltf, nathanGltf, umpireGltf, atlas, ...staticGltfs] = await Promise.all([
    load('models/people/sophia.glb'),
    load('models/people/nathan.glb'),
    load('models/stadium/umpire-figure-sf.glb'),
    texLoader.loadAsync(`${base}${ATLAS.file}`).catch(() => null), // photo crowd atlas (seated scans)
    ...staticIds.map((id) => load(STATIC[id].file)),
  ]);
  if (atlas) {
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.anisotropy = 8;
  }
  const mixers: { mixer: THREE.AnimationMixer; rate: number }[] = [];
  const real = new THREE.Group(); // all real spectators: hidden on the low tier in favour of the cards
  real.name = 'audience-real';
  court.add(real);
  const clones: { obj: THREE.Object3D; index: number; baseY: number }[] = []; // animated scans, one clone each
  const kinds: Kind3D[] = []; // static scans, one InstancedMesh per kind
  let nextIndex = 0; // audience order: sophia, nathan, then the static kinds in STATIC order
  const rnd = seeded(4411 + slots.length * 17);
  const v3 = new THREE.Vector3();

  // Shuffle the spectator mix and give out one kind per slot (people left over when slots run out are not placed).
  for (let i = PLAN.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [PLAN[i], PLAN[j]] = [PLAN[j]!, PLAN[i]!];
  }
  // Light 3D fans take the first rows of the lower tier first (medium and high quality); the scanned people
  // and the photo cards fill the remaining seats.
  const fanSlots = pickFanSlots(slots, rnd);
  // Real scans stand in the front rows where the cameras see them: lowest steps first with a little jitter,
  // so the 3D people sit among the first rows instead of hiding high in the stand. Their seats get no card.
  const keyed = slots
    .filter((s) => !s.taken)
    // rank 0: straights beside the court, 1: the stand behind the far camera, 2: corners.
    .map((slot) => ({ slot, key: slot.y + rnd() * 0.55, corner: slot.piece.includes('c') ? 2 : slot.piece.endsWith('b') ? 1 : 0 }))
    .sort((a, b) => a.corner - b.corner || a.key - b.key);
  const chosen = keyed.slice(0, Math.min(PLAN.length, keyed.length)).map((k) => k.slot);
  for (const s of chosen) s.taken = true;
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
      const baseY = slot.y - feetDrop; // used by the cheer jump
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.4;
      tintClone(person, rnd, dim);
      setShadows(person, false, false);
      real.add(person);
      clones.push({ obj: person, index: nextIndex++, baseY });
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

  // ---- Static photo scans: one InstancedMesh per kind, geometry baked with its scale and centred on the feet ----
  const staticKind = (gltf: { scene: THREE.Group } | null, height: number, drop: number, id: StaticKind, list: Slot[]): void => {
    if (!gltf || list.length === 0) return;
    const raw = gltf.scene;
    raw.updateMatrixWorld(true);
    let found: THREE.Mesh | null = null;
    raw.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!found && m.isMesh) found = m;
    });
    if (!found) return;
    const src: THREE.Mesh = found;
    // Inner node transforms of the scan baked into float positions (the raw root is at identity).
    const geo = bakedGeometry(src.geometry, src.matrixWorld);
    geo.computeBoundingBox();
    // Scale to the target height and keep the feet on the slot (seated scans sink by `drop` so they sit on the row).
    const box = geo.boundingBox!;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const k = height / Math.max(0.01, size.y);
    geo.translate(-center.x, -box.min.y, -center.z);
    geo.scale(k, k, k);
    const im = new THREE.InstancedMesh(geo, src.material as THREE.Material, list.length);
    im.name = `audience-scan-${id}`;
    im.castShadow = false;
    im.receiveShadow = false;
    const X = new Float32Array(list.length), Y = new Float32Array(list.length), Z = new Float32Array(list.length);
    const W = new Float32Array(list.length), L = new Float32Array(list.length);
    const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
    const M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    const start = nextIndex;
    for (let i = 0; i < list.length; i++) {
      const slot = list[i]!;
      X[i] = slot.x;
      Y[i] = slot.y - drop;
      Z[i] = slot.z;
      W[i] = slot.face + (rnd() - 0.5) * 0.4;
      Q.setFromAxisAngle(UP, W[i]!);
      M.compose(P.set(X[i]!, Y[i]!, Z[i]!), Q, S);
      im.setMatrixAt(i, M);
      // Same slight brightness/tint variation the cloned scans had, now as per-instance colour.
      const t = 0.92 + rnd() * 0.14;
      im.setColorAt(i, C.setRGB(t * (0.98 + rnd() * 0.04) * dim, t * (0.95 + rnd() * 0.07) * dim, t * (0.92 + rnd() * 0.1) * dim));
      nextIndex++;
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere(); // over all the instances, before the tier trims `count`
    real.add(im);
    kinds.push({ mesh: im, start, n: list.length, x: X, y: Y, z: Z, yaw: W, lift: L });
  };
  staticIds.forEach((id, i) => {
    const s = STATIC[id];
    staticKind(staticGltfs[i] ?? null, s.h, s.drop, id, byKind[id]);
  });

  // ---- The real spectators seen by the quality tiers and the cheer ----
  const spectators: Spectators = {
    count: nextIndex,
    setVisible(max) {
      for (const c of clones) c.obj.visible = c.index < max;
      for (const k of kinds) {
        const shown = Math.max(0, Math.min(k.n, max - k.start));
        k.mesh.count = shown;
        k.mesh.visible = shown > 0;
      }
    },
    setCheer(t, amp) {
      for (const c of clones) c.obj.position.y = c.baseY + (t < 0 ? 0 : cheerJump(t - cheerDelay(c.index, 13)) * amp);
      const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
      const M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
      for (const k of kinds) {
        let dirty = false;
        for (let i = 0; i < k.n; i++) {
          const lift = t < 0 ? 0 : cheerJump(t - cheerDelay(k.start + i, 13)) * amp;
          if (lift === k.lift[i]) continue;
          k.lift[i] = lift;
          Q.setFromAxisAngle(UP, k.yaw[i]!);
          M.compose(P.set(k.x[i]!, k.y[i]! + lift, k.z[i]!), Q, S);
          k.mesh.setMatrixAt(i, M);
          dirty = true;
        }
        if (dirty) k.mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };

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

  // ---- Light 3D fans in the first rows (head follows the ball, ovation at the end of the point) ----
  const fans = createFans(fanSlots, rnd, { colors: look.colors, bench: look.bench, dim });
  if (fans) real.add(fans.group);

  // ---- Low tier card crowd + cheer reaction (the umpire stays a real figure in every tier) ----
  const crowd = createCrowd(real, spectators, slots, rnd, tier, atlas, look);
  court.add(crowd.mesh);
  if (crowd.flashes) court.add(crowd.flashes);

  return {
    setQuality: crowd.setQuality,
    cheer(strength) {
      crowd.cheer(strength);
      fans?.cheer(strength);
    },
    update(dt: number, ball) {
      if (real.visible) for (const m of mixers) m.mixer.update(dt * m.rate);
      crowd.update(dt);
      fans?.update(dt, ball ?? null);
    },
  };
}
