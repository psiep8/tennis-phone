// Tappa 2 — photographic base and live state map on the cement floors (hard, indoor).
// Photo base: Poly Haven "Asphalt Floor" (CC0, see assets/CREDITS.md), 1K KTX2 (ETC1S colour and roughness,
// UASTC normal: normal maps must not use ETC1S). It tiles every 3 m under the painted court canvas, which keeps
// the acrylic colours, lines and painted scuffs while the photo adds the real aggregate micro-detail, so no
// tiled procedural noise can read as a pattern. The state map (stateMap.ts) adds live footfalls, slides and
// ball bounces. Clay and grass get the no-op: their photographed GLB grounds already carry full PBR maps.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { courtWorld } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { StateMap } from './stateMap.ts';

const TILE = 3.0; // metres of court covered by one tile of the asphalt photo
// How each kind of mark shows on the floor. radius (m) and strength (0..1) go into the state map; paint (albedo
// darkening) and rough (roughness shift) are the weights of the floor shader. Tuned so one short rally reads in the
// Lontana view: a footfall darkens the paint a little, a slide leaves a clear rubber streak, a bounce a soft dot.
const LOOK = {
  foot: { radius: 0.3, strength: 0.55, paint: 0.3, rough: 0.08 },
  scuff: { radius: 0.18, strength: 1.0, paint: 0.45, rough: -0.06 },
  bounce: { radius: 0.21, strength: 1.0, paint: 0.42, rough: 0 },
} as const;
// The glossy indoor floor reflects much of the hall lights, so the same paint change reads weaker there: every
// shader weight is doubled indoors (cement 1). PAINT_FLOOR keeps overlapping saturated marks from going pure black.
const STATE_GAIN = { hard: 1, indoor: 2 } as const;
const PAINT_FLOOR = 0.08;

export type FloorDetail = {
  /** Soft mark from a real event: a footfall ('foot') or a ball bounce ('bounce'). */
  stamp(kind: 'foot' | 'bounce', x: number, z: number): void;
  /** Rubber scuff streak along a slide from (x0, z0) to (x1, z1). */
  scuff(x0: number, z0: number, x1: number, z1: number): void;
  update(dt: number): void;
};

const noop: FloorDetail = { stamp() {}, scuff() {}, update() {} };

/** GLSL shared by hard and indoor floors: photo multiply on the albedo, state map on albedo and roughness. */
function hook(mat: THREE.MeshStandardMaterial, diff: THREE.Texture, state: StateMap, w: number, d: number, photoMix: number, gain: number): void {
  const uniforms = {
    tAsphalt: { value: diff },
    tState: { value: state.tex },
    uFloor: { value: new THREE.Vector2(w / TILE, d / TILE) }, // floor UV (0..1) -> photo tiles
    uPhotoMix: { value: photoMix },
  };
  // The shader gets the weights already scaled by the stage gain (GLSL needs float literals).
  const lit = (n: number) => n.toFixed(3);
  const scaled = (n: number) => lit(n * gain);
  const rgb = (c: { foot: number; scuff: number; bounce: number }) => `vec3(${scaled(c.foot)}, ${scaled(c.scuff)}, ${scaled(c.bounce)})`;
  const paint = rgb({ foot: LOOK.foot.paint, scuff: LOOK.scuff.paint, bounce: LOOK.bounce.paint });
  const rough = `vec2(${scaled(LOOK.foot.rough)}, ${scaled(LOOK.scuff.rough)})`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tAsphalt;\nuniform sampler2D tState;\nuniform vec2 uFloor;\nuniform float uPhotoMix;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Photo asphalt luminance around mid-grey modulates our paint (no colour cast).
        {
          vec3 ph = texture2D(tAsphalt, vMapUv * uFloor).rgb;
          float lum = dot(ph, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb *= mix(1.0, 0.55 + lum * 0.95, uPhotoMix);
          // State map over the whole court world (vMapUv follows the plane: v grows toward -z).
          vec3 st = texture2D(tState, vec2(vMapUv.x, 1.0 - vMapUv.y)).rgb;
          diffuseColor.rgb *= max(${lit(PAINT_FLOOR)}, 1.0 - dot(st, ${paint}));
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        {
          vec3 st = texture2D(tState, vec2(vMapUv.x, 1.0 - vMapUv.y)).rgb;
          roughnessFactor = clamp(roughnessFactor + dot(st.rg, ${rough}), 0.05, 1.0);
        }`,
      );
  };
  mat.customProgramCacheKey = () => `floor-photo-state-${gain}`; // one program for each gain
  mat.needsUpdate = true;
}

/** Dress the cement floor with the KTX2 asphalt photo base and the live state map (no-op on clay and grass). */
export async function dressFloorDetail(court: THREE.Group, base: string, renderer: THREE.WebGLRenderer, surface: SurfaceName): Promise<FloorDetail> {
  if (surface !== 'hard' && surface !== 'indoor') return noop;
  const floor = court.getObjectByName('court-floor') as THREE.Mesh | undefined;
  const mat = floor?.material as THREE.MeshStandardMaterial | undefined;
  if (!floor || !mat) return noop;
  const { w, d } = courtWorld(surface);
  const state = new StateMap(w, d);
  const loader = new KTX2Loader();
  try {
    loader.setTranscoderPath(`${base}basis/`).detectSupport(renderer);
    const path = `${base}textures/ground/`;
    const [diff, nor, rough] = (await Promise.all([
      loader.loadAsync(`${path}asphalt-diff.ktx2`),
      loader.loadAsync(`${path}asphalt-nor.ktx2`),
      loader.loadAsync(`${path}asphalt-rough.ktx2`),
    ])) as [THREE.Texture, THREE.Texture, THREE.Texture];
    diff.colorSpace = THREE.SRGBColorSpace; // normal and roughness maps stay linear (the default)
    for (const t of [diff, nor, rough]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(w / TILE, d / TILE);
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    mat.normalMap = nor;
    const n = surface === 'indoor' ? 0.08 : 0.2;
    mat.normalScale.set(n, n);
    mat.roughnessMap = rough;
    mat.roughness = surface === 'indoor' ? 0.82 : 1;
    hook(mat, diff, state, w, d, surface === 'indoor' ? 0.5 : 0.62, STATE_GAIN[surface]);
  } catch {
    // No KTX2 support or texture missing: the painted court canvas stays alone (no shader hook, no state map).
    loader.dispose();
    return noop;
  }
  loader.dispose();
  return {
    stamp(kind, x, z) {
      state.stamp(kind, x, z, LOOK[kind].radius, LOOK[kind].strength);
    },
    scuff(x0, z0, x1, z1) {
      state.stampLine('scuff', x0, z0, x1, z1, LOOK.scuff.radius, LOOK.scuff.strength);
    },
    update(dt) {
      state.update(dt);
    },
  };
}
