// Per-venue ambience loops and the indoor between-point music (MD §S1 audio column). All synthesized here
// (ours, CC0), mixed into the single audio sprite by tools/make-audio.mjs, which passes its DSP helpers in.
// Seamless loops use the same trick as the crowd murmur: the extra tail is crossfaded into the head.

export function venueLoops({ SR, len, rng, noise, bandpass, normalize }) {
  const loopify = (out, sec, xf) => {
    const loopN = len(sec);
    const xfN = len(xf);
    const fin = new Float32Array(loopN);
    fin.set(out.subarray(0, loopN));
    for (let i = 0; i < xfN; i++) {
      const u = i / xfN;
      fin[i] = out[i] * u + out[loopN + i] * (1 - u);
    }
    return fin;
  };

  // Crowd bed: filtered noise layers with slow swells, plus random hand claps. Length sec + xf, normalized to 0.5.
  const crowdBed = (sec, xf, seed, bands, claps, swell = 1) => {
    const total = len(sec) + len(xf);
    const r = rng(seed);
    const out = new Float32Array(total);
    for (const [f, q, g] of bands) {
      const n = bandpass(noise(total, r), f, q);
      const p1 = (0.7 + r() * 0.8) / swell;
      const p2 = (1.1 + r() * 1.3) / swell;
      const ph1 = r() * 6.28;
      const ph2 = r() * 6.28;
      for (let i = 0; i < total; i++) {
        const t = i / SR;
        const lfo = 0.55 + 0.25 * Math.sin((2 * Math.PI * t) / p1 + ph1) + 0.2 * Math.sin((2 * Math.PI * t) / p2 + ph2);
        out[i] += n[i] * g * lfo;
      }
    }
    for (let k = 0; k < claps; k++) {
      const at = Math.floor(r() * (total - len(0.02)));
      const g = 0.05 + r() * 0.1;
      for (let i = 0; i < len(0.015); i++) out[at + i] += (r() * 2 - 1) * Math.exp(-i / SR / 0.004) * g;
    }
    return normalize(out, 0.5);
  };

  // Mix layers [array, gain] (all of length sec + xf), crossfade the tail into the head and normalize the loop.
  const mix = (sec, xf, layers) => {
    const total = len(sec) + len(xf);
    const out = new Float32Array(total);
    for (const [layer, g] of layers) for (let i = 0; i < total; i++) out[i] += layer[i] * g;
    return normalize(loopify(out, sec, xf), 0.55);
  };

  // Cicadas (terra): two choirs of band noise around 5-6.5 kHz, trilled at 70-90 Hz and swelling slowly.
  const cicadas = (total, seed) => {
    const r = rng(seed);
    const out = new Float32Array(total);
    for (const [fc, q, pulse, ph, swell, g] of [[4900, 3.2, 86, 0.4, 0.23, 1], [6100, 3.8, 71, 2.1, 0.17, 0.65]]) {
      const n = bandpass(noise(total, r), fc, q);
      for (let i = 0; i < total; i++) {
        const t = i / SR;
        const rise = Math.max(0, Math.sin(2 * Math.PI * swell * t + ph));
        const trill = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * pulse * t + ph), 2);
        out[i] += n[i] * g * Math.pow(rise, 1.4) * trill;
      }
    }
    return normalize(out, 1);
  };

  // Birds (erba): three small birds, each repeating a short phrase of fast up/down chirps (none cut by the loop).
  const birds = (sec, total, seed) => {
    const r = rng(seed);
    const out = new Float32Array(total);
    const limit = len(sec) - len(0.7);
    const voices = [[3100, 1.0, 0.07], [4100, 0.8, 0.05], [2600, 1.15, 0.09]];
    for (const [f0, amp, dur] of voices) {
      let at = Math.floor(r() * SR * (0.3 + r() * 1.4));
      while (at < limit) {
        const notes = 2 + Math.floor(r() * 3);
        for (let k = 0; k < notes; k++) {
          const d = dur * (0.7 + r() * 0.6);
          const n = len(d);
          const f1 = f0 * (0.8 + r() * 0.2);
          const f2 = f1 * (1.15 + r() * 0.35);
          const trill = 24 + r() * 20;
          let ph = 0;
          for (let i = 0; i < n; i++) {
            const u = i / n;
            const f = f1 + (f2 - f1) * u + 0.35 * (f2 - f1) * Math.sin(2 * Math.PI * trill * (i / SR));
            ph += (2 * Math.PI * f) / SR;
            const env = Math.pow(Math.sin(Math.PI * u), 0.9);
            if (at + i < total) out[at + i] += Math.sin(ph) * env * amp;
          }
          at += n + len(0.015 + r() * 0.05);
          if (at >= limit) break;
        }
        at += len(0.45 + r() * 1.6);
      }
    }
    return normalize(out, 0.85);
  };

  // Music between points (Palazzetto): 8 s loop at 120 BPM, four bars C - Am - F - G, an invented little organ tune.
  const musicIndoor = () => {
    const sec = 8;
    const total = len(sec);
    const out = new Float32Array(total);
    const r = rng(700);
    const BEAT = 0.5;
    const BARS = [
      [130.81, [261.63, 329.63, 392.0]], // C3  + C4 E4 G4
      [110.0, [220.0, 261.63, 329.63]], // A2  + A3 C4 E4
      [87.31, [174.61, 220.0, 261.63]], // F2  + F3 A3 C4
      [98.0, [196.0, 246.94, 293.66]], // G2  + G3 B3 D4
    ];
    const add = (buf, at, g = 1) => {
      const o = Math.round(at * SR);
      for (let i = 0; i < buf.length && o + i < total; i++) out[o + i] += buf[i] * g;
    };
    const organ = (freq, dur) => {
      const n = len(dur);
      const buf = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 0.008) * Math.exp(-t / 0.3);
        let v = 0;
        for (const [h, a] of [[1, 1], [2, 0.42], [3, 0.26], [4, 0.12]]) v += a * Math.sin(2 * Math.PI * freq * h * t);
        buf[i] = v * env;
      }
      return buf;
    };
    const bass = (freq, dur) => {
      const n = len(dur);
      const buf = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 0.01) * Math.exp(-t / 0.28);
        buf[i] = (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t)) * env;
      }
      return buf;
    };
    const kick = () => {
      const n = len(0.2);
      const b = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        b[i] = Math.sin(2 * Math.PI * (95 - 60 * t) * t) * Math.exp(-t / 0.06);
      }
      return b;
    };
    const shaker = () => {
      const n = len(0.05);
      const b = bandpass(noise(n, r), 6200, 1.4);
      for (let i = 0; i < n; i++) b[i] *= Math.exp(-(i / SR) / 0.012);
      return b;
    };
    for (let bar = 0; bar < 4; bar++) {
      const t0 = bar * 4 * BEAT;
      const [root, chord] = BARS[bar];
      // organ stabs: long on beat 1, short answers after 2 and after 3
      for (const [beat, dur, g] of [[0, 0.34, 1], [1.5, 0.14, 0.7], [2.5, 0.14, 0.7]]) {
        for (const f of chord) add(organ(f, dur), t0 + beat * BEAT, 0.16 * g);
      }
      // walking bass on every beat: root, fifth, octave, fifth
      for (const [beat, ratio, g] of [[0, 1, 1], [1, 1.5, 0.8], [2, 2, 0.9], [3, 1.5, 0.8]]) add(bass(root * ratio, 0.42), t0 + beat * BEAT, 0.36 * g);
      // kick on beats 1 and 3, shaker on every eighth note
      add(kick(), t0, 0.5);
      add(kick(), t0 + 2 * BEAT, 0.5);
      for (let e = 0; e < 8; e++) add(shaker(), t0 + e * BEAT * 0.5, e % 2 === 0 ? 0.07 : 0.045);
    }
    for (let i = 0; i < len(0.03); i++) out[total - 1 - i] *= i / len(0.03); // tiny fade: no click at the loop point
    return normalize(out, 0.6);
  };

  return {
    // Cemento, Grande catino: boato ampio, bande basse e piene, onde lente.
    amb_hard: mix(5, 0.5, [[crowdBed(5, 0.5, 901, [[80, 0.8, 1.0], [125, 0.8, 1.0], [190, 0.9, 0.95], [330, 0.9, 0.8], [560, 1.0, 0.5], [950, 1.3, 0.25]], 110, 0.8), 1]]),
    // Terra, Arena antica: brusio caldo con cicale.
    amb_clay: mix(6, 0.5, [[crowdBed(6, 0.5, 902, [[220, 0.9, 0.95], [360, 0.85, 0.85], [560, 0.9, 0.6], [880, 1.0, 0.38], [1400, 1.3, 0.18]], 80, 1), 1], [cicadas(len(6) + len(0.5), 911), 0.52]]),
    // Erba, Club del giardino: brusio leggero con uccellini.
    amb_grass: mix(7, 0.5, [[crowdBed(7, 0.5, 903, [[280, 0.9, 0.8], [460, 0.9, 0.6], [760, 1.0, 0.42], [1250, 1.2, 0.25], [2100, 1.5, 0.12]], 45, 1), 1], [birds(7, len(7) + len(0.5), 921), 0.5]]),
    // Indoor, Palazzetto notturno: brusio cupo; il riverbero lo aggiunge la pagina (ConvolverNode).
    amb_indoor: mix(5, 0.5, [[crowdBed(5, 0.5, 904, [[150, 0.9, 0.85], [240, 0.9, 0.9], [380, 0.9, 0.7], [600, 1.0, 0.45], [900, 1.2, 0.25], [1500, 1.4, 0.1]], 70, 0.9), 1]]),
    music_indoor: musicIndoor(),
  };
}
