// Courtside layouts per venue (MD 3.4, step S3; redone in A6 with the wider run-off). Every prop stays OUT of
// the running lanes: benches, umbrellas, ball kids, line judges and ad boards stand in a narrow band inside the
// tarpaulin (within 1 m of it, beside the net and along the long sides); planters, palms, monsteras and the TV
// cameras stand behind the tarpaulin or at the ends, leaving the whole run-off (config.ts PLAYER.space) free.
// The tarpaulin line comes from bowlPlan (front wall of each bowl minus COURT.tarpGap), so the layouts follow
// the oval, octagon, rectangle and horseshoe shapes.
import type { SurfaceName } from '../sim/ball.ts';
import { tarpLine } from './tarps.ts';

export type At = { x: number; z: number; yaw: number };
export type Prop = 'bench' | 'umbrella' | 'planter' | 'palm' | 'monstera' | 'camera' | 'ballkid-a' | 'ballkid-b';
export type Layout = Record<Prop, At[]> & { boards: At[] };

/** Per-venue tuning (metres): bench x, the two board rows, and the props behind the tarpaulin. */
type Tune = { benchX: number; board1: number; board2: number; planterX: number; palmX: number; camX: number; camZ: number };

const TUNE: Record<SurfaceName, Tune> = {
  // Grande catino (oval): the curve cuts in at the corners, so the behind-tarp props sit on the straights.
  hard: { benchX: 2.6, board1: 5.4, board2: 8.8, planterX: 5.0, palmX: 6.0, camX: 20.1, camZ: 2.0 },
  // Arena antica (octagon): roomy corners; camera at the +x end behind the tarpaulin.
  clay: { benchX: 3.4, board1: 7.2, board2: 11.2, planterX: 12.5, palmX: 16.0, camX: 20.95, camZ: 2.0 },
  // Club del giardino (rectangle): full-width ends.
  grass: { benchX: 3.4, board1: 7.2, board2: 11.2, planterX: 13.5, palmX: 16.4, camX: 19.45, camZ: 2.0 },
  // Palazzetto (horseshoe, no tarpaulins): the band follows the 1.2 m strip along the front wall.
  indoor: { benchX: 3.4, board1: 7.2, board2: 11.2, planterX: 12.5, palmX: 15.5, camX: 19.45, camZ: 2.0 },
};

const face = (x: number, z: number): number => Math.atan2(-x, -z); // yaw so the local +z looks at the court centre

function make(surface: SurfaceName): Layout {
  const t = TUNE[surface];
  const tz = tarpLine(surface).z;
  const benchZ = tz - 0.55; // inside the tarpaulin, 0.55 m from the cloth
  return {
    // Beside the net, facing the court: one bench on each side, umbrellas at their end.
    bench: [
      { x: t.benchX, z: benchZ, yaw: Math.PI },
      { x: t.benchX, z: -benchZ, yaw: 0 },
    ],
    umbrella: [
      { x: t.benchX + 1.15, z: benchZ, yaw: 0 },
      { x: t.benchX + 1.15, z: -benchZ, yaw: 0 },
    ],
    // Behind the tarpaulin: planters and palms on the long sides, monsteras beside the net.
    planter: [
      { x: t.planterX, z: tz + 0.5, yaw: 0.4 },
      { x: -t.planterX, z: -(tz + 0.5), yaw: 2.2 },
    ],
    palm: [
      { x: -t.palmX, z: tz + 0.4, yaw: 0.6 },
      { x: t.palmX, z: -(tz + 0.4), yaw: 1.9 },
    ],
    monstera: [
      { x: -1.8, z: tz + 0.45, yaw: 0.4 },
      { x: 1.8, z: -(tz + 0.45), yaw: -0.3 },
    ],
    camera: [{ x: t.camX, z: t.camZ, yaw: face(t.camX, t.camZ) }],
    // Ball kids at the two net posts, against the tarpaulin (clear of the run-off).
    'ballkid-a': [{ x: -1.0, z: tz - 0.5, yaw: 0 }],
    'ballkid-b': [{ x: -1.0, z: -(tz - 0.5), yaw: 0 }],
    // Four neutral boards in front of the tarpaulin along both long sides.
    boards: [
      { x: t.board1, z: tz - 0.22, yaw: Math.PI },
      { x: -t.board1, z: -(tz - 0.22), yaw: 0 },
      { x: -t.board2, z: tz - 0.22, yaw: Math.PI },
      { x: t.board2, z: -(tz - 0.22), yaw: 0 },
    ],
  };
}

export const LAYOUTS: Record<SurfaceName, Layout> = {
  hard: make('hard'),
  clay: make('clay'),
  grass: make('grass'),
  indoor: make('indoor'),
};
export const layoutFor = (surface: SurfaceName): Layout => LAYOUTS[surface];

/** Line judges: one behind the far baseline centre (out of the AI's reach), one on each long side at the tarp. */
export function judgeSpotsFor(surface: SurfaceName): At[] {
  const z = tarpLine(surface).z - 0.45;
  return [
    { x: 14.5, z: 0, yaw: -Math.PI / 2 },
    { x: -3.2, z, yaw: face(-3.2, z) },
    { x: -3.2, z: -z, yaw: face(-3.2, -z) },
  ];
}

/** Extra copy of the first TV camera on the opposite side (Style.court.camera2). */
export function cameraSpots(surface: SurfaceName, camera2: boolean): At[] {
  const first = layoutFor(surface).camera[0]!;
  return camera2 ? [first, { ...first, z: -first.z, yaw: face(first.x, -first.z) }] : [first];
}
