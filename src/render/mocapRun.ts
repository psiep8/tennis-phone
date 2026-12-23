// M4 run: mocap gait clips (gait.json) blended by direction, phase driven by distance travelled
// (MOVIMENTI-E-STADI.md 1.7). Pure frame math, no three.js.
import { clipSeconds, mixFrames, sampleClip, sampleStroke, withArms, type ClipSet, type Frame } from './mocapClips.ts';

export const RUN_MIN_SPEED = 0.3; // below this (m/s) the character stays in the ready stance
export const RUN_MAX_CADENCE = 2; // fastest playback of a clip relative to its captured speed
const FADE_OUT = 2.6; // cadence where the procedural step takes over completely
const FADE_SPAN = 0.6; // cadence span of that crossfade

type Dir = 'fwd' | 'right' | 'back' | 'left';
const DIRS: Dir[] = ['fwd', 'right', 'back', 'left']; // counter-clockwise from forward; +z (right) at +90 degrees

/** Clip for one cardinal direction at a given speed (m/s): slow walk, jog or sprint. */
function pickClip(set: ClipSet, dir: Dir, speed: number): string {
  const has = (n: string): boolean => !!set.clips[n];
  const first = (names: string[]): string => names.find(has) ?? '';
  if (dir === 'fwd') return speed < 1.6 ? first(['walkFwd', 'jogFwd']) : speed < 6.3 ? first(['jogFwd', 'sprintFwd']) : first(['sprintFwd', 'jogFwd']);
  if (dir === 'back') return speed < 0.8 ? first(['walkBack', 'jogBack']) : first(['jogBack', 'walkBack']);
  const side = dir === 'right' ? ['Right', 'Left'] : ['Left', 'Right']; // jogLeft/walkLeft come mirrored from the right ones
  return speed < 0.8 ? first([`walk${side[0]}`, `jog${side[0]}`, `walk${side[1]}`]) : first([`jog${side[0]}`, `walk${side[0]}`, `jog${side[1]}`]);
}

export type RunRequest = { t: number; forward: number; right: number }; // speeds in the player's frame (m/s)
/** frame = mocap pose, weight = how much of it to use over the procedural step (1 = all mocap). */
export type RunResult = { frame: Frame; weight: number; moving: boolean };
export type RunDriver = { update(r: RunRequest): RunResult };

export function createRunDriver(gait: ClipSet, strokes: ClipSet): RunDriver {
  const ready = sampleStroke(strokes, 'volleyBh', -0.6); // racket in front, free hand on the throat
  let phase = 0; // 0..1 inside one gait cycle
  let prevT = -1;

  return {
    update(r) {
      const dt = prevT >= 0 ? Math.min(Math.max(r.t - prevT, 0), 0.1) : 0;
      prevT = r.t;
      const speed = Math.hypot(r.forward, r.right);
      const moving = speed >= RUN_MIN_SPEED;
      if (!moving) return { frame: ready, weight: 0, moving: false };

      // Two nearest cardinal directions: blend their clips by angle.
      const quarter = Math.PI / 2;
      const a = ((Math.atan2(r.right, r.forward) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const sector = Math.floor(a / quarter) % 4;
      const u = a / quarter - Math.floor(a / quarter);
      const na = pickClip(gait, DIRS[sector]!, speed);
      const nb = pickClip(gait, DIRS[(sector + 1) % 4]!, speed);
      const ca = gait.clips[na];
      const cb = gait.clips[nb];
      if (!ca || !cb) return { frame: ready, weight: 0, moving: false };
      const da = clipSeconds(gait, ca);
      const db = clipSeconds(gait, cb);
      const sa = ca.speed ?? 1;
      const sb = cb.speed ?? 1;
      const ns = sa + (sb - sa) * u; // captured speed of the blended gait (m/s)
      const dur = da + (db - da) * u; // cycle length in seconds
      // Phase advances with the distance covered; playback never exceeds RUN_MAX_CADENCE times the capture speed.
      const used = Math.min(speed, RUN_MAX_CADENCE * ns);
      phase = (phase + (used * dt) / (ns * dur)) % 1;
      const fa = sampleClip(gait, na, phase * da, true);
      const fb = u > 1e-4 ? sampleClip(gait, nb, phase * db, true) : fa;
      const frame = withArms(mixFrames(fa, fb, u), ready);
      // Faster than the clip can run: hand over to the procedural cross steps (weight fades to 0 at FADE_OUT).
      const weight = Math.min(1, Math.max(0, (FADE_OUT * ns - speed) / (FADE_SPAN * ns)));
      return { frame, weight, moving: true };
    },
  };
}
