// Character poses: strokes (data in strokes.ts), serve stance, idle/run/hop and moods. Pure math on anim.ts.
import { PLAYER, SERVE } from '../config.ts';
import { strokeSide, type StrokeName } from '../sim/stroke.ts';
import {
  CROSS_STEP_SPEED,
  HOP_TIME,
  aim,
  armPoint,
  clamp,
  contactTarget,
  ease,
  groundOffset,
  lerp,
  lerp3,
  mixPose,
  type AnimInput,
  type ArmPose,
  type LegPose,
  type Pose,
  type Torso,
  type Vec3,
} from './anim.ts';
import { STROKES, TROPHY_AT } from './strokes.ts';

// Ready stance: the racket head is held up in front (chest height), the free hand in front of the hip.
const READY_R: Vec3 = { x: 0.62, y: 1.42, z: 0.32 };
const READY_L: Vec3 = { x: 0.3, y: 1.05, z: -0.26 };
const SRV_IMPACT: Vec3 = { x: 0.3, y: SERVE.hitHeight, z: 0.02 };

/** Rally or serve swing. The impact frame is exactly at swingT = contactSweet (sim contact time). */
function swingPose(inp: AnimInput): Pose {
  const sw = PLAYER.swing;
  const t1 = sw.contactSweet;
  const t2 = t1 + 0.13; // follow-through ends here
  const t3 = sw.duration; // back to ready
  const t = inp.swingT;
  const serveKind = inp.swingKind === 'serve';
  const stroke: StrokeName = inp.stroke ?? (serveKind ? 'serve' : inp.swingSide > 0 ? 'forehand' : 'backhand2');
  const def = STROKES[stroke];
  const side = strokeSide(stroke, inp.ballZ);
  const m = def.mirror ? side : 1; // recover mirrors its keypoints with the ball side
  const prep: Vec3 = { x: def.prep.x, y: def.prep.y, z: def.prep.z * m };
  const finish: Vec3 = { x: def.finish.x, y: def.finish.y, z: def.finish.z * m };
  const impact: Vec3 = stroke === 'serve' ? SRV_IMPACT : contactTarget(side, inp.ballY, inp.ballZ);
  const low = stroke === 'serve' ? 0 : clamp((1.0 - impact.y) / 0.45, 0, 1); // bend the knees for low balls
  const lunge = def.lunge ?? 0;
  const liftMax = def.lift ?? 0;

  let rTarget: Vec3;
  let lTarget: Vec3;
  let twist: number;
  let lean: number;
  let roll: number;
  let hip: number;
  let knee: number;
  let lift = 0;
  let headPitch = stroke === 'serve' ? 0 : -0.08;

  if (t < t1) {
    if (def.trophy) {
      // Serve: trophy pose (racket behind the head, left hand high, knees bent) before the rise.
      const tr = def.trophy;
      const tt = t1 * TROPHY_AT;
      if (t < tt) {
        const e = ease(t / tt);
        rTarget = lerp3(prep, tr.racket, e);
        lTarget = lerp3(def.leftStart, tr.left, e);
        twist = lerp(def.twistStart, tr.twist, e);
        lean = lerp(0.14, tr.lean, e);
        roll = 0;
        hip = lerp(0.3, tr.hip, e);
        knee = lerp(0.55, tr.knee, e);
        headPitch = lerp(0.2, 0.3, e);
      } else {
        const e = ease((t - tt) / (t1 - tt));
        rTarget = lerp3(tr.racket, impact, e);
        lTarget = lerp3(tr.left, def.leftContact, e);
        twist = lerp(tr.twist, def.twistContact, e);
        lean = lerp(tr.lean, 0.26, e);
        roll = 0;
        hip = lerp(tr.hip, 0.08, e);
        knee = lerp(tr.knee, 0.1, e);
        lift = liftMax * e;
        headPitch = lerp(0.3, 0, e);
      }
    } else {
      // Wind-up to impact: the racket accelerates toward the contact point.
      const e = ease(t / t1);
      rTarget = lerp3(prep, impact, e);
      lTarget = lerp3(def.leftStart, def.leftContact, e);
      twist = lerp(def.twistStart, def.twistContact, e);
      lean = lerp(0.14, 0.26, e);
      roll = side * 0.08 * (1 - e) * (1 - lunge);
      hip = 0.3 + (0.15 * low + 0.3 * lunge) * e;
      knee = lerp(0.6, 0.52 + 0.55 * low + 0.45 * lunge, e);
      lift = liftMax * e;
    }
  } else if (t < t2) {
    // Follow-through after the impact.
    const u = ease((t - t1) / (t2 - t1));
    rTarget = lerp3(impact, finish, u);
    lTarget = lerp3(def.leftContact, def.leftFinish, u);
    twist = lerp(def.twistContact, def.twistFinish, u);
    lean = lerp(0.26, 0.14, u);
    roll = -side * 0.05 * u * (1 - lunge);
    hip = stroke === 'serve' ? 0.22 : 0.3 + (0.15 * low + 0.3 * lunge) * (1 - u);
    knee = stroke === 'serve' ? 0.35 : lerp(0.52 + 0.55 * low + 0.45 * lunge, 0.55, u);
    lift = liftMax * (1 - u);
  } else {
    // Relax back to the ready position.
    const v = ease((t - t2) / (t3 - t2));
    rTarget = lerp3(finish, READY_R, v);
    lTarget = lerp3(def.leftFinish, READY_L, v);
    twist = def.twistFinish * (1 - v);
    lean = lerp(0.14, 0.16, v);
    roll = 0;
    hip = 0.3;
    knee = 0.55;
  }
  const legR: LegPose = { hip, roll: 0, knee };
  const legL: LegPose = { hip, roll: 0, knee };
  const rootY = groundOffset(legR, legL, lift);
  const torso: Torso = { lean, twist, roll };
  const armR = aim(1, rTarget, torso, rootY);
  let armL: ArmPose;
  if (def.grip) {
    // Two-handed backhand: the left hand stays on the grip (right wrist), then releases to ready.
    const grip = armPoint(armR, 1, torso, rootY, 0);
    const target = t < t2 ? grip : lerp3(grip, READY_L, ease((t - t2) / (t3 - t2)));
    armL = aim(-1, target, torso, rootY);
  } else {
    armL = aim(-1, lTarget, torso, rootY);
  }
  return {
    rootY,
    torsoLean: lean,
    torsoTwist: twist,
    torsoRoll: roll,
    headPitch,
    headYaw: clamp(-twist * 0.6, -0.45, 0.45),
    armR,
    armL,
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

/**
 * Idle ready stance and locomotion: side steps under 4 m/s, cross steps above it,
 * forward run toward the net (vx > 0), back pedal (vx < 0) and the split-step hop.
 */
function movePose(inp: AnimInput): Pose {
  const vz = inp.vz;
  const vx = inp.vx ?? 0;
  const grass = inp.surface === 'grass'; // F9: small steps, low centre of gravity
  const small = grass ? 0.6 : 1;
  const kz = clamp(Math.abs(vz) / PLAYER.speed, 0, 1);
  const kx = clamp(Math.abs(vx) / PLAYER.speed, 0, 1);
  const dirZ = vz >= 0 ? 1 : -1;
  const dirX = vx >= 0 ? 1 : -1;
  const hopU = inp.hop > 0 ? clamp(1 - inp.hop / HOP_TIME, 0, 1) : 0;
  const wave = inp.hop > 0 ? Math.sin(Math.PI * hopU) : 0;
  const lateral = kz > 0.05 && kz >= kx;
  const along = kx > 0.05 && kx > kz;

  let legR: LegPose;
  let legL: LegPose;
  let lean = 0.16 + 0.05 * wave;
  let torsoRoll = 0;
  let twist = 0.06 * Math.sin(inp.t * 2.6);
  let step = 0; // lateral phase of the steps (-1..1), drives the arms
  const lift = 0.09 * wave;

  if (along) {
    // Running forward or pedalling backwards: alternating stride, the recovery knee bends.
    const k = kx;
    const ph = inp.t * (7 + 4 * k) * dirX;
    const sp = Math.sin(ph);
    const stride = (dirX > 0 ? 0.55 : 0.36) * small; // shorter stride going backwards, smaller on grass
    legR = { hip: 0.3 + stride * sp * k, roll: 0, knee: 0.55 + (0.14 + 0.6 * Math.max(0, -sp)) * k };
    legL = { hip: 0.3 - stride * sp * k, roll: 0, knee: 0.55 + (0.14 + 0.6 * Math.max(0, sp)) * k };
    lean += (dirX > 0 ? 0.16 : 0.02) * k;
    twist = 0;
    step = 0.8 * sp * k;
  } else {
    const k = lateral ? kz : 0;
    const ph = inp.t * (6.5 + 4 * k);
    const sp = Math.sin(ph);
    const cross = lateral && Math.abs(vz) > CROSS_STEP_SPEED;
    // Side steps: small steps under 4 m/s. Above it the trailing leg crosses in front with a wider reach.
    const spread = (cross ? 0.34 : 0.16) * k * small;
    const alt = (cross ? 0.24 : 0.2) * k * small;
    const crossHip = cross ? 0.2 * dirZ * k * small : 0;
    legR = {
      hip: 0.3 + crossHip * Math.max(0, sp),
      roll: -dirZ * (spread + alt * sp) - 0.1 * wave,
      knee: 0.55 + k * (0.1 + (cross ? 0.25 : 0.2) * Math.max(0, sp)) + 0.2 * wave,
    };
    legL = {
      hip: 0.3 + crossHip * Math.max(0, -sp),
      roll: -dirZ * (spread - alt * sp) + 0.1 * wave,
      knee: 0.55 + k * (0.1 + (cross ? 0.25 : 0.2) * Math.max(0, -sp)) + 0.2 * wave,
    };
    lean += 0.06 * k;
    torsoRoll = dirZ * (0.1 + (cross ? 0.04 : 0)) * k;
    twist = 0.06 * Math.sin(inp.t * 2.6) * (1 - k);
    step = sp * k;
  }
  if (grass) {
    // F9: knees more bent and a forward lean: the centre of gravity is low on grass.
    legR = { ...legR, hip: legR.hip + 0.12, knee: legR.knee + 0.28 };
    legL = { ...legL, hip: legL.hip + 0.12, knee: legL.knee + 0.28 };
    lean += 0.06;
  }
  const rootY = groundOffset(legR, legL, lift);
  const torso: Torso = { lean, twist, roll: torsoRoll };
  const pose: Pose = {
    rootY,
    torsoLean: lean,
    torsoTwist: twist,
    torsoRoll,
    headPitch: -0.04,
    headYaw: 0,
    armR: aim(1, { x: 0.62 - 0.06 * step, y: 1.42 + 0.04 * wave, z: 0.32 + 0.04 * step }, torso, rootY),
    armL: aim(-1, { x: 0.3 + 0.1 * step, y: 1.05 + 0.05 * wave, z: -0.26 - 0.06 * step }, torso, rootY),
    legR,
    legL,
  };
  // F9: while sliding, blend into the low lunge pose (the swing pose still wins in poseFor).
  return inp.slide ? mixPose(pose, slideLungePose(inp), 0.88) : pose;
}

/** F9 slide pose: low lunge, the leg on the slide side stretched out, racket arm out for balance. */
function slideLungePose(inp: AnimInput): Pose {
  const lead = (inp.slideDir ?? (inp.vz >= 0 ? 1 : -1)) >= 0 ? 1 : -1; // +1 = sliding toward +z (the right side)
  const wob = Math.sin(inp.t * 15) * 0.02;
  // Canonical +z is the right side; dirLeg z = -cos(hip) * sin(roll): negative roll reaches toward +z.
  const stretched: LegPose = { hip: 0.22, roll: -lead * 0.58, knee: 0.28 + wob };
  const bent: LegPose = { hip: 0.44, roll: lead * 0.1, knee: 1.25 };
  const legR = lead > 0 ? stretched : bent;
  const legL = lead > 0 ? bent : stretched;
  const rootY = groundOffset(legR, legL);
  const torso: Torso = { lean: 0.36, twist: -lead * 0.22, roll: lead * 0.24 };
  return {
    rootY,
    torsoLean: torso.lean,
    torsoTwist: torso.twist,
    torsoRoll: torso.roll,
    headPitch: -0.05,
    headYaw: lead * 0.18,
    armR: aim(1, { x: 0.46, y: 1.2 + 0.04 * wob, z: 0.66 + 0.1 * lead }, torso, rootY),
    armL: aim(-1, { x: 0.34, y: 1.04, z: -0.66 + 0.12 * lead }, torso, rootY),
    legR,
    legL,
  };
}

/** Celebrate (arms up, little jumps), disappointment (head down, slumped) or tired (F8: bent over, breathing). */
function moodPose(inp: AnimInput): Pose {
  if (inp.mood === 'tired') {
    // F8: under 30 stamina between points the player bends over with hands near the knees, chest heaving.
    const b = Math.sin(inp.moodT * 3.4);
    const torso: Torso = { lean: 0.72 + 0.05 * b, twist: 0, roll: 0.03 * Math.sin(inp.moodT * 1.7) };
    const legR: LegPose = { hip: 0.34, roll: 0.03, knee: 0.55 };
    const legL: LegPose = { hip: 0.34, roll: -0.03, knee: 0.55 };
    const rootY = groundOffset(legR, legL);
    return {
      rootY,
      torsoLean: torso.lean,
      torsoTwist: 0,
      torsoRoll: torso.roll,
      headPitch: -0.42 + 0.06 * b,
      headYaw: 0,
      armR: aim(1, { x: 0.3, y: 0.86 + 0.03 * b, z: 0.26 }, torso, rootY),
      armL: aim(-1, { x: 0.3, y: 0.86 + 0.03 * b, z: -0.26 }, torso, rootY),
      legR,
      legL,
    };
  }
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
