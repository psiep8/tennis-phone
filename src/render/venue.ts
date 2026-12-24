// Venue look per surface: sky, fog and lights (a parametric builder: surface -> palette + lights).
// Outdoor cement: day. Clay: warm sunset. Grass: bright day. Indoor cement: dark hall with ceiling lights.
import * as THREE from 'three';
import type { Stage } from './scene.ts';
import type { SurfaceName } from '../sim/ball.ts';

// Arena-sized hall: far enough for the Lontana camera (x = -45) to stay inside the building, and wide enough
// for the two-tier indoor bowl (outer edge ~35 x 26 m).
const HALL = { halfX: 48, halfZ: 30, height: 20 };

function buildHall(court: THREE.Group): void {
  const hall = new THREE.Group();
  hall.name = 'indoorHall';
  // Room shell seen from inside (back faces), floor is the court itself. The walls stop at 10.2 m and resume at
  // 16.2 m: in between a glazed band (mullions + faint glass) shows the lit night city outside (see backdrop.ts).
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x252d36, roughness: 1, side: THREE.BackSide });
  const W0 = 10.2; // top of the lower walls
  const W1 = 16.2; // bottom of the upper walls
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material = shellMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    hall.add(m);
  };
  const HX = HALL.halfX;
  const HZ = HALL.halfZ;
  const H = HALL.height;
  for (const s of [-1, 1]) {
    addBox(0.4, W0, HZ * 2, s * HX, W0 / 2, 0); // lower walls along x
    addBox(0.4, H - W1, HZ * 2, s * HX, (H + W1) / 2, 0); // upper walls along x
    addBox(HX * 2, W0, 0.4, 0, W0 / 2, s * HZ); // lower walls along z
    addBox(HX * 2, H - W1, 0.4, 0, (H + W1) / 2, s * HZ); // upper walls along z
  }
  // Ceiling: one plane facing down, so it is opaque from inside the hall and culled from above (overview cameras).
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ color: 0x252d36, roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H + 0.05;
  hall.add(ceil);
  // Glazing band + mullions.
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x9fb6d6, transparent: true, opacity: 0.1, depthWrite: false });
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x161b21, roughness: 1 });
  const mid = (W0 + W1) / 2;
  const bandH = W1 - W0;
  for (const s of [-1, 1]) {
    const gx = new THREE.Mesh(new THREE.PlaneGeometry(HZ * 2, bandH), glassMat);
    gx.position.set(s * (HX - 0.02), mid, 0);
    gx.rotation.y = -s * Math.PI / 2;
    hall.add(gx);
    const gz = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, bandH), glassMat);
    gz.position.set(0, mid, s * (HZ - 0.02));
    gz.rotation.y = s === 1 ? Math.PI : 0;
    hall.add(gz);
    const panesZ = Math.round((2 * HZ) / 6); // one mullion every ~6 m, as in the old 30 m half-width hall
    const panesX = Math.round((2 * HX) / 6);
    for (let i = 0; i <= panesZ; i++) addBox(0.5, bandH, 0.24, s * HX, mid, -HZ + (i * 2 * HZ) / panesZ, mullionMat);
    for (let i = 0; i <= panesX; i++) addBox(0.24, bandH, 0.5, -HX + (i * 2 * HX) / panesX, mid, s * HZ, mullionMat);
  }
  // Ceiling light strips (unlit white planes facing down, like the ceiling): rows along the court, four per row
  // so the two-tier stands are lit too.
  const stripGeo = new THREE.PlaneGeometry(0.55, 5.6);
  stripGeo.rotateX(Math.PI / 2);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfff6e2 });
  const rows = Math.round((2 * HX) / 7); // one row every ~7 m along the whole hall
  for (let i = 0; i < rows; i++) {
    for (const z of [-13, -4.5, 4.5, 13]) {
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(-HX + ((i + 0.5) * 2 * HX) / rows, HALL.height - 0.32, z);
      hall.add(strip);
    }
  }
  // Dark roof trusses across the hall (boxes) to break up the ceiling.
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x161b21, roughness: 1 });
  const trussGeo = new THREE.BoxGeometry(0.45, 0.5, HZ * 2);
  for (let i = 0; i < 7; i++) {
    const truss = new THREE.Mesh(trussGeo, trussMat);
    truss.position.set(-HX + ((i + 0.5) * 2 * HX) / 7, HALL.height - 0.45, 0);
    hall.add(truss);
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
    // Club del giardino: clear morning, bright neutral sun and a light blue sky fill (lifts the shaded facades).
    set(0x86b6e0, 60, 135, 0xe8f4ff, 0x4a6a44, 1.08, 0xfff8e6, 2.55, [7, 21, 8]);
  } else if (surface === 'indoor') {
    // Indoor cement: dark hall, overhead arena lights.
    set(0x14181d, 80, 170, 0xcfd8e6, 0x33383b, 0.95, 0xfff4e0, 2.2, [4, 22, 3]);
    buildHall(court);
  } else {
    // Outdoor cement "Grande catino": evening, floodlights on: dusk sky, warm key light from the far towers.
    set(0x27395e, 80, 230, 0x9fb8e0, 0x2f3a40, 0.62, 0xffedd0, 2.7, [10, 26, 12]);
    // Weak cool fill from the near side so the stands behind the cameras are not black.
    const fill = new THREE.DirectionalLight(0xa8c0f0, 0.5);
    fill.position.set(-16, 22, -14);
    scene.add(fill);
  }
}
