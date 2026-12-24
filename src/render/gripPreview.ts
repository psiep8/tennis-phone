// A1 — anteprima dell'impugnatura: /grip-preview.html?shot=forehand|backhand1|backhand2|serve|volleyFh|volleyBh|smash
// &cam=front|side|sideL|back|close&dist=3.5&off=0 (secondi dal contatto)&hud=0
// &co=x,y,z&cl=x,y,z&fov=26 (camera vicina: posizione e punto guardato negli assi del socket, in metri).
// Usa il giocatore vero (createPlayerView: modello, mani articolate, racchetta, mocap, mira) e ferma il tempo al contatto.
import * as THREE from 'three';
import { PLAYER, SERVE } from '../config.ts';
import { createPlayerView } from './player.ts';
import { gripFor } from './grip.ts';
import type { StrokeName } from '../sim/stroke.ts';

const q = new URLSearchParams(location.search);
const shot = (q.get('shot') ?? 'forehand') as StrokeName;
const cam = q.get('cam') ?? 'front';
const off = Number(q.get('off') ?? 0); // secondi dal contatto (negativo = prima)
const hud = q.get('hud') !== '0';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb6c5);
scene.add(new THREE.HemisphereLight(0xffffff, 0x6a7a66, 1.5));
const sun = new THREE.DirectionalLight(0xfff2df, 2.6);
sun.position.set(2.2, 4.0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -1.5; sun.shadow.camera.right = 1.5; sun.shadow.camera.top = 1.5; sun.shadow.camera.bottom = -1.5;
sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 10;
sun.shadow.bias = -0.0005;
sun.target.position.set(0, 1, 0);
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xdfe9ff, 1.1);
rim.position.set(-2.5, 2.5, -1.8);
scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: 0x35597a, roughness: 0.92 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.02, 60);
const view = await createPlayerView(scene, {
  x: 0, facing: 1, url: 'models/player.glb', backhand: shot === 'backhand1' ? 1 : 2,
  mocapUrl: 'mocap/strokes.json', gaitUrl: 'mocap/gait.json', racket: 0x1b6fd1, racketUrl: 'models/rackets/racket-sf-yanez.glb',
});

// Timeline: the ball arrives at contactX at the contact time; the swing starts `t0` s before contact.
const cfg: Record<string, { hitY: number; z0: number; bounces: number; swing: SwingTypeShot; lead: number }> = {
  forehand: { hitY: 1.05, z0: 0.42, bounces: 1, swing: 'topspin', lead: 0.9 },
  backhand1: { hitY: 1.0, z0: -0.42, bounces: 1, swing: 'flat', lead: 0.9 },
  backhand2: { hitY: 1.0, z0: -0.42, bounces: 1, swing: 'topspin', lead: 0.9 },
  serve: { hitY: SERVE.hitHeight, z0: 0, bounces: 1, swing: 'flat', lead: 1.2 },
  smash: { hitY: 2.1, z0: 0.3, bounces: 1, swing: 'flat', lead: 0.9 },
  volleyFh: { hitY: 1.15, z0: 0.4, bounces: 0, swing: 'flat', lead: 0.8 },
  volleyBh: { hitY: 1.1, z0: -0.35, bounces: 0, swing: 'flat', lead: 0.8 },
};
type SwingTypeShot = 'topspin' | 'flat' | 'slice' | 'lob' | 'drop';
const c = { ...(cfg[shot] ?? cfg.forehand!) };
if (q.has('hitY')) c.hitY = Number(q.get('hitY'));
if (q.has('z0')) c.z0 = Number(q.get('z0'));
const contactX = PLAYER.contactX; // player faces +X, x = 0
const tc = c.lead + PLAYER.swing.contactSweet + off; // time of the frozen frame
const dt = 1 / 120;
const frameAt = (tt: number): void => {
  const swingT = tt >= c.lead ? tt - c.lead : -1;
  const serveT = shot === 'serve' && tt < c.lead ? tt : -1;
  const ball = { x: contactX + 8 * (tc - tt), y: c.hitY, z: c.z0 };
  view.update({
    t: tt, x: 0, z: 0, swingT, serveT, ball, incoming: shot !== 'serve' && tt < c.lead, mood: 'none', moodT: 0,
    shot: c.swing, bounces: c.bounces, stroke: shot,
  });
};
for (let i = 0; i < Math.floor(tc / dt); i++) frameAt(i * dt);
frameAt(tc); // exact frozen frame
scene.updateMatrixWorld(true);

// Camera.
const sock = scene.getObjectByName('gripSocketR')!;
const sp = sock.getWorldPosition(new THREE.Vector3());
const sq = sock.getWorldQuaternion(new THREE.Quaternion());
const local = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyQuaternion(sq).add(sp);
const look = new THREE.Vector3(0.05, 1.02, 0.1);
const dist = Number(q.get('dist') ?? 3.5);
if (cam === 'front') camera.position.set(dist, 1.2, 0.45);
else if (cam === 'side') camera.position.set(0.7, 1.25, dist);
else if (cam === 'sideL') camera.position.set(0.7, 1.25, -dist);
else if (cam === 'back') camera.position.set(-dist, 1.6, 1.8);
else {
  const co = (q.get('co') ?? '0.34,0.10,0.34').split(',').map(Number);
  const cl = (q.get('cl') ?? '0,0.07,0').split(',').map(Number);
  camera.position.copy(local(co[0] ?? 0.34, co[1] ?? 0.1, co[2] ?? 0.34));
  look.copy(local(cl[0] ?? 0, cl[1] ?? 0.07, cl[2] ?? 0));
  camera.fov = Number(q.get('fov') ?? 26);
  camera.updateProjectionMatrix();
}
camera.lookAt(look);
camera.updateProjectionMatrix();

if (hud) {
  const label = document.createElement('div');
  label.style.cssText = 'position:fixed;left:14px;top:10px;color:#fff;font:700 18px system-ui;text-shadow:0 1px 3px #0008';
  label.textContent = `${shot} · ${gripFor(shot, shot === 'forehand' ? 'topspin' : undefined)} · ${cam}`;
  document.body.append(label);
}
renderer.render(scene, camera);
document.title = 'ready';
