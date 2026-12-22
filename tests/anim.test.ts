import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLAYER, SERVE } from '../src/config.ts';
import {
  ARM,
  BODY,
  CROSS_STEP_SPEED,
  HOP_TIME,
  contactTarget,
  handPoint,
  racketPoint,
  rotTorso,
  rotTorsoInv,
  solveArm,
  type AnimInput,
  type ArmPose,
  type Pose,
} from '../src/render/anim.ts';
import { poseFor } from '../src/render/poses.ts';
import { TROPHY_AT } from '../src/render/strokes.ts';
import { STROKE_NAMES, chooseStroke, strokeSide, type StrokeInput, type StrokeName } from '../src/sim/stroke.ts';

const base: AnimInput = {
  t: 0,
  vz: 0,
  swingT: -1,
  swingKind: 'rally',
  swingSide: 1,
  ballY: 0.95,
  ballZ: 0.35,
  serveT: -1,
  hop: 0,
  mood: 'none',
  moodT: 0,
};

const zeroArm: ArmPose = { yaw: 0, tilt: 0, elbow: 0 };

test('anim: torso rotation and its inverse cancel out', () => {
  const v = { x: 0.3, y: 0.9, z: -0.4 };
  for (const [lean, twist, roll] of [[0.2, 0.5, -0.1], [-0.3, -0.4, 0.25], [0.05, 0.02, 0.0]]) {
    const r = rotTorsoInv(rotTorso(v, lean, twist, roll), lean, twist, roll);
    assert.ok(Math.abs(r.x - v.x) < 1e-12 && Math.abs(r.y - v.y) < 1e-12 && Math.abs(r.z - v.z) < 1e-12);
    const f = rotTorso(rotTorsoInv(v, lean, twist, roll), lean, twist, roll);
    assert.ok(Math.abs(f.x - v.x) < 1e-12 && Math.abs(f.y - v.y) < 1e-12 && Math.abs(f.z - v.z) < 1e-12);
  }
});

test('anim: arm IK reaches the target and clamps unreachable points', () => {
  // Targets in torso space (upright minus the hip). The racket arm reaches further than the bare hand.
  const targets: Record<1 | -1, { x: number; y: number; z: number }[]> = {
    1: [
      { x: 0.55, y: 0.49, z: 0.4 }, // contact height
      { x: -0.2, y: 0.11, z: 0.62 },
      { x: 0.3, y: 0.26, z: -0.5 },
      { x: 0.4, y: 0.35, z: 0.45 },
    ],
    [-1]: [
      { x: 0.3, y: 0.3, z: -0.3 },
      { x: 0.25, y: 0.42, z: -0.05 },
      { x: 0.1, y: 0.2, z: -0.5 },
      { x: 0.3, y: 0.46, z: -0.33 },
    ],
  };
  for (const side of [1, -1] as const) {
    const ext = side === 1 ? ARM.racket : 0;
    for (const t of targets[side]) {
      const pose: Pose = {
        rootY: 0,
        torsoLean: 0,
        torsoTwist: 0,
        torsoRoll: 0,
        headPitch: 0,
        headYaw: 0,
        armR: side === 1 ? solveArm(1, t, ext) : zeroArm,
        armL: side === -1 ? solveArm(-1, t, ext) : zeroArm,
        legR: { hip: 0, roll: 0, knee: 0 },
        legL: { hip: 0, roll: 0, knee: 0 },
      };
      const p = racketPoint(pose, side);
      const err = Math.hypot(p.x - t.x, p.y - (t.y + BODY.hipY), p.z - t.z);
      assert.ok(err < 1e-6, `side ${side} err ${err}`);
    }
  }
  // An unreachable point far to the side gives a straight, finite arm (no NaN).
  const far = solveArm(1, { x: 0, y: 0.46, z: 3 }, ARM.racket);
  assert.ok(Number.isFinite(far.yaw) && Number.isFinite(far.tilt) && far.elbow >= 0 && far.elbow < 0.2);
});

test('anim: the racket reaches the contact point at the impact frame (forehand, backhand, serve)', () => {
  for (const side of [1, -1] as const) {
    for (const [ballY, ballZ] of [[0.45, 0.2], [0.95, 0.5], [1.5, 0.75], [0.8, 0.12]]) {
      const z = side * ballZ;
      const pose = poseFor({ ...base, swingT: PLAYER.swing.contactSweet, swingKind: 'rally', swingSide: side, ballY, ballZ: z });
      const p = racketPoint(pose, 1); // the racket is always in the right hand
      const t = contactTarget(side, ballY, z);
      const err = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
      assert.ok(err < 0.005, `side ${side} ball (${ballY}, ${ballZ}) err ${err.toFixed(4)}`);
    }
  }
  const sp = poseFor({ ...base, swingT: PLAYER.swing.contactSweet, swingKind: 'serve' });
  const q = racketPoint(sp, 1);
  const err = Math.hypot(q.x - 0.3, q.y - SERVE.hitHeight, q.z - 0.02);
  assert.ok(err < 0.02, `serve impact err ${err.toFixed(4)}`);
});

test('anim: swings chamber behind the ball side, then follow through across the body', () => {
  const fhStart = poseFor({ ...base, swingT: 0, swingKind: 'rally', swingSide: 1, ballZ: 0.4 });
  const fhEnd = poseFor({ ...base, swingT: 0.26, swingKind: 'rally', swingSide: 1, ballZ: 0.4 });
  const bhStart = poseFor({ ...base, swingT: 0, swingKind: 'rally', swingSide: -1, ballZ: -0.4 });
  const bhEnd = poseFor({ ...base, swingT: 0.26, swingKind: 'rally', swingSide: -1, ballZ: -0.4 });
  const pFh0 = racketPoint(fhStart, 1);
  const pFh1 = racketPoint(fhEnd, 1);
  const pBh0 = racketPoint(bhStart, 1);
  const pBh1 = racketPoint(bhEnd, 1);
  assert.ok(pFh0.z > 0.4 && pBh0.z < -0.4, 'chambered on the ball side');
  assert.ok(pFh1.z < -0.1, `forehand finishes across the body, z=${pFh1.z.toFixed(2)}`);
  assert.ok(pBh1.z > 0.1, `backhand finishes across the body, z=${pBh1.z.toFixed(2)}`);
  assert.ok(fhStart.torsoTwist > 0.3 && bhStart.torsoTwist < -0.3, 'wind-up twists toward the ball side');
  assert.ok(fhEnd.torsoTwist < -0.3 && bhEnd.torsoTwist > 0.3, 'follow-through twists to the other side');
  // After the swing duration the pose blends back toward the ready stance.
  const late = poseFor({ ...base, swingT: PLAYER.swing.duration - 0.001, swingKind: 'rally', swingSide: 1, ballZ: 0.4 });
  const ready = poseFor({ ...base, t: 0.001 });
  assert.ok(Math.abs(late.torsoTwist) < 0.05 && Math.abs(ready.torsoTwist) < 0.05);
});

test('anim: serve stance holds the ball, celebration lifts the arms, disappointment slumps', () => {
  const serve = poseFor({ ...base, serveT: 0.4, ballY: 1.75, ballZ: 0 });
  const handL = racketPoint(serve, -1);
  const ballErr = Math.hypot(handL.x - 0.3, handL.y - 1.75, handL.z - 0);
  assert.ok(ballErr < 0.02, `toss hand reaches the ball, err ${ballErr.toFixed(3)}`);

  const cheer = poseFor({ ...base, mood: 'celebrate', moodT: 0.6 });
  const ready = poseFor({ ...base, t: 0.05 });
  assert.ok(racketPoint(cheer, 1).y > 1.9 && racketPoint(cheer, -1).y > 1.9, 'arms up');
  const readyRacket = racketPoint(ready, 1);
  assert.ok(readyRacket.y > 1.1 && readyRacket.y < 1.6 && readyRacket.x > 0.3, 'racket held up in front in the ready stance');
  const down = poseFor({ ...base, mood: 'down', moodT: 0.6 });
  assert.ok(down.torsoLean > 0.25 && down.headPitch < -0.2, 'slumped with head down');
});

test('anim: feet stay on the ground, running shuffles the legs and the hop lifts the body', () => {
  const idle = poseFor({ ...base, t: 0.1 });
  assert.ok(idle.rootY < 0 && idle.rootY > -0.2, `crouched but on the floor, rootY=${idle.rootY.toFixed(3)}`);
  const runA = poseFor({ ...base, t: 0.1, vz: 7 });
  const runB = poseFor({ ...base, t: 0.3, vz: 7 });
  const runLeft = poseFor({ ...base, t: 0.1, vz: -7 });
  assert.ok(Math.abs(runA.legR.roll - runB.legR.roll) > 0.05, 'legs alternate while running');
  assert.ok(runA.torsoRoll > 0.05 && runLeft.torsoRoll < -0.05, 'body leans into the run');
  assert.ok(Math.abs(runLeft.legR.roll - runA.legR.roll) > 0.05, 'direction mirrors the shuffle');
  const hopMid = poseFor({ ...base, t: 0.1, hop: HOP_TIME / 2 });
  assert.ok(hopMid.rootY > idle.rootY - 0.02, 'split step raises the body');
  assert.ok(hopMid.rootY > 0, 'hop leaves the floor');
  // Sanity: no NaN in any pose field.
  for (const p of [idle, runA, hopMid]) {
    assert.ok(Object.values(p).every((v) => typeof v !== 'number' || Number.isFinite(v)));
  }
});

test('anim: every stroke brings the racket to the contact point at the impact frame', () => {
  // Same probe points as the existing impact test: low, mid, high and a narrow ball.
  const points: [number, number][] = [[0.45, 0.2], [0.95, 0.5], [1.5, 0.75], [0.8, 0.12]];
  for (const stroke of STROKE_NAMES) {
    if (stroke === 'serve') {
      const pose = poseFor({ ...base, swingKind: 'serve', stroke, swingT: PLAYER.swing.contactSweet });
      const q = racketPoint(pose, 1);
      const err = Math.hypot(q.x - 0.3, q.y - SERVE.hitHeight, q.z - 0.02);
      assert.ok(err < 0.08, `serve impact err ${err.toFixed(3)} m`);
      continue;
    }
    const probe: [number, number][] = [...points];
    if (stroke === 'smash') probe.push([1.9, 0.3], [2.05, 0.4], [2.3, 0.5]);
    if (stroke === 'volleyFh' || stroke === 'volleyBh') probe.push([1.2, 0.3], [1.35, 0.55]);
    const sides: (1 | -1)[] = stroke === 'recover' ? [1, -1] : [strokeSide(stroke, 0)];
    for (const side of sides) {
      for (const [ballY, zMag] of probe) {
        const ballZ = side * zMag;
        const pose = poseFor({ ...base, stroke, swingT: PLAYER.swing.contactSweet, ballY, ballZ, swingSide: side });
        const p = racketPoint(pose, 1);
        const t = contactTarget(side, ballY, ballZ);
        const err = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
        assert.ok(err < 0.08, `${stroke} ball (${ballY}, ${ballZ}): err ${err.toFixed(3)} m`);
      }
    }
  }
});

test('anim: two-handed backhand keeps the left hand on the grip (right wrist)', () => {
  const sw = PLAYER.swing;
  const times = [0, 0.3, 0.6, 1].map((f) => f * sw.contactSweet).concat([sw.contactSweet + 0.04, sw.contactSweet + 0.08, sw.contactSweet + 0.13]);
  for (const ballY of [0.5, 0.95, 1.5]) {
    for (const ballZ of [-0.15, -0.4, -0.55, 0.3]) {
      for (const swingT of times) {
        const pose = poseFor({ ...base, swingT, stroke: 'backhand2', ballY, ballZ, swingSide: -1 });
        const left = racketPoint(pose, -1);
        const wrist = handPoint(pose, 1);
        const d = Math.hypot(left.x - wrist.x, left.y - wrist.y, left.z - wrist.z);
        assert.ok(d < 0.1, `t=${swingT.toFixed(3)} ball (${ballY}, ${ballZ}): left hand ${d.toFixed(3)} m from the right wrist`);
      }
    }
  }
});

test('anim: stroke choice order is serve, smash, volley, recover, slice, backhand hands, forehand', () => {
  const s: StrokeInput = { serve: false, ballY: 0.95, ballZ: 0.3, bounces: 2, shot: 'topspin', backhand: 2 };
  assert.equal(chooseStroke({ ...s, serve: true, ballY: 2.3, bounces: 0 }), 'serve');
  assert.equal(chooseStroke({ ...s, ballY: 1.9 }), 'smash');
  assert.equal(chooseStroke({ ...s, ballY: 2.0, bounces: 0 }), 'smash', 'smash wins over volley');
  assert.equal(chooseStroke({ ...s, bounces: 0 }), 'volleyFh');
  assert.equal(chooseStroke({ ...s, bounces: 0, ballZ: -0.3 }), 'volleyBh');
  assert.equal(chooseStroke({ ...s, ballZ: 0.9 }), 'recover');
  assert.equal(chooseStroke({ ...s, ballZ: -0.9, bounces: 0 }), 'volleyBh', 'volley wins over recover');
  assert.equal(chooseStroke({ ...s, ballZ: 0.9, ballY: 1.9 }), 'smash', 'smash wins over recover');
  assert.equal(chooseStroke({ ...s, shot: 'slice' }), 'forehandSlice');
  assert.equal(chooseStroke({ ...s, shot: 'drop', ballZ: -0.3 }), 'backhandSlice');
  assert.equal(chooseStroke({ ...s, ballZ: -0.3, backhand: 1 }), 'backhand1');
  assert.equal(chooseStroke({ ...s, ballZ: -0.3, backhand: 2 }), 'backhand2');
  assert.equal(chooseStroke({ ...s, shot: 'flat' }), 'forehand');
  assert.equal(strokeSide('backhand2', 0.4), -1);
  assert.equal(strokeSide('recover', -0.9), -1);
  assert.equal(strokeSide('recover', 0.9), 1);
});

test('anim: serve reaches the trophy pose before rising to the impact', () => {
  const sw = PLAYER.swing;
  const trophyT = sw.contactSweet * TROPHY_AT;
  const trophy = poseFor({ ...base, swingKind: 'serve', stroke: 'serve', swingT: trophyT });
  const r = racketPoint(trophy, 1);
  const l = racketPoint(trophy, -1);
  assert.ok(r.x < 0 && r.y > 1.8, `racket behind the head: (${r.x.toFixed(2)}, ${r.y.toFixed(2)})`);
  assert.ok(l.y > 1.65, `left hand high: ${l.y.toFixed(2)}`);
  assert.ok(trophy.legR.knee > 0.6 && trophy.legR.hip > 0.3, 'knees bent in the trophy pose');
  const impact = poseFor({ ...base, swingKind: 'serve', stroke: 'serve', swingT: sw.contactSweet });
  assert.ok(racketPoint(impact, 1).y > 2.2 && impact.rootY > trophy.rootY, 'rises from trophy to impact');
});

test('anim: side steps under 4 m/s, cross steps above, forward run and back pedal', () => {
  const side = poseFor({ ...base, t: 0.2, vz: CROSS_STEP_SPEED - 1 });
  const cross = poseFor({ ...base, t: 0.2, vz: CROSS_STEP_SPEED + 1 });
  assert.ok(Math.abs(cross.legR.roll) > Math.abs(side.legR.roll) + 0.05, 'cross steps reach wider than side steps');
  const fwdA = poseFor({ ...base, t: 0.1, vz: 0, vx: 5 });
  const fwdB = poseFor({ ...base, t: 0.35, vz: 0, vx: 5 });
  assert.ok(fwdA.torsoLean > 0.2, `forward run leans toward the net: ${fwdA.torsoLean.toFixed(2)}`);
  assert.ok(Math.abs(fwdA.legR.hip - fwdB.legR.hip) > 0.2, 'stride alternates in time');
  assert.ok(Math.abs(fwdA.legR.hip - fwdA.legL.hip) > 0.2, 'legs alternate in the stride');
  const backA = poseFor({ ...base, t: 0.1, vz: 0, vx: -5 });
  const backB = poseFor({ ...base, t: 0.35, vz: 0, vx: -5 });
  assert.ok(Math.abs(backA.legR.hip - backB.legR.hip) > 0.1, 'back pedal alternates the legs');
  assert.ok(backA.torsoLean < fwdA.torsoLean, 'more upright when pedalling backwards');
  assert.ok(!Number.isNaN(poseFor({ ...base, swingT: 0.1, stroke: 'recover' as StrokeName }).rootY));
});
