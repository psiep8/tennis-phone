import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { SKIES } from '../src/render/sky.ts';
import { boxUV, pbrFile, pbrMaterial, PBR_KINDS, PBR_MAPS, PBR_TILES, type PbrLibrary } from '../src/render/pbr.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;

test('MD 3.5 skies: one HDRI per venue in public/sky, 1K-2K Radiance files within the weight budget', () => {
  let total = 0;
  for (const s of SURFACES) {
    const sky = SKIES[s];
    assert.ok(sky.file.endsWith('.hdr'), `${s}: Radiance HDRI`);
    const path = `public/sky/${sky.file}`;
    assert.ok(existsSync(path), `${path} exists`);
    const b = statSync(path).size;
    assert.ok(b > 800 * 1024 && b <= 5 * 1024 * 1024, `${path}: ${Math.round(b / 1024)} KB (1K-2K HDRI)`);
    total += b;
    assert.ok(sky.background >= 0.25 && sky.background <= 1.4, `${s}: background intensity (HDR sky photos need a low display gain)`);
    assert.ok(sky.environment >= 0.1 && sky.environment <= 1.0, `${s}: environment intensity`);
    assert.ok(sky.exposure >= 0.6 && sky.exposure <= 1.6, `${s}: exposure`);
    assert.ok(sky.fogNear >= 30 && sky.fogFar <= 280 && sky.fogNear < sky.fogFar, `${s}: fog range`);
    assert.ok(Number.isInteger(sky.fog) && sky.fog >= 0 && sky.fog <= 0xffffff, `${s}: fog colour`);
    assert.ok(Number.isFinite(sky.rotation), `${s}: rotation`);
  }
  assert.equal(new Set(SURFACES.map((s) => SKIES[s].file)).size, 4, 'four different skies');
  assert.ok(total <= 12 * 1024 * 1024, `skies weigh ${(total / 1048576).toFixed(2)} MB (budget 12 MB)`);
});

test('MD 3.5 materials: concrete, brick and metal maps exist as 1K WebP and stay light', () => {
  let total = 0;
  for (const kind of PBR_KINDS) {
    const tile = PBR_TILES[kind];
    assert.ok(tile >= 0.9 && tile <= 3, `${kind}: tile size in metres`);
    for (const map of PBR_MAPS) {
      const path = `public/textures/${pbrFile(kind, map)}`;
      assert.ok(existsSync(path), `${path} exists`);
      const file = readFileSync(path);
      total += file.length;
      assert.ok(file.length > 5000 && file.length <= 400 * 1024, `${path}: ${Math.round(file.length / 1024)} KB`);
      const head = file.subarray(0, 12).toString('latin1');
      assert.ok(head.startsWith('RIFF') && head.includes('WEBP'), `${path}: WebP file`);
    }
  }
  assert.ok(total <= 1.6 * 1024 * 1024, `textures weigh ${(total / 1024).toFixed(0)} KB (budget 1.6 MB)`);
});

test('box projection UVs: continuous on a quad, metres over tile, flat surfaces use x/z and walls use y', () => {
  // A horizontal tread: 3 x 1.2 m at y = 2 m, two triangles.
  const tread = [0, 2, 0, 3, 2, 0, 3, 2, 1.2, 0, 2, 0, 3, 2, 1.2, 0, 2, 1.2];
  const uv = boxUV(tread, 1.5);
  assert.equal(uv.length, 12);
  const near = (got: ArrayLike<number>, want: number[], label: string): void => {
    assert.equal(got.length, want.length, label);
    for (let i = 0; i < want.length; i++) assert.ok(Math.abs(got[i]! - want[i]!) < 1e-6, `${label}: value ${i} = ${got[i]} (want ${want[i]})`);
  };
  near(uv.slice(0, 6), [0, 0, 2, 0, 2, 0.8], 'first triangle in tiles');
  near(uv.slice(6, 12), [0, 0, 2, 0.8, 0, 0.8], 'second triangle shares the corner UVs');
  // A wall along z at x = 4 m: u follows z, v follows height.
  const wall = [4, 0, 1, 4, 3, 1, 4, 0, 3];
  const w = boxUV(wall, 2);
  near(w, [0.5, 0, 0.5, 1.5, 1.5, 0], 'wall projection');
  for (const v of w) assert.ok(Number.isFinite(v));
});

test('pbrMaterial: flat venue colour without textures, tinted photo maps with normal and roughness when present', () => {
  const flat = pbrMaterial({}, 'concrete', { color: 0xb6c0ca, roughness: 0.9, side: THREE.DoubleSide });
  assert.equal(flat.map, null);
  assert.equal(flat.color.getHex(), 0xb6c0ca);
  assert.equal(flat.roughness, 0.9);
  assert.equal(flat.side, THREE.DoubleSide);
  const fake = (): THREE.DataTexture => new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  const lib: PbrLibrary = { brick: { map: fake(), normalMap: fake(), roughnessMap: fake() } };
  const mat = pbrMaterial(lib, 'brick', { color: 0x808080, roughness: 0.88, gain: 1.5, normal: 0.8 });
  assert.ok(mat.map && mat.normalMap && mat.roughnessMap, 'all three maps attached');
  assert.ok(mat.color.r > 0.3 && mat.color.r < 0.345, 'tint multiplied by gain (0.216 * 1.5)');
  assert.equal(mat.normalScale.x, 0.8);
  assert.equal(pbrMaterial(lib, 'concrete', { color: 0xffffff, roughness: 1 }).map, null, 'missing kind falls back to flat');
});
