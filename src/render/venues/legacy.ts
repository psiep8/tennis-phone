// Palazzetto: still the old shared octagonal ring until its own S1 step (indoor).
import type { VenueSpec } from './types.ts';

export const INDOOR: VenueSpec = {
  name: 'Palazzetto',
  plan: 'octagon',
  near: { rows: 10, tiers: 2, upperRows: 7, rise: 0.42, roof: 'none' },
  far: { rows: 10, tiers: 2, upperRows: 7, rise: 0.42, roof: 'none' },
  left: { rows: 10, tiers: 2, upperRows: 7, rise: 0.42, roof: 'none' },
  right: { rows: 10, tiers: 2, upperRows: 7, rise: 0.42, roof: 'none' },
  wall: { height: 0.9, material: '#16273f' },
  landmarks: ['scoreboard'],
  style: {
    concrete: 0x39414b,
    rail: 0x9fb0c2,
    seats: [[0x27457e, 0.62], [0x3f7fc4, 0.22], [0xe0b23c, 0.16]],
    banners: [['INDOOR OPEN', '#16273f'], ['FAIR PLAY', '#2d4d7a'], ['NIGHT SESSION', '#b5892a'], ['TENNIS PHONE', '#16273f']],
    flags: [],
    fascia: 1.5,
    setback: 2.0,
  },
};
