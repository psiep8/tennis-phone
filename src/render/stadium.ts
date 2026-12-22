// Stadium kit from Sketchfab and other CC-licensed sources (see assets/CREDITS.md): stands built from seat-row
// modules with mixed seat colours, a varied crowd of realistic people (Renderpeople scans) plus low-poly people,
// the covered show court behind the far stand, the umpire figure, the scoreboard and the floodlight towers.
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
const MAX_SPECTATORS = 72;
const UMPIRE_HEIGHT = 1.75; // m
const UMPIRE_FACE_FIX = 0.85; // extra yaw (rad) so the umpire looks at the court
const CANOPY_LENGTH = 40; // m, whole covered court including its fence and slab
const SCOREBOARD_HEIGHT = 3.0; // m, board height
const SCOREBOARD_FACE_FIX = 0; // extra yaw (rad) if the board shows its back
const TOWER_HEIGHT = 27; // m
const TOWER_FACE_FIX = 0; // extra yaw (rad) if the lamps point away from the court
const TOWER_SPOTS: [number, number][] = [
  [24.8, -15.6], [24.8, 15.6], [-6.0, -15.6], [-6.0, 15.6],
];

/** Extra seat colours (the module's own red is kept for the rest); mixed per module so the stands look less uniform. */
const SEAT_COLORS = ['#2456ad', '#c8611c', '#1f867a'];
/** How many realistic Renderpeople figures (animated idle woman, posed walking man) are in the crowd. */
const SOPHIA_COUNT = 12;
const NATHAN_COUNT = 8;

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

export async function dressStadium(court: THREE.Group, base: string, indoor = false): Promise<StadiumView> {
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const [seatsGltf, sophiaGltf, nathanGltf, crowdGltf, canopyGltf, umpireGltf, scoreboardGltf, towerGltf] = await Promise.all([
    load('models/stadium/seats-sf-arena.glb'),
    load('models/people/sophia.glb'),
    load('models/people/nathan.glb'),
    load('models/people/crowd.glb'),
    load('models/stadium/canopy-sf.glb'),
    load('models/stadium/umpire-figure-sf.glb'),
    load('models/stadium/scoreboard-3dassets.glb'),
    load('models/stadium/stand-vinish-stadium-floodlight-tower.glb'),
  ]);
  const mixers: { mixer: THREE.AnimationMixer; rate: number }[] = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const v3 = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);

  // ---- Stands: repeat the seat-row module with instancing; seat shells get mixed colours and every module a small brightness shift. ----
  let rowLen = 0;
  let rowPitch = 0.46;
  if (seatsGltf) {
    const seats = seatsGltf.scene;
    seats.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(seats);
    const size = box.getSize(v3);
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
      shell: (m.material as THREE.Material).name === '0021_DarkRed', // the plastic seat shell
    }));
    const total = STANDS.reduce((s, st) => s + st.modules * ROWS, 0);
    const baseMat = new THREE.Matrix4().compose(
      new THREE.Vector3(-center.x * k, -box.min.y * k, -center.z * k),
      new THREE.Quaternion(),
      new THREE.Vector3(k, k, k),
    );
    const localFix = new THREE.Matrix4().makeRotationY(longAxis);
    // Module transforms (world) in placement order.
    const modM = new Array<THREE.Matrix4>(total);
    const tmp = new THREE.Matrix4();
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
          modM[idx] = new THREE.Matrix4().multiplyMatrices(tmp, localFix).multiply(baseMat);
          idx++;
        }
      }
    }
    // Seat colour per module: -1 = original red, 0..2 = extra colours.
    const paletteOf = modM.map(() => {
      const r = rnd();
      return r < 0.5 ? -1 : r < 0.72 ? 0 : r < 0.87 ? 1 : 2;
    });
    const shellPart = parts.find((p) => p.shell);
    const seatMats = shellPart
      ? SEAT_COLORS.map((c) => {
          const m = (shellPart.mat as THREE.MeshStandardMaterial).clone();
          m.color.set(c);
          return m;
        })
      : [];
    const place = (im: THREE.InstancedMesh, modules: number[], partLocal: THREE.Matrix4, vary: boolean) => {
      const M = new THREE.Matrix4();
      const c = new THREE.Color();
      modules.forEach((mi, i) => {
        im.setMatrixAt(i, M.multiplyMatrices(modM[mi], partLocal));
        if (vary) im.setColorAt(i, c.setScalar(0.88 + rnd() * 0.16));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      court.add(im);
    };
    const all = modM.map((_, i) => i);
    for (const part of parts) {
      if (part.shell && shellPart) {
        for (let p = -1; p < seatMats.length; p++) {
          const mine = all.filter((i) => paletteOf[i] === p);
          if (mine.length === 0) continue;
          place(new THREE.InstancedMesh(part.geo, p < 0 ? part.mat : seatMats[p], mine.length), mine, part.local, true);
        }
      } else {
        place(new THREE.InstancedMesh(part.geo, part.mat, total), all, part.local, false);
      }
    }
  }

  // ---- Spectator slots: standing on the steps behind the seat backs, facing the court. ----
  const slots: { x: number; y: number; z: number; face: number }[] = [];
  if (rowLen > 0) {
    for (const st of STANDS) {
      const yaw = st.yaw + FACE_FIX;
      const out = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const along = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const face = Math.atan2(-out.x, -out.z); // opposite of the "step back" direction
      const budget = Math.min(st.crowd, MAX_SPECTATORS - slots.length);
      const target = slots.length + budget;
      for (let r = 0; r < Math.min(3, ROWS) && slots.length < target; r++) {
        for (let mi = 0; mi < st.modules && slots.length < target; mi++) {
          const m = st.yaw === 0 ? mi : st.modules - 1 - mi; // side stands fill from the far end first
          for (let s = 1; s <= 5 && slots.length < target; s++) {
            if (rnd() > 0.55) continue;
            const off = (m - (st.modules - 1) / 2) * rowLen + (s - 3) * rowPitch + (rnd() - 0.5) * 0.05;
            const back = 0.16 + rnd() * 0.1; // stand just behind the seat backs
            slots.push({
              x: st.x + out.x * (r * ROW_BACK + back) + along.x * off,
              y: r * ROW_RISE + STEP_TOP,
              z: st.z + out.z * (r * ROW_BACK + back) + along.z * off,
              face,
            });
          }
        }
      }
    }
  }
  // Which slot gets which kind of spectator (shuffled, deterministic).
  const kinds: ('sophia' | 'nathan' | 'crowd')[] = [];
  for (let i = 0; i < slots.length; i++) {
    kinds.push(i < SOPHIA_COUNT ? 'sophia' : i < SOPHIA_COUNT + NATHAN_COUNT ? 'nathan' : 'crowd');
  }
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
  }
  const crowdSlots = slots.filter((_, i) => kinds[i] === 'crowd');

  // ---- Realistic woman (Renderpeople): animated idle loop. ----
  if (sophiaGltf) {
    const raw = sophiaGltf.scene;
    const box = skinnedBox(raw);
    const kSp = 1.66 / Math.max(0.01, box.getSize(v3).y);
    const feetDrop = box.min.y * kSp;
    const clip = sophiaGltf.animations[0] ?? null;
    slots.forEach((slot, i) => {
      if (kinds[i] !== 'sophia') return;
      const person = cloneSkinned(raw);
      person.scale.setScalar(kSp);
      person.position.set(slot.x, slot.y - feetDrop, slot.z);
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.4;
      tintClone(person, rnd);
      setShadows(person, false, false);
      court.add(person);
      if (clip) {
        const mixer = new THREE.AnimationMixer(person);
        const action = mixer.clipAction(clip);
        action.play();
        action.time = rnd() * clip.duration;
        mixers.push({ mixer, rate: 0.85 + rnd() * 0.3 });
      }
    });
  }

  // ---- Realistic man (Renderpeople): frozen at a random point of his walk cycle, so every pose differs. ----
  if (nathanGltf) {
    const raw = nathanGltf.scene;
    const box = skinnedBox(raw);
    const kSp = 1.78 / Math.max(0.01, box.getSize(v3).y);
    const feetDrop = box.min.y * kSp;
    const clip = nathanGltf.animations[0] ?? null;
    slots.forEach((slot, i) => {
      if (kinds[i] !== 'nathan') return;
      const person = cloneSkinned(raw);
      person.scale.setScalar(kSp);
      person.position.set(slot.x, slot.y - feetDrop, slot.z);
      person.rotation.y = slot.face + (rnd() - 0.5) * 0.5;
      tintClone(person, rnd);
      if (clip) {
        const mixer = new THREE.AnimationMixer(person);
        const action = mixer.clipAction(clip);
        action.play();
        action.time = rnd() * clip.duration;
        mixer.update(0);
      }
      setShadows(person, false, false);
      court.add(person);
    });
  }

  // ---- Low-poly people pack: 18 different people, each baked into a static pose and drawn with instancing. ----
  if (crowdGltf && crowdGltf.animations.length > 0 && crowdSlots.length > 0) {
    const root = crowdGltf.scene;
    root.updateMatrixWorld(true);
    const skinned: THREE.SkinnedMesh[] = [];
    root.traverse((n) => {
      if ((n as THREE.SkinnedMesh).isSkinnedMesh) skinned.push(n as THREE.SkinnedMesh);
    });
    const clip = crowdGltf.animations[0]!;
    const mixer = new THREE.AnimationMixer(root);
    const action = mixer.clipAction(clip);
    action.play();
    action.paused = true;
    const templates: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    skinned.forEach((sm, i) => {
      // Pose this person at its own moment of the walk cycle, then freeze that pose into plain vertex data.
      action.time = (0.07 + i * 0.173) % clip.duration;
      mixer.update(0);
      root.updateMatrixWorld(true);
      sm.skeleton.update();
      const pos = sm.geometry.attributes.position;
      const uv = sm.geometry.attributes.uv;
      const n = pos.count;
      const baked = new Float32Array(n * 3);
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let j = 0; j < n; j++) {
        v3.fromBufferAttribute(pos, j);
        sm.applyBoneTransform(j, v3);
        v3.applyMatrix4(sm.matrixWorld);
        baked[j * 3] = v3.x;
        baked[j * 3 + 1] = v3.y;
        baked[j * 3 + 2] = v3.z;
        if (v3.x < minX) minX = v3.x;
        if (v3.x > maxX) maxX = v3.x;
        if (v3.y < minY) minY = v3.y;
        if (v3.y > maxY) maxY = v3.y;
        if (v3.z < minZ) minZ = v3.z;
        if (v3.z > maxZ) maxZ = v3.z;
      }
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      for (let j = 0; j < n; j++) {
        baked[j * 3] -= cx;
        baked[j * 3 + 1] -= minY;
        baked[j * 3 + 2] -= cz;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(baked, 3));
      if (uv) {
        // Copy per vertex: the source attribute may be interleaved, so its raw array is not a plain UV list.
        const uvOut = new Float32Array(n * 2);
        for (let j = 0; j < n; j++) {
          uvOut[j * 2] = uv.getX(j);
          uvOut[j * 2 + 1] = uv.getY(j);
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uvOut, 2));
      }
      if (sm.geometry.index) geo.setIndex(sm.geometry.index.clone());
      geo.computeVertexNormals();
      templates.push({ geo, mat: sm.material as THREE.Material });
    });
    // Pick a template for every crowd slot, then one InstancedMesh per person (1 draw call each).
    const perTemplate: number[][] = templates.map(() => []);
    crowdSlots.forEach((_, i) => {
      const t = Math.floor(rnd() * templates.length);
      perTemplate[t]!.push(i);
    });
    templates.forEach((tpl, t) => {
      const mine = perTemplate[t]!;
      if (mine.length === 0) return;
      const im = new THREE.InstancedMesh(tpl.geo, tpl.mat, mine.length);
      const M = new THREE.Matrix4();
      const c = new THREE.Color();
      mine.forEach((slotIdx, i) => {
        const slot = crowdSlots[slotIdx]!;
        const s = 0.96 + rnd() * 0.08;
        M.compose(
          v3.set(slot.x, slot.y, slot.z),
          q.setFromAxisAngle(up, slot.face + (rnd() - 0.5) * 0.5),
          new THREE.Vector3(s, s, s),
        );
        im.setMatrixAt(i, M);
        const b = 0.86 + rnd() * 0.16;
        im.setColorAt(i, c.setRGB(b * (0.97 + rnd() * 0.06), b * (0.95 + rnd() * 0.06), b * (0.9 + rnd() * 0.1)));
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = false;
      im.computeBoundingSphere();
      court.add(im);
    });
  }

  // ---- Covered show court behind the far stand (outdoor venues only). ----
  if (canopyGltf && !indoor) {
    const o = canopyGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(v3);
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
    const size = box.getSize(v3);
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

  // ---- Scoreboard: on a post behind the far stand (outdoor) or on the far wall of the hall (indoor). ----
  if (scoreboardGltf) {
    const o = scoreboardGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(v3);
    const k = SCOREBOARD_HEIGHT / Math.max(0.01, size.y);
    o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    const holder = new THREE.Group();
    holder.add(o);
    holder.scale.setScalar(k);
    holder.rotation.y = -Math.PI / 2 + SCOREBOARD_FACE_FIX; // front (+z) toward the court (-x)
    if (indoor) {
      holder.position.set(27.0, 2.3, 0); // on the far wall of the hall
    } else {
      holder.position.set(23.8, 1.75, 0); // on a post behind the far stand, visible above the crowd
      const pole = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 1.95, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.7, metalness: 0.3 }),
      );
      pole.position.set(23.8, 0.975, 0);
      court.add(pole);
    }
    setShadows(holder, false, false);
    court.add(holder);
  }

  // ---- Floodlight towers at the four corners (outdoor venues only), instanced: one draw call per tower part. ----
  if (towerGltf && !indoor) {
    const o = towerGltf.scene;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const size = box.getSize(v3);
    const k = TOWER_HEIGHT / Math.max(0.01, size.y);
    const parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
    o.traverse((n) => {
      const m = n as THREE.Mesh;
      if (m.isMesh) parts.push({ geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat: m.material as THREE.Material });
    });
    const towerM = TOWER_SPOTS.map(([x, z]) => {
      const yaw = Math.atan2(-x, -z) + TOWER_FACE_FIX; // lamps toward the court centre
      return new THREE.Matrix4().compose(
        new THREE.Vector3(x, 0, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
        new THREE.Vector3(k, k, k),
      );
    });
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, towerM.length);
      towerM.forEach((M, i) => im.setMatrixAt(i, M));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = false;
      im.receiveShadow = false;
      im.computeBoundingSphere();
      court.add(im);
    }
  }

  return {
    update(dt: number) {
      for (const m of mixers) m.mixer.update(dt * m.rate);
    },
  };
}
