// Indoor — "Palazzetto notturno": a horseshoe bowl that wraps the far end and both long sides, open behind
// the cameras. Two rings (10 + 8 rows, 0.42 m steps) with warm glazed suites between them; a closed gabled
// roof with exposed steel trusses, a cube screen hanging over the court, a big LED halo ring around it and
// a lit players' tunnel at the open end. Dark graphite stands and dark-dressed crowd with camera flashes,
// bright court under a single overhead light, LED ad boards.
import type { VenueSpec } from './types.ts';

export const INDOOR: VenueSpec = {
  name: 'Palazzetto notturno',
  plan: 'horseshoe',
  near: { rows: 0, tiers: 1, rise: 0.42, roof: 'none' }, // open end behind the cameras (front wall + tunnel only)
  far: { rows: 10, tiers: 2, upperRows: 8, rise: 0.42, roof: 'full' },
  left: { rows: 10, tiers: 2, upperRows: 8, rise: 0.42, roof: 'full' },
  right: { rows: 10, tiers: 2, upperRows: 8, rise: 0.42, roof: 'full' },
  wall: { height: 0.9, material: '#101a2c' }, // dark navy front wall
  landmarks: ['palace', 'cubescreen', 'ledring', 'tunnel'],
  style: {
    concrete: 0x2b3038, // dark graphite steps: the stands stay in the dark
    rail: 0x77869a, // brushed steel railings
    roof: 0x1d2530, // dark roof slabs
    led: true, // LED ad boards glow at night
    glassRail: true, // tempered glass balustrades on the tier fronts
    skyboxes: true, // glazed lit suites between the two rings
    // Dark-dressed crowd: deep navy, charcoal, black and a few muted burgundy/olive seats.
    seats: [[0x16233c, 0.48], [0x232c3a, 0.26], [0x3a2630, 0.14], [0x59432a, 0.12]],
    banners: [['PALAZZETTO NOTTURNO', '#101a2c'], ['TENNIS PHONE', '#17335c'], ['NIGHT SESSION', '#8a6a1e'], ['FAIR PLAY', '#1b2c44']],
    flags: [],
    fascia: 1.5,
    setback: 2.0,
    crowdDim: 0.42, // crowd in dark clothes, deep in shadow
    flashes: true, // camera flashes twinkle in the stands
    // Dark-dressed front rows: navy, charcoal, burgundy and olive shirts.
    fans: [0x1c2b48, 0x2d323b, 0x5e2833, 0x3f4a36],
    // Courtside at night: dim graphite chair, charcoal bags with gold straps, slate judges with gold caps,
    // no umbrellas under the roof, darker bench, second camera.
    court: {
      chair: 'mint',
      chairTint: 0x9099ad,
      kit: { bag: 0x2d323b, bagDark: 0x1b1f26, accent: 0xc9a13a, towel: 0x3a4150, towelStripe: 0xc9a13a, polo: 0x33415a, trousers: 0x1e2531, cap: 0x8a6a1e, skin: [0xe9bb92, 0xcf9569, 0x9a6544] },
      benchTint: 0x9aa3b8,
      umbrella: null,
      camera2: true,
    },
  },
  // Replay orbit inside the hall, over the far half and off to one side, looking toward the open end:
  // cube screen, LED ring, trusses overhead, the lit tunnel beside the cube and the night-city glass wall.
  overview: { r: 24, y: 9.6, a: [-0.64, -0.4] },
};
