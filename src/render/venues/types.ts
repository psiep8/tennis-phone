// One description per venue (plan 3.2): the bowl builder (bowl.ts) reads a VenueSpec and builds the stadium.
// Colours stay in numbers; `wall.material` is the front-wall colour as '#rrggbb' (the "material" of the wall).
import type { SurfaceName } from '../../sim/ball.ts';

export type Plan = 'rectangle' | 'rounded' | 'octagon' | 'horseshoe' | 'oval' | 'club'; // 'club': low wall and a few courtside spectators, no stands (Circolo dei Pini)
export type SideName = 'near' | 'far' | 'left' | 'right';
export type RoofKind = 'none' | 'cantilever' | 'canopy' | 'full'; // canopy = pitched roof on poles (Club del giardino), full = closed roof with exposed trusses (Palazzetto, built in palace.ts)

export type Side = {
  rows: number; // rows of the first tier
  tiers: 1 | 2 | 3;
  rise: number; // step height (m): 0.42 normal, 0.55 steep
  roof: RoofKind;
  gap?: boolean; // open section (no stands) on this side
  upperRows?: number; // rows of the 2nd and 3rd tier when they differ from the first
};

export type CourtStyle = {
  chair: 'mint' | 'sf'; // umpire chair: mint = green steel chair, sf = blue chair with a small sun roof
  chairTint?: number; // colour multiplied on the chair texture (default white: unchanged)
  kit: {
    bag: number; // kit bag body
    bagDark: number; // bag pocket and ends
    accent: number; // bag straps and tag
    towel: number; // towels
    towelStripe: number; // towel stripe
    polo: number; // line judges' polo shirt
    trousers: number; // line judges' trousers
    cap: number; // line judges' cap
    skin: number[]; // line judges' skin tones
  };
  bench?: 'wood' | 'stone'; // courtside bench: park bench (default) or stone bench (Arena antica)
  benchTint?: number; // colour multiplied on the wooden bench texture
  umbrella?: number | null; // colour multiplied on the umbrella canopy; null = no umbrella (indoor)
  camera2?: boolean; // second TV camera on the +z side
};

export type Style = {
  concrete: number; // terraces
  rail: number; // steel railings, handrails, seat beams and wall trim
  roof?: number; // roof colour (default steel grey)
  seats: [number, number][]; // seat colour, weight
  banners: [string, string][]; // text, background colour of the front-wall ad boards
  flags: number[];
  fascia?: number; // wall height between two tiers (m)
  setback?: number; // concourse depth between two tiers (m)
  wallTexture?: 'concrete' | 'brick'; // back and side walls: painted concrete photo (default) or exposed brick
  led?: boolean; // ad boards are LED panels (dot matrix and glow at night)
  glassRail?: boolean; // glass balustrades with steel handrails on the tier fronts
  bench?: boolean; // stone benches along the rows instead of plastic seats
  benchColor?: number; // bench stone colour (default: first seat colour)
  skyboxes?: boolean; // glazed lit suites between the rings (Palazzetto)
  crowdDim?: number; // crowd brightness 0..1: dark stands at night (default 1)
  flashes?: boolean; // camera flashes twinkle in the stands (indoor night)
  fans?: number[]; // 3-4 dress colours of the light 3D fans in the first rows (fans.ts)
  court: CourtStyle; // courtside kit: chair, judges, bags, towels, benches, umbrellas, cameras (courtsideKit.ts)
};

export type VenueSpec = {
  name: string;
  plan: Plan;
  near: Side;
  far: Side;
  left: Side;
  right: Side; // near = side of the cameras: always low
  wall: { height: number; material: string };
  // 'floodlights' | 'scoreboard' | 'screen' | 'skyline' | 'arcade' | 'trees' | 'umbrellas' | 'clubhouse' | 'hedges' | 'manualboard'
  // | 'palace' (hall + closed roof with trusses) | 'cubescreen' | 'ledring' | 'tunnel'
  // | 'pines' (real CC0 pine trees with shadows) | 'tilehouse' (club house with terracotta tile roof)
  landmarks: string[];
  style: Style;
  overview?: { r: number; y: number; a?: [number, number] }; // replay 'venue' orbit: radius, height and start/end angle for big bowls
};

export type VenueSpecs = Record<SurfaceName, VenueSpec>;
