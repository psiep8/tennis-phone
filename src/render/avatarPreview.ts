// F10 — rotating 3D preview of the creator: the real Grab3D player GLB chosen in the list,
// with the real racket GLB (same file as in the match) tinted in the chosen colour.
// Small separate canvas; player models are cached.
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
import { loadRacket, playerRacketFile } from './racket.ts';
import { attachHands, type HandsInfo } from './hands.ts';
import { RACKET_COLORS, modelOf, type Character } from '../character/character.ts';

const BASE = import.meta.env.BASE_URL;
const PREVIEW_HEIGHT = 1.72;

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
  camera.position.set(0, 1.05, 3.3);
  camera.lookAt(0, 0.9, 0);

  const holder = new THREE.Group();
  scene.add(holder);
  type Cached = { wrap: THREE.Group; hands: HandsInfo };
  const cache = new Map<string, Promise<Cached>>();
  let shownFile = '';
  let current: Cached | null = null;
  let racket: THREE.Group | null = null;
  let seq = 0;
  let racketSeq = 0;

  /** Load a real model once, fit it (feet at y = 0, height = PREVIEW_HEIGHT) and attach the articulated hands. */
  const loadModel = (file: string, tint?: number): Promise<Cached> => {
    let p = cache.get(file);
    if (!p) {
      p = gltfLoader().loadAsync(`${BASE}models/${file}`).then(async (gltf) => {
        const inner = gltf.scene;
        inner.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inner);
        const s = PREVIEW_HEIGHT / (box.max.y - box.min.y);
        const wrap = new THREE.Group();
        inner.scale.setScalar(s);
        inner.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
        wrap.add(inner);
        wrap.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.frustumCulled = false;
            m.castShadow = true;
          }
        });
        // A1: real hands in the creator preview too (old hand triangles removed, racket in the palm socket).
        // The hands root is added to the scene only while its model is shown (see set()), so a cached or losing
        // model never leaves a pair of hands behind.
        const hands = await attachHands(inner, { scale: s, tint });
        return { wrap, hands };
      });
      cache.set(file, p);
    }
    return p;
  };

  const putRacket = (c: Character): void => {
    const my = ++racketSeq;
    if (!current) return;
    const color = parseInt(RACKET_COLORS[c.racket]!.slice(1), 16);
    void loadRacket(`${BASE}models/rackets/${playerRacketFile()}`, color).then(
      (g) => {
        if (my !== racketSeq || !current) return; // a newer colour won the race
        if (racket) racket.removeFromParent();
        racket = g;
        current.hands.holdRacket(g, 'continental');
      },
      () => {},
    );
  };

  const set = (c: Character): void => {
    const my = ++seq;
    const model = modelOf(c);
    const file = model.file;
    if (file === shownFile) {
      putRacket(c);
      return;
    }
    shownFile = file;
    void loadModel(file, model.skin).then(
      (cached) => {
        if (my !== seq) return; // a newer choice won the race
        if (current) {
          current.wrap.removeFromParent();
          current.hands.root.removeFromParent();
        }
        current = cached;
        holder.add(cached.wrap);
        scene.add(cached.hands.root);
        putRacket(c);
      },
      () => {
        if (my === seq) shownFile = ''; // retry on the next change
      },
    );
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
    holder.rotation.y = 0.35 + Math.sin((now - t0) / 1000) * 0.8;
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
