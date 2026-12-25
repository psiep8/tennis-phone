// Tappa 2 — state map of the cement floor, tied to the real footfalls, slides and ball bounces of the match.
// A small RGBA texture in world metres over the whole court world (playing area + run-off):
//   R = foot wear (steps), G = rubber scuff (slides), B = ball bounce marks, A unused (255).
// The floor material reads it in the shader (floorDetail.ts): wear darkens the paint a little and dulls it, scuffs
// darken it and gloss it slightly, bounces darken it. Nothing is baked: the marks are born from what happens in play.
import * as THREE from 'three';

export type StateKind = 'foot' | 'scuff' | 'bounce';
const STATE_CHANNEL: Record<StateKind, number> = { foot: 0, scuff: 1, bounce: 2 };
/** Relaxation of each channel, in 0..255 units per second: a full mark fades in 3–5 minutes (wear the slowest). */
const DECAY: Record<StateKind, number> = { foot: 0.8, scuff: 1.4, bounce: 1.2 };

export class StateMap {
  readonly w = 256;
  readonly h = 128;
  readonly data: Uint8Array;
  readonly tex: THREE.DataTexture;
  private dirty = false;
  private sinceUpload = 0;
  private sinceRelax = 0;

  readonly worldW: number;
  readonly worldD: number;

  constructor(worldW: number, worldD: number) {
    this.worldW = worldW;
    this.worldD = worldD;
    this.data = new Uint8Array(this.w * this.h * 4);
    for (let i = 3; i < this.data.length; i += 4) this.data[i] = 255;
    const t = new THREE.DataTexture(this.data, this.w, this.h, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false; // sampled by the floor shader in world space: a base level is enough
    t.needsUpdate = true;
    this.tex = t;
  }

  /** Add a soft round mark centred on world (x, z) metres. */
  stamp(kind: StateKind, x: number, z: number, radius: number, strength: number): void {
    const ch = STATE_CHANNEL[kind];
    const px = this.w / this.worldW;
    const pz = this.h / this.worldD;
    const cx = (x + this.worldW / 2) * px;
    const cz = (z + this.worldD / 2) * pz;
    const rx = Math.max(0.6, radius * px);
    const rz = Math.max(0.6, radius * pz);
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const z0 = Math.max(0, Math.floor(cz - rz));
    const z1 = Math.min(this.h - 1, Math.ceil(cz + rz));
    const add = Math.round(strength * 255);
    for (let iy = z0; iy <= z1; iy++) {
      const dz = (iy + 0.5 - cz) / rz;
      for (let ix = x0; ix <= x1; ix++) {
        const dx = (ix + 0.5 - cx) / rx;
        const d2 = dx * dx + dz * dz;
        if (d2 >= 1) continue;
        const w = (1 - d2) ** 2; // smooth falloff, no hard rim
        const o = (iy * this.w + ix) * 4 + ch;
        this.data[o] = Math.min(255, this.data[o]! + Math.round(add * w));
      }
    }
    this.dirty = true;
  }

  /** A scuff streak from (x0, z0) to (x1, z1): stamps along the segment every `step` metres. */
  stampLine(kind: StateKind, x0: number, z0: number, x1: number, z1: number, radius: number, strength: number, step = 0.22): void {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // Thin ends, full middle: a slide mark digs in at the start and fades at the stop.
      this.stamp(kind, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, radius, strength * (0.55 + 0.45 * Math.sin(Math.PI * t)));
    }
  }

  /** Channel value 0..255 at world (x, z); 0 outside the floor (tests and measurements). */
  at(kind: StateKind, x: number, z: number): number {
    const ix = Math.floor(((x + this.worldW / 2) * this.w) / this.worldW);
    const iz = Math.floor(((z + this.worldD / 2) * this.h) / this.worldD);
    if (ix < 0 || iz < 0 || ix >= this.w || iz >= this.h) return 0;
    return this.data[(iz * this.w + ix) * 4 + STATE_CHANNEL[kind]]!;
  }

  /** Call every frame: relax the marks slowly and upload the texture at most five times a second. */
  update(dt: number): void {
    this.sinceRelax += dt;
    if (this.sinceRelax >= 0.5) {
      const t = this.sinceRelax;
      this.sinceRelax = 0;
      const d = this.data;
      let changed = false;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i]! > 0) { d[i] = Math.max(0, d[i]! - DECAY.foot * t); changed = true; }
        if (d[i + 1]! > 0) { d[i + 1] = Math.max(0, d[i + 1]! - DECAY.scuff * t); changed = true; }
        if (d[i + 2]! > 0) { d[i + 2] = Math.max(0, d[i + 2]! - DECAY.bounce * t); changed = true; }
      }
      if (changed) this.dirty = true; // a clean floor stays clean: no uploads until the next mark
    }
    if (!this.dirty) {
      this.sinceUpload = 0;
      return;
    }
    this.sinceUpload += dt;
    if (this.sinceUpload >= 0.2) {
      this.sinceUpload = 0;
      this.dirty = false;
      this.tex.needsUpdate = true;
    }
  }
}
