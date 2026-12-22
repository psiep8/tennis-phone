// Stroke choice for the character animation. Pure TS: no DOM, no three.js.
// The sim latches the stroke name when a swing starts (match.ts); the character follows the sim.
import { STROKE } from '../config.ts';
import type { SwingType } from '../net/protocol.ts';

export const STROKE_NAMES = [
  'serve',
  'forehand',
  'forehandSlice',
  'backhand1',
  'backhand2',
  'backhandSlice',
  'smash',
  'volleyFh',
  'volleyBh',
  'recover',
] as const;
export type StrokeName = (typeof STROKE_NAMES)[number];

export type StrokeInput = {
  serve: boolean; // the swing is a serve
  ballY: number; // ball height at swing start (m)
  ballZ: number; // ball lateral offset in character space (m), + = right side (forehand for a right-hander)
  bounces: number; // bounces since the last hit at swing start (0 = volley)
  shot: SwingType; // shot type chosen by the gesture/keys (slice, drop, ...)
  backhand: 1 | 2; // hands on the backhand
};

/**
 * Pick the stroke animation, in this order:
 * serve, smash (ball above 1.8 m), volley (no bounce), recover (ball > 0.85 m to the side),
 * slice/drop (forehand or backhand slice), backhand (one or two hands), forehand.
 */
export function chooseStroke(s: StrokeInput): StrokeName {
  if (s.serve) return 'serve';
  const right = s.ballZ >= 0;
  if (s.ballY > STROKE.smashHeight) return 'smash';
  if (s.bounces === 0) return right ? 'volleyFh' : 'volleyBh';
  if (Math.abs(s.ballZ) > STROKE.recoverLateral) return 'recover';
  if (s.shot === 'slice' || s.shot === 'drop') return right ? 'forehandSlice' : 'backhandSlice';
  if (!right) return s.backhand === 1 ? 'backhand1' : 'backhand2';
  return 'forehand';
}

/** Racket side at impact: +1 right (forehand), -1 left (backhand); recover follows the ball side. */
export function strokeSide(stroke: StrokeName, ballZ: number): 1 | -1 {
  if (stroke === 'backhand1' || stroke === 'backhand2' || stroke === 'backhandSlice' || stroke === 'volleyBh') return -1;
  if (stroke === 'recover') return ballZ >= 0 ? 1 : -1;
  return 1;
}
