import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CHARACTER_MODELS, CHARACTER_ROW_IDS, RACKET_COLORS, RACKET_NAMES, characterRows, cycleCharacter, decodeCharacter,
  defaultCharacter, encodeCharacter, modelOf, modelsFor, sanitizeCharacter, type Character,
} from '../src/character/character.ts';

// The 24 bones every player model must have (same names as player.glb and human.ts).
const GAME_BONES = [
  'Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
  'Spine02', 'Spine01', 'Spine', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'neck', 'Head', 'head_end', 'headfront',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
];

type GlbInfo = { bytes: number; bones: string[]; trunks: number; meshes: number; materials: number; animations: number; images: string[]; skins: number };

function readGlb(file: string): GlbInfo {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('utf8', 0, 4), 'glTF', `${file} is a GLB`);
  const n = b.readUInt32LE(12);
  const j = JSON.parse(b.slice(20, 20 + n).toString('utf8')) as {
    nodes: { name?: string }[];
    meshes?: { primitives: { indices?: number; attributes: Record<string, number> }[] }[];
    accessors: { count: number }[];
    materials?: unknown[];
    animations?: unknown[];
    images?: { mimeType?: string }[];
    skins?: { joints: number[] }[];
  };
  const tris = (j.meshes ?? []).reduce(
    (s, m) => s + m.primitives.reduce((t, p) => t + (p.indices !== undefined ? j.accessors[p.indices]!.count : j.accessors[p.attributes.POSITION!]!.count) / 3, 0),
    0,
  );
  const skin = j.skins?.[0];
  return {
    bytes: b.length,
    bones: (skin ? skin.joints.map((i) => j.nodes[i]!.name ?? '') : []),
    trunks: Math.round(tris),
    meshes: (j.meshes ?? []).length,
    materials: (j.materials ?? []).length,
    animations: (j.animations ?? []).length,
    images: (j.images ?? []).map((i) => i.mimeType ?? ''),
    skins: (j.skins ?? []).length,
  };
}

test('F10 character: real Grab3D models, sexes, rows, cycling, encode/decode and sanitize', () => {
  assert.ok(CHARACTER_MODELS.length >= 4, 'several real player models');
  assert.equal(modelsFor('uomo').length + modelsFor('donna').length, CHARACTER_MODELS.length);
  assert.ok(modelsFor('uomo').length >= 3 && modelsFor('donna').length >= 3, 'both sexes have at least 3 real models');
  // Each model is a real file under public/models, and labels/settings are filled in.
  for (const m of CHARACTER_MODELS) {
    assert.ok(fs.existsSync(`public/models/${m.file}`), `public/models/${m.file} exists`);
    assert.ok(m.label.length > 0 && m.id.length > 0);
    assert.ok(m.sex === 'uomo' || m.sex === 'donna');
  }
  assert.equal(new Set(CHARACTER_MODELS.map((m) => m.id)).size, CHARACTER_MODELS.length, 'unique ids');
  assert.equal(new Set(CHARACTER_MODELS.map((m) => m.file)).size, CHARACTER_MODELS.length, 'unique files');
  assert.equal(RACKET_COLORS.length, 6);
  assert.equal(RACKET_NAMES.length, 6);
  assert.ok(RACKET_COLORS.every((h) => /^#[0-9a-f]{6}$/i.test(h)));

  const d = defaultCharacter();
  assert.equal(CHARACTER_ROW_IDS.length, 3);
  const rows = characterRows(d);
  assert.deepEqual(rows.map((r) => r.id), ['sex', 'model', 'racket']);
  assert.deepEqual(rows.map((r) => r.label), ['Sesso', 'Personaggio', 'Colore racchetta']);
  assert.ok(rows.every((r) => r.value.length > 0));

  // Sex row: switches to the other sex and picks a model of that sex.
  const donna = cycleCharacter(d, 'sex', 1);
  assert.equal(modelOf(donna).sex, 'donna');
  assert.equal(modelOf(cycleCharacter(donna, 'sex', 1)).sex, 'uomo');
  // Model row: cycles only among models of the same sex and wraps around.
  const men = modelsFor('uomo');
  let h: Character = d;
  for (let i = 1; i <= men.length; i++) {
    h = cycleCharacter(h, 'model', 1);
    assert.equal(modelOf(h).sex, 'uomo');
    if (i === men.length) assert.equal(h.model, d.model, 'model cycle wraps within the sex');
  }
  const women = modelsFor('donna');
  let w: Character = donna;
  for (let i = 1; i <= women.length; i++) w = cycleCharacter(w, 'model', 1);
  assert.equal(w.model, donna.model, 'female model cycle wraps');
  // Racket row: six colours and wraps.
  let r: Character = d;
  for (let i = 1; i <= 6; i++) r = cycleCharacter(r, 'racket', 1);
  assert.equal(r.racket, d.racket);
  assert.deepEqual(cycleCharacter({ ...d, racket: 0 }, 'racket', -1), { ...d, racket: 5 });

  // Encode → decode round-trip; bad text is rejected; bad fields are sanitized.
  const c: Character = { model: CHARACTER_MODELS.length - 1, racket: 4 };
  assert.deepEqual(decodeCharacter(encodeCharacter(c)), c);
  assert.deepEqual(decodeCharacter('0|0'), defaultCharacter());
  assert.equal(decodeCharacter('nonsense'), null);
  assert.equal(decodeCharacter('1'), null);
  assert.equal(decodeCharacter('1|2|3'), null);
  assert.equal(decodeCharacter('x|2'), null);
  assert.deepEqual(sanitizeCharacter({ model: 99, racket: -1 }), d);
  assert.deepEqual(sanitizeCharacter({ model: 1.5, racket: 2 }), { model: d.model, racket: 2 });
  assert.deepEqual(sanitizeCharacter('old mannequin save d|4|1|4|2|g|1|1|c|4|1'), d);
  // Total combinations: real models × racket colours.
  assert.equal(CHARACTER_MODELS.length, 6);
  assert.equal(CHARACTER_MODELS.length * RACKET_COLORS.length, 36);
});

test('F10 models: every real GLB in the list fits the game skeleton, budget and pipeline', () => {
  const ref = readGlb('public/models/player.glb');
  assert.deepEqual([...ref.bones].sort(), [...GAME_BONES].sort(), 'reference player.glb has the 24 game bones');
  for (const m of CHARACTER_MODELS) {
    const g = readGlb(`public/models/${m.file}`);
    assert.equal(g.skins, 1, `${m.file}: one skeleton`);
    assert.deepEqual([...g.bones].sort(), [...GAME_BONES].sort(), `${m.file}: same 24 bone names as the game`);
    assert.equal(g.meshes, 1, `${m.file}: one body mesh`);
    assert.equal(g.materials, 1, `${m.file}: one material`);
    assert.equal(g.animations, 0, `${m.file}: animations stripped (driven by code)`);
    assert.ok(g.trunks >= 8000 && g.trunks <= 60000, `${m.file}: ${g.trunks} triangles (budget 8k–60k)`);
    assert.ok(g.bytes <= 6 * 1024 * 1024, `${m.file}: ${(g.bytes / 1024).toFixed(0)} KB under 6 MB`);
    assert.ok(g.images.length >= 1 && g.images.every((t) => t === 'image/webp'), `${m.file}: WebP textures`);
  }
});
