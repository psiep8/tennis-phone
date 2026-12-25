import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DT, SURFACES, stepWithNet, type Ball, type SurfaceName } from '../src/sim/ball.ts';
import { solveShot } from '../src/sim/shot.ts';
import { NET, NET_SPEC, PLAYER, SERVE, SHOT, SHOT_TABLE } from '../src/config.ts';
import { SWING_TYPES, type SwingType } from '../src/net/protocol.ts';
import { drainMatchEvents, launchServe, newMatchState, stepMatch, type MatchState } from '../src/sim/match.ts';
import { MatchRewindBuffer } from '../src/sim/matchRewind.ts';

const ALL_SURFACES: SurfaceName[] = ['clay', 'hard', 'indoor', 'grass'];
type V = { x: number; y: number; z: number };

/** Same launch rule as the game (matchShots.launch): table speed, then up to 3 retries 12% faster. */
function solveWithRetry(contact: V, target: { x: number; z: number }, speed: number, spin: V, surface: SurfaceName, high: boolean): V | null {
  let s = speed;
  let v = solveShot({ contact, target, speed: s, spin, surface, high });
  for (let i = 0; !v && i < 3; i++) {
    s *= 1.12;
    v = solveShot({ contact, target, speed: s, spin, surface, high });
  }
  return v;
}

/** Ball launched from the baseline of player 0 (+x), real sim with the net, until the first bounce. */
function flight(contact: V, v: V, spin: V, surface: SurfaceName) {
  const b: Ball = { p: { ...contact }, v: { ...v }, w: { ...spin } };
  let crossed = false;
  let clearance = -Infinity;
  for (let i = 0; i < 240 * 8; i++) {
    const p0x = b.p.x;
    const r = stepWithNet(b, SURFACES[surface], NET_SPEC, () => 0.5, DT);
    if (r.net === 'net') return { stoppedByNet: true, crossed, clearance, bounce: null };
    if (p0x < 0 && b.p.x >= 0) {
      crossed = true;
      clearance = Math.max(clearance, b.p.y);
    }
    if (r.bounced) return { stoppedByNet: false, crossed, clearance, bounce: { x: b.p.x, z: b.p.z } };
  }
  return { stoppedByNet: false, crossed, clearance, bounce: null };
}

test('every shot type from the baseline clears the net and lands within 0.1 m of its target on every surface', () => {
  const contact = { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 };
  for (const surface of ALL_SURFACES) {
    for (const shot of SWING_TYPES) {
      const kind = SHOT_TABLE[shot];
      const speed = SHOT.speedSweet * kind.speed;
      const spin = { x: 0, y: 0, z: -kind.spin }; // player 0 hits toward +x: topspin is -z
      const target = { x: (kind.depthMin + kind.depthMax) / 2, z: 0 };
      const v = solveWithRetry(contact, target, speed, spin, surface, shot === 'lob');
      assert.ok(v, `${shot} on ${surface}: no launch velocity`);
      const f = flight(contact, v, spin, surface);
      assert.equal(f.stoppedByNet, false, `${shot} on ${surface}: the net stopped the ball`);
      assert.ok(f.crossed, `${shot} on ${surface}: the ball never crossed the net plane`);
      assert.ok(f.clearance > NET_SPEC.centreHeight, `${shot} on ${surface}: net clearance ${f.clearance.toFixed(2)} m`);
      assert.ok(f.bounce, `${shot} on ${surface}: the ball never landed`);
      const miss = Math.hypot(f.bounce.x - target.x, f.bounce.z - target.z);
      assert.ok(miss < 0.1, `${shot} on ${surface}: landed ${miss.toFixed(3)} m from the target`);
    }
  }
});

test('after the bounce a slice stays lower than a topspin', () => {
  const contact = { x: PLAYER.x + PLAYER.contactX, y: PLAYER.sweetHeight, z: 0 };
  const apexAfterBounce = (surface: SurfaceName, shot: 'slice' | 'topspin'): number => {
    const kind = SHOT_TABLE[shot];
    const speed = SHOT.speedSweet * kind.speed;
    const spin = { x: 0, y: 0, z: -kind.spin };
    const target = { x: Math.min(8.5, kind.depthMax), z: 0 };
    const v = solveWithRetry(contact, target, speed, spin, surface, false);
    assert.ok(v, `${shot} on ${surface}: no launch velocity`);
    const b: Ball = { p: { ...contact }, v, w: { ...spin } };
    let bounces = 0;
    let apex = 0;
    for (let i = 0; i < 240 * 5; i++) {
      const r = stepWithNet(b, SURFACES[surface], NET_SPEC, () => 0.5, DT);
      if (r.bounced) {
        bounces++;
        if (bounces === 2) break;
      } else if (bounces === 1) {
        apex = Math.max(apex, b.p.y);
      }
    }
    assert.equal(bounces, 2, `${shot} on ${surface}: the ball did not bounce twice`);
    return apex;
  };
  for (const surface of ALL_SURFACES) {
    const slice = apexAfterBounce(surface, 'slice');
    const topspin = apexAfterBounce(surface, 'topspin');
    assert.ok(slice < topspin, `${surface}: slice apex ${slice.toFixed(2)} m, topspin apex ${topspin.toFixed(2)} m`);
  }
});

/** Human-like input: timed serve, track the ball across, swing at the sweet spot. */
function brain(s: MatchState): { move: -1 | 0 | 1; swing: boolean } {
  const b = s.ball;
  if (s.phase === 'serve' && s.score.server === 0) return { move: 0, swing: s.serveT >= SERVE.sweet - DT * 0.5 };
  if ((s.phase === 'rally' || s.phase === 'serveFlight') && s.lastHitBy === 1 && b.v.x < 0) {
    const dz = b.p.z - s.playerZ;
    const move = (Math.abs(dz) < 0.12 ? 0 : dz > 0 ? 1 : -1) as -1 | 0 | 1;
    let swing = false;
    if (s.bounces >= 1) {
      const eta = (b.p.x - (PLAYER.x + PLAYER.contactX)) / -b.v.x;
      if (eta <= PLAYER.swing.contactSweet && eta > PLAYER.swing.contactSweet - 0.025) swing = true;
    }
    return { move, swing };
  }
  return { move: 0, swing: false };
}

test('the shot type is latched at swing start and survives a phone rewind', () => {
  // Latch: a swing started with 'flat' keeps its type on the next steps, which carry no shot.
  const f = newMatchState(1);
  launchServe(f, 1);
  f.phase = 'rally';
  f.isServe = false;
  f.lastHitBy = 1;
  stepMatch(f, { move: 0, swing: true, swingLead: 0, shot: 'flat' }, DT);
  assert.equal(f.swingShot, 'flat');
  stepMatch(f, { move: 0, swing: false }, DT);
  assert.equal(f.swingShot, 'flat');

  // Rewind: a phone swing at the ball with 'slice' is replayed and hits a slice, not a topspin.
  // Seed 2: after A6 (wider AI reach and autopilot space) the seeded rally of seed 21 no longer reached this contact box.
  const s = newMatchState(2, 'normal');
  const buf = new MatchRewindBuffer();
  const T0 = 5_000_000;
  const wall = (i: number) => T0 + i * DT * 1000;
  let n = 0;
  let kIn = -1;
  while (n < 240 * 20 && kIn < 0) {
    const b = brain(s);
    const input = { move: b.move, swing: s.phase === 'serve' && b.swing, shot: 'topspin' as SwingType };
    stepMatch(s, input, DT);
    n++;
    buf.record(wall(n), input, s);
    drainMatchEvents(s);
    const ball = s.ball;
    if (
      s.phase === 'rally' &&
      s.lastHitBy === 1 &&
      s.bounces >= 1 &&
      ball.v.x < 0 &&
      Math.abs(ball.p.x - (PLAYER.x + PLAYER.contactX)) <= PLAYER.reachX &&
      Math.abs(ball.p.z - s.playerZ) <= PLAYER.reachZ &&
      ball.p.y >= PLAYER.minHeight &&
      ball.p.y <= PLAYER.maxHeight
    ) {
      kIn = n;
    }
  }
  assert.ok(kIn > 0, 'an AI ball reached the contact box');
  for (let i = 0; i < 8; i++) {
    const input = brain(s);
    stepMatch(s, input, DT);
    n++;
    buf.record(wall(n), input, s);
    drainMatchEvents(s);
  }
  assert.equal(buf.applySwingAt(s, wall(kIn), wall(n), NET.rewindMs, 'slice'), 'applied');
  const hits = drainMatchEvents(s).filter((e) => e.type === 'hit' && e.by === 0 && !e.serve);
  assert.equal(hits.length, 1, 'exactly one new human hit event');
  assert.equal(s.swingShot, 'slice', 'the rewound swing kept its shot type');
  assert.ok(s.ball.w.z > 0, `slice is backspin for a +x shot (w.z = ${s.ball.w.z.toFixed(0)})`);
});
