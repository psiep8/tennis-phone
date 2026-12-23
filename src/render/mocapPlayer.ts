// Mocap stroke playback in the match (MOVIMENTI-E-STADI.md, M3): timing, blending and contact IK.
// Reads public/mocap/strokes.json (built by tools/mocap/build_clips.py). Pure frame math, no three.js.
import { PLAYER, SERVE } from '../config.ts';
import type { StrokeName } from '../sim/stroke.ts';
import { strokeSide } from '../sim/stroke.ts';
import { contactTarget, ease } from './anim.ts';
import { mixFrames, sampleStroke, type ClipSet, type Frame } from './mocapClips.ts';

const MIX = 0.12; // cross-fade between states (s)
const PREP_START = 0.7; // start the preparation when the ball is closer than this (s)
const PREP_WAIT = 0.3; // hold the racket back at this distance from impact (s)

// Stroke -> clip in strokes.json. Slice uses the base clip with a small arm correction (see sliceTweak).
const CLIPS: Record<StrokeName, string | null> = {
  serve: 'serve', forehand: 'forehand', forehandSlice: 'forehand', backhand1: 'backhand1', backhand2: 'backhand2',
  backhandSlice: 'backhand1', smash: 'smash', volleyFh: 'volleyFh', volleyBh: 'volleyBh', recover: null,
};
const AFTER: Record<string, number> = { forehand: 0.7, backhand1: 0.7, backhand2: 0.7, serve: 0.7, smash: 0.7, volleyFh: 0.5, volleyBh: 0.5 };
const BEFORE: Record<string, number> = { forehand: 0.9, backhand1: 0.9, backhand2: 0.9, serve: 1.5, smash: 1.1, volleyFh: 0.6, volleyBh: 0.6 };

export type MocapRequest = {
  t: number; x: number; z: number; facing: 1 | -1; backhand: 1 | 2;
  swingT: number; serveT: number; incoming: boolean; stroke: StrokeName;
  ball: { x: number; y: number; z: number };
};
export type MocapResult = { frame: Frame | null; blend: number };
export type MocapDriver = { update(req: MocapRequest): MocapResult };

export async function loadStrokes(url: string): Promise<ClipSet | null> {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    return (await r.json()) as ClipSet;
  } catch {
    return null;
  }
}

// Two-bone IK in joint space: move the wrist toward `target` (limited), keeping arm lengths; tip follows the wrist.
function aimArm(f: Frame, p: 'r' | 'l', target: number[], w: number, maxMove: number): void {
  const S = f[`${p}Shoulder`], E = f[`${p}Elbow`], W = f[`${p}Wrist`], T = f[`${p}Tip`];
  if (!S || !E || !W || w <= 0) return;
  const dx = target[0] - W[0], dy = target[1] - W[1], dz = target[2] - W[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-6) return;
  const move = Math.min(dist, maxMove) * w;
  const L1 = Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]);
  const L2 = Math.hypot(W[0] - E[0], W[1] - E[1], W[2] - E[2]);
  let ax = W[0] + (dx / dist) * move - S[0];
  let ay = W[1] + (dy / dist) * move - S[1];
  let az = W[2] + (dz / dist) * move - S[2];
  const ad = Math.hypot(ax, ay, az) || 1e-6;
  ax /= ad; ay /= ad; az /= ad;
  const d = Math.min(Math.max(ad, Math.abs(L1 - L2) + 0.01), L1 + L2 - 0.005);
  const nw: [number, number, number] = [S[0] + ax * d, S[1] + ay * d, S[2] + az * d];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const ex = E[0] - S[0], ey = E[1] - S[1], ez = E[2] - S[2];
  const dot = ex * ax + ey * ay + ez * az;
  let px = ex - ax * dot, py = ey - ay * dot, pz = ez - az * dot;
  const pl = Math.hypot(px, py, pz) || 1e-6;
  px /= pl; py /= pl; pz /= pl;
  f[`${p}Elbow`] = [S[0] + ax * a + px * h, S[1] + ay * a + py * h, S[2] + az * a + pz * h];
  f[`${p}Wrist`] = nw;
  if (T) f[`${p}Tip`] = [T[0] + nw[0] - W[0], T[1] + nw[1] - W[1], T[2] + nw[2] - W[2]];
}

// Aim the right arm so the racket HEAD (rTip) points at `target` (upright character space: x forward, y up, z right).
// The capture and our model differ in proportions, so only the direction from the shoulder is copied: the tip
// keeps the captured reach from the shoulder. The wrist is then moved toward the point that puts the tip there.
const SHOULDER_R: [number, number, number] = [0, 1.45, 0.2]; // upright right shoulder in character space (m)
function aimTip(f: Frame, target: [number, number, number], w: number, maxMove: number): void {
  const S = f.rShoulder, W = f.rWrist, T = f.rTip;
  if (!S || !W || !T || w <= 0 || !f.rElbow) return;
  const ax = target[0] - SHOULDER_R[0], ay = target[1] - SHOULDER_R[1], az = target[2] - SHOULDER_R[2];
  const al = Math.hypot(ax, ay, az) || 1;
  const reach = Math.hypot(T[0] - S[0], T[1] - S[1], T[2] - S[2]);
  const tx = S[0] + (ax / al) * reach, ty = S[1] + (ay / al) * reach, tz = S[2] + (az / al) * reach;
  // Racket direction (wrist -> tip) is kept, so moving the wrist by D moves the tip by the same D.
  aimArm(f, 'r', [tx - (T[0] - W[0]), ty - (T[1] - W[1]), tz - (T[2] - W[2])], w, maxMove);
}

// Handle point where the left hand grips, just above the right hand: 0.12 m along the shaft from the right wrist.
function gripPoint(f: Frame): [number, number, number] {
  const W = f.rWrist!, T = f.rTip;
  if (!T) return [W[0], W[1], W[2]];
  const len = Math.hypot(T[0] - W[0], T[1] - W[1], T[2] - W[2]) || 1;
  return [W[0] + ((T[0] - W[0]) / len) * 0.12, W[1] + ((T[1] - W[1]) / len) * 0.12, W[2] + ((T[2] - W[2]) / len) * 0.12];
}

// Two-handed backhand: the left hand stays on the handle for the whole stroke (doc 1.10 n. 2). In the capture
// the left wrist floats 13-19 cm off the handle. When the left arm cannot reach the handle (follow-through),
// the right hand brings the racket toward the left shoulder until both hands meet.
function twoHands(f: Frame): void {
  if (!f.rWrist || !f.lWrist || !f.lElbow) return;
  for (let i = 0; i < 2; i++) {
    const g = gripPoint(f);
    aimArm(f, 'l', g, 1, 0.35);
    const L = f.lWrist!;
    const dx = L[0] - g[0], dy = L[1] - g[1], dz = L[2] - g[2];
    const gap = Math.hypot(dx, dy, dz);
    if (gap < 0.01) return;
    // Move the right hand (racket included) by the missing gap toward the left hand, then re-aim the left.
    const W = f.rWrist!;
    aimArm(f, 'r', [W[0] + dx, W[1] + dy, W[2] + dz], 1, 0.25);
  }
  aimArm(f, 'l', gripPoint(f), 1, 0.35);
}

// Slice adaptation (doc 1.3): high preparation, low and forward exit, same base clip.
function sliceTweak(f: Frame, fromImpact: number): Frame {
  const g: Frame = { ...f };
  const up = Math.min(Math.max(-fromImpact / 0.5, 0), 1) * 0.28;
  const down = Math.min(Math.max((fromImpact - 0.12) / 0.35, 0), 1);
  for (const j of ['rElbow', 'rWrist', 'rTip']) {
    const p = g[j];
    if (p) g[j] = [p[0] + 0.22 * down, p[1] + up - 0.45 * down, p[2]];
  }
  return g;
}

export function createMocapDriver(set: ClipSet): MocapDriver {
  let mode: 'idle' | 'prep' | 'swing' | 'serve' = 'idle';
  let clip = '';
  let lastFrame: Frame | null = null;
  let mixFrom: Frame | null = null;
  let mixT0 = -1;
  let fromImpact = 0;
  let prepFrom = -PREP_WAIT;
  let enterT = -1;
  let exitT = -1;
  let prevT = -1;
  let prevBall: { x: number; y: number; z: number } | null = null;
  let bvx = 0;

  const toIdle = (t: number): void => {
    if (mode !== 'idle') {
      mode = 'idle';
      clip = '';
      mixFrom = null;
      mixT0 = -1;
      lastFrame = null;
      exitT = t;
    }
  };
  const start = (next: typeof mode, name: string, t: number): void => {
    if (mode !== next || clip !== name) {
      if (lastFrame) {
        mixFrom = lastFrame;
        mixT0 = t;
      }
      mode = next;
      clip = name;
    }
  };
  const predict = (r: MocapRequest): string => {
    const bz = (r.ball.z - r.z) * r.facing;
    if (r.ball.y > 1.8) return 'smash';
    if (bz >= 0) return 'forehand';
    return r.backhand === 1 ? 'backhand1' : 'backhand2';
  };

  return {
    update(r: MocapRequest): MocapResult {
      const dt = prevT >= 0 ? Math.min(Math.max(r.t - prevT, 0), 0.1) : 0;
      if (prevBall && dt > 1e-4 && dt < 0.2) bvx = (r.ball.x - prevBall.x) / dt;
      else if (!prevBall) bvx = 0;
      prevT = r.t;
      prevBall = { ...r.ball };

      const contactX = r.x + r.facing * PLAYER.contactX;
      const tc = bvx !== 0 ? (contactX - r.ball.x) / bvx : -1;

      if (r.swingT >= 0) {
        const name = CLIPS[r.stroke];
        if (!name) toIdle(r.t);
        else {
          start('swing', name, r.t);
          fromImpact = r.swingT - PLAYER.swing.contactSweet;
        }
      } else if (mode === 'swing' && clip) {
        fromImpact += dt;
        if (fromImpact >= (AFTER[clip] ?? 0.7)) toIdle(r.t);
      } else if (r.serveT >= 0) {
        start('serve', 'serve', r.t);
      } else if (r.incoming && tc > 0 && tc < PREP_START) {
        start('prep', predict(r), r.t);
        prepFrom = -Math.max(tc, PREP_WAIT);
      } else {
        toIdle(r.t);
      }

      let frame: Frame | null = null;
      if (mode === 'swing' && clip) {
        frame = sampleStroke(set, clip, fromImpact);
        if (r.stroke === 'forehandSlice' || r.stroke === 'backhandSlice') frame = sliceTweak(frame, fromImpact);
        if (Math.abs(fromImpact) < 0.1) {
          const bz = (r.ball.z - r.z) * r.facing;
          const w = 1 - Math.abs(fromImpact) / 0.1;
          if (r.stroke === 'serve') {
            // launchServe() puts the serve contact at 0.3 m in front, SERVE.hitHeight high, on the centre line.
            aimTip(frame, [0.3, SERVE.hitHeight, 0], w, 0.35);
          } else {
            const side = strokeSide(r.stroke, bz);
            const ct = contactTarget(side, r.ball.y, bz);
            // contactTarget caps the height at 2.1 m (old rig reach); the smash is played above that.
            if (r.stroke === 'smash') ct.y = Math.max(ct.y, Math.min(r.ball.y, 2.35));
            aimTip(frame, [ct.x, ct.y, ct.z], w, 0.35);
          }
        }
        if (r.stroke === 'backhand2') twoHands(frame);
      } else if (mode === 'prep' && clip) {
        frame = sampleStroke(set, clip, Math.max(prepFrom, -BEFORE[clip]));
        if (clip === 'backhand2') twoHands(frame);
      } else if (mode === 'serve' && clip) {
        const e = ease(Math.min(Math.max(r.serveT / 0.7, 0), 1));
        frame = sampleStroke(set, 'serve', -1.4 + 0.9 * e);
      }

      if (frame) {
        if (mixFrom) {
          const u = ease((r.t - mixT0) / MIX);
          if (u >= 1) {
            mixFrom = null;
            mixT0 = -1;
          } else frame = mixFrames(mixFrom, frame, u);
        }
        if (enterT < 0) enterT = r.t;
        exitT = -1;
        lastFrame = frame;
        return { frame, blend: Math.min(Math.max((r.t - enterT) / MIX, 0), 1) };
      }
      if (enterT >= 0 && exitT < 0) exitT = r.t;
      return { frame: null, blend: exitT >= 0 ? Math.min(Math.max((r.t - exitT) / MIX, 0), 1) : 1 };
    },
  };
}
