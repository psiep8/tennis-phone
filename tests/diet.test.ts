import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import * as THREE from 'three';
import { bakedGeometry } from '../src/render/gltf.ts';
import { createFans } from '../src/render/fans.ts';
import type { Slot } from '../src/render/bowl.ts';

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

test('assets diet S4: every GLB in public/models is used, meshopt-compressed and inside the weight budget', () => {
  const glbs = walk('public/models').filter((f) => f.endsWith('.glb'));
  assert.ok(glbs.length >= 40 && glbs.length <= 68, `GLB files: ${glbs.length} (108 before the diet; F10 adds 3 real player models; R1 adds athlete-m and athlete-o)`);
  const src =
    walk('src').filter((f) => f.endsWith('.ts') || f.endsWith('.html') || f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n') +
    readFileSync('index.html', 'utf8');
  const low = src.toLowerCase();
  const unused: string[] = [];
  const plain: string[] = [];
  const heavy: string[] = [];
  let bytes = 0;
  for (const f of glbs) {
    const size = statSync(f).size;
    bytes += size;
    const stem = basename(f, '.glb');
    if (!low.includes(stem.toLowerCase())) unused.push(stem);
    const b = readFileSync(f);
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { extensionsUsed?: string[] };
    if (!(json.extensionsUsed ?? []).includes('EXT_meshopt_compression')) plain.push(stem);
    if (size > 2.5 * 1024 * 1024) heavy.push(`${stem} ${Math.round(size / 1024)} KB`);
  }
  assert.deepEqual(unused, [], 'GLB files no code loads: delete them');
  assert.deepEqual(plain, [], 'GLB files without EXT_meshopt_compression');
  assert.deepEqual(heavy, [], 'single GLB over 2.5 MB');
  assert.ok(bytes < 16 * 1024 * 1024, `GLBs weigh ${(bytes / 1048576).toFixed(2)} MB (budget 16 MB, was 88 MB; raised 25/12 for the realistic athlete)`);
});

test('bakedGeometry: quantized interleaved attributes become float before a CPU matrix bake', () => {
  // gltfpack layout: Uint16 positions interleaved with a pad, the node scale dequantizes them.
  const src = new THREE.BufferGeometry();
  const ib = new THREE.InterleavedBuffer(new Uint16Array([0, 0, 0, 7, 1000, 2000, 3000, 7, 4000, 4100, 4200, 7]), 4);
  src.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  src.setIndex([0, 1, 2]);
  const m = new THREE.Matrix4().makeScale(0.01, 0.01, 0.01).setPosition(-5, 0, 1);
  const g = bakedGeometry(src, m);
  const p = g.attributes.position as THREE.BufferAttribute;
  assert.ok(p.array instanceof Float32Array && (p as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute !== true, 'plain float attribute');
  assert.deepEqual(Array.from(g.index!.array), [0, 1, 2], 'index kept as is');
  const want = [[-5, 0, 1], [5, 20, 31], [35, 41, 43]];
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(p.getX(i) - want[i]![0]!) < 1e-3, `vertex ${i} x`);
    assert.ok(Math.abs(p.getY(i) - want[i]![1]!) < 1e-3, `vertex ${i} y`);
    assert.ok(Math.abs(p.getZ(i) - want[i]![2]!) < 1e-3, `vertex ${i} z`);
  }
  // The source geometry stays quantized (instances share it untouched).
  assert.ok((src.attributes.position as THREE.InterleavedBufferAttribute).array instanceof Uint16Array);

  // Normalized Int8 normals go back to -1..1 instead of wrapping.
  const g2src = new THREE.BufferGeometry();
  g2src.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  g2src.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
  const g2 = bakedGeometry(g2src);
  const n = g2.attributes.normal as THREE.BufferAttribute;
  assert.ok(n.array instanceof Float32Array);
  assert.ok(Math.abs(n.getZ(0) - 1) < 1e-6, 'normalized normal to 0..1');
});

test('light fans (diet S4): five instanced meshes, at most 240 triangles per fan (was 543)', () => {
  const slots: Slot[] = [0, 1, 2, 3].map((i) => ({ x: i - 1.5, y: 1, z: -10.5, face: Math.PI, piece: 'lower s', row: 0 }));
  const fans = createFans(slots, () => 0.37);
  assert.ok(fans, 'fans built');
  let tris = 0;
  let meshes = 0;
  fans.group.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (!m.isInstancedMesh) return;
    meshes++;
    const g = m.geometry;
    assert.equal(g.index, null, 'non-indexed vertex-coloured parts');
    tris += (g.attributes.position.count / 3) * m.count;
    assert.equal(m.count, slots.length);
  });
  assert.equal(meshes, 5, 'torso, head, arms, seated legs, standing legs');
  const per = tris / slots.length;
  assert.ok(per >= 150 && per <= 240, `triangles per fan: ${per}`);
  assert.equal(createFans([], () => 0.5), null, 'no seats, no fans');
});
