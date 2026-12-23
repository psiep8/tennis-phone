import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { AUDIO_SPRITE } from '../src/audio/sprite.ts';

const wavPath = new URL('../public/audio/tennis.wav', import.meta.url);

test('audio: sprite map covers every event with variants, inside the WAV file', () => {
  const names = Object.keys(AUDIO_SPRITE);
  assert.equal(names.length, 33);
  // 3–5 variants per event family (tennis-audio skill): hits, bounces per surface, steps per surface, net, crowd.
  for (const group of ['hit_p', 'hit_g', 'hit_w', 'b_s', 'st_']) {
    const n = names.filter((k) => new RegExp(`^${group === 'b_s' ? 'b_(hard|clay|grass|indoor)' : group === 'st_' ? 'st_(hard|clay|grass|indoor)' : group}[0-9]$`).test(k)).length;
    assert.ok(n >= 2, `${group} has ${n} variants`);
  }
  for (const k of ['hit_s0', 'hit_s1', 'cord0', 'net0', 'crowd_amb', 'cheer0', 'cheer1', 'cheer2']) assert.ok(names.includes(k), k);
  // Every sprite name the game asks for exists in the sprite map.
  for (const s of ['hard', 'clay', 'grass', 'indoor']) for (const p of ['b', 'st']) for (const v of [0, 1]) assert.ok(names.includes(`${p}_${s}${v}`), `${p}_${s}${v}`);
  assert.ok(existsSync(wavPath), 'public/audio/tennis.wav exists');
  const buf = readFileSync(wavPath);
  const sr = buf.readUInt32LE(24);
  const dataBytes = buf.readUInt32LE(40);
  const duration = dataBytes / 2 / sr;
  // Howler sprite entries are [offset, duration] in milliseconds: convert to seconds to compare with the WAV.
  for (const [k, [offMs, durMs]] of Object.entries(AUDIO_SPRITE)) {
    assert.ok(Number.isInteger(offMs) && Number.isInteger(durMs), `${k} is written in whole milliseconds (Howler unit)`);
    const off = offMs / 1000;
    const dur = durMs / 1000;
    assert.ok(off >= 0 && dur > 0.05 && off + dur <= duration + 0.001, `${k} inside the file`);
  }
});

test('audio: every sprite entry has sound and none clips', () => {
  const buf = readFileSync(wavPath);
  const sr = buf.readUInt32LE(24);
  for (const [k, [offMs, durMs]] of Object.entries(AUDIO_SPRITE)) {
    const a = Math.round((offMs / 1000) * sr);
    const n = Math.round((durMs / 1000) * sr);
    let sum = 0;
    let peak = 0;
    for (let i = 0; i < n; i++) {
      const v = buf.readInt16LE(44 + (a + i) * 2) / 32768;
      sum += v * v;
      peak = Math.max(peak, Math.abs(v));
    }
    const rms = Math.sqrt(sum / n);
    assert.ok(rms > 0.01, `${k} is not silent (rms ${rms.toFixed(3)})`);
    assert.ok(peak <= 0.999, `${k} does not clip (peak ${peak.toFixed(3)})`);
  }
});
