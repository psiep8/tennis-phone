// F10 — rotating 3D preview of the character creator: the same modular avatar on a standing rest
// skeleton with the proportions of the game model (no GLB load needed). Runs in its own small canvas.
import * as THREE from 'three';
import { RACKET_COLORS, type Character } from '../character/character.ts';
import { buildAvatar } from './avatar.ts';
import { makeRacket } from './human.ts';

// Rest joints in metres: model faces +Z, its left side is +X, arms in a relaxed A-pose.
const JOINTS: Record<string, [number, number, number]> = {
  Hips: [-0.004, 0.92, 0], Spine02: [-0.003, 1.03, 0], Spine01: [-0.002, 1.14, 0], Spine: [-0.002, 1.24, 0],
  neck: [-0.001, 1.30, 0.002], Head: [0, 1.38, 0.002], head_end: [0.017, 1.62, 0.028],
  LeftArm: [0.16, 1.26, -0.04], RightArm: [-0.16, 1.26, -0.04],
  LeftForeArm: [0.30, 1.08, -0.03], RightForeArm: [-0.30, 1.08, -0.03],
  LeftHand: [0.43, 0.93, 0.02], RightHand: [-0.43, 0.93, 0.02],
  LeftShoulder: [0.06, 1.28, 0], RightShoulder: [-0.06, 1.28, 0],
  LeftUpLeg: [0.085, 0.83, 0], RightUpLeg: [-0.085, 0.83, 0],
  LeftLeg: [0.11, 0.49, 0], RightLeg: [-0.11, 0.49, 0],
  LeftFoot: [0.15, 0.13, -0.02], RightFoot: [-0.15, 0.13, -0.02],
  LeftToeBase: [0.19, 0.04, 0.06], RightToeBase: [-0.19, 0.04, 0.06],
};

export type AvatarPreview = { set(c: Character): void; start(): void; stop(): void; resize(): void };

export function createAvatarPreview(canvas: HTMLCanvasElement): AvatarPreview {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5a4636, 1.35));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(1.6, 2.8, 2.4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0, 1.12, 3.55);
  camera.lookAt(0, 0.93, 0);

  const root = new THREE.Group();
  scene.add(root);
  const bones: Record<string, THREE.Object3D> = {};
  for (const [name, p] of Object.entries(JOINTS)) {
    const b = new THREE.Object3D();
    b.name = name;
    b.position.set(p[0], p[1], p[2]);
    root.add(b);
    bones[name] = b;
  }
  const parts: THREE.Object3D[] = [];
  const rig = {
    joint(name: string): THREE.Vector3 {
      const b = bones[name];
      return b ? b.position.clone() : new THREE.Vector3();
    },
    attach(mesh: THREE.Mesh, bone: string): void {
      root.updateMatrixWorld(true);
      bones[bone]!.attach(mesh);
      parts.push(mesh);
    },
  };

  const set = (c: Character): void => {
    for (const p of parts) {
      p.removeFromParent();
      if ((p as THREE.Mesh).isMesh) (p as THREE.Mesh).geometry.dispose();
    }
    parts.length = 0;
    buildAvatar(rig, c);
    // Racket in the right hand, shown with the chosen colour (default model is procedural here).
    const racket = makeRacket(new THREE.Color(RACKET_COLORS[c.racket]!).getHex());
    racket.position.set(0, -0.05, 0.04);
    racket.rotation.z = -0.35;
    root.updateMatrixWorld(true);
    bones.RightHand!.attach(racket);
    parts.push(racket);
  };

  let raf = 0;
  let t0 = 0;
  const resize = (): void => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const frame = (now: number): void => {
    if (!t0) t0 = now;
    root.rotation.y = 0.45 + Math.sin((now - t0) / 1000) * 0.85; // gentle back-and-forth turn
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  return {
    set,
    start() {
      resize();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    resize,
  };
}
