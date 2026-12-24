// Final frame pass: plain renderer for low/medium quality, EffectComposer with a light bloom for high quality.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Stage } from './scene.ts';

export type Post = {
  setBloom(on: boolean): void;
  render(): void;
};

export function createPost(stage: Stage): Post {
  const { renderer, scene, camera } = stage;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Light bloom: only very bright pixels (ceiling strips, white lines, sun highlights) glow a little.
  // With the HDRI skies (sky.ts) the frame is linear HDR before OutputPass tone mapping, so the threshold is
  // just above 1 and the strength stays low: the sun in the sky photo must not wash out the stands.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.45, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let on = false;
  let lastW = 0;
  let lastH = 0;
  let lastRatio = 0;

  return {
    setBloom(b) {
      on = b;
      bloom.enabled = b;
    },
    render() {
      const ratio = renderer.getPixelRatio();
      if (on) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (w !== lastW || h !== lastH || ratio !== lastRatio) {
          lastW = w;
          lastH = h;
          lastRatio = ratio;
          composer.setPixelRatio(ratio);
          composer.setSize(w, h);
        }
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
  };
}
