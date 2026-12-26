// Terra — "Circolo dei Pini": a real red-clay tennis club, not a stadium. No stands: a low cream plastered
// wall with a pale stone cap round the court, green windscreen tarps inside it, printed club boards, real CC0
// pine trees around the walls (with their shadows on the clay, pines.ts) and a low club house with a terracotta
// tile roof behind the far wall (tilehouse.ts). A few spectators stand at courtside behind the wall. Warm late
// afternoon sun, light breeze, dust.
import type { VenueSpec } from './types.ts';

export const CLAY: VenueSpec = {
  name: 'Circolo dei Pini',
  plan: 'club', // low wall and a few courtside spectators, no stands (bowl.ts)
  near: { rows: 0, tiers: 1, rise: 0.42, roof: 'none' },
  far: { rows: 0, tiers: 1, rise: 0.42, roof: 'none' },
  left: { rows: 0, tiers: 1, rise: 0.42, roof: 'none' },
  right: { rows: 0, tiers: 1, rise: 0.42, roof: 'none' },
  wall: { height: 1.05, material: '#e6d2b4' }, // low plastered club wall, warm cream in the afternoon sun
  landmarks: ['pines', 'tilehouse'],
  style: {
    concrete: 0xdcc9ab, // pale stone cap and club paths
    rail: 0x2f3a33, // dark green metal railings of the club
    seats: [[0x1f4a32, 1]], // unused: no stands on this plan
    banners: [['CIRCOLO DEI PINI', '#1f4a32'], ['TERRA ROSSA', '#a8553a'], ['FAIR PLAY', '#f1e5d2'], ['TENNIS CLUB', '#2f5a45']],
    flags: [],
    // Members in summer clothes at courtside: cream, linen blue, terracotta and sage.
    fans: [0xe9e2d0, 0x8fb0c9, 0xb5532f, 0x9fae8c],
    court: {
      chair: 'mint',
      chairTint: 0xffe9d2, // warm afternoon light on the green chair
      kit: { bag: 0x1f4a32, bagDark: 0x17382a, accent: 0xf1e5d2, towel: 0xf3e8d6, towelStripe: 0x1f4a32, polo: 0xf1e5d2, trousers: 0x5a5140, cap: 0x2f5a45, skin: [0xe9bb92, 0xcf9569, 0x9a6544] },
      umbrella: 0xf0d8b8,
    },
  },
  // Replay orbit over the low near corner, outside the pines and above the club house roof.
  overview: { r: 46, y: 24, a: [-2.75, -2.25] },
};
