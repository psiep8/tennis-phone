// Terra — "Arena antica": an octagonal amphitheatre cut low behind the cameras, one steep ring of stone
// steps and stone benches, a brick arcade of round arches behind the tall sides, cypresses and stone pines,
// striped umbrellas on the concourse deck. No roof, no plastic seats; printed ad boards. Warm sunset light.
import type { VenueSpec } from './types.ts';

export const CLAY: VenueSpec = {
  name: 'Arena antica',
  plan: 'octagon',
  near: { rows: 8, tiers: 1, rise: 0.55, roof: 'none' }, // low side behind the cameras
  far: { rows: 13, tiers: 1, rise: 0.55, roof: 'none' },
  left: { rows: 13, tiers: 1, rise: 0.55, roof: 'none' },
  right: { rows: 13, tiers: 1, rise: 0.55, roof: 'none' },
  wall: { height: 0.95, material: '#8f4a34' }, // terracotta brick front wall
  landmarks: ['arcade', 'trees', 'umbrellas'],
  style: {
    concrete: 0xd6c3a8, // travertine steps
    wallTexture: 'brick', // terracotta brick walls and arcade
    rail: 0x3d332a, // dark iron railings
    bench: true,
    benchColor: 0xb98f6c, // warm stone benches, darker than the steps so they read
    seats: [[0xdcc6a8, 1]],
    banners: [['ARENA ANTICA', '#8f4a34'], ['TERRA ROSSA', '#b5653f'], ['FAIR PLAY', '#f1e5d2'], ['SUNSET CUP', '#3f5a3c']],
    flags: [0xf1e5d2, 0xc4593e, 0x2e4a3a, 0xe0b23c],
    // Warm sunset crowd: terracotta, cream, olive and ochre shirts in the front rows.
    fans: [0xb5532f, 0xe8d8b8, 0x5f6b3a, 0xd39a3a],
    // Courtside: warm-tinted green chair, terracotta bags with cream straps, cream judges with terracotta caps,
    // stone benches instead of the park bench, cream umbrellas.
    court: {
      chair: 'mint',
      chairTint: 0xffd9b8,
      kit: { bag: 0xb5532f, bagDark: 0x7a3520, accent: 0xf1e5d2, towel: 0xf3e8d6, towelStripe: 0xb5532f, polo: 0xf1e5d2, trousers: 0x5a5140, cap: 0x8f4a34, skin: [0xe9bb92, 0xcf9569, 0x9a6544] },
      bench: 'stone',
      umbrella: 0xf0d8b8,
    },
  },
  // Replay orbit over the low near end, outside the arcade and the trees.
  overview: { r: 58, y: 34, a: [-2.8, -2.3] },
};
