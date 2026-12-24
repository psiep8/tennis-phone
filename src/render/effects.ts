// Ball trail, bounce debris and bounce marks, different for each surface:
// clay kicks red dust and leaves a smudge, grass throws green blades and soil, hard/indoor only pale specks.
// F9: slides trail dust (slideDust each frame) and leave an elongated skid mark on the floor (slideMark).
import * as THREE from 'three';
import type { SurfaceName } from '../sim/ball.ts';

export type EffectsInput = {
  x: number;
  y: number;
  z: number;
  vy: number; // current vertical speed (interpolated flight)
  prevVy: number; // vertical speed before the last sim steps
  prevY: number;
  speed: number; // horizontal speed (m/s)
  dt: number;
  camera: THREE.Camera;
};
export type EffectsView = {
  update(a: EffectsInput): void;
  setMarks(on: boolean): void;
  slideDust(x: number, z: number, dir: number, dt: number): void; // F9: dust cloud at the feet while sliding (dir = lateral slide direction)
  slideMark(x0: number, z0: number, x1: number, z1: number): void; // F9: skid mark along the slide segment
};

const TRAIL_N = 26;
const TRAIL_AGE = 0.24; // seconds a trail point lives
const MAX_P = 120;
const MAX_MARKS = 10;

type Particle = {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number; s0: number; s1: number; g: number; drag: number;
  r: number; gcol: number; b: number; alive: boolean;
};
type Mark = { x: number; z: number; life: number; max: number; w: number; len: number; rot: number; r: number; gcol: number; b: number; alive: boolean };

function radialTexture(inner: number, soft: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (soft) {
    gr.addColorStop(0, `rgba(255,255,255,${inner})`);
    gr.addColorStop(0.55, `rgba(255,255,255,${inner * 0.45})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    gr.addColorStop(0, `rgba(255,255,255,${inner})`);
    gr.addColorStop(0.72, `rgba(255,255,255,${inner * 0.85})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createEffects(scene: THREE.Scene, surface: SurfaceName): EffectsView {
  let marksOn = true; // persistent clay marks only on the high quality tier (setMarks)
  // ---- Trail ribbon ----
  const trailPos = new Float32Array(TRAIL_N * 2 * 3);
  const trailCol = new Float32Array(TRAIL_N * 2 * 4);
  const trailIdx: number[] = [];
  for (let i = 0; i < TRAIL_N - 1; i++) {
    const a = i * 2;
    trailIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 4));
  trailGeo.setIndex(trailIdx);
  trailGeo.setDrawRange(0, 0);
  const trail = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  );
  trail.frustumCulled = false;
  trail.renderOrder = 5;
  scene.add(trail);
  const pts: { x: number; y: number; z: number; age: number }[] = [];

  // ---- Particles (billboard quads) ----
  const particles: Particle[] = [];
  for (let i = 0; i < MAX_P; i++) particles.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 0.1, s1: 0.1, g: 0, drag: 0, r: 1, gcol: 1, b: 1, alive: false });
  const pGeo = new THREE.PlaneGeometry(1, 1);
  const pTex = radialTexture(1, true);
  const pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({ map: pTex, transparent: true, depthWrite: false }), MAX_P);
  pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pMesh.frustumCulled = false;
  pMesh.renderOrder = 6;
  const white = new THREE.Color(1, 1, 1);
  // Start with every instance collapsed to zero scale: unused instances must never draw at the origin
  // (a white disc on the floor under the net).
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_P; i++) pMesh.setMatrixAt(i, ZERO);
  pMesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < MAX_P; i++) pMesh.setColorAt(i, white);
  scene.add(pMesh);
  let pNext = 0;
  let pColorDirty = false;
  let mColorDirty = false;
  const M = new THREE.Matrix4();
  const S = new THREE.Vector3();
  const V = new THREE.Vector3();
  const C = new THREE.Color();
  const dx = new THREE.Vector3();
  const dc = new THREE.Vector3();
  const side = new THREE.Vector3();

  // ---- Bounce marks (flat quads on the floor) ----
  const marks: Mark[] = [];
  for (let i = 0; i < MAX_MARKS; i++) marks.push({ x: 0, z: 0, life: 0, max: 1, w: 0.3, len: 0.3, rot: 0, r: 1, gcol: 1, b: 1, alive: false });
  const mTex = radialTexture(0.95, true);
  const mGeo = new THREE.PlaneGeometry(1, 1);
  mGeo.rotateX(-Math.PI / 2);
  const mMesh = new THREE.InstancedMesh(mGeo, new THREE.MeshBasicMaterial({ map: mTex, transparent: true, depthWrite: false }), MAX_MARKS);
  mMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mMesh.frustumCulled = false;
  mMesh.renderOrder = 2;
  for (let i = 0; i < MAX_MARKS; i++) mMesh.setMatrixAt(i, ZERO);
  mMesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < MAX_MARKS; i++) mMesh.setColorAt(i, white);
  scene.add(mMesh);
  let mNext = 0;

  const emit = (p: Omit<Particle, 'alive' | 'life' | 'max'> & { life: number }) => {
    const t = particles[pNext];
    Object.assign(t, p);
    t.max = p.life;
    t.alive = true;
    pMesh.setColorAt(pNext, C.setRGB(p.r, p.gcol, p.b, THREE.SRGBColorSpace));
    pColorDirty = true;
    pNext = (pNext + 1) % MAX_P;
  };
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const spawnBounce = (x: number, z: number, k: number) => {
    // k: impact strength 0.35..1.5
    const j = () => rnd(-1, 1);
    if (surface === 'clay') {
      const n = Math.round(8 + 8 * k);
      for (let i = 0; i < n; i++) {
        emit({
          x: x + j() * 0.05, y: 0.04 + rnd(0, 0.06), z: z + j() * 0.05,
          vx: j() * 1.3 * k, vy: rnd(0.5, 2.2) * k, vz: j() * 1.3 * k,
          life: rnd(0.45, 0.95), s0: rnd(0.07, 0.12), s1: rnd(0.24, 0.42), g: -0.9, drag: 2.4,
          r: rnd(0.62, 0.76), gcol: rnd(0.30, 0.38), b: rnd(0.2, 0.26),
        });
      }
      if (marksOn) mark(x, z, 0.72, 7, 0.34 + 0.16 * k, 0.62, 0.3, 0.22);
    } else if (surface === 'grass') {
      const blades = Math.round(5 + 5 * k);
      for (let i = 0; i < blades; i++) {
        emit({
          x: x + j() * 0.04, y: 0.03, z: z + j() * 0.04,
          vx: j() * 1.7 * k, vy: rnd(1.2, 3.0) * k, vz: j() * 1.7 * k,
          life: rnd(0.45, 0.72), s0: rnd(0.035, 0.055), s1: 0.02, g: -7.5, drag: 0.4,
          r: rnd(0.32, 0.46), gcol: rnd(0.6, 0.74), b: rnd(0.22, 0.3),
        });
      }
      for (let i = 0; i < 3; i++) {
        emit({
          x: x + j() * 0.04, y: 0.04, z: z + j() * 0.04,
          vx: j() * 0.5, vy: rnd(0.4, 1.0) * k, vz: j() * 0.5,
          life: rnd(0.35, 0.55), s0: 0.06, s1: rnd(0.16, 0.24), g: -2.2, drag: 2.2,
          r: 0.44, gcol: 0.36, b: 0.24,
        });
      }
      mark(x, z, 0.5, 6, 0.26 + 0.1 * k, 0.24, 0.3, 0.17);
    } else {
      // Hard / indoor: small pale specks of surface dust.
      const n = surface === 'indoor' ? Math.round(2 + 2 * k) : Math.round(3 + 3 * k);
      for (let i = 0; i < n; i++) {
        emit({
          x: x + j() * 0.03, y: 0.03, z: z + j() * 0.03,
          vx: j() * 0.9 * k, vy: rnd(0.4, 1.3) * k, vz: j() * 0.9 * k,
          life: rnd(0.25, 0.45), s0: 0.035, s1: rnd(0.08, 0.13), g: -3, drag: 1.8,
          r: 0.93, gcol: 0.95, b: 0.98,
        });
      }
      if (surface === 'hard') mark(x, z, 0.35, 1.6, 0.2 + 0.08 * k, 0.85, 0.9, 0.95);
      else mark(x, z, 0.25, 1.3, 0.18 + 0.06 * k, 0.8, 0.86, 0.92);
    }
  };
  const mark = (x: number, z: number, life: number, max: number, size: number, r: number, g: number, b: number, len = size, rot = 0) => {
    const mk = marks[mNext];
    Object.assign(mk, { x, z, life, max, w: size, len, rot, r, gcol: g, b, alive: true });
    mMesh.setColorAt(mNext, C.setRGB(r, g, b, THREE.SRGBColorSpace));
    mColorDirty = true;
    mNext = (mNext + 1) % MAX_MARKS;
  };

  // F9: dust trail at the player's feet while sliding, different for each surface.
  const slideDust = (x: number, z: number, dir: number, dt: number): void => {
    const k = Math.min(1, dt * 60);
    const j = () => rnd(-1, 1);
    if (surface === 'clay') {
      const n = k > 0.5 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        if (Math.random() > 0.85 * k) continue;
        emit({
          x: x + j() * 0.1, y: 0.04 + rnd(0, 0.05), z: z + j() * 0.1,
          vx: j() * 0.5, vy: rnd(0.3, 1.0), vz: -dir * rnd(0.3, 1.4) + j() * 0.4,
          life: rnd(0.5, 1.0), s0: rnd(0.1, 0.16), s1: rnd(0.3, 0.55), g: -0.7, drag: 2.2,
          r: rnd(0.64, 0.78), gcol: rnd(0.3, 0.4), b: rnd(0.2, 0.28),
        });
      }
    } else if (surface === 'grass') {
      if (Math.random() < 0.5 * k) {
        emit({
          x: x + j() * 0.08, y: 0.04, z: z + j() * 0.08,
          vx: j() * 1.2, vy: rnd(0.8, 2.0), vz: -dir * rnd(0.4, 1.2),
          life: rnd(0.35, 0.6), s0: rnd(0.035, 0.05), s1: 0.02, g: -7.5, drag: 0.4,
          r: rnd(0.32, 0.44), gcol: rnd(0.6, 0.72), b: rnd(0.22, 0.3),
        });
      }
    } else if (Math.random() < 0.4 * k) {
      emit({
        x: x + j() * 0.06, y: 0.03, z: z + j() * 0.06,
        vx: j() * 0.5, vy: rnd(0.25, 0.7), vz: -dir * rnd(0.2, 0.7),
        life: rnd(0.25, 0.45), s0: 0.04, s1: rnd(0.09, 0.14), g: -2.6, drag: 1.8,
        r: 0.93, gcol: 0.95, b: 0.98,
      });
    }
  };

  // F9: skid mark on the floor along the slide segment (clay: long red-brown smear; hard: short pale scuff).
  const slideMark = (x0: number, z0: number, x1: number, z1: number): void => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const L = Math.hypot(dx, dz);
    if (L < 0.12 || L > 4) return;
    const rot = Math.atan2(-dz, dx); // local +x of the floor quad along the slide
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    if (surface === 'clay') mark(cx, cz, 7, 7, 0.22, 0.56, 0.27, 0.19, L + 0.18, rot);
    else if (surface === 'grass') mark(cx, cz, 4, 4, 0.15, 0.28, 0.31, 0.16, L, rot);
    else mark(cx, cz, 1.5, 1.5, 0.11, 0.85, 0.9, 0.95, L + 0.06, rot);
    // torn surface particles kicked up along the slide
    const n = surface === 'clay' ? 8 : surface === 'grass' ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const u = (i + Math.random()) / n;
      const x = x0 + dx * u + rnd(-0.08, 0.08);
      const z = z0 + dz * u + rnd(-0.08, 0.08);
      if (surface === 'clay') {
        emit({
          x, y: 0.05, z, vx: rnd(-0.4, 0.4), vy: rnd(0.4, 1.1), vz: rnd(-0.4, 0.4),
          life: rnd(0.5, 0.9), s0: 0.1, s1: rnd(0.28, 0.46), g: -0.8, drag: 2.3,
          r: rnd(0.64, 0.76), gcol: rnd(0.3, 0.38), b: rnd(0.2, 0.26),
        });
      } else if (surface === 'grass') {
        emit({
          x, y: 0.04, z, vx: rnd(-1, 1), vy: rnd(0.8, 2.2), vz: rnd(-1, 1),
          life: rnd(0.35, 0.55), s0: 0.04, s1: 0.02, g: -7.5, drag: 0.4,
          r: 0.36, gcol: 0.66, b: 0.25,
        });
      } else {
        emit({
          x, y: 0.03, z, vx: rnd(-0.5, 0.5), vy: rnd(0.3, 0.8), vz: rnd(-0.5, 0.5),
          life: rnd(0.25, 0.4), s0: 0.035, s1: 0.1, g: -3, drag: 1.8,
          r: 0.93, gcol: 0.95, b: 0.98,
        });
      }
    }
  };

  const update = (a: EffectsInput): void => {
    const { dt, camera } = a;

    // Bounce detection from the sim state (prev = state before the last sim steps, now = interpolated).
    if (a.prevVy < -0.6 && a.vy > 0.05 && a.prevY <= 0.45 && a.y <= 0.2) {
      spawnBounce(a.x, a.z, Math.min(1.5, Math.max(0.35, -a.prevVy / 9)));
    }

    // ---- Trail ----
    for (const p of pts) p.age += dt;
    while (pts.length > 0 && pts[0].age > TRAIL_AGE) pts.shift();
    const last = pts[pts.length - 1];
    const moving = a.speed > 5 && a.y > 0.12;
    if (moving && (!last || Math.hypot(a.x - last.x, a.y - last.y, a.z - last.z) > 0.05)) {
      pts.push({ x: a.x, y: a.y, z: a.z, age: 0 });
      if (pts.length > TRAIL_N) pts.shift();
    }
    const n = pts.length;
    if (n >= 2 && moving) {
      const cam = camera.position;
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[Math.min(n - 1, i + 1)];
        dx.set(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z);
        dc.set(cam.x - p.x, cam.y - p.y, cam.z - p.z);
        side.crossVectors(dx, dc);
        const l = side.length();
        if (l > 1e-6) side.multiplyScalar(1 / l);
        else side.set(0, 0, 0);
        const u = i / (n - 1);
        const w = 0.055 * u ** 0.8;
        const o = i * 6;
        trailPos[o] = p.x + side.x * w;
        trailPos[o + 1] = p.y + side.y * w;
        trailPos[o + 2] = p.z + side.z * w;
        trailPos[o + 3] = p.x - side.x * w;
        trailPos[o + 4] = p.y - side.y * w;
        trailPos[o + 5] = p.z - side.z * w;
        const alpha = 0.75 * u ** 1.5 * Math.min(1, (a.speed - 5) / 8);
        const c = i * 8;
        for (let k = 0; k < 2; k++) {
          trailCol[c + k * 4] = 1.0;
          trailCol[c + k * 4 + 1] = 0.95;
          trailCol[c + k * 4 + 2] = 0.78;
          trailCol[c + k * 4 + 3] = alpha;
        }
      }
      (trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (trailGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      trailGeo.setDrawRange(0, Math.max(0, (n - 1) * 6));
      trail.visible = true;
    } else {
      trail.visible = false;
    }

    // ---- Particles ----
    let dirtyP = false;
    for (let i = 0; i < MAX_P; i++) {
      const p = particles[i];
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        M.makeScale(0, 0, 0);
        pMesh.setMatrixAt(i, M);
        dirtyP = true;
        continue;
      }
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy = p.vy * damp + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.02) {
        p.y = 0.02;
        p.vy = 0;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      const t = 1 - p.life / p.max; // 0 -> 1
      const size = p.s0 + (p.s1 - p.s0) * t;
      const fade = Math.min(1, (1 - t) * 3.2);
      S.setScalar(size * fade);
      V.set(p.x, p.y, p.z);
      M.compose(V, camera.quaternion, S);
      pMesh.setMatrixAt(i, M);
      dirtyP = true;
    }
    if (dirtyP) pMesh.instanceMatrix.needsUpdate = true;
    if (pColorDirty && pMesh.instanceColor) {
      pMesh.instanceColor.needsUpdate = true;
      pColorDirty = false;
    }

    // ---- Marks ----
    let dirtyM = false;
    for (let i = 0; i < MAX_MARKS; i++) {
      const mk = marks[i];
      if (!mk.alive) continue;
      mk.life -= dt;
      if (mk.life <= 0) {
        mk.alive = false;
        M.makeScale(0, 0, 0);
        mMesh.setMatrixAt(i, M);
        dirtyM = true;
        continue;
      }
      const t = 1 - mk.life / mk.max;
      const grow = 0.75 + 0.45 * Math.min(1, t * 6);
      const fade = Math.min(1, mk.life / (mk.max * 0.3)); // shrink out at the end
      S.set(mk.len * grow * fade, 1, mk.w * grow * fade);
      V.set(mk.x, 0.008 + i * 0.0006, mk.z);
      if (mk.rot !== 0) QM.setFromAxisAngle(Y_AXIS, mk.rot);
      else QM.copy(Q_ID);
      M.compose(V, QM, S);
      mMesh.setMatrixAt(i, M);
      dirtyM = true;
    }
    if (dirtyM) mMesh.instanceMatrix.needsUpdate = true;
    if (mColorDirty && mMesh.instanceColor) {
      mMesh.instanceColor.needsUpdate = true;
      mColorDirty = false;
    }
  };

  return {
    update,
    setMarks(on: boolean) {
      marksOn = on;
    },
    slideDust,
    slideMark,
  };
}

const Q_ID = new THREE.Quaternion();
const QM = new THREE.Quaternion();
const Y_AXIS = new THREE.Vector3(0, 1, 0);
