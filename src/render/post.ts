// Final frame pass (MD permanent rule, AAA finish): plain renderer for low/medium quality; on high quality an
// EffectComposer chain: scene (sub-pixel jittered) -> contact ambient occlusion -> temporal AA + light camera
// motion blur -> light bloom -> tone mapping (OutputPass). Only full-screen passes are added and the scene is
// drawn once, so the draw-call and triangle budgets of S4 hold.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Stage } from './scene.ts';
import { isCameraCut, jitterFor, type CamPose } from './aaa.ts';
import { AoPass, TaaPass, type AaaShared } from './postAaa.ts';

export type Post = {
  setBloom(on: boolean): void;
  setAaa(on: boolean): void;
  render(): void;
};

export function createPost(stage: Stage): Post {
  const { renderer, scene, camera } = stage;
  // Half-float targets with a depth texture: the scene depth is read by the AO and TAA passes (no second scene draw).
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const shared: AaaShared = { depth: null };
  const ao = new AoPass(shared);
  const taa = new TaaPass(shared);
  composer.addPass(ao);
  composer.addPass(taa);
  // Light bloom: only very bright pixels (ceiling strips, white lines, sun highlights) glow a little.
  // With the HDRI skies (sky.ts) the frame is linear HDR before OutputPass tone mapping, so the threshold is
  // just above 1 and the strength stays low: the sun in the sky photo must not wash out the stands.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let bloomOn = false;
  let aaaOn = false;
  let lastW = 0;
  let lastH = 0;
  let lastRatio = 0;
  let frame = 0;
  let prevPose: CamPose | null = null;
  const prevViewProj = new THREE.Matrix4();
  const baseProj = new THREE.Matrix4();
  const viewProj = new THREE.Matrix4();
  const invViewProj = new THREE.Matrix4();
  const forward = new THREE.Vector3();

  const apply = (): void => {
    ao.enabled = aaaOn;
    taa.enabled = aaaOn;
    bloom.enabled = bloomOn;
  };

  const fit = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = renderer.getPixelRatio();
    if (w === lastW && h === lastH && ratio === lastRatio) return;
    lastW = w;
    lastH = h;
    lastRatio = ratio;
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    prevPose = null; // resized: start a new history
  };

  return {
    setBloom(b) {
      bloomOn = b;
      apply();
    },
    setAaa(on) {
      aaaOn = on;
      prevPose = null;
      frame = 0;
      apply();
    },
    render() {
      if (!aaaOn && !bloomOn) {
        renderer.render(scene, camera);
        return;
      }
      fit();
      if (!aaaOn) {
        composer.render();
        return;
      }
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      forward.set(-e[8]!, -e[9]!, -e[10]!).normalize();
      const pose: CamPose = { x: e[12]!, y: e[13]!, z: e[14]!, fx: forward.x, fy: forward.y, fz: forward.z };
      const cut = isCameraCut(prevPose, pose);
      // Sub-pixel jitter of the projection for this frame (Halton 2, 3): the TAA pass accumulates it.
      baseProj.copy(camera.projectionMatrix);
      const [jx, jy] = jitterFor(frame);
      camera.projectionMatrix.elements[8]! += (2 * jx) / (lastW * lastRatio);
      camera.projectionMatrix.elements[9]! += (2 * jy) / (lastH * lastRatio);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      // Reprojection uses the un-jittered projection on both frames: a static camera then maps every pixel
      // exactly onto itself (puv = uv, no bilinear re-sampling, no accumulated blur) and a moving camera
      // gives the true screen velocity for the motion blur.
      viewProj.multiplyMatrices(baseProj, camera.matrixWorldInverse);
      invViewProj.copy(viewProj).invert();
      ao.setCamera(camera.projectionMatrixInverse, camera.projectionMatrix.elements[0]!, camera.projectionMatrix.elements[5]!);
      taa.setFrame(cut ? viewProj : prevViewProj, invViewProj, cut);
      prevViewProj.copy(viewProj);
      prevPose = pose;
      frame++;
      composer.render();
      camera.projectionMatrix.copy(baseProj);
      camera.projectionMatrixInverse.copy(baseProj).invert();
    },
  };
}
