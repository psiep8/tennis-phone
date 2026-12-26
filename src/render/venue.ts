// Venue look per surface: tone mapping, fog and the light rig, read from the sky description (sky.ts).
// - Colour flow: the scene is lit and drawn in linear HDR; the venue's tone mapping curve and exposure are
//   applied by OutputPass (post.ts) or, on the plain low tier, by the renderer itself.
// - Ambient light comes from the HDRI photo (scene.environment, set by dressSky): no flat hemisphere fill and
//   no extra fill lights. The hemisphere light stays in the scene at almost zero strength for the frames before
//   the HDRI is ready (or when the file cannot be loaded).
// - One key light per venue: the sun of the photo (grass, clay), the floodlights (Grande catino) or the single
//   overhead hall light (Palazzetto). Its direction, colour and intensity come from sky.ts.
import * as THREE from 'three';
import type { Stage } from './scene.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { dirFromAzEl, skyFor, toneMappingFor } from './sky.ts';

/** Hemisphere strength before/without the HDRI: just enough to avoid pitch-black surfaces if the file is missing. */
const FALLBACK_HEMI = 0.08;

export function applyVenue(stage: Stage, _court: THREE.Group, surface: SurfaceName): void {
  const { scene, key, hemi, renderer } = stage;
  const sky = skyFor(surface);
  renderer.toneMapping = toneMappingFor(sky.toneMapping);
  renderer.toneMappingExposure = sky.exposure;

  scene.background = new THREE.Color(sky.fog);
  scene.fog = new THREE.Fog(sky.fog, sky.fogNear, sky.fogFar);
  hemi.intensity = FALLBACK_HEMI;

  const dir = dirFromAzEl(sky.key.azimuth, sky.key.elevation);
  key.color.setHex(sky.key.color);
  key.intensity = sky.key.intensity;
  key.position.set(dir[0] * sky.key.distance, dir[1] * sky.key.distance, dir[2] * sky.key.distance);
  // Shadow frustum per venue (default 18 x 14 m round the court; the clay club widens it to reach the pines).
  const halfW = sky.shadow?.halfW ?? 18;
  const halfH = sky.shadow?.halfH ?? 14;
  const sc = key.shadow.camera;
  if (sc.right !== halfW || sc.top !== halfH) {
    sc.left = -halfW;
    sc.right = halfW;
    sc.top = halfH;
    sc.bottom = -halfH;
    sc.updateProjectionMatrix();
  }
}
