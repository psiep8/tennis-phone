// Skies of the four venues from Poly Haven HDRIs (CC0, see assets/CREDITS.md): 1K-2K Radiance photos in
// public/sky/. The three outdoor skies are landscape HDRIs (sky + ground), not pure skies: the same photo is the
// visible horizon (scene.background) and the image-based light of every surface (scene.environment; three.js
// PMREM-filters it on assignment). Brightness, rotation, exposure, tone mapping curve and key light are per venue.
//
// Sun alignment (Tappa 1): the key light sits where the photo's sun is. Sun positions were measured from the
// brightest pixels of each .hdr (equirect mapping of three.js; see docs/REALISMO-TAPPE.md):
//   day.hdr    Kloofendal 48d Partly Cloudy (2K, landscape): sun elevation 47.9 deg, azimuth 35.9 deg (image)
//   afternoon.hdr Qwantani Late Afternoon (2K, landscape):   sun elevation 19.1 deg, azimuth 36.1 deg (image)
//   dusk.hdr   The Sky Is On Fire (1K, landscape):           no sun (after sunset); warm glow at azimuth 61.2 deg, elevation 3.2 deg
//   night.hdr  Qwantani Moonrise (1K, pure sky):             moon elevation 13.9 deg, azimuth 36.1 deg (seen through the glass wall)
// World azimuth is measured from +x toward +z (the far camera at -x sees +x in the centre and +z on the right).
// Rotating the sky by an angle about +y moves the sun azimuth in the world by minus that angle:
//   grass:  day.hdr rotated -23.8 deg  -> sun at azimuth 59.7 deg, elevation 47.9 deg; key = the photo sun.
//   clay:   afternoon.hdr rotated -18.9 deg -> sun at azimuth 55.0 deg; key azimuth = photo sun azimuth, elevation
//           raised from 19.25 to 33 deg (warm afternoon light, long shadows from the pines on the clay).
//   hard:   dusk.hdr rotated +46.2 deg -> glow at azimuth 15.0 deg; the key light is the floodlights of the venue.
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
  // Optional colour veil baked into the background copy of the photo (never the light): warm sunset glow for the
  // orange-red evening of the Grande catino and a soft golden haze for the clay afternoon.
  veil?: {
    azimuth: number; // world degrees where the glow is strongest
    spread: number; // half-width of the glow in degrees
    horizon: number; // colour just above the horizon
    mid: number; // colour at mid sky
    top: number; // colour overhead
    aHorizon: number; // opacity at the horizon
    aMid: number; // opacity at mid sky
    aTop: number; // opacity overhead
  };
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
  // Grande catino: evening with floodlights and an orange-red sunset behind the far skyline (landscape HDRI, 1K,
  // The Sky Is On Fire: the photo glows warm at the horizon and pink overhead; the veil pushes it to deep orange-red).
  hard: {
    file: 'dusk.hdr', source: 'the_sky_is_on_fire', rotation: 46.2 * D2R,
    background: 0.75, environment: 0.16, exposure: 1.0, toneMapping: 'aces',
    fog: 0xa8523a, fogNear: 80, fogFar: 230,
    sun: null,
    veil: { azimuth: 15, spread: 72, horizon: 0xff6418, mid: 0xc22c16, top: 0x4a1618, aHorizon: 0.9, aMid: 0.8, aTop: 0.62 },
    key: { source: 'floodlights', azimuth: 50.2, elevation: 59.0, color: 0xf2f7ff, intensity: 3.3, distance: 60 },
  },
  // Circolo dei Pini: warm late afternoon over dry hills and a lake (landscape HDRI, 2K, Qwantani Late Afternoon).
  // Photo sun measured at azimuth 36.1 deg, elevation 19.25 deg; the sky is turned -18.9 deg so the sun sits at
  // world azimuth 55 deg. The key light keeps that azimuth and lifts the sun to 33 deg: the photo sun is already
  // low over the hills and would leave half the clay in the shade of the pines and the wall.
  clay: {
    file: 'afternoon.hdr', source: 'qwantani_late_afternoon', rotation: -18.9 * D2R,
    background: 0.66, environment: 0.48, exposure: 0.94, toneMapping: 'aces',
    fog: 0xecd0a6, fogNear: 60, fogFar: 220,
    sun: { azimuth: 36.1, elevation: 19.25 },
    veil: { azimuth: 55, spread: 62, horizon: 0xffc47a, mid: 0xffdfae, top: 0xcdb9a6, aHorizon: 0.3, aMid: 0.1, aTop: 0.03 },
    shadow: { halfW: 20, halfH: 31 },
    key: { source: 'sun', azimuth: 55.0, elevation: 33.0, color: 0xffd7a0, intensity: 3.45, distance: 60 },
  },
  // Club del giardino: sunny midday with white cumulus clouds over grassy rocky hills (landscape HDRI, 2K,
  // Kloofendal 48d Partly Cloudy), sun high on the right.
  grass: {
    file: 'day.hdr', source: 'kloofendal_48d_partly_cloudy', rotation: -23.8 * D2R,
    background: 0.58, environment: 0.46, exposure: 0.92, toneMapping: 'aces',
    fog: 0xaecbe8, fogNear: 60, fogFar: 220,
    sun: { azimuth: 35.9, elevation: 47.9 },
    key: { source: 'sun', azimuth: 59.7, elevation: 47.9, color: 0xfff8e6, intensity: 2.6, distance: 60 },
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

/** Colour and base opacity of the veil by elevation only (degrees); azimuth glow comes in veilAt. */
function veilRow(veil: NonNullable<SkySpec['veil']>, elevation: number): [number, number, number, number] {
  const cH = new THREE.Color(veil.horizon);
  const cM = new THREE.Color(veil.mid);
  const cT = new THREE.Color(veil.top);
  const c = new THREE.Color();
  const stops: [number, number][] = [[0, veil.aHorizon], [14, veil.aMid], [55, veil.aTop], [90, veil.aTop * 0.65]];
  if (elevation < 14) c.copy(cH).lerp(cM, Math.max(0, elevation) / 14);
  else if (elevation < 55) c.copy(cM).lerp(cT, (elevation - 14) / 41);
  else c.copy(cT);
  let a = elevation <= 0 ? stops[0]![1] : stops[stops.length - 1]![1];
  for (let k = 0; k < stops.length - 1; k++) {
    const [e0, a0] = stops[k]!;
    const [e1, a1] = stops[k + 1]!;
    if (elevation <= e1) {
      a = a0 + (a1 - a0) * Math.max(0, (elevation - e0) / (e1 - e0));
      break;
    }
  }
  if (elevation <= -1) a = 0;
  else if (elevation < 0) a *= 1 + elevation;
  return [c.r, c.g, c.b, a];
}

/** Opacity and colour of the sky veil at one direction (degrees, world azimuth from +x toward +z). */
export function veilAt(veil: NonNullable<SkySpec['veil']>, azimuth: number, elevation: number): [number, number, number, number] {
  const [r, g, b, a] = veilRow(veil, elevation);
  if (a === 0) return [r, g, b, 0];
  const d = ((((azimuth - veil.azimuth) % 360) + 540) % 360) - 180;
  const glow = Math.exp(-0.5 * (d / veil.spread) ** 2);
  return [r, g, b, a * (0.15 + 0.85 * glow)];
}

/**
 * Bake the colour veil into a copy of the sky photo used only as background (the environment light stays untouched).
 * Costs nothing per frame; a transparent sphere drawn over the scene cost about 10% fps on the hard venue.
 */
export function veiledSky(hdr: THREE.DataTexture, spec: SkySpec): THREE.DataTexture | null {
  const v = spec.veil;
  const img = hdr.image as { data?: Uint16Array | Float32Array; width?: number; height?: number } | undefined;
  const src = img?.data;
  if (!v || !src || !img?.width || !img.height) return null;
  const w = img.width;
  const h = img.height;
  const half = hdr.type === THREE.HalfFloatType;
  const out = half ? new Uint16Array(src.length) : new Float32Array(src.length);
  const toF = half ? (x: number) => THREE.DataUtils.fromHalfFloat(x) : (x: number) => x;
  const toS = half ? (x: number) => THREE.DataUtils.toHalfFloat(x) : (x: number) => x;
  const rotDeg = (spec.rotation * 180) / Math.PI;
  for (let y = 0; y < h; y++) {
    const el = (0.5 - (y + 0.5) / h) * 180;
    const [vr, vg, vb, base] = veilRow(v, el);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = toF(src[i]!);
      const g = toF(src[i + 1]!);
      const b = toF(src[i + 2]!);
      let a = 0;
      if (base > 0) {
        const az = ((x + 0.5) / w - 0.5) * 360 - rotDeg;
        const d = ((((az - v.azimuth) % 360) + 540) % 360) - 180;
        a = base * (0.15 + 0.85 * Math.exp(-0.5 * (d / v.spread) ** 2));
      }
      out[i] = toS(r * (1 - a) + vr * a);
      out[i + 1] = toS(g * (1 - a) + vg * a);
      out[i + 2] = toS(b * (1 - a) + vb * a);
      out[i + 3] = src[i + 3]!;
    }
  }
  const tex = new THREE.DataTexture(out, w, h, hdr.format as THREE.PixelFormat, hdr.type);
  tex.name = 'sky-veiled';
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = hdr.colorSpace;
  tex.flipY = hdr.flipY;
  tex.minFilter = hdr.minFilter;
  tex.magFilter = hdr.magFilter;
  tex.generateMipmaps = hdr.generateMipmaps;
  tex.needsUpdate = true;
  return tex;
}

/** Load the venue sky photo and use it as background (with its colour veil) and image-based light (without veil). */
export async function dressSky(stage: Stage, base: string, surface: SurfaceName): Promise<boolean> {
  const spec = skyFor(surface);
  const hdr = await new HDRLoader().loadAsync(`${base}sky/${spec.file}`).catch(() => null);
  if (!hdr) return false;
  const { scene } = stage;
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = veiledSky(hdr, spec) ?? hdr;
  scene.backgroundIntensity = spec.background;
  scene.backgroundRotation.set(0, spec.rotation, 0);
  scene.environment = hdr;
  scene.environmentIntensity = spec.environment;
  scene.environmentRotation.set(0, spec.rotation, 0);
  scene.fog = new THREE.Fog(spec.fog, spec.fogNear, spec.fogFar);
  return true;
}
