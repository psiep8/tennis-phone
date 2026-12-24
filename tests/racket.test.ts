import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLAYER_RACKET_ID, RACKETS, RACKET_TINT, playerRacketFile, racketFileName } from '../src/render/racket.ts';

type Glb = { materials?: { name?: string }[]; meshes?: unknown[]; images?: unknown[] };

function readGlb(file: string): Glb {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('utf8', 0, 4), 'glTF', `${file} is a GLB`);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as Glb;
}

test('real rackets: player and preview use a real GLB whose painted frame can take the chosen colour', () => {
  assert.ok(RACKETS.length >= 13, `real racket models listed: ${RACKETS.length}`);
  for (const r of RACKETS) {
    if (r.file) assert.ok(fs.existsSync(`public/models/rackets/${r.file}`), `public/models/rackets/${r.file} exists`);
  }
  const file = playerRacketFile();
  assert.ok(file.length > 0, 'the player default racket has a real GLB file');
  assert.ok(RACKETS.some((r) => r.id === PLAYER_RACKET_ID), 'the player default racket is in the list');
  assert.equal(racketFileName('http://127.0.0.1:5173/models/rackets/racket-sf-yanez.glb'), 'racket-sf-yanez.glb');

  const def = readGlb(`public/models/rackets/${file}`);
  assert.ok((def.meshes ?? []).length >= 1, 'default player racket has a mesh');
  const names = (def.materials ?? []).map((m) => m.name ?? '');
  const tint = RACKET_TINT[file];
  assert.ok(tint && tint.length > 0, 'default player racket has a frame material to tint');
  for (const m of tint) assert.ok(names.includes(m), `${file}: frame material "${m}" exists (found: ${names.join(', ')})`);

  // Every tint entry names a real GLB and a material that really exists in it.
  for (const [f, mats] of Object.entries(RACKET_TINT)) {
    const path = `public/models/rackets/${f}`;
    assert.ok(fs.existsSync(path), `${path} exists`);
    const glbNames = (readGlb(path).materials ?? []).map((m) => m.name ?? '');
    for (const m of mats) assert.ok(glbNames.includes(m), `${f}: tint material "${m}" exists`);
  }
});
