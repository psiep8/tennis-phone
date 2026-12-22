// Venue look per surface: sky, fog and lights (a parametric builder: surface -> palette + lights).
// Outdoor cement: day. Clay: warm sunset. Grass: bright day. Indoor cement: dark hall with ceiling lights.
import * as THREE from 'three';
import type { Stage } from './scene.ts';
import type { SurfaceName } from '../sim/ball.ts';

const HALL = { halfX: 38, halfZ: 30, height: 11 };

function buildHall(court: THREE.Group): void {
  const hall = new THREE.Group();
  hall.name = 'indoorHall';
  // Room shell seen from inside (box with back faces), floor is the court itself.
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(HALL.halfX * 2, HALL.height, HALL.halfZ * 2),
    new THREE.MeshStandardMaterial({ color: 0x252d36, roughness: 1, side: THREE.BackSide }),
  );
  shell.position.y = HALL.height / 2 - 0.1;
  hall.add(shell);
  // Ceiling light strips (unlit white boxes): rows along the court, two per row.
  const stripGeo = new THREE.BoxGeometry(0.55, 0.07, 5.6);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfff6e2 });
  for (let i = 0; i < 7; i++) {
    for (const z of [-5.2, 5.2]) {
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(-21 + i * 7, HALL.height - 0.32, z);
      hall.add(strip);
    }
  }
  // Two dark cross beams to break up the ceiling.
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x161b21, roughness: 1 });
  for (const z of [0]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(HALL.halfX * 2, 0.28, 0.4), beamMat);
    beam.position.set(0, HALL.height - 0.24, z);
    hall.add(beam);
  }
  court.add(hall);
}

export function applyVenue(stage: Stage, court: THREE.Group, surface: SurfaceName): void {
  const { scene, key, hemi } = stage;
  const set = (bg: number, fogNear: number, fogFar: number, hemiSky: number, hemiGround: number, hemiInt: number, keyCol: number, keyInt: number, keyPos: [number, number, number]) => {
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(bg, fogNear, fogFar);
    hemi.color.setHex(hemiSky);
    hemi.groundColor.setHex(hemiGround);
    hemi.intensity = hemiInt;
    key.color.setHex(keyCol);
    key.intensity = keyInt;
    key.position.set(keyPos[0], keyPos[1], keyPos[2]);
  };
  if (surface === 'clay') {
    // Red clay at sunset: low warm sun, long shadows.
    set(0xf0b07c, 60, 135, 0xffd9bd, 0x6b4a3a, 0.8, 0xffb377, 2.9, [17, 10, 9]);
  } else if (surface === 'grass') {
    // Grass by day: bright, neutral sun.
    set(0x86b6e0, 60, 135, 0xe4f2ff, 0x3f5c3c, 0.95, 0xfff8e6, 2.6, [7, 21, 8]);
  } else if (surface === 'indoor') {
    // Indoor cement: dark hall, overhead arena lights.
    set(0x14181d, 80, 170, 0xcfd8e6, 0x33383b, 0.95, 0xfff4e0, 2.2, [4, 22, 3]);
    buildHall(court);
  } else {
    // Outdoor cement: current day look.
    set(0x8fb8d8, 62, 135, 0xdff0ff, 0x4a5a44, 1.0, 0xfff1dc, 2.6, [6, 20, 9]);
  }
}
