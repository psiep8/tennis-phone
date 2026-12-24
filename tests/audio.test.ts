import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { AUDIO_SPRITE } from '../src/audio/sprite.ts';

const wavPath = new URL('../public/audio/tennis.wav', import.meta.url);

test('audio: sprite map covers every event with variants, inside the WAV file', () => {
  const names = Object.keys(AUDIO_SPRITE);
  assert.equal(names.length, 37);
  // 3–5 variants per event family (tennis-audio skill): hits, bounces per surface, steps per surface, net, crowd.
  for (const group of ['hit_p', 'hit_g', 'hit_w', 'b_s', 'st_']) {
    const n = names.filter((k) => new RegExp(`^${group === 'b_s' ? 'b_(hard|clay|grass|indoor)' : group === 'st_' ? 'st_(hard|clay|grass|indoor)' : group}[0-9]$`).test(k)).length;
    assert.ok(n >= 2, `${group} has ${n} variants`);
  }
  for (const k of ['hit_s0', 'hit_s1', 'cord0', 'net0', 'cheer0', 'cheer1', 'cheer2']) assert.ok(names.includes(k), k);
  // one ambience loop per venue plus the indoor between-point music (MD §S1 audio column)
  for (const k of ['amb_hard', 'amb_clay', 'amb_grass', 'amb_indoor', 'music_indoor']) assert.ok(names.includes(k), k);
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

// ---- Venue loops: numeric listening (spectrum and beat) ----
const wavBuf = readFileSync(wavPath);
const SR = wavBuf.readUInt32LE(24);
const PCM = new Float32Array(wavBuf.readUInt32LE(40) / 2);
for (let i = 0; i < PCM.length; i++) PCM[i] = wavBuf.readInt16LE(44 + i * 2) / 32768;

function entry(name: string): Float32Array {
  const [off, dur] = AUDIO_SPRITE[name]!;
  return PCM.subarray(Math.round((off / 1000) * SR), Math.round(((off + dur) / 1000) * SR));
}
function rms(x: Float32Array): number {
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / x.length);
}
/** Energy of one band (state-variable band-pass, same as tools/make-audio.mjs) relative to the whole sound. */
function tone(x: Float32Array, fc: number, q: number): number {
  const f = 2 * Math.sin((Math.PI * fc) / SR);
  const damp = 1 / q;
  let low = 0;
  let bnd = 0;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const high = x[i]! - low - damp * bnd;
    bnd += f * high;
    low += f * bnd;
    out[i] = bnd;
  }
  return rms(out) / rms(x);
}
/** How much the loop point jumps compared with a normal sample-to-sample step (1 = no click). */
function seam(x: Float32Array): number {
  let step = 0;
  for (let i = 1; i < x.length; i++) step += Math.abs(x[i]! - x[i - 1]!);
  return Math.abs(x[0]! - x[x.length - 1]!) / (step / (x.length - 1));
}
/** Autocorrelation of the loudness envelope at a lag in seconds (beat periodicity). */
function beat(x: Float32Array, lagSec: number): number {
  const fr = Math.round(SR * 0.01);
  const nf = Math.floor(x.length / fr);
  const env = new Float32Array(nf);
  let mean = 0;
  for (let k = 0; k < nf; k++) {
    env[k] = rms(x.subarray(k * fr, (k + 1) * fr));
    mean += env[k]!;
  }
  mean /= nf;
  const lag = Math.round(lagSec / 0.01);
  let s = 0;
  let d = 0;
  for (let k = 0; k + lag < nf; k++) {
    s += (env[k]! - mean) * (env[k + lag]! - mean);
    d += (env[k]! - mean) ** 2;
  }
  return s / d;
}

test('audio: per-venue loops carry their sound (cicadas, birds, wide roar) and loop without clicks', () => {
  const hard = entry('amb_hard');
  const clay = entry('amb_clay');
  const grass = entry('amb_grass');
  const indoor = entry('amb_indoor');
  const music = entry('music_indoor');
  // Cicadas on clay: 5 kHz band much stronger than any other venue.
  const cic = [hard, clay, grass, indoor].map((x) => tone(x, 5200, 3));
  assert.ok(cic[1]! > cic[0]! * 1.8 && cic[1]! > cic[2]! * 1.3 && cic[1]! > cic[3]! * 1.8, `cicadas on clay ${cic.map((v) => v.toFixed(2))}`);
  // Birds on grass: 3 kHz band much stronger than any other venue.
  const bird = [hard, clay, grass, indoor].map((x) => tone(x, 3000, 2));
  assert.ok(bird[2]! > bird[1]! * 1.4 && bird[2]! > bird[0]! * 1.8 && bird[2]! > bird[3]! * 1.8, `birds on grass ${bird.map((v) => v.toFixed(2))}`);
  // Wide roar on hard: the deepest low end of the four venues.
  const low = [hard, clay, grass, indoor].map((x) => tone(x, 150, 0.8));
  assert.ok(low[0]! > low[1]! && low[0]! > low[2]! && low[0]! > low[3]!, `deep roar on hard ${low.map((v) => v.toFixed(2))}`);
  // Different lengths and clearly different sound per venue.
  assert.ok(clay.length > hard.length && grass.length > clay.length && music.length === 8 * SR, 'loop lengths (5, 6, 7 s and 8 s of music)');
  for (const [name, x] of [['amb_hard', hard], ['amb_clay', clay], ['amb_grass', grass], ['amb_indoor', indoor], ['music_indoor', music]] as const) {
    assert.ok(seam(x) < 6, `${name} loops without a click (seam ${seam(x).toFixed(1)})`);
    assert.ok(rms(x) > 0.05, `${name} has body (rms ${rms(x).toFixed(3)})`);
  }
});

test('audio: the indoor music between points is an 8 s loop with a steady 120 BPM beat', () => {
  const music = entry('music_indoor');
  const ac = beat(music, 0.5); // one beat at 120 BPM
  const half = beat(music, 0.25); // half a beat is not the pulse
  assert.ok(ac > 0.35, `beat at 0.5 s (${ac.toFixed(2)})`);
  assert.ok(ac > half + 0.3, `pulse on whole beats (${ac.toFixed(2)} vs ${half.toFixed(2)})`);
  for (const name of ['amb_hard', 'amb_clay', 'amb_grass', 'amb_indoor']) {
    assert.ok(beat(entry(name), 0.5) < ac - 0.3, `${name} has no artificial beat`);
  }
});
