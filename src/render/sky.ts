// Skies of the four venues from Poly Haven HDRIs (CC0, see assets/CREDITS.md): a 1K-2K Radiance photo in
// public/sky/. The same photo is the visible sky (scene.background) and the image-based light of every
// surface (scene.environment); brightness and rotation are set per venue.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { SurfaceName } from '../sim/ball.ts';
import type { Stage } from './scene.ts';

export type SkySpec = {
  file: string; // file in public/sky/ (equirectangular Radiance .hdr)
  source: string; // Poly Haven asset id
  rotation: number; // radians about y: turns the sun of the photo toward the venue key light
  background: number; // how bright the visible sky is
  environment: number; // how much light the sky gives to the surfaces
  exposure: number; // tone mapping exposure of the venue
  fog: number; // haze colour at the horizon
  fogNear: number;
  fogFar: number;
};

export const SKIES: Record<SurfaceName, SkySpec> = {
  // Grande catino: soft lavender dusk with a peach horizon (1K: the sky is a smooth gradient).
  hard: { file: 'dusk.hdr', source: 'qwantani_dusk_2_puresky', rotation: 0, background: 0.38, environment: 0.3, exposure: 1.0, fog: 0x3b4670, fogNear: 80, fogFar: 230 },
  // Arena antica: sunset with a warm glow low over the horizon (2K: cloud detail).
  clay: { file: 'sunset.hdr', source: 'belfast_sunset_puresky', rotation: 0, background: 0.5, environment: 0.3, exposure: 1.0, fog: 0xe0a67e, fogNear: 60, fogFar: 210 },
  // Club del giardino: bright clear day, sun and scattered white clouds (2K: cloud detail).
  grass: { file: 'day.hdr', source: 'kloofendal_43d_clear_puresky', rotation: 0, background: 0.55, environment: 0.28, exposure: 1.0, fog: 0xa9cbe8, fogNear: 60, fogFar: 220 },
  // Palazzetto notturno: moonlit starry night seen through the glazed near wall (1K: dark smooth sky).
  indoor: { file: 'night.hdr', source: 'qwantani_moonrise_puresky', rotation: 0, background: 0.8, environment: 0.15, exposure: 1.0, fog: 0x0a0f1c, fogNear: 55, fogFar: 220 },
};

/** Load the venue sky photo and use it as background and image-based light. Resolves false when the file cannot be read. */
export async function dressSky(stage: Stage, base: string, surface: SurfaceName): Promise<boolean> {
  const spec = SKIES[surface];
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
