// Renderer, scene, camera, lights and resize handling for the PC view.
import * as THREE from 'three';
import { RENDER } from '../config.ts';

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  dispose(): void;
};

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, RENDER.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false); // CSS keeps the canvas full screen
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb8d8);
  scene.fog = new THREE.Fog(0x8fb8d8, 62, 135);

  const camera = new THREE.PerspectiveCamera(RENDER.cameraFov, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(RENDER.cameraPos.x, RENDER.cameraPos.y, RENDER.cameraPos.z);
  camera.lookAt(RENDER.cameraLook.x, RENDER.cameraLook.y, RENDER.cameraLook.z);

  // Key light (sun) + sky fill. Three.js lights are physically based since r155.
  scene.add(new THREE.HemisphereLight(0xdff0ff, 0x4a5a44, 1.0));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(6, 20, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  const shadowCam = key.shadow.camera;
  shadowCam.near = 1;
  shadowCam.far = 60;
  shadowCam.left = -20;
  shadowCam.right = 20;
  shadowCam.top = 16;
  shadowCam.bottom = -16;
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
    dispose() {
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
