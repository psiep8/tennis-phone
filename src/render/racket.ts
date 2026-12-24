// Imported racket models (see assets/CREDITS.md). Every file is normalised offline:
// butt at y = 0, length 0.685 m, width along X, string bed facing +/-Z.
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';

export type RacketModel = { id: string; name: string; file: string };
// Default real racket of the player (and of the creator preview).
export const PLAYER_RACKET_ID = 'sf-yanez';
// Materials that make up the painted frame of each real racket GLB: the creator's colour tints these.
export const RACKET_TINT: Record<string, readonly string[]> = {
  'racket-sf-yanez.glb': ['02_-_Default'],
  'racket-vinish.glb': ['Frame_Lime'],
  'racket-sf-turtlemode.glb': ['MainPlasticMat'],
  'racket-sf-olifta.glb': ['material'],
};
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

/** File name part of a racket URL (".../racket-sf-yanez.glb" -> "racket-sf-yanez.glb"). */
export function racketFileName(url: string): string {
  return url.slice(url.lastIndexOf('/') + 1);
}

/** Real racket GLB file name of the player (used by the creator preview too). */
export function playerRacketFile(): string {
  return RACKETS.find((r) => r.id === PLAYER_RACKET_ID)?.file ?? '';
}

/**
 * Loads a normalised racket and moves it into the pose convention: origin in the palm, +Y along the shaft.
 * With a colour, the painted frame materials (RACKET_TINT) are cloned and tinted to that colour.
 */
export async function loadRacket(url: string, color?: number): Promise<THREE.Group> {
  const gltf = await gltfLoader().loadAsync(url);
  const inner = gltf.scene;
  const tint = color === undefined ? [] : (RACKET_TINT[racketFileName(url)] ?? []);
  inner.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.frustumCulled = false;
    if (tint.length === 0 || color === undefined) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const out = mats.map((mat) => {
      if (!tint.includes(mat.name)) return mat;
      const c = (mat as THREE.MeshStandardMaterial).clone();
      c.color.setHex(color);
      return c;
    });
    m.material = Array.isArray(m.material) ? out : out[0]!;
  });
  inner.position.y = -GRIP;
  const group = new THREE.Group();
  group.add(inner);
  return group;
}
