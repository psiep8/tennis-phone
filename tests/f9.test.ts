import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/sim/ball.ts';
import { FOOTWORK, NET_SPEC, PLAYER, STAMINA } from '../src/config.ts';
import { newMatchState, stepMatch, drainMatchEvents, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { farDistance, footOf, lateralAccel, planSlide, slipsOnCut } from '../src/sim/footwork.ts';
import { newAutoMove, resetAutoMove, stepAutoMoveAll, type AutoMoveView } from '../src/sim/autoMove.ts';
import { solveShot } from '../src/sim/shot.ts';
import { predictArrival } from '../src/sim/ai.ts';
import { poseFor } from '../src/render/poses.ts';
import type { SurfaceName } from '../src/sim/ball.ts';

const PHONE: MatchInput = { move: 0, swing: false }; // auto defaults to true: the phone player does not press keys

/** A ball from the far side launched by the real shot solver toward a target on the human side. */
function farBall(s: MatchState, targetZ: number): void {
  const contact = { x: 8, y: 1.3, z: targetZ > 0 ? -0.3 : 0.3 };
  let v = null;
  for (let speed = 17; !v && speed <= 26; speed += 1.5) {
    v = solveShot({ contact, target: { x: -9.5, z: targetZ }, speed, spin: { x: 0, y: 0, z: 200 }, surface: s.surface });
  }
  assert.ok(v, `solver found a velocity for target z ${targetZ}`);
  s.ball = { p: { ...contact }, v, w: { x: 0, y: 0, z: 200 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
}

function incoming(seed: number, surface: SurfaceName, targetZ: number): MatchState {
  const s = newMatchState(seed, 'normal', 1, surface);
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  farBall(s, targetZ);
  return s;
}

type SlideRun = {
  s: MatchState;
  slideId: number;
  startZ: number;
  endZ: number;
  length: number;
  startSpeed: number;
  staminaBefore: number;
  staminaAfter: number;
  frameWhileSliding: boolean;
  hitWhileSliding: boolean;
};

/** Run the phone player (autopilot) until the ball is played or 2.5 s pass; measure the slide. */
function runSlide(s: MatchState, swingDuringSlide = false): SlideRun {
  let slideId = 0;
  let startZ = 0;
  let endZ = 0;
  let startSpeed = 0;
  let staminaBefore = 0;
  let staminaAfter = 0;
  let ended = false;
  let frameWhileSliding = false;
  let hitWhileSliding = false;
  for (let i = 0; i < 240 * 2.5 && s.phase === 'rally'; i++) {
    const beforeId = s.auto.slideId;
    const beforeT = s.auto.slideT;
    const zBefore = s.playerZ;
    const vzBefore = s.auto.vz;
    const stBefore = s.stamina[0];
    const input: MatchInput = swingDuringSlide && beforeT > 0 ? { ...PHONE, swing: true, swingLead: PLAYER.swing.contactSweet, shot: 'topspin' } : PHONE;
    if (input.swing) {
      // Put the ball in the racket zone for this one step: "you can still hit during a slide".
      s.ball = { p: { x: s.playerX + PLAYER.contactX, y: PLAYER.sweetHeight, z: s.playerZ }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
      s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
      s.bounces = 1;
      drainMatchEvents(s);
    }
    stepMatch(s, input, DT);
    if (s.auto.slideId !== beforeId) {
      slideId = s.auto.slideId;
      startZ = zBefore;
      startSpeed = Math.abs(vzBefore);
      staminaBefore = stBefore;
      staminaAfter = s.stamina[0];
    }
    if (input.swing) {
      const hit = drainMatchEvents(s).some((e) => e.type === 'hit' && e.by === 0 && !e.serve);
      if (hit && beforeT > 0) hitWhileSliding = true;
    }
    if (slideId > 0 && !ended) {
      if (s.auto.slideT > 0) frameWhileSliding = true;
      else {
        endZ = s.playerZ;
        ended = true;
      }
    }
  }
  const length = Math.abs(endZ - startZ);
  return { s, slideId, startZ, endZ, length, startSpeed, staminaBefore, staminaAfter, frameWhileSliding, hitWhileSliding };
}

test('F9 footwork: surface grip (clay slow start and long brake, hard quick, grass slow turns) and slide rules', () => {
  assert.ok(footOf('clay').accel < footOf('hard').accel, 'clay starts slower than hard');
  assert.ok(footOf('grass').accel < footOf('clay').accel, 'grass starts slowest');
  assert.deepEqual(footOf('indoor'), footOf('hard'), 'indoor behaves like hard');
  assert.ok(footOf('hard').brake > footOf('grass').brake && footOf('grass').brake > footOf('clay').brake, 'hard stops sharply, clay brakes long');
  assert.ok(footOf('hard').turn > footOf('clay').turn && footOf('clay').turn > footOf('grass').turn, 'grass changes direction slowly');
  const accel = (s: SurfaceName, vz: number, target: number) => lateralAccel(s, 18, vz, target);
  assert.ok(accel('clay', 3, 0) < accel('hard', 3, 0), 'clay brake is weaker');
  assert.ok(accel('grass', 3, -3) < accel('clay', 3, -3) && accel('clay', 3, -3) < accel('hard', 3, -3), 'reversing is slowest on grass');
  assert.ok(farDistance('hard') > farDistance('clay'), 'hard slides only for a real stretch');

  // Slide rules (MD): only toward a far ball and above 4 m/s.
  assert.equal(planSlide('clay', 1.0, 3.9, true), null, 'no slide below 4 m/s');
  const clay = planSlide('clay', 1.0, 5, true);
  assert.ok(clay && Math.abs(clay.glide - 1.0) < 1e-9 && clay.dur > 0, 'clay slides toward the ball');
  assert.equal(planSlide('clay', 2.5, 5, true), null, 'too far: keep running');
  const clayLong = planSlide('clay', 1.7, 6, true);
  assert.ok(clayLong && Math.abs(clayLong.glide - 1.5) < 1e-9, 'clay slide capped at 1.5 m');
  assert.equal(planSlide('clay', 1.0, 5, false), null, 'not a far ball: no slide');
  assert.equal(planSlide('clay', -1.0, 5, true), null, 'slide only toward the spot');
  assert.equal(planSlide('clay', 0.3, 5, true), null, 'too close: no slide');
  const hardShort = planSlide('hard', 0.7, 5, true);
  assert.ok(hardShort && hardShort.glide <= 0.5 && hardShort.glide >= 0.2, 'hard: short slide only when stretching');
  assert.equal(planSlide('hard', 0.7, 5, false), null, 'hard: no slide for a normal ball');
  assert.equal(planSlide('grass', 1.0, 6, true), null, 'grass never slides');

  // Grass: rare loss of footing (one hard cut in six), never on hard or below the cut speed.
  const grassSlips = [];
  for (let c = 1; c <= 12; c++) if (slipsOnCut('grass', c, 5)) grassSlips.push(c);
  assert.deepEqual(grassSlips, [6, 12], 'rare, deterministic slips on grass');
  assert.equal(slipsOnCut('grass', 6, FOOTWORK.slipSpeed - 0.1), false, 'no slip on soft cuts');
  assert.equal(slipsOnCut('hard', 6, 6), false, 'hard never slips');
  assert.equal(slipsOnCut('clay', 6, 6), false, 'clay never slips');
});

test('F9 clay: the phone player slides 0.5–1.5 m toward a far ball, pays stamina, and can still hit during the slide', () => {
  const s = incoming(11, 'clay', 3.3);
  const hp = predictArrival(s.ball, { isServe: s.isServe, server: s.score.server, serveSide: s.serveSide, bounces: s.bounces }, NET_SPEC, 5, 'clay', 0);
  assert.ok(hp && hp.z > 2.5, `the ball is far to the side: z ${hp?.z.toFixed(2)}`);
  const run = runSlide(s);
  assert.ok(run.slideId > 0, 'the autopilot slid on clay');
  assert.ok(run.startSpeed > FOOTWORK.slideMinSpeed, `slide started above 4 m/s: ${run.startSpeed.toFixed(2)}`);
  assert.ok(run.length >= 0.5 - 0.03 && run.length <= 1.5 + 0.03, `clay slide length 0.5–1.5 m: ${run.length.toFixed(2)} m`);
  assert.ok(run.frameWhileSliding, 'the slide lasted more than one step');
  const slideCost = STAMINA.drain.slide * STAMINA.surface.clay;
  assert.ok(run.staminaBefore - run.staminaAfter >= slideCost - 1e-9, `entering a slide drains stamina: ${(run.staminaBefore - run.staminaAfter).toFixed(2)}`);

  // You can still play the ball during a slide: the swing meets the ball while slideT > 0.
  const s2 = incoming(11, 'clay', 3.3);
  const hit = runSlide(s2, true);
  assert.ok(hit.hitWhileSliding, 'a swing during the slide still hits the ball');
});

test('F9 hard/indoor short slide only in allungo; grass never slides and starts slower', () => {
  // Hard, near ball: the player runs a little but never slides.
  const near = incoming(5, 'hard', 1.0);
  const nearRun = runSlide(near);
  assert.equal(nearRun.slideId, 0, 'no slide on hard for a normal ball');

  // Hard and indoor, far ball (allungo): short slide 0.2–0.5 m.
  for (const surface of ['hard', 'indoor'] as const) {
    const far = incoming(11, surface, 3.3);
    const run = runSlide(far);
    assert.ok(run.slideId > 0, `${surface}: short slide when stretching for a far ball`);
    assert.ok(run.startSpeed > FOOTWORK.slideMinSpeed, `${surface}: slide above 4 m/s: ${run.startSpeed.toFixed(2)}`);
    assert.ok(run.length >= 0.2 - 0.03 && run.length <= 0.5 + 0.03, `${surface}: short slide 0.2–0.5 m: ${run.length.toFixed(2)} m`);
  }

  // Grass, far ball: the player chases it but never slides, and is slower out of the blocks than on hard.
  const grass = incoming(11, 'grass', 3.3);
  const grassRun = runSlide(grass);
  assert.equal(grassRun.slideId, 0, 'grass never slides');
  const step = (s: MatchState, steps: number): number => {
    for (let i = 0; i < steps && s.phase === 'rally'; i++) stepMatch(s, PHONE, DT);
    return Math.abs(s.playerZ);
  };
  const g1 = incoming(11, 'grass', 3.3);
  const h1 = incoming(11, 'hard', 3.3);
  const gz = step(g1, 84); // 0.35 s
  const hz = step(h1, 84);
  assert.ok(gz > 0.2, `grass player still chases the ball: z ${gz.toFixed(2)}`);
  assert.ok(gz < hz * 0.85, `grass starts slower than hard: ${gz.toFixed(2)} m vs ${hz.toFixed(2)} m`);

  // Grass slip: the 6th hard direction change leaves the player off balance for a moment with almost no grip.
  const mkView = (): AutoMoveView => ({
    ball: { p: { x: 8, y: 1.3, z: 0 }, v: { x: -10, y: 1, z: 2 }, w: { x: 0, y: 0, z: 0 } },
    ballId: 1, incoming: true, isServe: false, server: 0, serveSide: 0, bounces: 0, surface: 'grass',
  });
  const prep = (): ReturnType<typeof newAutoMove> => {
    const a = newAutoMove();
    a.planId = 1;
    a.reactT = 0;
    a.repredictT = 1;
    a.hasTarget = true;
    a.targetZ = -2;
    a.targetX = PLAYER.x;
    a.stanceX = PLAYER.x;
    a.shortDecided = true;
    a.farChase = true;
    a.vz = 5; // moving right at 5 m/s, asked to cut left
    return a;
  };
  const gAuto = prep();
  gAuto.cuts = FOOTWORK.slipEvery - 1; // next hard cut is the slip cut
  const gPos = stepAutoMoveAll(gAuto, PLAYER.x, 0, 0, 0, mkView(), DT);
  assert.ok(gAuto.slipT > 0, 'the 6th hard cut on grass makes the player lose footing');
  const hAuto = prep();
  hAuto.cuts = FOOTWORK.slipEvery - 1;
  const hView = { ...mkView(), surface: 'hard' as const };
  stepAutoMoveAll(hAuto, PLAYER.x, 0, 0, 0, hView, DT);
  assert.equal(hAuto.slipT, 0, 'no slip on hard');
  assert.ok(Math.abs(gAuto.vz) > Math.abs(hAuto.vz), 'off balance: the grass player barely slows his drift while the hard player cuts');
  assert.ok(gPos.z > 0 && gAuto.vz > 0, 'still drifting toward the old direction');

  // The 1st hard cut on grass is safe (rare slips).
  const gSafe = prep();
  stepAutoMoveAll(gSafe, PLAYER.x, 0, 0, 0, mkView(), DT);
  assert.equal(gSafe.slipT, 0, 'the first hard cut does not slip');
  assert.equal(gSafe.cuts, 1, 'the hard cut was counted');
  // A new point clears the slip timer but keeps the cut count: slips stay rare but can happen in a match.
  resetAutoMove(gAuto);
  assert.equal(gAuto.slipT, 0, 'a new point clears the slip');
  assert.equal(gAuto.cuts, FOOTWORK.slipEvery, 'the cut count carries over to the next point');
  // Slow direction changes are not hard cuts and do not count.
  const gSlow = prep();
  gSlow.vz = FOOTWORK.slipSpeed - 0.5;
  stepAutoMoveAll(gSlow, PLAYER.x, 0, 0, 0, mkView(), DT);
  assert.equal(gSlow.cuts, 0, 'a slow reversal is not a hard cut');
});

test('F9 two players: the second phone player (Posto 2) slides on clay too and pays stamina', () => {
  const s = newMatchState(11, 'normal', 1, 'clay', true);
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ai.x = 12.35;
  s.ai.z = 0;
  s.stamina = [100, 100];
  s.ball = { p: { x: 2.0, y: 1.7, z: -3.2 }, v: { x: 6.5, y: 0.5, z: -0.15 }, w: { x: 0, y: 0, z: 120 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  let startZ: number | null = null;
  let endZ: number | null = null;
  let startSt = 0;
  let afterSt = 0;
  let prevId = s.auto2.slideId;
  let prevZ = s.ai.z;
  let prevSt = s.stamina[1];
  for (let i = 0; i < 240 * 2.5 && s.phase === 'rally' && endZ === null; i++) {
    stepMatch(s, { move: 0, auto: false, swing: false, p2: { swing: false } }, DT);
    if (s.auto2.slideId !== prevId) {
      startZ = prevZ;
      startSt = prevSt;
      afterSt = s.stamina[1];
      prevId = s.auto2.slideId;
    }
    if (startZ !== null && s.auto2.slideT <= 0) endZ = prevZ;
    prevZ = s.ai.z;
    prevSt = s.stamina[1];
  }
  assert.ok(startZ !== null && endZ !== null, 'Posto 2 slid toward the far ball on clay');
  const len = Math.abs(endZ - startZ!);
  assert.ok(len >= 0.5 - 0.03 && len <= 1.5 + 0.03, `Posto 2 clay slide length: ${len.toFixed(2)} m`);
  const cost = STAMINA.drain.slide * STAMINA.surface.clay;
  assert.ok(startSt - afterSt >= cost - 1e-9, `Posto 2 slide drains his stamina: ${(startSt - afterSt).toFixed(2)}`);
});

test('F9 poses: slide lunge is low and wide; swing wins over the slide; grass is lower with smaller steps', () => {
  const base = {
    t: 0.3, vz: 4, swingT: -1, swingKind: 'rally' as const, swingSide: 1 as const, ballY: 1, ballZ: 0.5,
    serveT: -1, hop: 0, mood: 'none' as const, moodT: 0,
  };
  const hard = poseFor({ ...base, surface: 'hard' });
  const clay = poseFor({ ...base, surface: 'clay' });
  assert.deepEqual(clay, hard, 'clay and hard share the running pose');
  const grass = poseFor({ ...base, surface: 'grass' });
  assert.ok(grass.rootY < hard.rootY - 0.02, `grass stance is lower: ${grass.rootY.toFixed(3)} vs ${hard.rootY.toFixed(3)}`);
  assert.ok(grass.legR.knee > hard.legR.knee, 'grass knees are more bent');
  assert.ok(Math.abs(grass.legR.roll) < Math.abs(hard.legR.roll), 'grass steps are smaller');

  // Slide toward +z: low lunge, right leg stretched toward +z (negative roll), left leg bent, arms out for balance.
  const normal = poseFor({ ...base, vz: 2, surface: 'clay' });
  const slide = poseFor({ ...base, vz: 2, surface: 'clay', slide: true, slideDir: 1 });
  assert.ok(slide.rootY < normal.rootY - 0.05, `slide lunge is low: ${slide.rootY.toFixed(3)} vs ${normal.rootY.toFixed(3)}`);
  assert.ok(slide.torsoLean > normal.torsoLean, 'the torso leans into the slide');
  assert.ok(slide.legR.roll < -0.3, `right leg stretched toward +z: roll ${slide.legR.roll.toFixed(2)}`);
  assert.ok(slide.legL.knee > slide.legR.knee + 0.5, 'the other leg bends under the body');
  assert.ok(Math.abs(slide.torsoRoll) > 0.1, 'the torso leans to the side');
  const slideLeft = poseFor({ ...base, vz: -2, surface: 'clay', slide: true, slideDir: -1 });
  assert.ok(slideLeft.legL.roll > 0.3 && slideLeft.legR.knee > slideLeft.legL.knee + 0.5, 'mirrored lunge toward -z');

  // A swing during a slide still plays the swing pose (you can hit while sliding).
  const sw = { ...base, slide: true, slideDir: 1, swingT: PLAYER.swing.contactSweet, ballZ: 0.4 };
  assert.deepEqual(poseFor(sw), poseFor({ ...base, swingT: PLAYER.swing.contactSweet, ballZ: 0.4 }), 'swing wins over the slide pose');
});
