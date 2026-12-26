// Motion-capture clips: loading and sampling (pure, no three.js). Data built by tools/mocap/build_clips.py.
// Canonical frame: +x forward, +y up, +z right. Stored in millimetres, sampled here in metres.

export type Clip = { frames: number[][]; impact?: number; duration?: number; speed?: number };
export type ClipSet = { fps: number; joints: string[]; clips: Record<string, Clip> };
export type Frame = Record<string, [number, number, number]>;

export const clipSeconds = (set: ClipSet, clip: Clip): number => (clip.frames.length - 1) / set.fps;

/** Joint positions at time t (seconds). Loops wrap around; one-shot clips clamp at both ends. */
export function sampleClip(set: ClipSet, name: string, t: number, loop = false): Frame {
  const clip = set.clips[name];
  if (!clip) throw new Error(`Unknown clip ${name}`);
  const last = clip.frames.length - 1;
  let f = t * set.fps;
  f = loop ? ((f % last) + last) % last : Math.max(0, Math.min(last, f));
  const i = Math.min(last - 1, Math.floor(f));
  const k = f - i;
  const a = clip.frames[i];
  const b = clip.frames[i + 1];
  const out: Frame = {};
  set.joints.forEach((joint, j) => {
    const at = (c: number): number => (a[j * 3 + c] + (b[j * 3 + c] - a[j * 3 + c]) * k) / 1000;
    out[joint] = [at(0), at(1), at(2)];
  });
  return out;
}

/** Sample a stroke by time relative to ball contact: 0 = impact, negative = preparation. */
export const sampleStroke = (set: ClipSet, name: string, fromImpact: number): Frame =>
  sampleClip(set, name, (set.clips[name]?.impact ?? 0) + fromImpact);

export function mixFrames(a: Frame, b: Frame, k: number): Frame {
  const out: Frame = {};
  for (const j of Object.keys(a)) {
    const p = a[j];
    const q = b[j] ?? p;
    out[j] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  }
  return out;
}

const ARMS = ['lShoulder', 'lElbow', 'lWrist', 'rShoulder', 'rElbow', 'rWrist', 'rTip'];

/** Legs and torso from `moving`, arms from `ready` (a tennis player runs with the racket held in front). */
export function withArms(moving: Frame, ready: Frame): Frame {
  const out: Frame = { ...moving };
  // Turn the ready arms with the hips of the moving body. The shoulder line is not used: the arm swing of a
  // gait clip moves it by tens of degrees each stride and would wave the racket left and right.
  const heading = (f: Frame): number => Math.atan2(f.rHip[0] - f.lHip[0], f.rHip[2] - f.lHip[2]);
  const turn = heading(moving) - heading(ready);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  for (const j of ARMS) {
    const p = ready[j];
    if (!p) continue;
    const x = p[0] - ready.neck[0];
    const z = p[2] - ready.neck[2];
    out[j] = [moving.neck[0] + x * c + z * s, p[1] - ready.neck[1] + moving.neck[1], moving.neck[2] - x * s + z * c];
  }
  return out;
}

const LEG_JOINT = /^[lr](Hip|Knee|Ankle|Heel|Toe)/;

/**
 * Stroke on the upper body, run on the legs: a player who prepares a shot while still moving keeps stepping.
 * u = 0 keeps the stroke frame, u = 1 takes hips and legs from the run frame and carries the upper body with them.
 */
export function withLegs(stroke: Frame, run: Frame, u: number): Frame {
  if (u <= 0 || !stroke.hips || !run.hips) return stroke;
  const shift = [0, 1, 2].map((i) => run.hips[i] - stroke.hips[i]);
  const moved: Frame = {};
  for (const [j, p] of Object.entries(stroke)) {
    moved[j] = LEG_JOINT.test(j) ? (run[j] ?? p) : [p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]];
  }
  return mixFrames(stroke, moved, Math.min(u, 1));
}
