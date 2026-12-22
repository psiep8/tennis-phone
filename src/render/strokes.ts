// Stroke animation data: racket and free-hand keypoints for every stroke, in upright character space
// (origin at the feet, +x forward toward the net, +y up, +z to the character's right).
// Starting values: tune them by looking at the stroke screenshots (docs/screenshots/strokes).
import type { StrokeName } from '../sim/stroke.ts';
import type { Vec3 } from './anim.ts';

export type StrokeDef = {
  prep: Vec3; // racket sweet spot at the start of the swing (chamber / preparation)
  finish: Vec3; // racket sweet spot at the end of the follow-through
  twistStart: number; // torso twist at swing start (+ = turned right, rad)
  twistContact: number; // torso twist at impact
  twistFinish: number; // torso twist at the end of the follow-through
  leftStart: Vec3; // free hand at swing start
  leftContact: Vec3; // free hand at impact
  leftFinish: Vec3; // free hand at the end of the follow-through
  grip?: boolean; // two-handed backhand: the left hand stays on the grip (right wrist)
  lunge?: number; // extra knee bend and drop (recover)
  lift?: number; // feet off the ground at impact (m): serve hop, smash jump
  mirror?: boolean; // prep and finish mirror with the ball side (recover on either side)
  trophy?: {
    racket: Vec3;
    left: Vec3;
    twist: number;
    lean: number;
    hip: number;
    knee: number;
  };
};

export const TROPHY_AT = 0.45; // fraction of contactSweet when the serve reaches the trophy pose

const V = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const STROKES: Record<StrokeName, StrokeDef> = {
  forehand: {
    prep: V(-0.22, 1.05, 0.66),
    finish: V(0.24, 1.68, -0.34),
    twistStart: 0.5,
    twistContact: 0.1,
    twistFinish: -0.5,
    leftStart: V(0.34, 1.1, 0.0),
    leftContact: V(0.3, 1.08, -0.22),
    leftFinish: V(0.05, 1.15, -0.42),
  },
  forehandSlice: {
    prep: V(-0.05, 1.6, 0.6),
    finish: V(0.65, 0.9, 0.05),
    twistStart: 0.25, // little shoulder rotation on a slice
    twistContact: 0.08,
    twistFinish: -0.15,
    leftStart: V(0.3, 1.15, -0.05),
    leftContact: V(0.26, 1.1, -0.25),
    leftFinish: V(0.05, 1.15, -0.4),
  },
  backhand1: {
    prep: V(0.0, 0.85, -0.6),
    finish: V(0.35, 1.85, -0.3),
    twistStart: -0.5,
    twistContact: -0.3,
    twistFinish: 0.4,
    leftStart: V(0.12, 1.15, -0.45),
    leftContact: V(0.0, 1.1, -0.52), // left arm goes back for balance
    leftFinish: V(-0.2, 1.2, -0.35),
  },
  backhand2: {
    prep: V(-0.05, 0.95, -0.55),
    finish: V(0.04, 1.84, 0.34), // up over the right shoulder, clear of the face
    twistStart: -0.55,
    twistContact: -0.25,
    twistFinish: 0.45,
    leftStart: V(0, 0, 0), // unused: the left hand follows the grip
    leftContact: V(0, 0, 0),
    leftFinish: V(0, 0, 0),
    grip: true,
  },
  backhandSlice: {
    prep: V(-0.05, 1.65, -0.55),
    finish: V(0.65, 0.9, -0.1),
    twistStart: -0.45,
    twistContact: -0.3,
    twistFinish: 0.05, // stays sideways
    leftStart: V(0.15, 1.2, -0.45),
    leftContact: V(0.0, 1.15, -0.52),
    leftFinish: V(-0.15, 1.2, -0.4),
  },
  smash: {
    prep: V(-0.2, 1.75, 0.3),
    finish: V(0.4, 0.8, -0.35),
    twistStart: 0.35,
    twistContact: 0.0,
    twistFinish: -0.45,
    leftStart: V(0.25, 1.9, -0.08), // left hand points at the ball
    leftContact: V(0.22, 1.85, -0.05),
    leftFinish: V(0.12, 0.95, -0.38),
    lift: 0.12, // little jump
  },
  volleyFh: {
    prep: V(0.25, 1.45, 0.6), // already in front: short swing, no big wind-up
    finish: V(0.7, 1.15, 0.35),
    twistStart: 0.35,
    twistContact: 0.08,
    twistFinish: -0.15,
    leftStart: V(0.3, 1.12, 0.0),
    leftContact: V(0.3, 1.08, -0.15),
    leftFinish: V(0.15, 1.1, -0.3),
  },
  volleyBh: {
    prep: V(0.3, 1.45, -0.45),
    finish: V(0.7, 1.15, -0.25),
    twistStart: -0.4,
    twistContact: -0.2,
    twistFinish: -0.05,
    leftStart: V(0.25, 1.15, -0.3),
    leftContact: V(0.22, 1.1, -0.15),
    leftFinish: V(0.1, 1.1, 0.0),
  },
  recover: {
    prep: V(-0.1, 0.6, 0.7),
    finish: V(0.5, 1.2, 0.3),
    twistStart: 0.4,
    twistContact: 0.1,
    twistFinish: -0.25,
    leftStart: V(0.3, 0.9, -0.1),
    leftContact: V(0.3, 0.85, -0.2),
    leftFinish: V(0.1, 0.9, -0.35),
    lunge: 1, // deep lunge, knees well bent
    mirror: true,
  },
  serve: {
    prep: V(-0.18, 1.25, 0.42),
    finish: V(0.36, 0.8, -0.4),
    twistStart: 0.45,
    twistContact: 0.0,
    twistFinish: -0.45,
    leftStart: V(0.3, 1.82, -0.02),
    leftContact: V(0.26, 0.95, -0.38),
    leftFinish: V(0.2, 0.9, -0.36),
    lift: 0.06, // the serve hops off the ground at impact
    trophy: { racket: V(-0.12, 2.0, 0.22), left: V(0.3, 1.75, -0.04), twist: 0.35, lean: -0.02, hip: 0.5, knee: 1.0 },
  },
};
