// Cemento — "Grande catino": the oval continuous bowl takes the place of the octagonal ring.
// Three steep high rings on the far end and on both long sides, a single low ring behind the cameras,
// a cantilever roof over the left long side only, four floodlight towers, a big screen, the city skyline
// and an evening look with the floodlights on.
import type { VenueSpec } from './types.ts';

export const HARD: VenueSpec = {
  name: 'Grande catino',
  plan: 'oval',
  near: { rows: 6, tiers: 1, rise: 0.55, roof: 'none' },
  far: { rows: 12, tiers: 3, rise: 0.55, roof: 'none' },
  left: { rows: 12, tiers: 3, rise: 0.55, roof: 'cantilever' },
  right: { rows: 12, tiers: 3, rise: 0.55, roof: 'none' },
  wall: { height: 0.9, material: '#1f417e' },
  landmarks: ['floodlights', 'screen', 'skyline'],
  style: {
    concrete: 0xb6c0ca,
    rail: 0xc2ccd7,
    roof: 0x76879b,
    led: true,
    glassRail: true,
    seats: [[0x2f6fc4, 0.5], [0x38a3cf, 0.16], [0xf2c130, 0.14], [0xdfe5ec, 0.2]],
    banners: [['TENNIS PHONE', '#1f417e'], ['FAIR PLAY', '#2a7f9e'], ['GRANDE CATINO', '#d99a1e'], ['MATCH', '#24506b']],
    flags: [0x2f6fc4, 0xf2c130, 0xdfe5ec, 0x1f417e],
    // Evening crowd: navy, cream, red and steel blue shirts in the front rows.
    fans: [0x27406b, 0xe6e0d2, 0xa63c34, 0x5b7fa6],
    // Courtside: blue chair with sun roof, navy bags with gold straps, navy judges with cream trousers, second camera.
    court: {
      chair: 'sf',
      kit: { bag: 0x27406b, bagDark: 0x1b2c4c, accent: 0xf2c130, towel: 0xf0eee6, towelStripe: 0x2f6fc4, polo: 0x1f417e, trousers: 0xcfc7b2, cap: 0x1f417e, skin: [0xe9bb92, 0xcf9569, 0x9a6544] },
      camera2: true,
    },
  },
  // Replay orbit over the low near end (angles 159..203 deg): the tall rings wrap the far half, the roof shows on the left.
  overview: { r: 66, y: 34, a: [-3.5, -2.75] },
};
