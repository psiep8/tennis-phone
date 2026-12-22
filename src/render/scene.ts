// Renderer, scene, camera, lights and resize handling for the PC view.
import * as THREE from 'three';
import { RENDER } from '../config.ts';

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  key: THREE.DirectionalLight; // the one shadow-casting light
  hemi: THREE.HemisphereLight;
  dispose(): void;
};

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false); // CSS keeps the canvas full screen
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
  key.castShadow = true;
  key.shadow.mapSize.set(RENDER.shadowMap, RENDER.shadowMap);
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.pixelRatioCap));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  window.addEventListener('resize', onResize);

  return {
    renderer,
    scene,
    camera,
    key,
    hemi,
    dispose() {
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
