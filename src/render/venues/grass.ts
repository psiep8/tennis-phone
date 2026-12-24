// Erba — "Club del giardino": a rectangular lawn club with open corners. Low stands of different heights on
// the four sides (6 to 10 rows, gentle steps), green pitched canopies on thin poles over the two long sides,
// a cream club house with a clock tower behind the far stand, clipped hedges filling the four open corners,
// a manual flip-board scoreboard. Light seats and cream/green colours: bright clear morning, printed boards.
import type { VenueSpec } from './types.ts';

export const GRASS: VenueSpec = {
  name: 'Club del giardino',
  plan: 'rectangle',
  near: { rows: 6, tiers: 1, rise: 0.42, roof: 'none' }, // low side behind the cameras
  far: { rows: 8, tiers: 1, rise: 0.42, roof: 'none' },
  left: { rows: 10, tiers: 1, rise: 0.42, roof: 'canopy' },
  right: { rows: 9, tiers: 1, rise: 0.42, roof: 'canopy' },
  wall: { height: 0.85, material: '#1f4a32' }, // dark club green front wall
  landmarks: ['clubhouse', 'hedges', 'manualboard'],
  style: {
    concrete: 0xe9e3d4, // pale stone steps
    rail: 0xf2f1e8, // white painted railings
    roof: 0x2f5a45, // dark green canopy roof
    // Composed crowd in light clothes: cream seats with a few club-green ones.
    seats: [[0xf1ede0, 0.62], [0x1f5a38, 0.25], [0x2c6a48, 0.13]],
    banners: [['GARDEN CLUB', '#1f4a32'], ['FAIR PLAY', '#f2f1e8'], ['ERBA', '#2c6a48'], ['TENNIS', '#b58a24']],
    flags: [],
    // Composed crowd in light clothes: cream, light blue, sage and beige shirts in the front rows.
    fans: [0xe9e2d0, 0x8fb0c9, 0x9fae8c, 0xcbb99a],
    // Courtside: the club's green chair and wooden bench, dark green bags with white straps,
    // all-white judges with green caps, white umbrellas.
    court: {
      chair: 'mint',
      kit: { bag: 0x1f5a38, bagDark: 0x17452b, accent: 0xf2f1e8, towel: 0xf8f6ef, towelStripe: 0x2c6a48, polo: 0xf8f6ef, trousers: 0xd8d2bf, cap: 0x2c6a48, skin: [0xf0cba8, 0xe9bb92, 0xcf9569] },
    },
  },
  // Replay orbit over the low near corner, outside the hedges and the canopies: the club house, both
  // canopies and the open corners with their hedges are all in view.
  overview: { r: 54, y: 27, a: [-2.65, -2.1] },
};
