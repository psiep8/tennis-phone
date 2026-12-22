// Real spectators on the stands (see assets/CREDITS.md): scanned Renderpeople people
// (idle woman, walking man, business woman, standing man, mother with child) and a realistic elderly man,
// so the crowd includes children, adults and old people instead of low-poly mannequins. Also the umpire figure.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { Slot } from './stands.ts';

export type StadiumView = { update(dt: number): void };

type Kind = 'sophia' | 'nathan' | 'mei' | 'dennis' | 'fabienne' | 'elderly';

/** Spectator mix per venue (32 people): mostly adults, several elderly people and mothers carrying a child. */
const PLAN: Kind[] = [
  ...Array<Kind>(6).fill('sophia'),
  ...Array<Kind>(5).fill('nathan'),
  ...Array<Kind>(4).fill('mei'),
  ...Array<Kind>(4).fill('dennis'),
  ...Array<Kind>(3).fill('fabienne'),
  ...Array<Kind>(10).fill('elderly'),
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

/** Give every clone its own slightly tinted material so identical scans do not look copied. */
function tintClone(person: THREE.Object3D, rnd: () => number): void {
  const t = 0.86 + rnd() * 0.2;
  const r = t * (0.97 + rnd() * 0.06);
  const g = t * (0.93 + rnd() * 0.09);
  const b = t * (0.88 + rnd() * 0.14);
  person.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.color.multiply(new THREE.Color(r, g, b));
      m.material = mat;
    }
  });
}

export async function dressAudience(court: THREE.Group, base: string, slots: Slot[]): Promise<StadiumView> {
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const [sophiaGltf, nathanGltf, meiGltf, dennisGltf, fabienneGltf, elderlyGltf, umpireGltf] = await Promise.all([
    load('models/people/sophia.glb'),
    load('models/people/nathan.glb'),
    load('models/people/mei.glb'),
    load('models/people/dennis.glb'),
    load('models/people/fabienne.glb'),
    load('models/people/elderly.glb'),
    load('models/stadium/umpire-figure-sf.glb'),
  ]);
  const mixers: { mixer: THREE.AnimationMixer; rate: number }[] = [];
  const rnd = seeded(4411 + slots.length * 17);
  const v3 = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);

  // Shuffle the spectator mix and give out one kind per slot (people left over when slots run out are not placed).
  for (let i = PLAN.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [PLAN[i], PLAN[j]] = [PLAN[j]!, PLAN[i]!];
  }
  const byKind: Record<Kind, Slot[]> = { sophia: [], nathan: [], mei: [], dennis: [], fabienne: [], elderly: [] };
  slots.forEach((slot, i) => {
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
      court.add(person);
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

  // ---- Static scans (baked in a natural standing pose, 1.8 m): plain clones, one draw call per mesh ----
  const staticClone = (gltf: { scene: THREE.Group } | null, height: number, list: Slot[]): void => {
    if (!gltf || list.length === 0) return;
    const raw = gltf.scene;
    raw.updateMatrixWorld(true);
    // Source scans may use any unit (centimetres or metres): scale by their real height and keep the feet on the slot.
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
      person.position.set(slot.x, slot.y, slot.z);
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.4;
      tintClone(person, rnd);
      setShadows(person, false, false);
      court.add(person);
    }
  };
  staticClone(meiGltf, 1.68, byKind.mei);
  staticClone(dennisGltf, 1.8, byKind.dennis);
  staticClone(fabienneGltf, 1.68, byKind.fabienne); // mother carrying a child: the child is part of the scan

  // ---- Elderly man: instanced per mesh part, so any number of copies costs a handful of draw calls ----
  if (elderlyGltf && byKind.elderly.length > 0) {
    const parts: THREE.Mesh[] = [];
    elderlyGltf.scene.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) parts.push(n as THREE.Mesh);
    });
    const mats = byKind.elderly.map((slot) => {
      const s = 1.66 + rnd() * 0.1;
      return new THREE.Matrix4().compose(
        new THREE.Vector3(slot.x, slot.y, slot.z),
        q.setFromAxisAngle(up, slot.face + (rnd() - 0.5) * 0.35),
        new THREE.Vector3(s, s, s),
      );
    });
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geometry, part.material as THREE.Material, mats.length);
      mats.forEach((M, i) => im.setMatrixAt(i, M));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = false;
      im.computeBoundingSphere();
      court.add(im);
    }
  }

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

  return {
    update(dt: number) {
      for (const m of mixers) m.mixer.update(dt * m.rate);
    },
  };
}
