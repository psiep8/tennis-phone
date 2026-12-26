// Skies of the four venues from Poly Haven HDRIs (CC0, see assets/CREDITS.md): 1K-2K Radiance photos in
// public/sky/. The three outdoor skies are landscape HDRIs (sky + ground), not pure skies: the same photo is the
// visible horizon (scene.background) and the image-based light of every surface (scene.environment; three.js
// PMREM-filters it on assignment). Brightness, rotation, exposure, tone mapping curve and key light are per venue.
//
// Sun alignment (Tappa 1): the key light sits where the photo's sun is. Sun positions were measured from the
// brightest pixels of each .hdr (equirect mapping of three.js; see docs/REALISMO-TAPPE.md):
//   day.hdr    Kloofendal 43d Clear (2K, landscape):   sun elevation 42.9 deg, azimuth 36.2 deg (image)
//   sunset.hdr Belfast Sunset (2K, landscape):         sun elevation 2.6 deg,  azimuth 36.8 deg (image)
//   dusk.hdr   Festival Island Dusk (1K, landscape):   no sun (below the horizon); bright glow at azimuth 42.4 deg, elevation 6.9 deg
//   night.hdr  Qwantani Moonrise (1K, pure sky):       moon elevation 13.9 deg, azimuth 36.1 deg (seen through the glass wall)
// World azimuth is measured from +x toward +z (the far camera at -x sees +x in the centre and +z on the right).
// Rotating the sky by an angle about +y moves the sun azimuth in the world by minus that angle:
//   grass:  day.hdr rotated -23.8 deg  -> sun at azimuth 60.0 deg, elevation 42.9 deg; key = the photo sun.
//   clay:   afternoon.hdr rotated -18.9 deg -> sun at azimuth 55.0 deg; key azimuth = photo sun azimuth, elevation
//           raised from 19.25 to 33 deg (warm afternoon light, long shadows from the pines on the clay).
//   hard:   dusk.hdr rotated +27.4 deg -> glow at azimuth 15.0 deg; the key light is the floodlights of the venue.
//   indoor: night.hdr unrotated; the key light is the single overhead hall light (closed hall, no visible sun).
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { SurfaceName } from '../sim/ball.ts';
import type { Stage } from './scene.ts';

export type ToneName = 'neutral' | 'aces' | 'agx';
export type KeySource = 'sun' | 'floodlights' | 'hall';

export type SkySpec = {
  file: string; // file in public/sky/ (equirectangular Radiance .hdr)
  source: string; // Poly Haven asset id
  rotation: number; // radians about +y: turns the photo's sun to the world azimuth of the key light
  background: number; // how bright the visible sky is
  environment: number; // how much light the sky photo gives to the surfaces
  exposure: number; // tone mapping exposure of the venue
  toneMapping: ToneName; // tone mapping curve chosen for the venue (comparison with real photos in the docs)
  fog: number; // haze colour at the horizon
  fogNear: number;
  fogFar: number;
  sun: { azimuth: number; elevation: number } | null; // photo sun in degrees, in the image before rotation (null: no sun)
  // Half extents (m) of the shadow camera in light space; wider for the clay club so the pines outside the wall
  // cast their shadows on the court (default 18 x 14, scene.ts).
  shadow?: { halfW: number; halfH: number };
  key: {
    source: KeySource; // 'sun': the photo sun; 'floodlights' / 'hall': the venue's own lamps
    azimuth: number; // world degrees, from +x toward +z
    elevation: number; // world degrees above the horizon
    color: number;
    intensity: number;
    distance: number; // metres from the origin along the direction (the light shines toward 0,0,0)
  };
};

const D2R = Math.PI / 180;

/** Unit vector of a direction given in degrees: azimuth from +x toward +z, elevation above the horizon. */
export function dirFromAzEl(azimuth: number, elevation: number): [number, number, number] {
  const az = azimuth * D2R;
  const el = elevation * D2R;
  const c = Math.cos(el);
  return [Math.cos(az) * c, Math.sin(el), Math.sin(az) * c];
}

/** Three.js tone mapping constant for a curve name. */
export function toneMappingFor(name: ToneName): THREE.ToneMapping {
  if (name === 'aces') return THREE.ACESFilmicToneMapping;
  if (name === 'agx') return THREE.AgXToneMapping;
  return THREE.NeutralToneMapping;
}

// Numbers below were tuned on the four venues at high quality with live sweeps (docs/REALISMO-TAPPE.md):
// environment/background as fractions of the HDRI photo, exposure and tone mapping from a Neutral / ACES / AgX
// comparison (ACES wins on all four: Neutral washes the clay and the hall, AgX flattens the grass and the stands).
export const SKIES: Record<SurfaceName, SkySpec> = {
  // Grande catino: evening with floodlights, dusk sky over a city waterfront (landscape HDRI, 1K).
  hard: {
    file: 'dusk.hdr', source: 'festival_island_dusk', rotation: 27.4 * D2R,
    background: 0.5, environment: 0.4, exposure: 0.95, toneMapping: 'aces',
    fog: 0x3b4670, fogNear: 80, fogFar: 230,
    sun: null,
    key: { source: 'floodlights', azimuth: 50.2, elevation: 59.0, color: 0xffedd0, intensity: 2.6, distance: 60 },
  },
  // Circolo dei Pini: warm late afternoon over dry hills and a lake (landscape HDRI, 2K, Qwantani Late Afternoon).
  // Photo sun measured at azimuth 36.1 deg, elevation 19.25 deg; the sky is turned -18.9 deg so the sun sits at
  // world azimuth 55 deg. The key light keeps that azimuth and lifts the sun to 33 deg: the photo sun is already
  // low over the hills and would leave half the clay in the shade of the pines and the wall.
  clay: {
    file: 'afternoon.hdr', source: 'qwantani_late_afternoon', rotation: -18.9 * D2R,
    background: 0.62, environment: 0.46, exposure: 0.92, toneMapping: 'aces',
    fog: 0xe6c9a2, fogNear: 60, fogFar: 220,
    sun: { azimuth: 36.1, elevation: 19.25 },
    shadow: { halfW: 20, halfH: 31 },
    key: { source: 'sun', azimuth: 55.0, elevation: 33.0, color: 0xffe0b4, intensity: 3.3, distance: 60 },
  },
  // Club del giardino: clear midday over grassy rocky hills (landscape HDRI, 2K), sun high on the right.
  grass: {
    file: 'day.hdr', source: 'kloofendal_43d_clear', rotation: -23.8 * D2R,
    background: 0.55, environment: 0.45, exposure: 0.9, toneMapping: 'aces',
    fog: 0xa9cbe8, fogNear: 60, fogFar: 220,
    sun: { azimuth: 36.2, elevation: 42.9 },
    key: { source: 'sun', azimuth: 60.0, elevation: 42.9, color: 0xfff8e6, intensity: 2.6, distance: 60 },
  },
  // Palazzetto notturno: moonlit starry night seen through the glazed near wall (pure sky, 1K).
  indoor: {
    file: 'night.hdr', source: 'qwantani_moonrise_puresky', rotation: 0,
    background: 0.6, environment: 0.3, exposure: 1.0, toneMapping: 'aces',
    fog: 0x0a0f1c, fogNear: 55, fogFar: 220,
    sun: null,
    key: { source: 'hall', azimuth: 33.7, elevation: 86.0, color: 0xfff3df, intensity: 3.0, distance: 30 },
  },
};

export const skyFor = (surface: SurfaceName): SkySpec => SKIES[surface];

/** Load the venue sky photo and use it as background and image-based light. Resolves false when the file cannot be read. */
export async function dressSky(stage: Stage, base: string, surface: SurfaceName): Promise<boolean> {
  const spec = skyFor(surface);
  const hdr = await new HDRLoader().loadAsync(`${base}sky/${spec.file}`).catch(() => null);
  if (!hdr) return false;
  const { scene } = stage;
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = hdr;
  scene.backgroundIntensity = spec.background;
  scene.backgroundRotation.set(0, spec.rotation, 0);
  scene.environment = hdr;
  scene.environmentIntensity = spec.environment;
  scene.environmentRotation.set(0, spec.rotation, 0);
  scene.fog = new THREE.Fog(spec.fog, spec.fogNear, spec.fogFar);
  return true;
}
