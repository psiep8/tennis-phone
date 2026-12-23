// Venue dressing around the court: the parametric bowl of stands (bowl.ts) plus the scoreboard and,
// outdoors, four floodlight towers. The bowl returns the spectator slots for the audience (stadium.ts).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SurfaceName } from '../sim/ball.ts';
import { buildBowl, type Slot } from './bowl.ts';

export type { Slot } from './bowl.ts';
export type VenueView = { slots: Slot[] };

const SCOREBOARD_FILE = 'models/stadium/scoreboard-3dassets.glb';
const TOWER_FILE = 'models/stadium/stand-vinish-stadium-floodlight-tower.glb';
const SCOREBOARD_HEIGHT = 3.0; // m, board height
const TOWER_HEIGHT = 27; // m
const Y = new THREE.Vector3(0, 1, 0);

function placeTowers(court: THREE.Group, gltf: { scene: THREE.Group } | null, spots: [number, number][]): void {
  if (!gltf || spots.length === 0) return;
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = TOWER_HEIGHT / Math.max(0.01, size.y);
  const parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    g.translate(-center.x, -box.min.y, -center.z);
    parts.push({ geo: g, mat: m.material as THREE.Material });
  });
  const mats = spots.map(([x, z]) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(-x, -z)),
      new THREE.Vector3(k, k, k),
    ),
  );
  for (const part of parts) {
    const im = new THREE.InstancedMesh(part.geo, part.mat, mats.length);
    mats.forEach((M, i) => im.setMatrixAt(i, M));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = false;
    im.receiveShadow = false;
    im.computeBoundingSphere();
    court.add(im);
  }
}

/** Scoreboard on top of the far end stand: `x, y, z` is the bottom centre, `yaw` turns its face to the court. */
function placeScoreboard(court: THREE.Group, gltf: { scene: THREE.Group } | null, x: number, y: number, z: number, yaw: number, pole: boolean): void {
  if (!gltf) return;
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const k = SCOREBOARD_HEIGHT / Math.max(0.01, size.y);
  o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const holder = new THREE.Group();
  holder.add(o);
  holder.scale.setScalar(k);
  holder.rotation.y = yaw;
  holder.position.set(x, y, z);
  court.add(holder);
  if (pole) {
    const poleH = Math.max(0.5, y);
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, poleH, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.7, metalness: 0.3 }),
    );
    post.position.set(x, poleH / 2, z);
    court.add(post);
  }
}

/** Build the venue of the selected surface and return the spectator slots on its stands. */
export async function dressVenue(court: THREE.Group, base: string, surface: SurfaceName): Promise<VenueView> {
  const indoor = surface === 'indoor';
  const loader = new GLTFLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const [scoreboard, tower] = await Promise.all([load(SCOREBOARD_FILE), indoor ? Promise.resolve(null) : load(TOWER_FILE)]);

  const bowl = buildBowl(court, surface);
  // Scoreboard above the far end stand (behind the far baseline), facing the court.
  placeScoreboard(court, scoreboard, bowl.outer.x + 1.0, bowl.topY + 1.5, 0, -Math.PI / 2, true);
  // Four floodlight towers just outside the corners of the bowl.
  if (!indoor) placeTowers(court, tower, [[-33, -23], [-33, 23], [33, -23], [33, 23]]);
  return { slots: bowl.slots };
}
