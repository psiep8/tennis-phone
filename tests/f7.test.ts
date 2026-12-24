import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage, encodeMessage, type LiveMessage, type SwingMessage } from '../src/net/protocol.ts';
import { BALL_RADIUS, DT, SURFACES, stepWithNet } from '../src/sim/ball.ts';
import { NET, NET_SPEC, PHONE, PLAYER, SHOT } from '../src/config.ts';
import { drainMatchEvents, newMatchState, stepMatch, type MatchEvent, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { MatchRewindBuffer } from '../src/sim/matchRewind.ts';
import { aimTarget } from '../src/sim/matchShots.ts';
import { inReach } from '../src/sim/rules.ts';
import { AI_X } from '../src/sim/ai.ts';
import { feedbackForMatchEvent } from '../src/ui/hud.ts';
import { beginHold, holdCharge, holdMs, moveHold } from '../src/controller/holdAim.ts';

const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };

type Landing = { x: number; z: number; net: boolean; out: boolean };

/** Fly a copy of the current ball through the real physics and net: first bounce, or the net. */
function flyLanding(s: MatchState): Landing | null {
  const b = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  for (let i = 0; i < 240 * 6; i++) {
    const r = stepWithNet(b, SURFACES[s.surface], NET_SPEC, () => 0.5, DT);
    if (r.net === 'net') return { x: 0, z: 0, net: true, out: false };
    if (r.bounced) {
      const out = Math.abs(b.p.x) > 11.885 + BALL_RADIUS || Math.abs(b.p.z) > 4.115 + BALL_RADIUS;
      return { x: b.p.x, z: b.p.z, net: false, out };
    }
  }
  return null;
}

/** Rally in progress, ball parked high: stays live, nothing to hit. */
function parked(): MatchState {
  const s = newMatchState(1, 'normal');
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 0;
  s.bounces = 0;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: 0, y: 1000, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  return s;
}

/** A ball sitting in the human racket zone (sweet height, centred). */
function ballInRacket(s: MatchState): void {
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 1;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: -0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
}

/** A phone swing through stepMatch with its own power, aim and timing. */
function phoneHit(seed: number, power: number, aimX: number, aimY = 0, swingT: number = PLAYER.swing.contactSweet, twoPlayer = false) {
  const s = newMatchState(seed, 'normal', 1, 'hard', twoPlayer);
  ballInRacket(s);
  stepMatch(s, { ...MANUAL, swing: true, swingLead: swingT, shot: 'topspin', power, swingAimX: aimX, swingAimY: aimY }, DT);
  const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.ok(hit && hit.type === 'hit', `seed ${seed}: the phone swing meets the ball`);
  return { s, hit };
}

test('F7 protocol: swing and live messages carry power, aim and hold; old messages still parse', () => {
  const sw: SwingMessage = {
    v: 1, type: 'swing', seq: 9, t: 1234.5, power: 0.7, direction: 0.2, elevation: -0.1, faceRoll: 0.05, shot: 'slice', aimX: -0.6, aimY: 0.8,
  };
  assert.deepEqual(parseMessage(encodeMessage(sw)), sw);
  // A swing from an older page (no aim fields) keeps working with centre aim.
  const old = { v: 1, type: 'swing', seq: 10, t: 5, power: 0.5, direction: 0, elevation: 0, faceRoll: 0, shot: 'flat' };
  assert.deepEqual(parseMessage(old), old);

  const live: LiveMessage = { v: 1, type: 'live', seq: 11, power: 0.4, holding: true, aimX: 0.9, aimY: -0.3 };
  assert.deepEqual(parseMessage(encodeMessage(live)), live);
  // The old live message (sensor power only) still parses and means "not holding".
  assert.deepEqual(parseMessage({ v: 1, type: 'live', seq: 12, power: 0.2 }), { v: 1, type: 'live', seq: 12, power: 0.2 });

  // Ranges are clamped instead of rejected.
  const clamped = parseMessage({ ...live, power: 3, aimX: 5, aimY: -9 });
  assert.ok(clamped && clamped.type === 'live');
  assert.equal(clamped.power, 1);
  assert.equal(clamped.aimX, 1);
  assert.equal(clamped.aimY, -1);

  // Bad field types are rejected as a whole message.
  assert.equal(parseMessage({ ...sw, aimX: 'left' }), null);
  assert.equal(parseMessage({ ...sw, aimY: NaN }), null);
  assert.equal(parseMessage({ ...live, holding: 'yes' }), null);
  assert.equal(parseMessage({ ...live, aimX: Infinity }), null);
});

test('F7 phone hold: absolute aim drives the cursor, the player slows, and the swing latches phone power and aim', () => {
  const s = parked();
  const hold: MatchInput = { ...MANUAL, hold: true, shot: 'topspin', holdAimX: -0.7, holdAimY: 0.5 };
  for (let i = 0; i < 48; i++) stepMatch(s, { ...hold, moveX: 1 }, DT); // 0.2 s held, moving forward at reduced speed
  assert.equal(s.holding, true);
  assert.ok(Math.abs(s.holdT - 0.2) < 1e-6, `hold time ${s.holdT.toFixed(3)} s`);
  assert.ok(Math.abs(s.aimX + 0.7) < 1e-9 && Math.abs(s.aimY - 0.5) < 1e-9, `phone aim drives the cursor: ${s.aimX}, ${s.aimY}`);
  const expectedX = PLAYER.x + PLAYER.speed * PLAYER.chargeSlow * 0.2;
  assert.ok(Math.abs(s.playerX - expectedX) < 1e-6, `the player slows down while the phone charges: x ${s.playerX.toFixed(3)}`);
  // The aim mark on the TV uses the same cursor: phone aim → target on the left, deep.
  const tgt = aimTarget(s.aimX, s.aimY, s.holdShot);
  assert.ok(tgt.z < -1.5 && tgt.x > 9, `phone aim target: x ${tgt.x.toFixed(2)}, z ${tgt.z.toFixed(2)}`);

  // A live value is replaced by the next one (the phone sends absolute aim, not a speed).
  stepMatch(s, { ...hold, holdAimX: 0.4, holdAimY: -0.2 }, DT);
  assert.ok(Math.abs(s.aimX - 0.4) < 1e-9 && Math.abs(s.aimY + 0.2) < 1e-9, 'new live aim replaces the old one');

  // Release: the phone swing carries its own power and aim; the swing latches them.
  stepMatch(s, { ...MANUAL, swing: true, swingLead: PLAYER.swing.contactSweet, shot: 'topspin', power: 0.9, swingAimX: -0.7, swingAimY: 0.5 }, DT);
  assert.equal(s.holding, false);
  assert.ok(Math.abs(s.swingPower - 0.9) < 1e-9, `phone power latched: ${s.swingPower}`);
  assert.ok(Math.abs(s.swingAimX + 0.7) < 1e-9 && Math.abs(s.swingAimY - 0.5) < 1e-9, 'phone aim latched at swing start');
  // Without a phone hold, the arrow keys still steer the cursor by speed (F4 unchanged).
  const k = parked();
  stepMatch(k, { ...MANUAL, hold: true, shot: 'topspin', aimX: 1, aimY: -1 }, DT);
  assert.ok(Math.abs(k.aimX - SHOT.aim.cursorSpeed * DT) < 1e-9 && Math.abs(k.aimY + SHOT.aim.cursorSpeed * DT) < 1e-9, 'arrow cursor untouched');
  stepMatch(k, { ...MANUAL, swing: true, swingLead: PLAYER.swing.contactSweet, shot: 'topspin' }, DT);
  assert.ok(k.swingAimX > 0 && k.swingAimY < 0, 'keyboard swing latches the arrow cursor');
});

test('F7 phone swing: power sets speed, aim sets the landing side, timing gives Perfetto or Presto/Tardi', () => {
  const soft = phoneHit(8, 0.15, 0);
  const hard = phoneHit(8, 0.9, 0);
  assert.ok(hard.hit.speedKmh > soft.hit.speedKmh + 15, `phone power speeds up the ball: ${soft.hit.speedKmh} vs ${hard.hit.speedKmh} km/h`);

  const left = phoneHit(8, 0.6, -1, 0);
  const right = phoneHit(8, 0.6, 1, 0);
  const lLand = flyLanding(left.s);
  const rLand = flyLanding(right.s);
  assert.ok(lLand && rLand && !lLand.net && !rLand.net && !lLand.out && !rLand.out, 'both aimed phone shots land in court');
  assert.ok(lLand.z < -2 && rLand.z > 2, `phone aim moves the landing: left z ${lLand.z.toFixed(2)}, right z ${rLand.z.toFixed(2)}`);
  const tgt = aimTarget(1, 0, 'topspin');
  assert.ok(Math.abs(rLand.z - tgt.z) < 1, `aimed right lands near the phone target (${rLand.z.toFixed(2)} vs ${tgt.z.toFixed(2)})`);

  // Timing: the phone peak lands after (late) or before (early) the ball on the racket → Presto/Tardi.
  const sw = PLAYER.swing;
  const devT = (dev: number): number => sw.contactSweet + dev * (sw.contactSweet - sw.contactStart);
  const perfect = phoneHit(8, 0.5, 0);
  assert.equal(perfect.hit.label, 'perfect');
  assert.deepEqual(feedbackForMatchEvent(perfect.hit, 0), { text: 'Perfetto!', tone: 'perfect' });
  const early = phoneHit(8, 0.5, 0, 0, devT(-0.6));
  assert.equal(early.hit.timing, 'early');
  assert.deepEqual(feedbackForMatchEvent(early.hit, 0), { text: 'Presto!', tone: 'weak' });
  const late = phoneHit(8, 0.5, 0, 0, devT(0.6));
  assert.equal(late.hit.timing, 'late');
  assert.deepEqual(feedbackForMatchEvent(late.hit, 0), { text: 'Tardi!', tone: 'weak' });
});

test('F7 rewind: a phone swing at its peak brings power and aim into the simulation through the replay', () => {
  const T0 = 9_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  const s = newMatchState(11, 'normal');
  const buf = new MatchRewindBuffer();
  // Rally: an incoming ball heading for the baseline racket zone; the phone holds with aim hard left and deep.
  s.phase = 'rally';
  s.isServe = false;
  s.lastHitBy = 1;
  s.bounces = 1;
  s.playerX = PLAYER.x;
  s.playerZ = 0;
  s.ball = { p: { x: PLAYER.x + PLAYER.contactX + 1.4, y: 1.0, z: 0 }, v: { x: -3.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
  s.ballId++;
  const holdInput: MatchInput = { move: 0, moveX: 0, auto: true, swing: false, hold: true, shot: 'topspin', holdAimX: -0.8, holdAimY: 0.4 };
  let steps = 0;
  let kIn = -1;
  while (steps < 240 * 2 && (kIn < 0 || steps < kIn + 8)) {
    const input: MatchInput = kIn < 0 ? holdInput : { ...MANUAL, auto: true };
    stepMatch(s, input, DT);
    steps++;
    buf.record(wall(steps), input, s);
    drainMatchEvents(s);
    if (kIn < 0 && inReach(s.ball.p.x, s.ball.p.y, s.ball.p.z, s.playerX, PLAYER.contactX, s.playerZ) && s.bounces >= 1) kIn = steps;
  }
  assert.ok(kIn > 0, 'the ball reached the contact box');
  // Phone swing at the peak inside the contact box (with the phone's power and aim in the rewind payload).
  const now = wall(steps);
  const peak = wall(kIn) - DT * 1000 * 0.3;
  assert.equal(buf.applySwingAt(s, peak, now, NET.rewindMs, { shot: 'topspin', power: 0.85, aimX: -0.8, aimY: 0.4 }, 0), 'applied');
  const evs = drainMatchEvents(s);
  const hits = evs.filter((e): e is Extract<MatchEvent, { type: 'hit' }> => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.equal(hits.length, 1, 'exactly one hit from the phone swing');
  assert.equal(s.lastHitBy, 0);
  assert.ok(Math.abs(s.swingPower - 0.85) < 1e-9, `rewind kept the phone power: ${s.swingPower}`);
  assert.ok(Math.abs(s.swingAimX + 0.8) < 1e-9 && Math.abs(s.swingAimY - 0.4) < 1e-9, 'rewind kept the phone aim');
  const land = flyLanding(s);
  const tgt = aimTarget(-0.8, 0.4, 'topspin');
  assert.ok(land && !land.net && !land.out, 'the phone shot lands in court');
  assert.ok(land.x > 7 && land.z < -1.5, `the ball goes left and deep as aimed: x ${land.x.toFixed(2)}, z ${land.z.toFixed(2)}`);
  assert.ok(Math.hypot(land.x - tgt.x, land.z - tgt.z) < 1.2, `lands near the phone aim target (${land.x.toFixed(2)}, ${land.z.toFixed(2)})`);

  // Same replay without power/aim (old string call): default power 0.5 and centre aim, clearly slower and more central.
  const s2 = newMatchState(11, 'normal');
  Object.assign(s2, { phase: 'rally', isServe: false, lastHitBy: 1, bounces: 1, playerX: PLAYER.x, playerZ: 0 });
  s2.ball = { p: { x: PLAYER.x + PLAYER.contactX + 1.4, y: 1.0, z: 0 }, v: { x: -3.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s2.prev = { p: { ...s2.ball.p }, v: { ...s2.ball.v }, w: { ...s2.ball.w } };
  const buf2 = new MatchRewindBuffer();
  let n2 = 0;
  let k2 = -1;
  while (n2 < 240 * 2 && (k2 < 0 || n2 < k2 + 8)) {
    stepMatch(s2, holdInput, DT);
    n2++;
    buf2.record(wall(n2), holdInput, s2);
    drainMatchEvents(s2);
    if (k2 < 0 && inReach(s2.ball.p.x, s2.ball.p.y, s2.ball.p.z, s2.playerX, PLAYER.contactX, s2.playerZ)) k2 = n2;
  }
  assert.ok(k2 > 0);
  assert.equal(buf2.applySwingAt(s2, wall(k2) - DT * 1000 * 0.3, wall(n2)), 'applied');
  const oldHit = drainMatchEvents(s2).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.ok(oldHit && oldHit.type === 'hit');
  assert.ok(oldHit.speedKmh < hits[0]!.speedKmh, `phone power makes it faster than the default: ${hits[0]!.speedKmh} vs ${oldHit.speedKmh} km/h`);
  assert.ok(s2.ball.v.z > s.ball.v.z, 'the phone aim sends the ball further left than the centre aim');
});

test('F7 second phone: player 1 swings with its own power and aim in two-player mode', () => {
  const build = (power: number, aimX: number): { s: MatchState; hit: Extract<MatchEvent, { type: 'hit' }> } => {
    const s = newMatchState(5, 'normal', 1, 'hard', true);
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 0;
    s.bounces = 1;
    s.playerX = PLAYER.x;
    s.playerZ = 0;
    s.ai.x = AI_X;
    s.ai.z = 0;
    s.ai.swingT = -1;
    s.ball = { p: { x: AI_X - PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: 0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
    s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
    stepMatch(s, { move: 0, swing: false, p2: { swing: true, swingLead: PLAYER.swing.contactSweet, shot: 'topspin', power, aimX, aimY: 0.4 } }, DT);
    const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 1 && !e.serve);
    assert.ok(hit && hit.type === 'hit', `player 1 hit with power ${power} aim ${aimX}`);
    return { s, hit };
  };
  const hard = build(0.95, 1);
  const soft = build(0.2, 1);
  assert.ok(Math.abs(hard.s.p2Power - 0.95) < 1e-9 && hard.s.p2AimX === 1 && Math.abs(hard.s.p2AimY - 0.4) < 1e-9, 'second phone power and aim latched');
  assert.equal(hard.s.lastHitBy, 1);
  assert.ok(hard.hit.speedKmh > soft.hit.speedKmh + 15, `second phone power speeds up the ball: ${soft.hit.speedKmh} vs ${hard.hit.speedKmh} km/h`);
  const land = flyLanding(hard.s);
  assert.ok(land && !land.net && !land.out, 'player 1 phone shot lands in the human court');
  assert.ok(land.z < -2 && land.x < -7, `player 1 aimed to his right (world z < 0): z ${land.z.toFixed(2)}, depth ${(-land.x).toFixed(2)}`);
  // Without a second-phone payload the old default (power 0.5, centre aim) stays.
  const plain = newMatchState(5, 'normal', 1, 'hard', true);
  plain.phase = 'rally';
  plain.isServe = false;
  plain.lastHitBy = 0;
  plain.bounces = 1;
  plain.playerX = PLAYER.x;
  plain.ai.x = AI_X;
  plain.ai.z = 0;
  plain.ball = { p: { x: AI_X - PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 }, v: { x: 0.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  plain.prev = { p: { ...plain.ball.p }, v: { ...plain.ball.v }, w: { ...plain.ball.w } };
  stepMatch(plain, { move: 0, swing: false, p2: { swing: true, swingLead: PLAYER.swing.contactSweet } }, DT);
  assert.ok(Math.abs(plain.p2Power - SHOT.aim.basePower) < 1e-9 && plain.p2AimX === 0 && plain.p2AimY === 0, 'old second-phone swings default to 0.5 power and centre aim');
});

test('F7 phone touch: drag aims, hold time charges, aim is clamped', () => {
  const h = beginHold(1, 200, 400, 1000);
  assert.equal(h.aimX, 0);
  assert.equal(h.aimY, 0);
  moveHold(h, 200 + PHONE.aimDragPx / 2, 400 - PHONE.aimDragPx / 2);
  assert.ok(Math.abs(h.aimX - 0.5) < 1e-9 && Math.abs(h.aimY - 0.5) < 1e-9, 'drag right = aim right, drag up = aim deep');
  moveHold(h, 200 + 500, 400 + 500);
  assert.equal(h.aimX, 1);
  assert.equal(h.aimY, -1);
  moveHold(h, 0, 0);
  assert.equal(h.aimX, -1);
  assert.equal(h.aimY, 1);

  assert.equal(holdCharge(h, 1000), 0);
  assert.ok(Math.abs(holdCharge(h, 1000 + SHOT.power.chargeTime * 500) - 0.5) < 1e-9, 'half bar at half charge time');
  assert.equal(holdCharge(h, 1000 + SHOT.power.chargeTime * 1000), 1);
  assert.equal(holdCharge(h, 1000 + 5000), 1);
  assert.equal(holdMs(h, 700), 0);
  assert.equal(holdMs(h, 1750), 750);

  // A new touch starts centred and unused.
  const h2 = beginHold(2, 10, 10, 50);
  assert.equal(h2.aimX, 0);
  assert.equal(h2.aimY, 0);
  assert.equal(h2.used, false);
});
