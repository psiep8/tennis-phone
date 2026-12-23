// Generates the game audio sprite (all sounds synthesized here, so ours and CC0) into public/audio/tennis.wav
// (+ .ogg and .m4a for the browser) and the sprite map in src/audio/sprite.ts.
// Usage: node tools/make-audio.mjs
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'audio');
const SR = 32000; // Hz: enough for percussive sounds, half the size of 44.1 kHz
const GAP = 0.03; // silence between sprite entries (s)

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const len = (sec) => Math.round(sec * SR);
const noise = (n, r) => {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = r() * 2 - 1;
  return a;
};
// Chamberlin state-variable band-pass, in place.
function bandpass(x, freq, q) {
  const f = 2 * Math.sin((Math.PI * freq) / SR);
  const damp = 1 / q;
  let low = 0;
  let bnd = 0;
  for (let i = 0; i < x.length; i++) {
    const high = x[i] - low - damp * bnd;
    bnd += f * high;
    low += f * bnd;
    x[i] = bnd;
  }
  return x;
}
function normalize(x, peak) {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i] / m) * peak;
  return x;
}
// Damped sine thump.
function thump(sec, f0, tau, gain = 1) {
  const n = len(sec);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    a[i] = gain * Math.sin(2 * Math.PI * f0 * t) * Math.exp(-t / tau);
  }
  return a;
}
// Filtered noise burst with exponential decay.
function burst(sec, freq, q, tau, gain, seed, attack = 0.001) {
  const n = len(sec);
  const a = bandpass(noise(n, rng(seed)), freq, q);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    a[i] *= gain * (t < attack ? t / attack : Math.exp(-(t - attack) / tau));
  }
  return a;
}
function adder(out) {
  return (s, g = 1, off = 0) => {
    const o = Math.round(off * SR);
    for (let i = 0; i < s.length && i + o < out.length; i++) out[i + o] += s[i] * g;
  };
}

// ---- Strings: intensity (p = sweet spot, g = good, w = weak/frame) and slice ----
function hit(kind, v) {
  const out = new Float32Array(len(0.24));
  const add = adder(out);
  if (kind === 'p') {
    add(thump(0.2, [205, 188, 222][v], 0.032, 1));
    add(burst(0.12, [2400, 2100, 2700][v], 1.4, 0.016, 1.25, 10 + v));
    add(burst(0.06, 4200, 2.0, 0.008, 0.5, 20 + v));
    return normalize(out, 0.95);
  }
  if (kind === 'g') {
    add(thump(0.22, [168, 152, 180][v], 0.04, 1));
    add(burst(0.14, [1600, 1400, 1750][v], 1.2, 0.022, 0.95, 30 + v));
    return normalize(out, 0.8);
  }
  if (kind === 'w') {
    add(thump(0.2, 118 + v * 9, 0.045, 1));
    add(burst(0.12, 620 + v * 60, 0.9, 0.03, 0.75, 40 + v));
    return normalize(out, 0.62);
  }
  add(burst(0.14, [3300, 2900][v], 2.0, 0.02, 1.0, 50 + v));
  add(thump(0.1, 140, 0.02, 0.45));
  return normalize(out, 0.72);
}

// ---- Bounces per surface ----
function bounce(surface, v) {
  const out = new Float32Array(len(0.32));
  const add = adder(out);
  if (surface === 'hard') {
    add(thump(0.22, 150 + v * 12, 0.032, 1));
    add(burst(0.1, 1250 + v * 100, 1.3, 0.012, 0.9, 60 + v));
  } else if (surface === 'clay') {
    add(thump(0.24, 96 + v * 8, 0.04, 1));
    add(burst(0.2, 650 + v * 70, 1.0, 0.03, 0.8, 70 + v));
  } else if (surface === 'grass') {
    add(thump(0.2, 82 + v * 6, 0.026, 1));
    add(burst(0.16, 380 + v * 40, 0.8, 0.03, 0.75, 80 + v));
  } else {
    add(thump(0.3, 245 + v * 10, 0.065, 1));
    add(thump(0.2, 492 + v * 20, 0.03, 0.4));
    add(burst(0.08, 1500, 1.4, 0.01, 0.6, 90 + v));
  }
  return normalize(out, 0.8);
}

// ---- Net: cord (tape), body, post ----
function net(kind) {
  const out = new Float32Array(len(0.42));
  const add = adder(out);
  if (kind === 'cord') {
    add(burst(0.3, 2900, 1.6, 0.055, 1, 101));
    add(thump(0.2, 135, 0.03, 0.8));
    add(burst(0.2, 1100, 1.0, 0.05, 0.5, 102));
    return normalize(out, 0.8);
  }
  if (kind === 'body') {
    add(thump(0.3, 72, 0.05, 1));
    add(burst(0.3, 300, 0.8, 0.055, 0.9, 103));
    return normalize(out, 0.75);
  }
  add(thump(0.4, 660, 0.16, 1));
  add(thump(0.3, 990, 0.09, 0.5));
  add(thump(0.25, 1320, 0.05, 0.3));
  add(burst(0.05, 2600, 1.5, 0.008, 0.6, 104));
  return normalize(out, 0.8);
}

// ---- Footsteps per surface ----
function step(surface, v) {
  const out = new Float32Array(len(0.16));
  const add = adder(out);
  if (surface === 'hard') add(burst(0.09, 1400 + v * 150, 1.2, 0.02, 1, 110 + v));
  else if (surface === 'clay') {
    add(burst(0.13, 850 + v * 80, 1.0, 0.03, 1, 120 + v));
    add(burst(0.06, 2400, 1.6, 0.012, 0.5, 130 + v));
  } else if (surface === 'grass') add(burst(0.13, 480 + v * 40, 0.8, 0.035, 1, 140 + v));
  else {
    add(burst(0.1, 2300, 2.0, 0.018, 1, 150 + v));
    for (let i = 0; i < len(0.07); i++) {
      const t = i / SR;
      out[i] += 0.4 * Math.sin(2 * Math.PI * (1500 - (500 * t) / 0.07) * t) * Math.exp(-t / 0.025);
    }
  }
  return normalize(out, 0.5);
}

// ---- Crowd murmur: 4 s seamless loop (crossfaded tail) ----
function crowdAmb() {
  const total = len(4.5);
  const xf = len(0.5);
  const loopN = total - xf;
  const r = rng(900);
  const out = new Float32Array(total);
  const layers = [[260, 0.9, 1.0], [420, 0.8, 0.8], [700, 1.0, 0.55], [1100, 1.2, 0.35], [1700, 1.5, 0.2]];
  for (const [f, q, g] of layers) {
    const n = bandpass(noise(total, r), f, q);
    const p1 = 0.7 + r() * 0.8;
    const p2 = 1.1 + r() * 1.3;
    const ph1 = r() * 6.28;
    const ph2 = r() * 6.28;
    for (let i = 0; i < total; i++) {
      const t = i / SR;
      const lfo = 0.55 + 0.25 * Math.sin((2 * Math.PI * t) / p1 + ph1) + 0.2 * Math.sin((2 * Math.PI * t) / p2 + ph2);
      out[i] += n[i] * g * lfo;
    }
  }
  for (let k = 0; k < 90; k++) {
    const at = Math.floor(r() * (total - len(0.02)));
    const g = 0.05 + r() * 0.1;
    for (let i = 0; i < len(0.015); i++) out[at + i] += (r() * 2 - 1) * Math.exp(-i / SR / 0.004) * g;
  }
  const fin = new Float32Array(loopN);
  fin.set(out.subarray(0, loopN));
  for (let i = 0; i < xf; i++) {
    const u = i / xf;
    fin[i] = out[i] * u + out[loopN + i] * (1 - u);
  }
  return normalize(fin, 0.45);
}

// ---- Cheers: applause + crowd roar (+ whistles on the big one) ----
function cheer(sec, density, roar, seed) {
  const n = len(sec);
  const out = new Float32Array(n);
  const r = rng(seed);
  const claps = Math.round(sec * density);
  for (let k = 0; k < claps; k++) {
    const t0 = Math.pow(r(), 1.6) * (sec - 0.08);
    const env = Math.min(1, t0 / 0.12) * Math.exp(-Math.max(0, t0 - 0.35) / (sec * 0.42));
    const at = Math.floor(t0 * SR);
    const f = 1400 + r() * 2200;
    const d = len(0.014 + r() * 0.012);
    const buf = burst(0.03, f, 1.3, 0.004 + r() * 0.003, 1, Math.floor(r() * 1e6));
    const g = (0.25 + r() * 0.5) * env * (0.35 + 0.65 * roar);
    for (let i = 0; i < d && at + i < n; i++) out[at + i] += buf[i] * g;
  }
  const roarN = bandpass(noise(n, r), 780, 0.9);
  const r2 = bandpass(noise(n, r), 1250, 1.1);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.18) * Math.exp(-Math.max(0, t - 0.3) / (sec * 0.33));
    out[i] += (roarN[i] + 0.6 * r2[i]) * env * 0.5 * roar;
  }
  if (roar > 0.85) {
    for (let w = 0; w < 2; w++) {
      const at = Math.floor((0.25 + r() * 0.6) * SR);
      const d = len(0.28);
      for (let i = 0; i < d && at + i < n; i++) {
        const t = i / SR;
        const f = 2300 + 300 * Math.sin((Math.PI * t) / 0.28);
        out[at + i] += 0.09 * Math.sin(2 * Math.PI * f * t) * Math.sin((Math.PI * t) / 0.28);
      }
    }
  }
  return normalize(out, 0.9);
}

// ---- Assemble the sprite ----
const sounds = [];
const add = (name, data) => sounds.push([name, data]);
for (let v = 0; v < 3; v++) add(`hit_p${v}`, hit('p', v));
for (let v = 0; v < 3; v++) add(`hit_g${v}`, hit('g', v));
for (let v = 0; v < 3; v++) add(`hit_w${v}`, hit('w', v));
for (let v = 0; v < 2; v++) add(`hit_s${v}`, hit('s', v));
for (const s of ['hard', 'clay', 'grass', 'indoor']) for (let v = 0; v < 2; v++) add(`b_${s}${v}`, bounce(s, v));
add('cord0', net('cord'));
add('net0', net('body'));
add('post0', net('post'));
for (const s of ['hard', 'clay', 'grass', 'indoor']) for (let v = 0; v < 2; v++) add(`st_${s}${v}`, step(s, v));
add('crowd_amb', crowdAmb());
add('cheer0', cheer(1.3, 90, 0.45, 301));
add('cheer1', cheer(2.0, 130, 0.7, 302));
add('cheer2', cheer(2.9, 170, 1.0, 303));

const gapN = len(GAP);
let cursor = 0;
const sprite = {};
for (const [name, data] of sounds) {
  sprite[name] = [+(cursor / SR).toFixed(3), +(data.length / SR).toFixed(3)];
  cursor += data.length + gapN;
}
const total = cursor - gapN;
const all = new Float32Array(total);
let pos = 0;
for (const [, data] of sounds) {
  all.set(data, pos);
  pos += data.length + gapN;
}

// ---- WAV writer (32 kHz, 16-bit mono) ----
const buf = Buffer.alloc(44 + all.length * 2);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + all.length * 2, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(all.length * 2, 40);
for (let i = 0; i < all.length; i++) {
  const v = Math.max(-1, Math.min(1, all[i]));
  buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
}
mkdirSync(OUT_DIR, { recursive: true });
const wavPath = join(OUT_DIR, 'tennis.wav');
writeFileSync(wavPath, buf);
for (const [ext, args] of [
  ['ogg', ['-c:a', 'libvorbis', '-q:a', '4']],
  ['m4a', ['-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart']],
]) {
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wavPath, ...args, join(OUT_DIR, `tennis.${ext}`)]);
  } catch {
    console.warn(`ffmpeg: could not write tennis.${ext} (wav fallback still works)`);
  }
}
const lines = Object.entries(sprite).map(([k, v]) => `  ${/^[a-z_]+$/.test(k) ? k : JSON.stringify(k)}: [${v[0]}, ${v[1]}],`);
writeFileSync(
  join(ROOT, 'src', 'audio', 'sprite.ts'),
  `// Generated by tools/make-audio.mjs (our own synthesized sounds, CC0). Do not edit by hand.\nexport const AUDIO_FILE = 'audio/tennis';\nexport const AUDIO_SPRITE: Record<string, [number, number]> = {\n${lines.join('\n')}\n};\n`,
);
console.log(`${sounds.length} sounds, ${total / SR} s:`);
for (const ext of ['wav', 'ogg', 'm4a']) {
  try {
    console.log(`  public/audio/tennis.${ext}: ${(statSync(join(OUT_DIR, `tennis.${ext}`)).size / 1024).toFixed(0)} KB`);
  } catch {
    /* not written */
  }
}
