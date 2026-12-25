// Minimal typings for the parts of N8AO 2.1.2 used by src/render/post.ts (the package ships no .d.ts).
declare module 'n8ao' {
  import type * as THREE from 'three';
  import { Pass } from 'three/addons/postprocessing/Pass.js';

  export type N8AOQualityMode =
    | 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'
    | 'Neural-Performance' | 'Neural-Low' | 'Neural-Medium' | 'Neural-High';

  export class N8AOPass extends Pass {
    constructor(scene: THREE.Scene, camera: THREE.Camera, width?: number, height?: number);
    readonly scene: THREE.Scene;
    readonly camera: THREE.Camera;
    readonly beautyRenderTarget: THREE.WebGLRenderTarget;
    /** When true (default) the pass turns transparencyAware on if it finds a transparent material. */
    autoDetectTransparency: boolean;
    lastTime: number;
    enableDebugMode(): void;
    disableDebugMode(): void;
    configuration: {
      aoSamples: number;
      aoRadius: number;
      denoiseSamples: number;
      denoiseRadius: number;
      distanceFalloff: number;
      intensity: number;
      denoiseIterations: number;
      renderMode: number;
      color: THREE.Color;
      gammaCorrection: boolean;
      screenSpaceRadius: boolean;
      halfRes: boolean;
      autoRenderBeauty: boolean;
      colorMultiply: boolean;
      transparencyAware: boolean;
      accumulate: boolean;
      neuralDenoise: boolean;
    };
    setQualityMode(mode: N8AOQualityMode): void;
    setSize(width: number, height: number): void;
  }
}
