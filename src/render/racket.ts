// Imported racket models (see assets/CREDITS.md). Every file is normalised offline:
// butt at y = 0, length 0.685 m, width along X, string bed facing +/-Z.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type RacketModel = { id: string; name: string; file: string };
export const RACKETS: RacketModel[] = [
  { id: 'grab3d', name: 'Grab3D – Tennis Racket', file: 'racket-grab3d.glb' },
  { id: 'mint', name: 'Mint – Tennis Racket', file: 'racket-mint.glb' },
  { id: 'mint-cartoon', name: 'Mint – Cartoon Tennis Racket', file: 'racket-mint-cartoon.glb' },
  { id: 'vinish', name: 'vinish.dev – Tennis Racket', file: 'racket-vinish.glb' },
  { id: '3dassets', name: '3dassets – Tennis Racket', file: 'racket-3dassets.glb' },
  { id: 'polypizza', name: 'Poly Pizza – Tennis racket', file: 'racket-polypizza.glb' },
  { id: 'sf-olifta', name: 'Sketchfab – Tennis Racket (olifta.animator)', file: 'racket-sf-olifta.glb' },
  { id: 'sf-yanez', name: 'Sketchfab – Tennis Racket (Yanez Designs)', file: 'racket-sf-yanez.glb' },
  { id: 'sf-zoinks', name: 'Sketchfab – Tennis Racket (Zoinks360)', file: 'racket-sf-zoinks.glb' },
  { id: 'sf-rhcreations', name: 'Sketchfab – Tennis Racket (rhcreations)', file: 'racket-sf-rhcreations.glb' },
  { id: 'sf-jakob', name: 'Sketchfab – Tennis Racquet (Jakob Henerey)', file: 'racket-sf-jakob.glb' },
  { id: 'sf-turtlemode', name: 'Sketchfab – Tennis racket (turtlemode)', file: 'racket-sf-turtlemode.glb' },
  { id: 'sf-bull', name: 'Sketchfab – Racket (Bull)', file: 'racket-sf-bull.glb' },
  { id: 'procedurale', name: 'Rachetta procedurale', file: '' },
];

const GRIP = 0.08; // the palm grips 8 cm above the butt, so the head centre lands near the pose's sweet spot (0.42 m)

/** Loads a normalised racket and moves it into the pose convention: origin in the palm, +Y along the shaft. */
export async function loadRacket(url: string): Promise<THREE.Group> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const inner = gltf.scene;
  inner.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.frustumCulled = false;
    }
  });
  inner.position.y = -GRIP;
  const group = new THREE.Group();
  group.add(inner);
  return group;
}
