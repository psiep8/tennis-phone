// Renderer, scene, camera, lights and resize handling for the PC view.
import * as THREE from 'three';
import { QUALITY, RENDER } from '../config.ts';
import { pixelRatioFor, type QualityTier } from './quality.ts';

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  key: THREE.DirectionalLight; // the one shadow-casting light
  hemi: THREE.HemisphereLight;
  setQuality(tier: QualityTier): void; // resolution cap + shadow map size of the tier
  dispose(): void;
};

export function createStage(canvas: HTMLCanvasElement, initialTier: QualityTier = 'media'): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  let tier: QualityTier = initialTier;
  const applyResolution = (): void => {
    renderer.setPixelRatio(pixelRatioFor(tier, window.devicePixelRatio || 1, window.innerHeight));
    renderer.setSize(window.innerWidth, window.innerHeight, false); // CSS keeps the canvas full screen
  };
  applyResolution();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // three r188 removed PCFSoftShadowMap

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb8d8);
  scene.fog = new THREE.Fog(0x8fb8d8, 62, 135);

  const camera = new THREE.PerspectiveCamera(RENDER.cameraFov, window.innerWidth / window.innerHeight, 0.1, 900); // far: the backdrop sky dome sits at 520 m
  camera.position.set(RENDER.cameraPos.x, RENDER.cameraPos.y, RENDER.cameraPos.z);
  camera.lookAt(RENDER.cameraLook.x, RENDER.cameraLook.y, RENDER.cameraLook.z);

  // Key light (sun) + sky fill. Three.js lights are physically based since r155.
  // Colours, intensity and direction are set per venue by applyVenue().
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x4a5a44, 1.0);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(6, 20, 9);
  key.castShadow = QUALITY[tier].shadowMap > 0;
  const initShadow = QUALITY[tier].shadowMap || 1024;
  key.shadow.mapSize.set(initShadow, initShadow);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  const shadowCam = key.shadow.camera;
  shadowCam.near = 1;
  shadowCam.far = 80;
  shadowCam.left = -24;
  shadowCam.right = 24;
  shadowCam.top = 22;
  shadowCam.bottom = -22;
  shadowCam.updateProjectionMatrix();
  scene.add(key);
  scene.add(key.target);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyResolution();
  };
  window.addEventListener('resize', onResize);

  const setQuality = (t: QualityTier): void => {
    tier = t;
    applyResolution();
    const size = QUALITY[t].shadowMap;
    const want = size > 0;
    if (key.castShadow !== want || (want && key.shadow.mapSize.x !== size)) {
      key.castShadow = want;
      if (want) key.shadow.mapSize.set(size, size);
      key.shadow.map?.dispose(); // free the old map (also when shadows are switched off)
      key.shadow.map = null;
      // Shadows on/off change the shader defines: refresh every material once.
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) for (const x of m) x.needsUpdate = true;
        else if (m) m.needsUpdate = true;
      });
    }
  };
  if (initialTier !== 'media') setQuality(initialTier);

  return {
    renderer,
    scene,
    camera,
    key,
    hemi,
    setQuality,
    dispose() {
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
