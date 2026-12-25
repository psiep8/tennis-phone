// Final frame pass: one clear render chain per quality tier (Tappa 0, QUALITY in config.ts).
//   bassa  plain renderer: no post passes, no AO, no temporal AA, no bloom.
//   media  N8AO (Low, half resolution) -> OutputPass.
//   alta   N8AO (Medium, half resolution) -> TAA + light camera motion blur -> light bloom -> OutputPass.
//   ultra  N8AO (High, full resolution) -> TAA + light camera motion blur -> light bloom -> OutputPass.
// N8AO (CC0) draws the scene itself and composites the ambient occlusion; the depth of that draw feeds our TAA
// pass (postAaa.ts), so the scene is still drawn only once. OutputPass applies the venue tone mapping and sRGB.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { N8AOPass } from 'n8ao';
import { QUALITY } from '../config.ts';
import type { Stage } from './scene.ts';
import type { QualityTier } from './quality.ts';
import { AO_N8, isCameraCut, jitterFor, type CamPose } from './aaa.ts';
import { TaaPass, type AaaShared } from './postAaa.ts';

export type Post = {
  /** Selects the chain of a tier (also at runtime when the quality changes). */
  setTier(tier: QualityTier): void;
  render(): void;
};

export function createPost(stage: Stage): Post {
  const { renderer, scene, camera } = stage;
  // Half-float targets: the scene is linear HDR until OutputPass.
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, target);

  const n8 = new N8AOPass(scene, camera, 1, 1);
  n8.configuration.gammaCorrection = false; // tone mapping and sRGB happen once, in OutputPass
  n8.configuration.autoRenderBeauty = true; // N8AO draws the scene and multiplies the occlusion onto it
  n8.configuration.colorMultiply = true;
  n8.configuration.color = new THREE.Color(0, 0, 0);
  n8.configuration.screenSpaceRadius = false;
  n8.configuration.aoRadius = AO_N8.radius;
  n8.configuration.distanceFalloff = AO_N8.distanceFalloff;
  n8.configuration.intensity = AO_N8.intensity;
  const shared: AaaShared = { depth: null };
  // The TAA pass reprojects with the depth of the beauty draw that N8AO just made: hand it over after each render.
  const n8Render = n8.render.bind(n8);
  n8.render = (...args: Parameters<typeof n8.render>): void => {
    n8Render(...args);
    shared.depth = n8.beautyRenderTarget?.depthTexture ?? null;
  };
  composer.addPass(n8);

  const taa = new TaaPass(shared);
  composer.addPass(taa);
  // Light bloom: only very bright pixels (ceiling strips, white lines, sun highlights) glow a little.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let aoOn = false;
  let taaOn = false;
  let bloomOn = false;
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
    setTier(tier) {
      const q = QUALITY[tier];
      aoOn = q.ao !== 'off';
      taaOn = q.taa && aoOn;
      bloomOn = q.bloom;
      if (aoOn) {
        n8.setQualityMode(q.ao === 'low' ? 'Low' : q.ao === 'medium' ? 'Medium' : 'High');
        n8.configuration.halfRes = q.ao !== 'high'; // half resolution on media/high, full on ultra
      }
      n8.enabled = aoOn;
      taa.enabled = taaOn;
      bloom.enabled = bloomOn;
      prevPose = null;
      frame = 0;
    },
    render() {
      // Low tier (or every chain switched off): plain renderer, no composer, no extra full-screen passes.
      if (!aoOn && !taaOn && !bloomOn) {
        renderer.render(scene, camera);
        return;
      }
      fit();
      if (!taaOn) {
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
      // Reprojection uses the un-jittered projection on both frames: a static camera maps every pixel onto
      // itself (no accumulated blur) and a moving camera gives the true screen velocity for the motion blur.
      viewProj.multiplyMatrices(baseProj, camera.matrixWorldInverse);
      invViewProj.copy(viewProj).invert();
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
