// Character animation math: pure functions (no three.js). The sim decides, the character follows.
// Canonical frame: origin at the feet, +x forward (toward the net), +y up, +z to the character's right.
import { PLAYER } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import type { StrokeName } from '../sim/stroke.ts';

export type Vec3 = { x: number; y: number; z: number };
// Measurements of the realistic 1.80 m human rig (see human.ts), so the IK reaches real joints.
export const BODY = { hipY: 0.984, shoulderUp: 0.413, shoulderZ: 0.212 };
export const ARM = { upper: 0.252, lower: 0.256, racket: 0.42 }; // elbow to racket sweet spot = lower + racket
export const LEG = { thigh: 0.381, shin: 0.392, hipZ: 0.096 };
export const HOP_TIME = 0.24; // split-step hop (s)
export const CROSS_STEP_SPEED = 4; // m/s: above this lateral speed the side steps become cross steps

export type ArmPose = { yaw: number; tilt: number; elbow: number };
export type LegPose = { hip: number; roll: number; knee: number };
export type Torso = { lean: number; twist: number; roll: number };
export type Pose = {
  rootY: number; // vertical offset of the body so the feet stay on the ground
  torsoLean: number; // + = lean forward
  torsoTwist: number; // + = turn to the right side
  torsoRoll: number; // + = lean to the right side
  headPitch: number; // + = look up
  headYaw: number; // + = look right
  armR: ArmPose; // racket arm
  armL: ArmPose;
  legR: LegPose;
  legL: LegPose;
};
export type Mood = 'none' | 'celebrate' | 'down' | 'tired'; // 'tired' (F8): bent over, breathing between points

export type AnimInput = {
  t: number; // match time (s)
  vz: number; // lateral speed (m/s), + = moving to +z
  swingT: number; // -1 idle, else seconds since the swing started (sim time)
  swingKind: 'rally' | 'serve'; // valid while swingT >= 0
  swingSide: 1 | -1; // +1 forehand (ball on the right), -1 backhand
  stroke?: StrokeName; // latched stroke from the sim; fallback: serve or forehand/backhand2 from swingKind/swingSide
  vx?: number; // forward speed (m/s), + = toward the net (from Tappa 7)
  ballY: number; // ball height in character space (m)
  ballZ: number; // ball lateral offset in character space (m)
  serveT: number; // >= 0 while preparing the serve, else -1
  hop: number; // seconds left of the split-step hop
  mood: Mood;
  moodT: number; // seconds since the mood started
  slide?: boolean; // F9: the player is sliding toward a far ball (lunge pose)
  slideDir?: number; // F9: lateral slide direction (+ = toward +z), valid while slide
  surface?: SurfaceName; // F9: court surface (grass = low stance, small steps)
};

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const ease = (u: number): number => {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
};
export const lerp3 = (a: Vec3, b: Vec3, u: number): Vec3 => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) });

// --- Torso rotation, same order as the rig: Euler 'YXZ' = Ry(-twist) * Rx(roll) * Rz(-lean) ---
export function rotTorso(v: Vec3, lean: number, twist: number, roll: number): Vec3 {
  const cl = Math.cos(-lean);
  const sl = Math.sin(-lean);
  const x1 = v.x * cl - v.y * sl;
  const y1 = v.x * sl + v.y * cl;
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const y2 = y1 * cr - v.z * sr;
  const z2 = y1 * sr + v.z * cr;
  const cy = Math.cos(-twist);
  const sy = Math.sin(-twist);
  return { x: x1 * cy + z2 * sy, y: y2, z: -x1 * sy + z2 * cy };
}

/** Inverse of rotTorso (its transpose, since it is a rotation). */
export function rotTorsoInv(v: Vec3, lean: number, twist: number, roll: number): Vec3 {
  const cy = Math.cos(twist);
  const sy = Math.sin(twist);
  const x1 = v.x * cy + v.z * sy;
  const z1 = -v.x * sy + v.z * cy;
  const cr = Math.cos(-roll);
  const sr = Math.sin(-roll);
  const y2 = v.y * cr - z1 * sr;
  const z2 = v.y * sr + z1 * cr;
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  return { x: x1 * cl - y2 * sl, y: x1 * sl + y2 * cl, z: z2 };
}

/**
 * Two-bone arm IK in torso space: shoulder yaw (about y), tilt (about x) and elbow bend (about x).
 * The end of the chain is the hand, or the racket sweet spot when `ext` is the racket length.
 */
export function solveArm(side: 1 | -1, target: Vec3, ext: number): ArmPose {
  const dx = target.x;
  const dy = target.y - BODY.shoulderUp;
  const dz = target.z - side * BODY.shoulderZ;
  const len = Math.hypot(dx, dy, dz) || 1e-6;
  const L1 = ARM.upper;
  const L2 = ARM.lower + ext;
  const d = clamp(len, Math.abs(L2 - L1) + 0.02, L1 + L2 - 0.003);
  const k = d / len;
  const nx = dx * k;
  const ny = dy * k;
  const nz = dz * k;
  const tilt0 = Math.acos(clamp(-ny / d, -1, 1));
  const sinT = Math.sin(tilt0);
  const yaw = sinT > 1e-4 ? Math.atan2(-nx, -nz) : 0;
  const alpha = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const inner = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return { yaw, tilt: tilt0 - alpha, elbow: Math.PI - inner };
}

/** Aim an arm at a point in upright character space, compensating body drop and torso rotation. */
export function aim(side: 1 | -1, target: Vec3, torso: Torso, rootY: number): ArmPose {
  const local = rotTorsoInv({ x: target.x, y: target.y - rootY - BODY.hipY, z: target.z }, torso.lean, torso.twist, torso.roll);
  return solveArm(side, local, side === 1 ? ARM.racket : 0);
}

function chainPoint(arm: ArmPose, side: 1 | -1, torso: Torso, rootY: number, ext: number): Vec3 {
  const dir = (a: number, yaw: number): Vec3 => ({ x: -Math.sin(a) * Math.sin(yaw), y: -Math.cos(a), z: -Math.sin(a) * Math.cos(yaw) });
  const d1 = dir(arm.tilt, arm.yaw);
  const d2 = dir(arm.tilt + arm.elbow, arm.yaw);
  const L1 = ARM.upper;
  const L2 = ARM.lower + ext;
  const local = {
    x: L1 * d1.x + L2 * d2.x,
    y: BODY.shoulderUp + L1 * d1.y + L2 * d2.y,
    z: side * BODY.shoulderZ + L1 * d1.z + L2 * d2.z,
  };
  const r = rotTorso(local, torso.lean, torso.twist, torso.roll);
  return { x: r.x, y: r.y + BODY.hipY + rootY, z: r.z };
}

/** Forward kinematics for one arm pose: end of the chain (hand, or sweet spot with ext = racket length). */
export function armPoint(arm: ArmPose, side: 1 | -1, torso: Torso, rootY: number, ext = 0): Vec3 {
  return chainPoint(arm, side, torso, rootY, ext);
}

/** Forward kinematics: where the racket sweet spot is (upright character space) for a pose. */
export function racketPoint(pose: Pose, side: 1 | -1): Vec3 {
  const arm = side === 1 ? pose.armR : pose.armL;
  const torso: Torso = { lean: pose.torsoLean, twist: pose.torsoTwist, roll: pose.torsoRoll };
  return chainPoint(arm, side, torso, pose.rootY, side === 1 ? ARM.racket : 0);
}

/** Wrist / hand point of one arm (no racket extension), upright character space. */
export function handPoint(pose: Pose, side: 1 | -1): Vec3 {
  const arm = side === 1 ? pose.armR : pose.armL;
  const torso: Torso = { lean: pose.torsoLean, twist: pose.torsoTwist, roll: pose.torsoRoll };
  return chainPoint(arm, side, torso, pose.rootY, 0);
}

/** Where the racket should meet the ball (upright character space), kept inside the arm's reach. */
export function contactTarget(side: 1 | -1, ballY: number, ballZ: number): Vec3 {
  return {
    x: PLAYER.contactX,
    y: clamp(ballY, 0.55, 2.1),
    z: side * clamp(side * ballZ, 0.1, 0.55),
  };
}

const legDrop = (l: LegPose): number => LEG.thigh * Math.cos(l.hip) + LEG.shin * Math.cos(l.hip - l.knee);

/** Body height so that the lowest foot touches the ground (+ an optional hop). */
export function groundOffset(r: LegPose, l: LegPose, extra = 0): number {
  return Math.min(legDrop(r), legDrop(l)) - (LEG.thigh + LEG.shin) + extra;
}

export function mixPose(a: Pose, b: Pose, u: number): Pose {
  const mixArm = (x: ArmPose, y: ArmPose): ArmPose => ({ yaw: lerp(x.yaw, y.yaw, u), tilt: lerp(x.tilt, y.tilt, u), elbow: lerp(x.elbow, y.elbow, u) });
  const mixLeg = (x: LegPose, y: LegPose): LegPose => ({ hip: lerp(x.hip, y.hip, u), roll: lerp(x.roll, y.roll, u), knee: lerp(x.knee, y.knee, u) });
  return {
    rootY: lerp(a.rootY, b.rootY, u),
    torsoLean: lerp(a.torsoLean, b.torsoLean, u),
    torsoTwist: lerp(a.torsoTwist, b.torsoTwist, u),
    torsoRoll: lerp(a.torsoRoll, b.torsoRoll, u),
    headPitch: lerp(a.headPitch, b.headPitch, u),
    headYaw: lerp(a.headYaw, b.headYaw, u),
    armR: mixArm(a.armR, b.armR),
    armL: mixArm(a.armL, b.armL),
    legR: mixLeg(a.legR, b.legR),
    legL: mixLeg(a.legL, b.legL),
  };
}
