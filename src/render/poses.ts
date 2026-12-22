// Character poses: swing, serve stance, idle/run/hop and moods. Pure math on top of anim.ts.
import { PLAYER, SERVE } from '../config.ts';
import {
  HOP_TIME,
  aim,
  clamp,
  contactTarget,
  ease,
  groundOffset,
  lerp,
  lerp3,
  mixPose,
  type AnimInput,
  type LegPose,
  type Pose,
  type Torso,
  type Vec3,
} from './anim.ts';

// Keypoints of a swing: start (chambered), impact, finish. All in upright character space.
// Ready stance: the racket head is held up in front (chest height), the free hand in front of the hip.
const READY_R: Vec3 = { x: 0.62, y: 1.42, z: 0.32 };
const READY_L: Vec3 = { x: 0.3, y: 1.05, z: -0.26 };
const CHAMBER_FH: Vec3 = { x: -0.22, y: 1.05, z: 0.66 };
const FINISH_FH: Vec3 = { x: 0.24, y: 1.68, z: -0.34 };
const CHAMBER_BH: Vec3 = { x: 0.0, y: 1.0, z: -0.66 };
const FINISH_BH: Vec3 = { x: 0.34, y: 1.58, z: 0.4 };
const SRV_START: Vec3 = { x: -0.18, y: 1.25, z: 0.42 };
const SRV_IMPACT: Vec3 = { x: 0.3, y: SERVE.hitHeight, z: 0.02 };
const SRV_FINISH: Vec3 = { x: 0.36, y: 0.8, z: -0.4 };
const L_FH = { a: { x: 0.34, y: 1.1, z: 0.0 }, b: { x: 0.3, y: 1.08, z: -0.22 }, c: { x: 0.05, y: 1.15, z: -0.42 } };
const L_BH = { a: { x: 0.42, y: 1.05, z: -0.35 }, b: { x: 0.3, y: 1.1, z: -0.05 }, c: { x: -0.05, y: 1.2, z: 0.3 } };
const L_SRV = { a: { x: 0.3, y: 1.9, z: -0.02 }, b: { x: 0.26, y: 0.95, z: -0.38 }, c: { x: 0.2, y: 0.9, z: -0.36 } };

/** Rally or serve swing. The impact frame is exactly at swingT = contactSweet (sim contact time). */
function swingPose(inp: AnimInput): Pose {
  const sw = PLAYER.swing;
  const t1 = sw.contactSweet;
  const t2 = t1 + 0.13; // follow-through ends here
  const t3 = sw.duration; // back to ready
  const t = inp.swingT;
  const serve = inp.swingKind === 'serve';
  const side = serve ? 1 : inp.swingSide;
  const impact: Vec3 = serve ? SRV_IMPACT : contactTarget(side, inp.ballY, inp.ballZ);
  const aR = serve ? SRV_START : side > 0 ? CHAMBER_FH : CHAMBER_BH;
  const cR = serve ? SRV_FINISH : side > 0 ? FINISH_FH : FINISH_BH;
  const keyL = serve ? L_SRV : side > 0 ? L_FH : L_BH;
  const low = serve ? 0 : clamp((1.0 - impact.y) / 0.45, 0, 1); // bend the knees for low balls
  const contactTwist = side > 0 ? 0.12 : -0.3; // shoulders stay slightly open at contact
  const endTwist = serve ? -0.45 : -side * 0.5;

  let rTarget: Vec3;
  let lTarget: Vec3;
  let twist: number;
  let lean: number;
  let roll: number;
  let hip: number;
  let knee: number;
  let lift = 0; // the serve hops off the ground at impact
  if (t < t1) {
    // Wind-up to impact: the racket accelerates toward the contact point.
    const e = ease(t / t1);
    rTarget = lerp3(aR, impact, e);
    lTarget = lerp3(keyL.a, keyL.b, e);
    const k = 1 - e;
    twist = lerp(serve ? 0.45 : side * 0.5, serve ? 0 : contactTwist, e);
    lean = serve ? lerp(-0.06, 0.26, e) : lerp(0.14, 0.26, e);
    roll = serve ? 0 : side * 0.08 * k;
    hip = serve ? lerp(0.3, 0.08, e) : 0.3 + 0.15 * low * e;
    knee = serve ? lerp(0.42, 0.1, e) : lerp(0.6, 0.52 + 0.55 * low, e);
    lift = serve ? 0.06 * e : 0;
  } else if (t < t2) {
    // Follow-through after the impact.
    const u = ease((t - t1) / (t2 - t1));
    rTarget = lerp3(impact, cR, u);
    lTarget = lerp3(keyL.b, keyL.c, u);
    twist = lerp(serve ? 0 : contactTwist, endTwist, u);
    lean = lerp(0.26, 0.14, u);
    roll = serve ? 0 : -side * 0.05 * u;
    hip = serve ? 0.22 : 0.3 + 0.15 * low * (1 - u);
    knee = serve ? 0.35 : lerp(0.52 + 0.55 * low, 0.55, u);
    lift = serve ? 0.06 * (1 - u) : 0;
  } else {
    // Relax back to the ready position.
    const v = ease((t - t2) / (t3 - t2));
    rTarget = lerp3(cR, READY_R, v);
    lTarget = lerp3(keyL.c, READY_L, v);
    twist = endTwist * (1 - v);
    lean = lerp(0.14, 0.16, v);
    roll = 0;
    hip = 0.3;
    knee = 0.55;
  }
  const legR: LegPose = { hip, roll: 0, knee };
  const legL: LegPose = { hip, roll: 0, knee };
  const rootY = groundOffset(legR, legL, lift);
  const torso: Torso = { lean, twist, roll };
  return {
    rootY,
    torsoLean: lean,
    torsoTwist: twist,
    torsoRoll: roll,
    headPitch: serve ? lerp(0.25, 0, clamp(t / t1, 0, 1)) : -0.08,
    headYaw: clamp(-twist * 0.6, -0.45, 0.45),
    armR: aim(1, rTarget, torso, rootY),
    armL: aim(-1, lTarget, torso, rootY),
    legR,
    legL,
  };
}

/** Waiting to serve: the left hand holds the ball out in front, the racket rests at the side. */
function servePose(inp: AnimInput): Pose {
  const sway = Math.sin(inp.t * 2.6) * 0.015;
  const twist = 0.08 * Math.sin(inp.t * 2.2);
  const torso: Torso = { lean: 0.1, twist, roll: 0 };
  const legR: LegPose = { hip: 0.22, roll: 0, knee: 0.42 };
  const legL: LegPose = { hip: 0.22, roll: 0, knee: 0.42 };
  const rootY = groundOffset(legR, legL);
  return {
    rootY,
    torsoLean: torso.lean,
    torsoTwist: twist,
    torsoRoll: 0,
    headPitch: 0.05,
    headYaw: -twist * 0.5,
    armR: aim(1, { x: 0.6, y: 1.3 + sway, z: 0.4 }, torso, rootY),
    armL: aim(-1, { x: 0.3, y: clamp(inp.ballY, 1.2, 2.1), z: clamp(inp.ballZ, -0.1, 0.1) }, torso, rootY),
    legR,
    legL,
  };
}

/** Idle ready stance, side shuffle while moving, and the split-step hop. */
function movePose(inp: AnimInput): Pose {
  const k = clamp(Math.abs(inp.vz) / PLAYER.speed, 0, 1);
  const dir = inp.vz >= 0 ? 1 : -1;
  const hopU = inp.hop > 0 ? clamp(1 - inp.hop / HOP_TIME, 0, 1) : 0;
  const wave = inp.hop > 0 ? Math.sin(Math.PI * hopU) : 0;
  const phi = inp.t * (6.5 + 4 * k);
  const sn = Math.sin(phi) * k;
  const lean = 0.16 + 0.06 * k + 0.05 * wave;
  const torso: Torso = { lean, twist: 0.06 * Math.sin(inp.t * 2.6) * (1 - k), roll: dir * 0.1 * k };
  const legR: LegPose = { hip: 0.3, roll: -dir * k * (0.16 + 0.2 * Math.sin(phi)) - 0.1 * wave, knee: 0.55 + k * (0.1 + 0.2 * Math.max(0, Math.sin(phi))) + 0.2 * wave };
  const legL: LegPose = { hip: 0.3, roll: -dir * k * (0.16 - 0.2 * Math.sin(phi)) + 0.1 * wave, knee: 0.55 + k * (0.1 + 0.2 * Math.max(0, -Math.sin(phi))) + 0.2 * wave };
  const rootY = groundOffset(legR, legL, 0.09 * wave);
  return {
    rootY,
    torsoLean: lean,
    torsoTwist: torso.twist,
    torsoRoll: torso.roll,
    headPitch: -0.04,
    headYaw: 0,
    armR: aim(1, { x: 0.62 + 0.03 * sn, y: 1.42 + 0.04 * wave, z: 0.32 }, torso, rootY),
    armL: aim(-1, { x: 0.3 - 0.06 * sn, y: 1.05 + 0.05 * wave, z: -0.26 - 0.03 * sn }, torso, rootY),
    legR,
    legL,
  };
}

/** Celebrate (arms up, little jumps) or disappointment (head down, slumped). */
function moodPose(inp: AnimInput): Pose {
  if (inp.mood === 'celebrate') {
    const s = Math.sin(inp.moodT * 6.5);
    const torso: Torso = { lean: -0.06, twist: 0.12 * s, roll: 0.05 * s };
    const legR: LegPose = { hip: 0.14, roll: 0.02, knee: 0.22 };
    const legL: LegPose = { hip: 0.14, roll: -0.02, knee: 0.22 };
    const rootY = groundOffset(legR, legL, Math.abs(s) * 0.09);
    return {
      rootY,
      torsoLean: torso.lean,
      torsoTwist: torso.twist,
      torsoRoll: torso.roll,
      headPitch: 0.22,
      headYaw: 0,
      armR: aim(1, { x: 0.25, y: 2.12, z: 0.5 }, torso, rootY),
      armL: aim(-1, { x: 0.18, y: 1.98, z: -0.28 }, torso, rootY),
      legR,
      legL,
    };
  }
  const torso: Torso = { lean: 0.32, twist: 0, roll: 0.04 * Math.sin(inp.moodT * 2) };
  const legR: LegPose = { hip: 0.2, roll: 0, knee: 0.35 };
  const legL: LegPose = { hip: 0.2, roll: 0, knee: 0.35 };
  const rootY = groundOffset(legR, legL);
  return {
    rootY,
    torsoLean: torso.lean,
    torsoTwist: 0,
    torsoRoll: torso.roll,
    headPitch: -0.35,
    headYaw: 0,
    armR: aim(1, { x: 0.14, y: 0.72, z: 0.3 }, torso, rootY),
    armL: aim(-1, { x: 0.14, y: 0.72, z: -0.3 }, torso, rootY),
    legR,
    legL,
  };
}

/** Pose for one frame. Swings win over serve stance, which wins over mood and locomotion. */
export function poseFor(inp: AnimInput): Pose {
  if (inp.swingT >= 0) return swingPose(inp);
  if (inp.serveT >= 0) return servePose(inp);
  const base = movePose(inp);
  if (inp.mood === 'none') return base;
  return mixPose(base, moodPose(inp), ease(inp.moodT / 0.2));
}
