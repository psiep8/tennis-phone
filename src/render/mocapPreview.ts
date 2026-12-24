// Preview page for the captured movements: /mocap-preview.html?clip=forehand (&t=0 freezes a moment).
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
import { sampleClip, sampleStroke, withArms, clipSeconds, type ClipSet } from './mocapClips.ts';
import { createRetargeter } from './retarget.ts';
import { loadRacket } from './racket.ts';
import { attachHands } from './hands.ts';

const q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x26323a);
scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 2), new THREE.GridHelper(10, 20, 0x8899aa, 0x445566));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(3, 5, 4);
scene.add(sun);
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 50);

const load = async (url: string): Promise<ClipSet> => (await fetch(url)).json() as Promise<ClipSet>;
const sets = [await load('mocap/strokes.json'), await load('mocap/gait.json')];
const gltf = await gltfLoader().loadAsync(`models/${q.get('model') ?? 'player'}.glb`);
const model = gltf.scene;
model.traverse((o) => (o.frustumCulled = false));
const rig = createRetargeter(model);
const box = new THREE.Box3().setFromObject(model);
const scale = 1.8 / (box.max.y - box.min.y);
const root = new THREE.Group();
root.scale.setScalar(scale);
root.add(model);
scene.add(root);
const hands = await attachHands(scene, model, { scale }); // A1: mani articolate e socket del manico
rig.setHands({ axisR: hands.rest.axisR, quatR: hands.rest.quatR, quatL: hands.rest.quatL, km: hands.rest.km, mw: hands.rest.mw });
const racket = await loadRacket('models/rackets/racket-vinish.glb');
hands.holdRacket(racket, 'continental');

const names = sets.flatMap((s) => Object.keys(s.clips));
let clip = q.get('clip') ?? 'forehand';
const fixed = q.has('t') ? Number(q.get('t')) : null;
const label = document.createElement('div');
label.style.cssText = 'position:fixed;left:12px;top:10px;color:#fff;font:600 16px system-ui';
document.body.append(label);
addEventListener('keydown', (e) => {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (step) clip = names[(names.indexOf(clip) + step + names.length) % names.length];
});

function draw(ms: number): void {
  const set = sets[0].clips[clip] ? sets[0] : sets[1];
  const data = set.clips[clip];
  const stroke = set === sets[0];
  const t = fixed ?? (ms / 1000) % (clipSeconds(set, data) + (stroke ? 0.4 : 0));
  const frame = sampleClip(set, clip, t, !stroke);
  // ready position: captured volley waiting stance (racket in front, free hand on the throat)
  rig.apply(stroke ? frame : withArms(frame, sampleStroke(sets[0], q.get('ready') ?? 'volleyBh', -0.6)));
  hands.setGrip(clip === 'backhand1' ? 'easternBackhand' : clip === 'backhand2' ? 'twoHandBack' : 'continental');
  hands.setPose('L', clip === 'backhand2' ? 'grip' : 'open');
  const dist = Number(q.get('dist') ?? 5.2);
  const angle = Number(q.get('view') ?? 45) * (Math.PI / 180);
  camera.position.set(Math.sin(angle) * dist, 1.7, Math.cos(angle) * dist);
  camera.lookAt(0, 1.05, 0);
  renderer.render(scene, camera);
  label.textContent = `${clip}  ${t.toFixed(2)} s   (frecce ← → per cambiare movimento)`;
  document.title = 'ready';
  if (fixed === null) requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
