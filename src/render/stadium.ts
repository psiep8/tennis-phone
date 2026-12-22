// Stadium kit from Sketchfab (CC BY 4.0, see assets/CREDITS.md): stands built from seat-row modules,
// animated spectators, the covered show court behind the far stand and the umpire figure beside the chair.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export type StadiumView = { update(dt: number): void };

const ROW_HEIGHT = 1.02; // real height of one seat-row module (m)
const ROW_RISE = 0.42; // each row is this much higher than the row in front (m)
const ROW_BACK = 0.7; // each row is this much further back than the row in front (m)
const ROWS = 4;
const STEP_TOP = 0.3; // top of the concrete step of a module, above its bottom (m)
const FACE_FIX = 0; // extra yaw (rad) if the seats face the wrong way
const SPECTATOR_HEIGHT = 1.68; // m
const SPECTATOR_FACE_FIX = 0; // extra yaw (rad) if the crowd faces the wrong way
const MAX_SPECTATORS = 72;
const UMPIRE_HEIGHT = 1.75; // m
const UMPIRE_FACE_FIX = 0.85; // extra yaw (rad) so the umpire looks at the court
const CANOPY_LENGTH = 40; // m, whole covered court including its fence and slab

/** Front-centre of row 0, yaw (0 = rows step back toward +x), number of modules in the row, max spectators. */
const STANDS = [
  { x: 19.3, z: 0, yaw: 0, modules: 9, crowd: 44 }, // far end, behind the opponent
  { x: 7.7, z: 10.7, yaw: -Math.PI / 2, modules: 7, crowd: 14 }, // left side (+z)
  { x: 7.7, z: -10.7, yaw: Math.PI / 2, modules: 7, crowd: 14 }, // right side (-z)
] as const;

function setShadows(root: THREE.Object3D, cast: boolean, receive: boolean): void {
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
}

export async function dressStadium(court: THREE.Group, base: string, covered = true): Promise<StadiumView> {
  const loader = new GLTFLoader();
  const [seatsGltf, spectatorGltf, canopyGltf, umpireGltf] = await Promise.all([
    loader.loadAsync(`${base}models/stadium/seats-sf-arena.glb`).catch(() => null),
    loader.loadAsync(`${base}models/stadium/spectator-sf-girl.glb`).catch(() => null),
    loader.loadAsync(`${base}models/stadium/canopy-sf.glb`).catch(() => null),
    loader.loadAsync(`${base}models/stadium/umpire-figure-sf.glb`).catch(() => null),
  ]);
  const mixers: { mixer: THREE.AnimationMixer; rate: number }[] = [];

  // ---- Stands: repeat the seat-row module with instancing (one draw call per module material). ----
  let rowLen = 0;
  let rowPitch = 0.46;
  if (seatsGltf) {
    const seats = seatsGltf.scene;
    seats.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(seats);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const k = ROW_HEIGHT / size.y;
    rowLen = Math.max(size.x, size.z) * k; // module sits with its long axis along local Z
    const longAxis = size.x > size.z ? Math.PI / 2 : 0; // rotate if the long axis is X
    rowPitch = rowLen / 7;
    const meshes: THREE.Mesh[] = [];
    seats.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) meshes.push(n as THREE.Mesh);
    });
    const parts = meshes.map((m) => ({
      geo: m.geometry,
      mat: m.material as THREE.Material,
      local: m.matrixWorld.clone(), // raw model-space transform of this part
    }));
    const total = STANDS.reduce((s, st) => s + st.modules * ROWS, 0);
    // compose() applies scale first, then translation: shift by -k*center so raw coordinates land around the origin.
    const baseMat = new THREE.Matrix4().compose(
      new THREE.Vector3(-center.x * k, -box.min.y * k, -center.z * k),
      new THREE.Quaternion(),
      new THREE.Vector3(k, k, k),
    );
    const localFix = new THREE.Matrix4().makeRotationY(longAxis);
    const instances = parts.map((p) => new THREE.InstancedMesh(p.geo, p.mat, total));
    const M = new THREE.Matrix4();
    const tmp = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    let idx = 0;
    for (const st of STANDS) {
      const yaw = st.yaw + FACE_FIX;
      const out = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); // rows step back along local +X
      const along = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // module long axis (local Z)
      for (let r = 0; r < ROWS; r++) {
        for (let m = 0; m < st.modules; m++) {
          const off = (m - (st.modules - 1) / 2) * rowLen;
          q.setFromAxisAngle(up, yaw);
          tmp.compose(
            new THREE.Vector3(st.x + out.x * r * ROW_BACK + along.x * off, r * ROW_RISE, st.z + out.z * r * ROW_BACK + along.z * off),
            q,
            new THREE.Vector3(1, 1, 1),
          );
          M.multiplyMatrices(tmp, localFix).multiply(baseMat);
          for (let i = 0; i < instances.length; i++) {
            instances[i].setMatrixAt(idx, new THREE.Matrix4().multiplyMatrices(M, parts[i].local));
          }
          idx++;
        }
      }
    }
    for (const im of instances) {
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      court.add(im);
    }
  }

  // ---- Crowd: clones of the animated spectator, standing on the steps and facing the court. ----
  if (spectatorGltf && rowLen > 0) {
    const raw = spectatorGltf.scene;
    raw.updateMatrixWorld(true);
    // A skinned mesh needs its skinned bounds (the raw geometry box is in another space).
    let skinned: THREE.SkinnedMesh | null = null;
    raw.traverse((n) => {
      if ((n as THREE.SkinnedMesh).isSkinnedMesh) skinned = n as THREE.SkinnedMesh;
    });
    const box = new THREE.Box3().setFromObject(raw);
    if (skinned) {
      const sm = skinned as THREE.SkinnedMesh;
      sm.skeleton.update();
      sm.computeBoundingBox();
      if (sm.boundingBox) box.copy(sm.boundingBox).applyMatrix4(sm.matrixWorld);
    }
    const kSp = SPECTATOR_HEIGHT / Math.max(0.01, box.getSize(new THREE.Vector3()).y);
    const feetDrop = box.min.y * kSp; // model origin height above its feet
    const clip = spectatorGltf.animations[0] ?? null;
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let placed = 0;
    for (const st of STANDS) {
      const yaw = st.yaw + FACE_FIX;
      const out = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const along = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      // The crowd faces the court: opposite of the "step back" direction.
      const face = Math.atan2(-out.x, -out.z) + SPECTATOR_FACE_FIX;
      let budget = Math.min(st.crowd, MAX_SPECTATORS - placed);
      const target = placed + budget;
      for (let r = 0; r < Math.min(3, ROWS) && placed < target; r++) {
        for (let mi = 0; mi < st.modules && placed < target; mi++) {
          // Side stands fill from the far end (nearest to the TV camera view) backwards.
          const m = st.yaw === 0 ? mi : st.modules - 1 - mi;
          for (let s = 1; s <= 5 && placed < target; s++) {
            if (rnd() > 0.55) continue;
            const off = (m - (st.modules - 1) / 2) * rowLen + (s - 3) * rowPitch + (rnd() - 0.5) * 0.05;
            const back = 0.16 + rnd() * 0.1; // stand just behind the seat backs
            const x = st.x + out.x * (r * ROW_BACK + back) + along.x * off;
            const z = st.z + out.z * (r * ROW_BACK + back) + along.z * off;
            const y = r * ROW_RISE + STEP_TOP;
            const person = cloneSkinned(raw);
            person.scale.setScalar(kSp);
            person.position.set(x, y - feetDrop, z);
            person.rotation.y = face + (rnd() - 0.5) * 0.5;
            setShadows(person, false, false);
            court.add(person);
            if (clip) {
              const mixer = new THREE.AnimationMixer(person);
              const action = mixer.clipAction(clip);
              action.play();
              action.time = rnd() * clip.duration;
              mixers.push({ mixer, rate: 0.75 + rnd() * 0.5 });
            }
            placed++;
          }
        }
      }
    }
  }

  // ---- Covered show court behind the far stand (outdoor venues only). ----
  if (canopyGltf && covered) {
    const o = canopyGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const k = CANOPY_LENGTH / Math.max(size.x, size.z);
    o.position.set(-box.getCenter(new THREE.Vector3()).x, -box.min.y, -box.getCenter(new THREE.Vector3()).z);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.position.set(45, 0, 0);
    if (size.z > size.x) holder.rotation.y = Math.PI / 2; // long axis along x
    setShadows(holder, false, false);
    court.add(holder);
  }

  // ---- Umpire figure standing beside the umpire chair. ----
  if (umpireGltf) {
    const o = umpireGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(new THREE.Vector3());
    const k = UMPIRE_HEIGHT / size.y;
    o.position.set(-box.getCenter(new THREE.Vector3()).x, -box.min.y, -box.getCenter(new THREE.Vector3()).z);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.position.set(0.9, 0, 9.35);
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
