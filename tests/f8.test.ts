import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NET_SPEC, PLAYER, STAMINA } from '../src/config.ts';
import { DT, SURFACES, stepWithNet } from '../src/sim/ball.ts';
import {
  accelMul,
  drainRun,
  drainSwing,
  drainSlide,
  errorMul,
  fatigueOf,
  powerCap,
  recover,
  speedMul,
  surfaceDrain,
} from '../src/sim/stamina.ts';
import { awardPoint, drainMatchEvents, newMatchState, stepMatch, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { hitBall } from '../src/sim/matchShots.ts';
import { AI_X, newAi, stepAi, tuningOf } from '../src/sim/ai.ts';
import { newRng } from '../src/sim/rng.ts';
import { poseFor } from '../src/render/poses.ts';
import type { AnimInput } from '../src/render/anim.ts';
import type { Quality } from '../src/sim/rules.ts';

const Q: Quality = { q: 0.8, qTime: 0.8, qHeight: 0.8, qLateral: 0.8 };
const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };

test('F8 stamina: value 0–100; effects start below 60 (speed -20%, slower start, error +60%, power -12%)', () => {
  assert.equal(STAMINA.effectsFrom, 60);
  assert.equal(fatigueOf(100), 0);
  assert.equal(fatigueOf(60), 0);
  assert.ok(Math.abs(fatigueOf(30) - 0.5) < 1e-9, 'half tired at 30');
  assert.equal(fatigueOf(0), 1);
  assert.equal(fatigueOf(-10), 1, 'clamped at empty');
  assert.equal(speedMul(100), 1);
  assert.equal(speedMul(60), 1, 'no effect at 60');
  assert.ok(Math.abs(speedMul(30) - 0.9) < 1e-9);
  assert.ok(Math.abs(speedMul(0) - 0.8) < 1e-9, 'speed -20% at empty');
  assert.ok(Math.abs(accelMul(0) - 0.8) < 1e-9, 'slower start at empty');
  assert.ok(Math.abs(errorMul(30) - 1.3) < 1e-9);
  assert.ok(Math.abs(errorMul(0) - 1.6) < 1e-9, 'error +60% at empty');
  assert.ok(Math.abs(powerCap(0) - 0.88) < 1e-9, 'max power -12% at empty');
  assert.equal(powerCap(60), 1);
  assert.ok(surfaceDrain('clay') > surfaceDrain('hard'), 'clay drains more');
  assert.ok(surfaceDrain('hard') > surfaceDrain('grass'), 'grass drains less');
  assert.equal(surfaceDrain('indoor'), surfaceDrain('hard'));
});

test('F8 stamina: running costs by metre, sprint double; full power, lunges and long rallies cost; recovery caps at 100', () => {
  const D = STAMINA.drain;
  const run = drainRun(100, 10, 3, 'hard');
  assert.ok(Math.abs(run - (100 - 10 * D.perMetre)) < 1e-9, `10 m at normal pace costs ${10 * D.perMetre}`);
  const sprint = drainRun(100, 10, STAMINA.sprintSpeed + 1, 'hard');
  assert.ok(Math.abs(100 - sprint - 2 * (100 - run)) < 1e-9, 'sprint costs double per metre');
  assert.ok(drainRun(100, 10, 3, 'clay') < run && drainRun(100, 10, 3, 'grass') > run, 'surface scales the cost');
  assert.equal(drainRun(100, 0, 3, 'hard'), 100, 'standing still costs nothing');
  assert.equal(drainRun(3, 100, 3, 'hard'), 0, 'never below 0');

  // Swing costs: calm rally hit inside 8 costs nothing; full power, lunge and late-rally hits cost.
  assert.equal(drainSwing(100, { qLateral: 0.8, rallyHit: 3, surface: 'hard' }), 100);
  assert.ok(Math.abs(drainSwing(100, { power: D.fullPowerFrom, qLateral: 0.8, rallyHit: 1, surface: 'hard' }) - (100 - D.fullPower)) < 1e-9);
  assert.equal(drainSwing(100, { power: D.fullPowerFrom - 0.01, qLateral: 0.8, rallyHit: 1, surface: 'hard' }), 100, 'below full power costs nothing');
  assert.ok(Math.abs(drainSwing(100, { qLateral: D.lungeQ - 0.01, rallyHit: 1, surface: 'hard' }) - (100 - D.lunge)) < 1e-9, 'lunge costs');
  assert.ok(Math.abs(drainSwing(100, { qLateral: 0.8, rallyHit: D.lateRallyFrom + 1, surface: 'hard' }) - (100 - D.lateRallyHit)) < 1e-9, 'long rally hit costs');
  assert.equal(drainSwing(100, { qLateral: 0.8, rallyHit: D.lateRallyFrom, surface: 'hard' }), 100, 'the 8th hit is free');
  const clay = drainSwing(100, { power: 1, qLateral: 0.1, rallyHit: 12, surface: 'clay' });
  const grass = drainSwing(100, { power: 1, qLateral: 0.1, rallyHit: 12, surface: 'grass' });
  assert.ok(grass > clay, 'the same effort costs less on grass');
  assert.ok(drainSlide(100, 'hard') < 100, 'a slide costs stamina (F9 will use it)');

  assert.ok(Math.abs(recover(50, STAMINA.recover.point) - 65) < 1e-9, 'between points +15');
  assert.ok(Math.abs(recover(40, STAMINA.recover.changeover) - 75) < 1e-9, 'changeover +35');
  assert.equal(recover(30, STAMINA.recover.set), 100, 'a new set refills');
  assert.equal(recover(95, STAMINA.recover.point), 100, 'capped at 100');
});

test('F8 match: a hard 20-hit rally drains both below 60; point +15, changeover +35, set full', () => {
  const s = newMatchState(3, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  assert.deepEqual(s.stamina, [100, 100], 'a match starts fresh');
  for (let i = 0; i < 20; i++) {
    const by = (i % 2) as 0 | 1;
    const q: Quality = { ...Q, qLateral: i % 3 === 0 ? 0.3 : 0.8 }; // some lunges
    const human = by === 0 ? { power: 0.95, aimX: 0, aimY: 0, dev: 0 } : undefined; // the human goes for full power
    // Ball on the racket of the hitter (contact height, centred).
    const cx = by === 0 ? PLAYER.x + PLAYER.contactX : AI_X - PLAYER.contactX;
    s.ball = { p: { x: cx, y: 1.0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
    hitBall(s, by, q, 'topspin', human);
    // Each stroke is preceded by a 2.5 m sprint to the ball on both sides.
    s.stamina[0] = drainRun(s.stamina[0], 2.5, STAMINA.sprintSpeed + 0.5, s.surface);
    s.stamina[1] = drainRun(s.stamina[1], 2.5, STAMINA.sprintSpeed + 0.5, s.surface);
  }
  assert.equal(s.rallyHits, 20, '20 hits counted in the rally');
  assert.ok(s.stamina[0] < 60 && s.stamina[0] > 0, `human stamina after the rally: ${s.stamina[0].toFixed(1)}`);
  assert.ok(s.stamina[1] < 60 && s.stamina[1] > 0, `AI stamina after the rally: ${s.stamina[1].toFixed(1)}`);
  assert.ok(s.stamina[0] < s.stamina[1], 'full-power shots cost the human more');

  // Between points both recover +15.
  s.stamina = [50, 50];
  s.phase = 'rally';
  s.isServe = false;
  awardPoint(s, 0, 'winner');
  assert.deepEqual(s.stamina, [65, 65], 'a plain point gives +15 to both');

  // Changeover: a game that leaves an odd total of games gives +35 (here 1-0 in a best-of-3).
  const g = newMatchState(4, 'normal', 2);
  g.phase = 'rally';
  g.isServe = false;
  for (let p = 0; p < 3; p++) {
    g.phase = 'rally';
    awardPoint(g, 0, 'winner');
  }
  assert.deepEqual(g.score.games, [0, 0], 'no game yet after three points');
  g.stamina = [10, 10];
  g.phase = 'rally';
  awardPoint(g, 0, 'winner'); // fourth point → game, 1-0 = changeover
  assert.deepEqual(g.score.games, [1, 0], 'game won');
  assert.deepEqual(g.stamina, [45, 45], 'changeover recovery +35');

  // A set refills stamina completely (player 0 leads 5-0 in games and wins the next game: 6-0).
  const set = newMatchState(4, 'normal', 1);
  set.score = { ...set.score, games: [5, 0] };
  for (let p = 0; p < 4; p++) {
    set.phase = 'rally';
    if (p === 3) set.stamina = [5, 70];
    awardPoint(set, 0, 'winner');
  }
  assert.deepEqual(set.score.sets, [1, 0], 'set won');
  assert.deepEqual(set.stamina, [100, 100], 'a new set refills both');
});

type Landing = { x: number; z: number; net: boolean };

function flyLanding(s: MatchState): Landing | null {
  const b = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  for (let i = 0; i < 240 * 6; i++) {
    const r = stepWithNet(b, SURFACES[s.surface], NET_SPEC, () => 0.5, DT);
    if (r.net === 'net') return { x: 0, z: 0, net: true };
    if (r.bounced) return { x: b.p.x, z: b.p.z, net: false };
  }
  return null;
}

/** A keyboard swing through stepMatch on a ball sitting in the racket zone; stamina as given. */
function stagedHit(seed: number, stamina: number, power: number) {
  const s = newMatchState(seed, 'easy');
  s.stamina[0] = stamina;
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 1;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  stepMatch(s, { ...MANUAL, swing: true, swingLead: PLAYER.swing.contactSweet, shot: 'topspin', power }, DT);
  const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.ok(hit && hit.type === 'hit');
  return { s, hit, land: flyLanding(s) };
}

test('F8 match effects: a tired player reaches less power and misses wider; error grows below 60 only', () => {
  // Power cap: with empty stamina a full-power request is cut to 88%.
  const fresh = stagedHit(8, 100, 1);
  const tired = stagedHit(8, 0, 1);
  assert.ok(Math.abs(fresh.s.swingPower - 1) < 1e-9, 'fresh player reaches full power');
  assert.ok(Math.abs(tired.s.swingPower - (1 - STAMINA.powerLoss)) < 1e-9, `tired power capped: ${tired.s.swingPower.toFixed(3)}`);
  assert.ok(tired.hit.speedKmh < fresh.hit.speedKmh, `tired ball is slower: ${fresh.hit.speedKmh} vs ${tired.hit.speedKmh} km/h`);

  // Error: same RNG draw, same shot; at stamina 20 (fatigue 2/3 → error ×1.4) the sideways miss is wider.
  const fat = fatigueOf(20);
  assert.ok(Math.abs(errorMul(20) - (1 + STAMINA.errorGain * fat)) < 1e-9);
  let checked = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const f = stagedHit(seed, 100, 0.5).land;
    const t = stagedHit(seed, 20, 0.5).land;
    if (!f || !t || Math.abs(f.z) < 0.05) continue;
    checked++;
    assert.ok(Math.abs(t.z) > Math.abs(f.z) * 1.2, `seed ${seed}: tired miss wider (${f.z.toFixed(3)} → ${t.z.toFixed(3)})`);
  }
  assert.ok(checked >= 5, `enough seeds with a sideways miss (${checked})`);
  // Above 60 stamina the error is exactly the same.
  const a = stagedHit(8, 60, 0.5);
  const b = stagedHit(8, 100, 0.5);
  assert.ok(Math.abs(a.land!.z - b.land!.z) < 1e-9, 'no error change at 60 or above');
});

test('F8 movement: tired legs are slower (speed -20%, slower start); the AI slows down too', () => {
  // Match-level manual run: 0.2 s to the side; stamina 0 runs at 80% of the fresh speed.
  const run = (stamina: number): number => {
    const s = newMatchState(2, 'normal');
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 0; // no ball coming: just run
    s.stamina[0] = stamina;
    const z0 = s.playerZ;
    for (let i = 0; i < 48; i++) stepMatch(s, { move: 1, moveX: 0, auto: false, swing: false }, DT);
    return s.playerZ - z0;
  };
  const fresh = run(100);
  const tired = run(0);
  assert.ok(fresh > 1.3, `fresh run distance ${fresh.toFixed(3)} m`);
  assert.ok(Math.abs(tired / fresh - (1 - STAMINA.speedLoss)) < 0.02, `tired run is 80% of fresh: ${tired.toFixed(3)} vs ${fresh.toFixed(3)}`);

  // AI: same incoming ball, same seed; speedMul 0.8 moves it less far.
  const view = {
    ball: { p: { x: 6, y: 2.0, z: 2.6 }, v: { x: 12, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } },
    ballId: 1, incoming: true, isServe: false, server: 0 as const, serveSide: 0 as const, bounces: 1,
  };
  const aiRun = (mul: number): number => {
    const ai = newAi(0);
    const rng = newRng(1);
    for (let i = 0; i < 200; i++) stepAi(ai, view, tuningOf('normal'), rng, DT, 'hard', mul);
    return ai.z;
  };
  const aiFresh = aiRun(1);
  const aiTired = aiRun(speedMul(0));
  assert.ok(aiFresh > 0.4, `fresh AI ran toward the ball: z ${aiFresh.toFixed(3)}`);
  assert.ok(aiTired > 0.2 && aiTired < aiFresh * 0.95, `tired AI covers less ground: ${aiTired.toFixed(3)} vs ${aiFresh.toFixed(3)}`);
  assert.ok(aiRun(1) === aiFresh, 'deterministic: same seed, same run');
});

test('F8 pose: tired mood bends the player over and breathes; other moods unchanged', () => {
  const base: AnimInput = {
    t: 10, vz: 0, vx: 0, swingT: -1, swingKind: 'rally', swingSide: 1, stroke: 'forehand', ballY: 1, ballZ: 0.3,
    serveT: -1, hop: 0, mood: 'tired', moodT: 0,
  };
  const a = poseFor({ ...base, moodT: 1 });
  const b = poseFor({ ...base, moodT: 1.3 });
  const down = poseFor({ ...base, mood: 'down', moodT: 1 });
  const none = poseFor({ ...base, mood: 'none' });
  assert.ok(a.torsoLean > 0.6, `tired player bends forward: lean ${a.torsoLean.toFixed(2)}`);
  assert.ok(a.torsoLean > down.torsoLean + 0.2, 'more bent than the disappointment pose');
  assert.ok(a.torsoLean > none.torsoLean + 0.5, 'far from the ready pose');
  assert.ok(Math.abs(a.torsoLean - b.torsoLean) > 0.02, 'chest moves: breathing');
  assert.ok(a.rootY < none.rootY, 'knees bent, body lower');
  assert.ok(Math.abs(down.torsoLean - poseFor({ ...base, mood: 'down', moodT: 1 }).torsoLean) < 1e-12, 'down pose unchanged');
});
