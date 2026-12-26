import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { VENUES } from '../src/render/venues/index.ts';
import { INNERS } from '../src/render/bowlPlan.ts';

test('Circolo dei Pini pines: two CC0 trees made with EZ-Tree, meshopt-compressed, leaf cards alpha-tested', () => {
  for (const f of ['pine-tree-a', 'pine-tree-b']) {
    const path = `public/models/nature/${f}.glb`;
    assert.ok(existsSync(path), `${path} exists`);
    assert.ok(statSync(path).size < 2.5 * 1024 * 1024, `${f}: inside the 2.5 MB GLB budget`);
    const b = readFileSync(path);
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {
      extensionsUsed?: string[];
      meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[];
      accessors: { count: number }[];
      materials: { name: string; alphaMode?: string; doubleSided?: boolean }[];
    };
    assert.ok((j.extensionsUsed ?? []).includes('EXT_meshopt_compression'), `${f}: compressed geometry`);
    let tris = 0;
    for (const m of j.meshes) for (const p of m.primitives) tris += j.accessors[p.indices ?? p.attributes.POSITION]!.count / 3;
    assert.ok(tris >= 8000 && tris <= 30000, `${f}: ${Math.round(tris)} triangles (realistic tree, inside the budget)`);
    const leaves = j.materials.find((m) => m.name.toLowerCase().includes('leaves'));
    const bark = j.materials.find((m) => m.name.toLowerCase().includes('branches'));
    assert.ok(leaves && bark, `${f}: bark and leaf materials`);
    assert.equal(leaves!.alphaMode, 'MASK', `${f}: leaf cards cut out by alphaTest`);
    assert.ok(leaves!.doubleSided, `${f}: leaf cards visible from both sides`);
    // pines.ts must load both files so the asset diet test finds them used.
    const src = readFileSync('src/render/pines.ts', 'utf8');
    assert.ok(src.includes(`${f}.glb`), `${f}.glb loaded by pines.ts`);
  }
});

test('Circolo dei Pini pines: all stand outside the low wall, spread round the court, mixed kinds', () => {
  // Read the spot list through the module text (the module imports three, fine in node) by a light parse:
  // every spot line is `{ kind: 'a'|'b', x: .., z: .., h: .., yaw: .. }`.
  const src = readFileSync('src/render/pines.ts', 'utf8');
  const spots = [...src.matchAll(/\{ kind: '(a|b)', x: (-?[\d.]+), z: (-?[\d.]+), h: ([\d.]+), yaw: ([-\d.]+) \}/g)].map((m) => ({
    kind: m[1]!,
    x: Number(m[2]),
    z: Number(m[3]),
    h: Number(m[4]),
  }));
  assert.ok(spots.length >= 12 && spots.length <= 24, `${spots.length} pines round the club`);
  const wall = INNERS.club;
  assert.equal(VENUES.clay.plan, 'club');
  for (const s of spots) {
    assert.ok(Math.abs(s.x) > wall.x + 0.5 || Math.abs(s.z) > wall.z + 0.5, `pine at ${s.x}, ${s.z} stands outside the wall`);
    assert.ok(s.h >= 12 && s.h <= 18, `pine height ${s.h} m`);
    const side = Math.abs(s.x) > wall.x + 0.5 ? 1 : Math.abs(s.z) > wall.z + 0.5 ? 2 : 0;
    assert.ok(side > 0, 'outside the wall');
  }
  assert.ok(spots.some((s) => s.kind === 'a') && spots.some((s) => s.kind === 'b'), 'both tree presets are used');
  // Pines on the far end (+x) whose crowns can shade the far corners of the clay.
  const far = spots.filter((s) => s.x > wall.x + 2 && s.x < wall.x + 6 && Math.abs(s.z) > 6);
  assert.ok(far.length >= 2, 'two hero pines behind the far wall corners');
  // Pines along both long sides, so every camera view has trees on both sides.
  assert.ok(spots.filter((s) => s.z > wall.z + 2).length >= 4, 'left side belt');
  assert.ok(spots.filter((s) => s.z < -wall.z - 2).length >= 4, 'right side belt');
});
