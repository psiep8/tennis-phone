// Venue descriptions by surface: the bowl builder takes one of these.
import type { SurfaceName } from '../../sim/ball.ts';
import type { VenueSpec, VenueSpecs } from './types.ts';
import { HARD } from './hard.ts';
import { CLAY } from './clay.ts';
import { GRASS } from './grass.ts';
import { INDOOR } from './indoor.ts';

export type { VenueSpec, Side, Style, Plan, SideName, RoofKind } from './types.ts';

export const VENUES: VenueSpecs = { hard: HARD, clay: CLAY, grass: GRASS, indoor: INDOOR };
export const venueFor = (surface: SurfaceName): VenueSpec => VENUES[surface];
