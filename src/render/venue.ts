// Venue look per surface: lights and the fallback sky/fog (a parametric builder: surface -> palette + lights).
// Outdoor cement: dusk with floodlights. Clay: warm sunset. Grass: bright day. Indoor cement: dark arena,
// stands in the shadow and the court lit by one overhead light (the hall itself is built in palace.ts).
// The HDRI sky photo (sky.ts) replaces the fallback colour and lights the surfaces when it loads.
import * as THREE from 'three';
import type { Stage } from './scene.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { SKIES } from './sky.ts';

export function applyVenue(stage: Stage, _court: THREE.Group, surface: SurfaceName): void {
  const { scene, key, hemi, renderer } = stage;
  // Neutral tone mapping (Khronos PBR neutral): HDR skies and bright highlights roll off without
  // shifting the venue palette colours.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = SKIES[surface].exposure;
  const set = (bg: number, fogNear: number, fogFar: number, hemiSky: number, hemiGround: number, hemiInt: number, keyCol: number, keyInt: number, keyPos: [number, number, number]) => {
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(bg, fogNear, fogFar);
    hemi.color.setHex(hemiSky);
    hemi.groundColor.setHex(hemiGround);
    hemi.intensity = hemiInt;
    key.color.setHex(keyCol);
    key.intensity = keyInt;
    key.position.set(keyPos[0], keyPos[1], keyPos[2]);
  };
  if (surface === 'clay') {
    // Red clay at sunset: low warm sun, long shadows.
    set(0xf0b07c, 60, 135, 0xffd9bd, 0x6b4a3a, 0.45, 0xffb377, 2.5, [17, 10, 9]);
  } else if (surface === 'grass') {
    // Club del giardino: clear morning, bright neutral sun and a light blue sky fill (lifts the shaded facades).
    set(0x86b6e0, 60, 135, 0xe8f4ff, 0x4a6a44, 0.55, 0xfff8e6, 2.15, [7, 21, 8]);
  } else if (surface === 'indoor') {
    // Palazzetto notturno: low blue ambient so the stands stay dark, one strong overhead light on the court.
    set(0x090d14, 45, 200, 0x5c6f96, 0x0e1218, 0.22, 0xfff3df, 2.6, [1.5, 26, 1.0]);
  } else {
    // Outdoor cement "Grande catino": evening, floodlights on: dusk sky, warm key light from the far towers.
    set(0x27395e, 80, 230, 0x9fb8e0, 0x2f3a40, 0.4, 0xffedd0, 2.3, [10, 26, 12]);
    // Weak cool fill from the near side so the stands behind the cameras are not black.
    const fill = new THREE.DirectionalLight(0xa8c0f0, 0.3);
    fill.position.set(-16, 22, -14);
    scene.add(fill);
  }
}
