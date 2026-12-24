// Swing detection from phone motion samples. Pure TS: no DOM, so tests can replay recorded swings.
// Detector: ring buffer of ~500 ms; a swing starts when rotation speed crosses a threshold,
// peaks, then falls. One event per swing, then a 250 ms cooldown.
// Axis mapping (W3C DeviceMotion): rx = rotation about device x (beta), ry = about y (gamma),
// rz = about z (alpha); acceleration x right, y top of screen, z out of the screen, in m/s^2.
import { SWING } from '../config.ts';
import type { SwingType } from '../net/protocol.ts';

export type MotionSample = {
  t: number; // ms, same clock as the phone's tPeak
  ax: number;
  ay: number;
  az: number;
  rx: number; // deg/s
  ry: number;
  rz: number;
};

export type SwingEvent = {
  tPeak: number; // ms
  power: number; // 0..1, normalised against the power reference (calibration swings)
  direction: number; // -1..1, + towards the right side of the phone
  elevation: number; // -1..1, + = low-to-high (topspin), - = high-to-low (slice)
  faceRoll: number; // -1..1, share of rotation about the phone's vertical axis
  shot: SwingType;
  peakRate: number; // deg/s, raw peak rotation speed (used for calibration)
  durationMs: number;
};

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** F7: direction calibration from the three practice swings (left, centre, right), all raw direction values. */
export type DirectionCalib = { mid: number; half: number; ok: boolean };

/** F7: build the left/right calibration from the three practice swings. ok = the left and right swings differ enough. */
export function calibrateDirection(left: number, centre: number, right: number): DirectionCalib {
  const lo = Math.min(left, right);
  const hi = Math.max(left, right);
  const mid = (left + centre + right) / 3;
  const half = (hi - lo) / 2;
  return { mid, half, ok: half >= SWING.directionMinHalf };
}

/** F7: normalized, calibrated gesture direction (-1 left .. 0 centre .. +1 right); 0 when the calibration is off. */
export function directionOffset(raw: number, cal: DirectionCalib | null): number {
  if (!cal || !cal.ok) return 0;
  const n = clamp((raw - cal.mid) / cal.half, -1, 1);
  return Math.abs(n) < SWING.directionDead ? 0 : n;
}

/** Shot type from the swing gesture (skill tennis-swing-input). */
export function classifyShot(elevation: number, power: number, durationMs: number): SwingType {
  if (durationMs <= SWING.dropMaxMs && power < SWING.dropPowerBelow) return 'drop';
  if (elevation <= SWING.sliceElevation) return 'slice';
  if (elevation > SWING.lobElevation && power < SWING.lobPower) return 'lob';
  if (elevation >= SWING.topspinElevation && power >= SWING.topspinPower) return 'topspin';
  return 'flat';
}

/** Swipe on the controller screen (fallback without gyroscope). dx right, dy down in px, dt in ms. */
export function swipeSwing(dx: number, dy: number, dtMs: number, tEnd: number): SwingEvent | null {
  const dist = Math.hypot(dx, dy);
  if (dist < SWING.swipeMinPx || dtMs < SWING.swipeMinMs) return null;
  const speed = dist / dtMs; // px per ms
  const power = clamp(speed / SWING.swipeSpeedMax, 0, 1);
  const elevation = clamp(-dy / dist, -1, 1); // swipe up = low-to-high
  const direction = clamp(dx / dist, -1, 1);
  return {
    tPeak: tEnd,
    power,
    direction,
    elevation,
    faceRoll: 0,
    shot: classifyShot(elevation, power, dtMs),
    peakRate: power * SWING.swipeRateForDisplay,
    durationMs: dtMs,
  };
}

export class SwingDetector {
  private buf: MotionSample[] = [];
  private tracking = false;
  private startT = 0;
  private peakT = 0;
  private peakW = 0;
  private peakSample: MotionSample | null = null;
  private lastT = -Infinity;
  private cooldownUntil = -Infinity;
  private armed = true; // false during a swing and its cooldown: motion must calm down first
  private lastRateValue = 0;
  private powerRef: number;
  private gravity: { x: number; y: number; z: number } = { x: 0, y: SWING.gravityFallback, z: 0 };

  constructor(powerRef: number = SWING.powerRefDegPerSec) {
    this.powerRef = powerRef;
  }

  get powerReference(): number {
    return this.powerRef;
  }

  /** Set the reference rotation speed from the user's calibration swings. Too-small values are ignored. */
  setPowerReference(ref: number): void {
    if (Number.isFinite(ref) && ref > SWING.minPeak) this.powerRef = ref;
  }

  /** Rotation speed of the last sample (deg/s), for the live power bar. */
  get lastRate(): number {
    return this.lastRateValue;
  }

  get isTracking(): boolean {
    return this.tracking;
  }

  /** Feed one motion sample. Returns a swing when the gesture just completed. */
  push(s: MotionSample): SwingEvent | null {
    this.lastT = Math.max(this.lastT, s.t);
    this.buf.push(s);
    const cutoff = s.t - SWING.bufferMs;
    while (this.buf.length > 0 && this.buf[0].t < cutoff) this.buf.shift();

    const w = Math.hypot(s.rx, s.ry, s.rz);
    this.lastRateValue = w;

    if (!this.tracking) {
      if (w < SWING.endDegPerSec) {
        this.armed = true;
      } else if (this.armed && w >= SWING.startDegPerSec) {
        if (s.t >= this.cooldownUntil) {
          this.armed = false;
          this.tracking = true;
          this.startT = s.t;
          this.peakT = s.t;
          this.peakW = w;
          this.peakSample = s;
          this.gravity = this.estimateGravity(s.t);
        } else {
          // A gesture during the cooldown is ignored as a whole, until the motion calms down.
          this.armed = false;
        }
      }
      return null;
    }

    if (w > this.peakW) {
      this.peakW = w;
      this.peakT = s.t;
      this.peakSample = s;
    }
    if (w < SWING.endDegPerSec || s.t - this.startT > SWING.maxSwingMs) {
      return this.finish(s.t);
    }
    return null;
  }

  /** Call regularly: closes a swing when motion events stop arriving (the phone is still). */
  flush(tNow: number): SwingEvent | null {
    if (!this.tracking) return null;
    if (tNow - this.lastT >= SWING.staleMs || tNow - this.startT > SWING.maxSwingMs) {
      return this.finish(this.lastT);
    }
    return null;
  }

  private estimateGravity(t: number): { x: number; y: number; z: number } {
    // Calm window just before the swing started: acceleration there is mostly gravity.
    let x = 0;
    let y = 0;
    let z = 0;
    let n = 0;
    for (const s of this.buf) {
      if (s.t >= t - 250 && s.t <= t - 20) {
        x += s.ax;
        y += s.ay;
        z += s.az;
        n++;
      }
    }
    if (n < 3) return { x: 0, y: SWING.gravityFallback, z: 0 };
    return { x: x / n, y: y / n, z: z / n };
  }

  private finish(endT: number): SwingEvent | null {
    const peak = this.peakSample;
    const peakT = this.peakT;
    const peakW = this.peakW;
    this.tracking = false;
    this.peakSample = null;
    if (!peak || peakW < SWING.minPeak) return null;
    // One swing per gesture: after a swing completes, ignore new ones for the cooldown.
    this.cooldownUntil = endT + SWING.cooldownMs;
    const durationMs = Math.max(0, endT - this.startT);

    // Linear acceleration around the peak: measured acceleration minus the gravity baseline.
    let lx = 0;
    let ly = 0;
    let lz = 0;
    let n = 0;
    for (const s of this.buf) {
      if (s.t >= peakT - 25 && s.t <= peakT + 25) {
        lx += s.ax - this.gravity.x;
        ly += s.ay - this.gravity.y;
        lz += s.az - this.gravity.z;
        n++;
      }
    }
    if (n > 0) {
      lx /= n;
      ly /= n;
      lz /= n;
    }
    const lin = Math.hypot(lx, ly, lz);
    const elevation = lin > 0.8 ? clamp(ly / lin, -1, 1) : 0;
    const direction = lin > 0.8 ? clamp(lx / lin, -1, 1) : 0;
    const faceRoll = clamp(peak.ry / peakW, -1, 1);
    const power = clamp(peakW / this.powerRef, 0, 1);
    return {
      tPeak: peakT,
      power,
      direction,
      elevation,
      faceRoll,
      shot: classifyShot(elevation, power, durationMs),
      peakRate: peakW,
      durationMs,
    };
  }
}
