// Tappa 2 — photographic base and state map on the cement floors (hard, indoor).
// Photo base: Poly Haven "Asphalt Floor" (CC0, see assets/CREDITS.md), 1K KTX2: ETC1S colour and roughness,
// UASTC normal (normal maps must not use ETC1S). It tiles every 3 m under our painted court: the canvas keeps
// the acrylic colours, lines, scuffs and wear, while the photo adds the real aggregate micro-detail in two UV
// scales (the court canvas at 0..1 and the photo at ~13 x 7 tiles). This replaces the old tiled noise normal
// map, whose 2 m repeat read as a pattern from the play view.
// State map (stateMap.ts): world-space RGBA texture stamped from real footfalls, slides and ball bounces.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { courtWorld } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { StateMap } from './stateMap.ts';

const TILE = 3.0; // metres of court covered by one tile of the asphalt photo
const RADIUS = { foot: 0.3, scuff: 0.13, bounce: 0.12 } as const;
const STRENGTH = { foot: 0.3, scuff: 0.75, bounce: 0.5 } as const;

export type FloorDetail = {
  /** State map of the cement floor (null on clay and grass, where the ground is a photographed GLB). */
  state: StateMap | null;
  /** True when the KTX2 photo base was applied (false: no compressed-texture support or load failed). */
  photo: boolean;
  stamp(kind: keyof typeof RADIUS, x: number, z: number): void;
  stampLine(kind: 'scuff', x0: number, z0: number, x1: number, z1: number): void;
  update(dt: number): void;
};

const noop: FloorDetail = { state: null, photo: false, stamp() {}, stampLine() {}, update() {} };

/** GLSL shared by hard and indoor floors: photo multiply on the albedo, state map on albedo and roughness. */
function hook(mat: THREE.MeshStandardMaterial, diff: THREE.Texture, state: StateMap, w: number, d: number, photoMix: number): void {
  const uniforms = {
    tAsphalt: { value: diff },
    tState: { value: state.tex },
    uFloor: { value: new THREE.Vector2(w / TILE, d / TILE) }, // floor UV (0..1) -> photo tiles
    uPhotoMix: { value: photoMix },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tAsphalt;\nuniform sampler2D tState;\nuniform vec2 uFloor;\nuniform float uPhotoMix;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Photo asphalt in two scales: its luminance around mid-grey modulates our paint (no colour cast).
        {
          vec3 ph = texture2D(tAsphalt, vMapUv * uFloor).rgb;
          float lum = dot(ph, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb *= mix(1.0, 0.55 + lum * 0.95, uPhotoMix);
          // State map over the whole court world (vMapUv follows the plane: v grows toward -z).
          vec3 st = texture2D(tState, vec2(vMapUv.x, 1.0 - vMapUv.y)).rgb;
          diffuseColor.rgb *= 1.0 - st.r * 0.2 - st.g * 0.3 - st.b * 0.05;
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        {
          vec3 st = texture2D(tState, vec2(vMapUv.x, 1.0 - vMapUv.y)).rgb;
          roughnessFactor = clamp(roughnessFactor + st.r * 0.05 - st.g * 0.2, 0.05, 1.0);
        }`,
      );
  };
  mat.customProgramCacheKey = () => 'floor-photo-state';
  mat.needsUpdate = true;
}

/**
 * Dress the cement floor with the KTX2 asphalt photo base and the live state map. Clay and grass return the
 * no-op detail (their photographic GLB grounds already carry full PBR maps).
 */
export async function dressFloorDetail(court: THREE.Group, base: string, renderer: THREE.WebGLRenderer, surface: SurfaceName): Promise<FloorDetail> {
  if (surface !== 'hard' && surface !== 'indoor') return noop;
  const floor = court.getObjectByName('court-floor') as THREE.Mesh | undefined;
  const mat = floor?.material as THREE.MeshStandardMaterial | undefined;
  if (!floor || !mat) return noop;
  const { w, d } = courtWorld(surface);
  const state = new StateMap(w, d);
  const out: FloorDetail = {
    state,
    photo: false,
    stamp(kind, x, z) {
      state.stamp(kind, x, z, RADIUS[kind], STRENGTH[kind]);
    },
    stampLine(kind, x0, z0, x1, z1) {
      state.stampLine(kind, x0, z0, x1, z1, RADIUS[kind], STRENGTH[kind]);
    },
    update(dt) {
      state.update(dt);
    },
  };
  const loader = new KTX2Loader();
  try {
    loader.setTranscoderPath(`${base}basis/`).detectSupport(renderer);
    const path = `${base}textures/ground/`;
    const [diff, nor, rough] = (await Promise.all([
      loader.loadAsync(`${path}asphalt-diff.ktx2`),
      loader.loadAsync(`${path}asphalt-nor.ktx2`),
      loader.loadAsync(`${path}asphalt-rough.ktx2`),
    ])) as [THREE.Texture, THREE.Texture, THREE.Texture];
    diff.colorSpace = THREE.SRGBColorSpace;
    nor.colorSpace = THREE.NoColorSpace;
    rough.colorSpace = THREE.NoColorSpace;
    for (const t of [diff, nor, rough]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(w / TILE, d / TILE);
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    mat.normalMap = nor;
    mat.normalScale.set(surface === 'indoor' ? 0.08 : 0.2, surface === 'indoor' ? 0.08 : 0.2);
    mat.roughnessMap = rough;
    mat.roughness = surface === 'indoor' ? 0.82 : 1;
    hook(mat, diff, state, w, d, surface === 'indoor' ? 0.5 : 0.62);
    out.photo = true;
  } catch {
    // No KTX2 support or texture missing: the painted court canvas stays alone (no shader hook, detail no-op).
    loader.dispose();
    return noop;
  }
  loader.dispose();
  return out;
}
