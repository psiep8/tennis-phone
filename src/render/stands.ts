// Venue dressing around the court: the parametric bowl of stands (bowl.ts, one builder for every venue)
// plus the landmark pieces the venue description asks for: scoreboard, big screen, floodlight towers,
// brick arcade, garden and umbrellas (Arena antica), club house, hedges and manual board (Club del giardino),
// hall with closed roof, cube screen, LED ring and lit tunnel (Palazzetto notturno).
// The bowl returns the spectator slots for the audience (stadium.ts).
import * as THREE from 'three';
import { bakedGeometry, gltfLoader } from './gltf.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { buildBowl, type Slot } from './bowl.ts';
import { venueFor } from './venues/index.ts';
import { addBigScreen } from './screen.ts';
import { addArcade } from './arcade.ts';
import { addGarden, addUmbrellas } from './garden.ts';
import { addClubhouse, addHedges } from './club.ts';
import { addPines } from './pines.ts';
import { addTileHouse } from './tilehouse.ts';
import { addFlipBoard } from './flipboard.ts';
import { addPalace } from './palace.ts';
import { addCubeScreen, addLedRing, addTunnel } from './palaceGear.ts';
import { loadPbr } from './pbr.ts';
import type { ClubBoard } from './clubBoard.ts';

export type { Slot } from './bowl.ts';
export type VenueView = { slots: Slot[]; crowdDim?: number; flashes?: boolean; fans?: number[]; bench?: boolean; board?: ClubBoard };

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
    const g = bakedGeometry(m.geometry, m.matrixWorld);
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
  const spec = venueFor(surface);
  const lm = spec.landmarks;
  const loader = gltfLoader();
  const load = (file: string) => loader.loadAsync(`${base}${file}`).catch(() => null);
  const [scoreboard, tower, pbr] = await Promise.all([
    lm.includes('scoreboard') ? load(SCOREBOARD_FILE) : Promise.resolve(null),
    lm.includes('floodlights') ? load(TOWER_FILE) : Promise.resolve(null),
    loadPbr(base), // concrete, brick and metal photos (pbr.ts); empty when offline -> flat colours
  ]);

  const bowl = buildBowl(court, spec, pbr);
  // Scoreboard above the far end stand (behind the far baseline), facing the court.
  if (lm.includes('scoreboard')) placeScoreboard(court, scoreboard, bowl.outer.x + 1.0, bowl.topY + 1.5, 0, -Math.PI / 2, true);
  // Big screen on top of the far end stand of the oval bowl.
  if (lm.includes('screen') && bowl.screen) addBigScreen(court, bowl.screen.x, bowl.screen.y, bowl.screen.z, bowl.screen.yaw);
  // Floodlight towers just outside the bowl (spots come from the bowl builder).
  if (lm.includes('floodlights')) placeTowers(court, tower, bowl.towers);
  // Arena antica (terra): brick arcade behind the tall sides, cypresses and pines, deck umbrellas.
  const arena = { outerOff: bowl.outerOff, wallTop: bowl.wallTop };
  if (lm.includes('arcade')) addArcade(court, spec, bowl.outerOff, bowl.wallTop, pbr);
  if (lm.includes('trees')) addGarden(court, spec, arena);
  if (lm.includes('umbrellas')) addUmbrellas(court, spec, arena);
  // Circolo dei Pini (terra): real pine trees round the low wall and a club house with a terracotta tile roof.
  if (lm.includes('pines')) await addPines(court, base);
  if (lm.includes('tilehouse')) addTileHouse(court);
  // Club del giardino (erba): club house with the clock tower, corner hedges, manual flip-board scoreboard.
  if (lm.includes('clubhouse')) addClubhouse(court);
  if (lm.includes('hedges')) addHedges(court);
  if (lm.includes('manualboard')) addFlipBoard(court, bowl.outer.x + 1.3, bowl.wallTop + 0.55, -5.6, -Math.PI / 2);
  // Palazzetto notturno (indoor): hall with closed roof and trusses, cube screen, LED ring, lit tunnel.
  if (lm.includes('palace')) addPalace(court, spec, { outerOff: bowl.outerOff, wallTop: bowl.wallTop, outer: bowl.outer });
  if (lm.includes('cubescreen')) addCubeScreen(court);
  if (lm.includes('ledring')) addLedRing(court);
  if (lm.includes('tunnel')) addTunnel(court);
  return { slots: bowl.slots, crowdDim: spec.style.crowdDim, flashes: spec.style.flashes, fans: spec.style.fans, bench: spec.style.bench };
}
