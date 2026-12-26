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
  // every spot line is `{ kind: 'a'|'b', x: .., z: .., h: .., yaw: .. }` or the same with `, shadow: true`.
  const src = readFileSync('src/render/pines.ts', 'utf8');
  const spots = [...src.matchAll(/\{ kind: '(a|b)', x: (-?[\d.]+), z: (-?[\d.]+), h: ([\d.]+), yaw: ([-\d.]+)(?:, shadow: true)? \}/g)].map((m) => ({
    kind: m[1]!,
    x: Number(m[2]),
    z: Number(m[3]),
    h: Number(m[4]),
    shadow: m[0].includes('shadow: true'),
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

test('Circolo dei Pini pines: only the near pines cast shadows, far pines are scenery', () => {
  const src = readFileSync('src/render/pines.ts', 'utf8');
  const spots = [...src.matchAll(/\{ kind: '(a|b)', x: (-?[\d.]+), z: (-?[\d.]+), h: ([\d.]+), yaw: ([-\d.]+)(?:, shadow: true)? \}/g)].map((m) => ({
    kind: m[1]!,
    x: Number(m[2]),
    z: Number(m[3]),
    shadow: m[0].includes('shadow: true'),
  }));
  const wall = INNERS.club;
  const casting = spots.filter((s) => s.shadow);
  assert.ok(casting.length >= 4 && casting.length <= 8, `${casting.length} shadow-casting pines (only the near ones)`);
  assert.ok(casting.length < spots.length - casting.length, 'most pines do not cast a shadow');
  // The two hero pines on the far corners cast their crown shadows on the clay.
  for (const s of spots.filter((s) => s.x > wall.x + 2 && s.x < wall.x + 6 && Math.abs(s.z) > 6)) {
    assert.ok(s.shadow, `hero pine at ${s.x}, ${s.z} casts a shadow`);
  }
  // At least four casters on the left long side (+z), the side the afternoon sun shines from.
  assert.ok(spots.filter((s) => s.shadow && s.z > wall.z + 2).length >= 4, 'near belt on the +z side casts shadows');
  // Right-side belt, far house pines and near-camera corner pines stay without shadow.
  assert.ok(spots.filter((s) => s.z < -wall.z - 2).every((s) => !s.shadow), 'right-side belt does not cast');
  assert.ok(spots.filter((s) => s.x > wall.x + 8).every((s) => !s.shadow), 'pines behind the house do not cast');
  assert.ok(spots.filter((s) => s.x < -20).every((s) => !s.shadow), 'pines beside the near camera do not cast');
  // Casters and far pines are separate InstancedMeshes, so the shadow pass skips the far ones.
  assert.ok(src.includes("${cast ? 'cast' : 'far'}"), 'separate instanced meshes for casters and far pines');
  assert.ok(/im\.castShadow = cast;/.test(src), 'castShadow follows the spot group');
});
