import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage, encodeMessage, type LiveMessage, type SwingMessage } from '../src/net/protocol.ts';
import { BALL_RADIUS, DT, SURFACES, stepWithNet } from '../src/sim/ball.ts';
import { NET, NET_SPEC, PLAYER, SHOT } from '../src/config.ts';
import { drainMatchEvents, newMatchState, stepMatch, type MatchEvent, type MatchInput, type MatchState } from '../src/sim/match.ts';
import { MatchRewindBuffer } from '../src/sim/matchRewind.ts';
import { inReach } from '../src/sim/rules.ts';
import { AI_X } from '../src/sim/ai.ts';
import { feedbackForMatchEvent } from '../src/ui/hud.ts';
import { calibrateDirection, directionOffset } from '../src/controller/swing.ts';

const MANUAL: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };
const SW = PLAYER.swing;
/** Swing timer that gives timing error `dev` at contact: -1 earliest contact (aims left), +1 latest (aims right). */
const devT = (dev: number): number => SW.contactSweet + dev * (SW.contactSweet - SW.contactStart);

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

type HitOpts = { power?: number; dir?: number; shot?: MatchInput['shot']; swingT?: number; timingAim?: boolean; aimX?: number };

/** A phone swing through stepMatch: power from the swing, direction offset (aimX), timing aim on or off. */
function phoneHit(seed: number, o: HitOpts = {}) {
  const s = newMatchState(seed, 'easy');
  ballInRacket(s);
  const input: MatchInput = {
    ...MANUAL, swing: true, swingLead: o.swingT ?? SW.contactSweet, shot: o.shot ?? 'topspin', power: o.power ?? 0.5,
    swingAimX: o.aimX ?? o.dir ?? 0, swingAimY: 0, swingTimingAim: o.timingAim ?? true,
  };
  stepMatch(s, input, DT);
  const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.ok(hit && hit.type === 'hit', `seed ${seed}: the phone swing meets the ball`);
  const land = flyLanding(s);
  return { s, hit, land };
}

test('F7 protocol: old messages still parse; swing and live keep backward-compatible optional fields', () => {
  const old = { v: 1 as const, type: 'swing' as const, seq: 10, t: 5, power: 0.5, direction: 0.1, elevation: 0, faceRoll: 0, shot: 'flat' as const };
  assert.deepEqual(parseMessage(old), old);
  const withAim: SwingMessage = { ...old, seq: 11, t: 1234.5, shot: 'slice', aimX: -0.6, aimY: 0.8 };
  assert.deepEqual(parseMessage(encodeMessage(withAim)), withAim);
  const oldLive = { v: 1, type: 'live', seq: 12, power: 0.2 };
  assert.deepEqual(parseMessage(oldLive), oldLive);
  const live: LiveMessage = { v: 1, type: 'live', seq: 13, power: 0.4, holding: true, aimX: 0.9, aimY: -0.3 };
  assert.deepEqual(parseMessage(encodeMessage(live)), live);
  const clamped = parseMessage({ ...live, power: 3, aimX: 5, aimY: -9 });
  assert.ok(clamped && clamped.type === 'live');
  assert.equal(clamped.power, 1);
  assert.equal(clamped.aimX, 1);
  assert.equal(clamped.aimY, -1);
  assert.equal(parseMessage({ ...withAim, aimX: 'left' }), null);
  assert.equal(parseMessage({ ...withAim, aimY: NaN }), null);
  assert.equal(parseMessage({ ...live, holding: 'yes' }), null);
});

test('F7 direction calibration: three swings (left, centre, right) set the correction; too-alike swings turn it off', () => {
  const cal = calibrateDirection(-0.3, 0.02, 0.34);
  assert.equal(cal.ok, true);
  assert.ok(Math.abs(directionOffset(-0.3, cal) + 1) < 1e-9, 'calibration left swing = full left');
  assert.ok(Math.abs(directionOffset(0.34, cal) - 1) < 1e-9, 'calibration right swing = full right');
  // The centre swing sets the zero: a raw value equal to the centre calibration means no correction.
  assert.equal(directionOffset(0.02, cal), 0);
  assert.equal(directionOffset(cal.mid, cal), 0);
  assert.ok(Math.abs(directionOffset(0.18, cal) - 0.5) < 1e-9, 'halfway raw direction = half correction');
  assert.equal(directionOffset(-0.5, cal), -1, 'clamped to -1');
  assert.equal(directionOffset(0.9, cal), 1, 'clamped to +1');
  // Tiny raw values near the middle are noise: dead zone.
  assert.equal(directionOffset(cal.mid + 0.01, cal), 0);
  // Practice swings that are all alike: calibration is off and the PC gets no direction correction.
  const flat = calibrateDirection(0.05, 0.04, 0.06);
  assert.equal(flat.ok, false);
  assert.equal(directionOffset(0.5, flat), 0);
  assert.equal(directionOffset(0.5, null), 0);
});

test('F7 timing aim: phone swings go left when early and right when late; sweet timing is centre; keyboard unchanged', () => {
  const centre = phoneHit(8, { swingT: devT(0) });
  const early = phoneHit(8, { swingT: devT(-0.4) });
  const late = phoneHit(8, { swingT: devT(0.4) });
  for (const r of [centre, early, late]) assert.ok(r.land && !r.land.net && !r.land.out, 'phone timing shots land in court');
  assert.ok(Math.abs(centre.land!.z) < 0.8, `sweet timing aims centre: z ${centre.land!.z.toFixed(2)}`);
  assert.ok(early.land!.z < -1.2, `early contact aims left (cross-court): z ${early.land!.z.toFixed(2)}`);
  assert.ok(late.land!.z > 1.2, `late contact aims right (down the line): z ${late.land!.z.toFixed(2)}`);
  assert.ok(early.land!.z < centre.land!.z - 1 && late.land!.z > centre.land!.z + 1, 'timing moves the landing to either side');

  // Same early contact on the keyboard (no timing aim): only the small timing pull, stays near the centre.
  const kb = phoneHit(8, { swingT: devT(-0.4), timingAim: false });
  assert.ok(kb.land && !kb.land.net && !kb.land.out);
  assert.ok(kb.land.z > -0.8, `keyboard keeps its own aim: z ${kb.land.z.toFixed(2)}`);
  assert.ok(kb.land.z > early.land!.z + 0.8, 'the timing aim belongs to the phone only');

  // The labels stay the keyboard ones: perfect, Presto, Tardi.
  assert.equal(centre.hit.label, 'perfect');
  assert.deepEqual(feedbackForMatchEvent(centre.hit, 0), { text: 'Perfetto!', tone: 'perfect' });
  const veryEarly = phoneHit(8, { swingT: devT(-0.5) });
  assert.equal(veryEarly.hit.timing, 'early');
  assert.deepEqual(feedbackForMatchEvent(veryEarly.hit, 0), { text: 'Presto!', tone: 'weak' });
  const veryLate = phoneHit(8, { swingT: devT(0.5) });
  assert.equal(veryLate.hit.timing, 'late');
  assert.deepEqual(feedbackForMatchEvent(veryLate.hit, 0), { text: 'Tardi!', tone: 'weak' });
});

test('F7 phone swing: power sets speed, gesture direction adds up to 30%, the shot type comes from the gesture', () => {
  const soft = phoneHit(8, { power: 0.15 });
  const hard = phoneHit(8, { power: 0.9 });
  assert.ok(hard.hit.speedKmh > soft.hit.speedKmh + 15, `swing power speeds up the ball: ${soft.hit.speedKmh} vs ${hard.hit.speedKmh} km/h`);

  // Direction correction (worst case = SHOT.aim.dirAim, 30% of the side): a centred, sweet swing aimed right.
  const right = phoneHit(8, { swingT: devT(0), dir: SHOT.aim.dirAim });
  const left = phoneHit(8, { swingT: devT(0), dir: -SHOT.aim.dirAim });
  const rLand = right.land;
  const lLand = left.land;
  assert.ok(rLand && !rLand.net && !rLand.out && lLand && !lLand.net && !lLand.out);
  assert.ok(rLand.z > 0.5 && lLand.z < -0.5, `direction bends the shot: left ${lLand.z.toFixed(2)}, right ${rLand.z.toFixed(2)}`);
  assert.ok(Math.abs(rLand.z) < 1.6, `direction correction stays under 30% of the full side (${rLand.z.toFixed(2)} m)`);
  // Direction and timing add up: an early swing steered right goes less far left than a plain early swing.
  const early = phoneHit(8, { swingT: devT(-0.4) });
  const earlyRight = phoneHit(8, { swingT: devT(-0.4), dir: SHOT.aim.dirAim });
  assert.ok(earlyRight.land!.z > early.land!.z + 0.5, `direction offsets the timing aim: ${early.land!.z.toFixed(2)} → ${earlyRight.land!.z.toFixed(2)}`);

  // Shot type: a drop stays short, a topspin goes deep.
  const drop = phoneHit(8, { shot: 'drop' });
  const top = phoneHit(8, { shot: 'topspin' });
  const dLand = drop.land;
  const tLand = top.land;
  assert.ok(dLand && tLand && !dLand.net && !tLand.net && !dLand.out && !tLand.out);
  assert.ok(dLand.x < 4.5 && tLand.x > 7, `drop short (${dLand.x.toFixed(2)} m), topspin deep (${tLand.x.toFixed(2)} m)`);
});

test('F7 rewind: a phone swing at its peak brings power, direction offset and timing aim into the simulation', () => {
  const T0 = 9_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  const staged = (): MatchState => {
    const s = newMatchState(11, 'normal');
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 1;
    s.bounces = 1;
    s.playerX = PLAYER.x;
    s.playerZ = 0;
    s.ball = { p: { x: PLAYER.x + PLAYER.contactX + 1.4, y: 1.0, z: 0 }, v: { x: -3.2, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
    s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
    return s;
  };
  /** Record an incoming ball with the plain autopilot input until it reaches the contact box; returns the last step. */
  const record = (s: MatchState) => {
    const buf = new MatchRewindBuffer();
    let steps = 0;
    let kIn = -1;
    while (steps < 240 * 2 && (kIn < 0 || steps < kIn + 8)) {
      const input: MatchInput = { move: 0, moveX: 0, auto: true, swing: false };
      stepMatch(s, input, DT);
      steps++;
      buf.record(wall(steps), input, s);
      drainMatchEvents(s);
      if (kIn < 0 && inReach(s.ball.p.x, s.ball.p.y, s.ball.p.z, s.playerX, PLAYER.contactX, s.playerZ)) kIn = steps;
    }
    assert.ok(kIn > 0, 'the ball reached the contact box');
    return { buf, steps, kIn };
  };

  const s = staged();
  const a = record(s);
  const now = wall(a.steps);
  const peak = wall(a.kIn) - DT * 1000 * 0.3;
  assert.equal(a.buf.applySwingAt(s, peak, now, NET.rewindMs, { shot: 'topspin', power: 0.85, aimX: 0.2, aimY: 0, timingAim: true }, 0), 'applied');
  const hits = drainMatchEvents(s).filter((e): e is Extract<MatchEvent, { type: 'hit' }> => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.equal(hits.length, 1, 'exactly one hit from the phone swing');
  assert.ok(Math.abs(s.swingPower - 0.85) < 1e-9, `rewind kept the swing power: ${s.swingPower}`);
  assert.ok(Math.abs(s.swingAimX - 0.2) < 1e-9, 'rewind kept the direction offset');
  assert.equal(s.swingTimingAim, true, 'rewind turned the timing aim on');
  // Peak = sweet contact → centre aim plus the small direction offset: the ball goes to the striker's right.
  assert.ok(s.ball.v.z > 0.2, `direction offset sends the ball right of centre: v.z ${s.ball.v.z.toFixed(2)}`);
  const land = flyLanding(s);
  assert.ok(land && !land.net && !land.out, 'the phone shot lands in court');
  assert.ok(land.z > 0.3 && land.z < 2, `lands right of centre: z ${land.z.toFixed(2)}`);

  // The old string call keeps its defaults: power 0.5, no direction offset, no timing aim (slower and centre).
  const s2 = staged();
  const b = record(s2);
  assert.equal(b.buf.applySwingAt(s2, wall(b.kIn) - DT * 1000 * 0.3, wall(b.steps)), 'applied');
  const oldHit = drainMatchEvents(s2).find((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.ok(oldHit && oldHit.type === 'hit');
  assert.equal(s2.swingTimingAim, false, 'plain swing: no timing aim');
  assert.ok(Math.abs(s2.swingPower - SHOT.aim.basePower) < 1e-9, 'plain swing: default power');
  assert.ok(oldHit.speedKmh < hits[0]!.speedKmh, `swing power makes it faster: ${hits[0]!.speedKmh} vs ${oldHit.speedKmh} km/h`);
  assert.ok(s2.ball.v.z < s.ball.v.z, 'without the direction offset the ball stays more central');
});

test('F7 rewind timing aim: replay from the swing start lets the ball be met before the peak (early, left) and after it (late, right)', () => {
  const T0 = 12_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  const staged = (): MatchState => {
    const s = newMatchState(8, 'easy');
    s.phase = 'rally';
    s.isServe = false;
    s.lastHitBy = 1;
    s.bounces = 1;
    s.playerX = PLAYER.x;
    s.playerZ = 0;
    const edge = PLAYER.x + PLAYER.contactX + PLAYER.reachX; // near edge of the racket box
    s.ball = { p: { x: edge + 0.6, y: 1.06, z: 0 }, v: { x: -4, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
    s.prev = { p: { ...s.ball.p }, v: { ...s.ball.v }, w: { ...s.ball.w } };
    return s;
  };
  /** Record the incoming ball (no swing) from ~0.15 s before the box to 16 steps after it enters the box. */
  const record = (s: MatchState) => {
    const buf = new MatchRewindBuffer();
    let steps = 0;
    let kIn = -1;
    while (steps < 240 && (kIn < 0 || steps < kIn + 16)) {
      const input: MatchInput = { move: 0, moveX: 0, auto: false, swing: false };
      stepMatch(s, input, DT);
      steps++;
      buf.record(wall(steps), input, s);
      drainMatchEvents(s);
      if (kIn < 0 && inReach(s.ball.p.x, s.ball.p.y, s.ball.p.z, s.playerX, PLAYER.contactX, s.playerZ)) kIn = steps;
    }
    assert.ok(kIn > 30, 'the ball was recorded approaching the box');
    return { buf, steps, kIn };
  };
  /** Phone swing (timing aim on, no direction) whose peak falls `offsetMs` after the step when the ball enters the box. */
  const rewindHit = (offsetMs: number) => {
    const s = staged();
    const r = record(s);
    const peak = wall(r.kIn) + offsetMs;
    const res = r.buf.applySwingAt(s, peak, wall(r.steps), NET.rewindMs, { shot: 'topspin', power: 0.6, aimX: 0, aimY: 0, timingAim: true }, 0);
    assert.equal(res, 'applied', `peak offset ${offsetMs} ms`);
    const hits = drainMatchEvents(s).filter((e): e is Extract<MatchEvent, { type: 'hit' }> => e.type === 'hit' && e.by === 0 && !e.serve);
    assert.equal(hits.length, 1, `one hit (peak offset ${offsetMs} ms)`);
    return { s, hit: hits[0]!, land: flyLanding(s) };
  };

  // Peak 55 ms AFTER the ball enters the box: the contact comes early in the swing (dev ≈ -0.5) → «Presto!», left.
  const early = rewindHit(55);
  // Peak 55 ms BEFORE the ball enters the box: the contact comes late in the swing (dev ≈ +0.5) → «Tardi!», right.
  const late = rewindHit(-55);
  // Peak on the ball's entry into the box: sweet contact (dev ≈ 0) → «Perfetto!», centre.
  const sweet = rewindHit(0);

  assert.equal(early.hit.timing, 'early', 'contact before the peak is early timing');
  assert.equal(early.hit.label, 'weak');
  assert.deepEqual(feedbackForMatchEvent(early.hit, 0), { text: 'Presto!', tone: 'weak' });
  assert.equal(late.hit.timing, 'late', 'contact after the peak is late timing');
  assert.equal(late.hit.label, 'weak');
  assert.deepEqual(feedbackForMatchEvent(late.hit, 0), { text: 'Tardi!', tone: 'weak' });
  assert.equal(sweet.hit.label, 'perfect');
  assert.equal(sweet.hit.timing, undefined);
  for (const r of [early, late, sweet]) assert.ok(r.land && !r.land.net && !r.land.out, 'the timing shot lands in court');
  assert.ok(early.land!.z < -1.2, `early contact aims left: z ${early.land!.z.toFixed(2)}`);
  assert.ok(late.land!.z > 1.2, `late contact aims right: z ${late.land!.z.toFixed(2)}`);
  assert.ok(Math.abs(sweet.land!.z) < 0.8, `sweet timing aims centre: z ${sweet.land!.z.toFixed(2)}`);
  assert.ok(early.s.ball.v.z < late.s.ball.v.z - 1, 'the same swing aims on both sides of the centre');
});

test('F7 second phone: player 1 uses its own swing power and timing aim in two-player mode', () => {
  const build = (power: number, opts: { timingAim?: boolean; aimX?: number; swingT?: number } = {}) => {
    const s = newMatchState(5, 'easy', 1, 'hard', true);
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
    stepMatch(s, {
      move: 0, swing: false,
      p2: { swing: true, swingLead: opts.swingT ?? SW.contactSweet, shot: 'topspin', power, aimX: opts.aimX ?? 0, aimY: 0, timingAim: opts.timingAim ?? true },
    }, DT);
    const hit = drainMatchEvents(s).find((e) => e.type === 'hit' && e.by === 1 && !e.serve);
    assert.ok(hit && hit.type === 'hit', `player 1 hit with power ${power}`);
    return { s, hit, land: flyLanding(s) };
  };
  const hard = build(0.95);
  const soft = build(0.2);
  assert.ok(Math.abs(hard.s.p2Power - 0.95) < 1e-9 && hard.s.p2TimingAim === true, 'second phone power and timing aim latched');
  assert.equal(hard.s.lastHitBy, 1);
  assert.ok(hard.hit.speedKmh > soft.hit.speedKmh + 15, `second phone power speeds up the ball: ${soft.hit.speedKmh} vs ${hard.hit.speedKmh} km/h`);

  // Timing aim for player 1: early contact = his left (world +z), late contact = his right (world -z).
  const early = build(0.6, { swingT: devT(-0.4) });
  const late = build(0.6, { swingT: devT(0.4) });
  assert.ok(early.land && !early.land.net && !early.land.out && late.land && !late.land.net && !late.land.out);
  assert.ok(early.land.z > 1.2, `player 1 early contact → his left (world z +): ${early.land.z.toFixed(2)}`);
  assert.ok(late.land.z < -1.2, `player 1 late contact → his right (world z -): ${late.land.z.toFixed(2)}`);

  // The old payload (power only, no timing aim, centre aim): default-like behaviour stays.
  const plain = build(0.5, { timingAim: false });
  assert.equal(plain.s.p2TimingAim, false);
  assert.ok(plain.land && !plain.land.net && !plain.land.out && Math.abs(plain.land.z) < 0.9, 'no timing aim: stays near the centre');
});
