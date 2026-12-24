// Courtside layouts per venue (MD 3.4, step S3): where benches, umbrellas, planters, palms, monsteras, cameras
// and the free-standing ad boards stand on the apron. Every venue has its own because the bowl shapes differ:
// the oval Grande catino curves in at the corners, the horse-shoe Palazzetto has its rounded far corners,
// the Arena antica octagon and the rectangular Club del giardino keep roomy corners.
import type { SurfaceName } from '../sim/ball.ts';

export type At = { x: number; z: number; yaw: number };
export type Prop = 'bench' | 'umbrella' | 'planter' | 'palm' | 'monstera' | 'camera' | 'ballkid-a' | 'ballkid-b';
export type Layout = Record<Prop, At[]> & { boards: At[] };

// Arena antica (terra, octagon): the chamfered corners cut in at x + z = 23.15 m, so the corner props sit inside
// that diagonal; the strip behind the umpire chair stays free.
const CLAY: Layout = {
  bench: [
    { x: 13.2, z: 8.25, yaw: Math.PI },
    { x: -13.2, z: -8.25, yaw: 0 },
  ],
  umbrella: [
    { x: 13.5, z: 9.05, yaw: 0 },
    { x: -13.5, z: -9.05, yaw: 0 },
  ],
  planter: [
    { x: 16.0, z: 6.4, yaw: 0.4 },
    { x: -16.0, z: -6.4, yaw: 2.2 },
  ],
  palm: [
    { x: 16.6, z: -5.4, yaw: 0.6 },
    { x: -16.6, z: 5.4, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.95, yaw: 0.4 },
    { x: 3.7, z: 8.95, yaw: -0.3 },
  ],
  camera: [{ x: 15.05, z: -6.75, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 10.5, z: 8.95, yaw: Math.PI },
    { x: -10.5, z: -8.95, yaw: 0 },
  ],
};

// Grande catino (cemento, oval): the front row sweeps in from (19, 0.5) to (13.3, 7.9) and (12.1, 8.45),
// so the corner props sit well inside that curve and the benches face the court centre.
const HARD_BENCH_YAW = Math.atan2(-12.2, -6.6); // facing the court centre
const HARD: Layout = {
  bench: [
    { x: 12.2, z: 6.6, yaw: HARD_BENCH_YAW },
    { x: -12.2, z: -6.6, yaw: HARD_BENCH_YAW + Math.PI },
  ],
  umbrella: [
    { x: 13.0, z: 7.05, yaw: 0 },
    { x: -13.0, z: -7.05, yaw: 0 },
  ],
  planter: [
    { x: 15.4, z: 4.3, yaw: 0.4 },
    { x: -15.4, z: -4.3, yaw: 2.2 },
  ],
  palm: [
    { x: 15.4, z: -4.3, yaw: 0.6 },
    { x: -15.4, z: 4.3, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.95, yaw: 0.4 },
    { x: 3.7, z: 8.95, yaw: -0.3 },
  ],
  camera: [{ x: 14.6, z: -5.6, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 10.2, z: 7.9, yaw: Math.atan2(-10.2, -7.9) },
    { x: -10.2, z: -7.9, yaw: Math.atan2(10.2, 7.9) },
  ],
};

// Club del giardino (erba, rectangle): the corner stand pieces come closer to the court on the -x side and at
// +x/+z, so props sit tighter; both benches are on the +x side.
const GRASS: Layout = {
  bench: [
    { x: 13.9, z: 7.65, yaw: Math.PI },
    { x: 13.9, z: -7.65, yaw: 0 },
  ],
  umbrella: [
    { x: 14.8, z: 8.25, yaw: 0 },
    { x: 14.8, z: -8.25, yaw: 0 },
  ],
  planter: [
    { x: 17.6, z: 7.5, yaw: 0.4 },
    { x: 17.6, z: -7.5, yaw: 2.2 },
  ],
  palm: [
    { x: 11.5, z: -8.15, yaw: 0.6 },
    { x: -14.6, z: 6.15, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.9, yaw: 0.4 },
    { x: 3.7, z: 8.9, yaw: -0.3 },
  ],
  camera: [{ x: 14.1, z: -6.2, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 9.9, z: 9.05, yaw: Math.PI },
    { x: -8.7, z: -9.05, yaw: 0 },
  ],
};

// Palazzetto notturno (indoor, horse-shoe): long straight sides, rounded far corners; the umbrella, planter
// and palm sit a little further in than on clay so they stay on the apron of the curved corner.
const INDOOR: Layout = {
  bench: [
    { x: 13.6, z: 8.55, yaw: Math.PI },
    { x: -13.6, z: -8.55, yaw: 0 },
  ],
  umbrella: [
    { x: 14.75, z: 8.3, yaw: 0 },
    { x: -14.75, z: -8.3, yaw: 0 },
  ],
  planter: [
    { x: 16.2, z: 5.8, yaw: 0.4 },
    { x: -16.2, z: -5.8, yaw: 2.2 },
  ],
  palm: [
    { x: 16.0, z: -5.6, yaw: 0.6 },
    { x: -16.0, z: 5.6, yaw: 1.9 },
  ],
  monstera: [
    { x: -2.2, z: 8.95, yaw: 0.4 },
    { x: 3.7, z: 8.95, yaw: -0.3 },
  ],
  camera: [{ x: 15.05, z: -6.75, yaw: 0 }],
  'ballkid-a': [{ x: -1.2, z: -6.7, yaw: 0 }],
  'ballkid-b': [{ x: 1.2, z: 6.7, yaw: 0 }],
  boards: [
    { x: 10.5, z: 8.95, yaw: Math.PI },
    { x: -10.5, z: -8.95, yaw: 0 },
  ],
};

export const LAYOUTS: Record<SurfaceName, Layout> = { hard: HARD, clay: CLAY, grass: GRASS, indoor: INDOOR };
export const layoutFor = (surface: SurfaceName): Layout => LAYOUTS[surface];
