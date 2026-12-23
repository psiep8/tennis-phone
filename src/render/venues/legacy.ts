// The other three venues, still with the features of the old shared ring (octagonal plan, one low ring;
// the indoor hall has two rings). Each one gets its own description in its S1 step: terra, erba, indoor.
import type { VenueSpec } from './types.ts';

export const CLAY: VenueSpec = {
  name: 'Anello in terra',
  plan: 'octagon',
  near: { rows: 11, tiers: 1, rise: 0.42, roof: 'none' },
  far: { rows: 11, tiers: 1, rise: 0.42, roof: 'none' },
  left: { rows: 11, tiers: 1, rise: 0.42, roof: 'none' },
  right: { rows: 11, tiers: 1, rise: 0.42, roof: 'none' },
  wall: { height: 0.9, material: '#9a4a31' },
  landmarks: ['scoreboard', 'floodlights'],
  style: {
    concrete: 0xd6c0b0,
    rail: 0x2e4a3a,
    seats: [[0xf3e9d2, 0.6], [0xc4593e, 0.25], [0x8f2f24, 0.15]],
    banners: [['TERRA ROSSA', '#9a4a31'], ['FAIR PLAY', '#f1e5d2'], ['SUNSET CUP', '#2e4a3a'], ['TENNIS', '#b5663f']],
    flags: [0xf1e5d2, 0xc4593e, 0x2e4a3a, 0xe0b23c],
  },
};

export const GRASS: VenueSpec = {
  name: 'Prato di provincia',
  plan: 'octagon',
  near: { rows: 9, tiers: 1, rise: 0.42, roof: 'none' },
  far: { rows: 9, tiers: 1, rise: 0.42, roof: 'none' },
  left: { rows: 9, tiers: 1, rise: 0.42, roof: 'none' },
  right: { rows: 9, tiers: 1, rise: 0.42, roof: 'none' },
  wall: { height: 0.85, material: '#1f4a32' },
  landmarks: ['scoreboard', 'floodlights'],
  style: {
    concrete: 0xe1e5da,
    rail: 0xf2f1e8,
    seats: [[0x1f5a38, 0.72], [0xf0ead2, 0.28]],
    banners: [['THE LAWN', '#1f4a32'], ['FAIR PLAY', '#f2f1e8'], ['ERBA', '#2c6a48'], ['TENNIS', '#b58a24']],
    flags: [0xf2f1e8, 0x1f5a38, 0x2c6a48, 0xe0b23c],
  },
};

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
