// Photographed PBR materials of the venue shells (MD 3.5): concrete, bricks and corrugated metal from
// ambientCG (Concrete034) and Poly Haven (Red Brick 03, Corrugated Iron), all CC0 (see assets/CREDITS.md).
// Merged meshes built in code have no UVs: `boxUV` projects every triangle on the plane of its main axis,
// so one tile size (metres) keeps the photo continuous over steps, walls and roofs. Without textures
// (offline) every material falls back to the flat venue colour.
import * as THREE from 'three';
import type { SurfaceName } from '../sim/ball.ts';

export type PbrKind = 'concrete' | 'brick' | 'metal';
export type PbrSet = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };
export type PbrLibrary = Partial<Record<PbrKind, PbrSet>>;

/** Metres covered by one photo tile: brick ~5 bricks across, corrugated iron ~20 ridges. */
export const PBR_TILES: Record<PbrKind, number> = { concrete: 2.4, brick: 1.1, metal: 1.6 };
export const PBR_MAPS = ['color', 'normal', 'rough'] as const;
export const PBR_KINDS: PbrKind[] = ['concrete', 'brick', 'metal'];
/** File of one map in public/textures/ (1K WebP). */
export const pbrFile = (kind: PbrKind, map: (typeof PBR_MAPS)[number]): string => `${kind}-${map}.webp`;

const cache = new Map<string, Promise<PbrLibrary>>();

/** Load (once per base path) the three texture sets. Missing files are simply left out of the library. */
export function loadPbr(base: string): Promise<PbrLibrary> {
  let p = cache.get(base);
  if (!p) {
    p = loadSets(base);
    cache.set(base, p);
  }
  return p;
}

async function loadSets(base: string): Promise<PbrLibrary> {
  const loader = new THREE.TextureLoader();
  const one = async (kind: PbrKind): Promise<[PbrKind, PbrSet | null]> => {
    try {
      const [color, normal, rough] = await Promise.all(PBR_MAPS.map((m) => loader.loadAsync(`${base}textures/${pbrFile(kind, m)}`)));
      color!.colorSpace = THREE.SRGBColorSpace; // colour photo is sRGB; normal and roughness stay linear
      for (const t of [color!, normal!, rough!]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
      }
      return [kind, { map: color!, normalMap: normal!, roughnessMap: rough! }];
    } catch {
      return [kind, null];
    }
  };
  const out: PbrLibrary = {};
  for (const [kind, set] of await Promise.all(PBR_KINDS.map(one))) if (set) out[kind] = set;
  return out;
}

export type PbrLook = {
  color: number | string | THREE.Color; // tint multiplied on the photo (or the flat colour without photos)
  roughness: number;
  metalness?: number;
  side?: THREE.Side;
  gain?: number; // brightens the tint: photos already carry their own albedo
  normal?: number; // strength of the normal map (default 1)
};

/** One material of a venue shell: textured and tinted when the set is available, flat colour otherwise. */
export function pbrMaterial(lib: PbrLibrary, kind: PbrKind, look: PbrLook): THREE.MeshStandardMaterial {
  const metalness = look.metalness ?? 0;
  const set = lib[kind];
  if (!set) return new THREE.MeshStandardMaterial({ color: look.color, roughness: look.roughness, metalness, side: look.side ?? THREE.FrontSide });
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(look.color).multiplyScalar(look.gain ?? 1),
    map: set.map,
    normalMap: set.normalMap,
    roughnessMap: set.roughnessMap,
    roughness: look.roughness,
    metalness,
    side: look.side ?? THREE.FrontSide,
  });
  if (look.normal !== undefined) mat.normalScale.set(look.normal, look.normal);
  return mat;
}

/**
 * UVs for a flat triangle list by box projection, in tiles: each triangle is projected on the plane of its
 * main axis (treads and roofs: x/z; walls: the horizontal axis and y). Pure numbers, so tests cover it.
 */
export function boxUV(pos: ArrayLike<number>, tile: number): Float32Array {
  const out = new Float32Array((pos.length / 3) * 2);
  for (let t = 0; t + 8 < pos.length; t += 9) {
    const e1x = pos[t + 3]! - pos[t]!;
    const e1y = pos[t + 4]! - pos[t + 1]!;
    const e1z = pos[t + 5]! - pos[t + 2]!;
    const e2x = pos[t + 6]! - pos[t]!;
    const e2y = pos[t + 7]! - pos[t + 1]!;
    const e2z = pos[t + 8]! - pos[t + 2]!;
    const nx = Math.abs(e1y * e2z - e1z * e2y);
    const ny = Math.abs(e1z * e2x - e1x * e2z);
    const nz = Math.abs(e1x * e2y - e1y * e2x);
    const horizontal = ny >= nx && ny >= nz; // floor, tread, roof slab
    const facingX = nx >= ny && nx >= nz; // wall running along z
    for (let v = 0; v < 3; v++) {
      const i = t + v * 3;
      const x = pos[i]!;
      const y = pos[i + 1]!;
      const z = pos[i + 2]!;
      const o = (i / 3) * 2;
      out[o] = (horizontal ? x : facingX ? z : x) / tile;
      out[o + 1] = (horizontal ? z : y) / tile;
    }
  }
  return out;
}

/** Dark apron colour beyond the court surround for the two cement venues (court.ts PALETTES.ground). */
const APRON: Partial<Record<SurfaceName, number>> = { hard: 0x33231f, indoor: 0x121826 };

/** Concrete apron round the court (the wide ground plane of court.ts) for the two cement venues. */
export function dressApron(court: THREE.Group, lib: PbrLibrary, surface: SurfaceName): void {
  const color = APRON[surface];
  const mesh = court.getObjectByName('court-ground') as THREE.Mesh | undefined;
  if (color === undefined || !mesh || !lib.concrete) return;
  const pos = mesh.geometry.attributes.position as THREE.BufferAttribute; // indexed plane: one UV per vertex
  const uv = new Float32Array(pos.count * 2);
  const tile = PBR_TILES.concrete;
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / tile;
    uv[i * 2 + 1] = pos.getY(i) / tile;
  }
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.material = pbrMaterial(lib, 'concrete', { color, roughness: 0.96, gain: 1.4 });
}
