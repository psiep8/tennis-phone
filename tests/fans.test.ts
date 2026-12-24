import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAN_ROWS, TURN_MAX, fanLookYaw, fanOvation, pickFanSlots } from '../src/render/fans.ts';
import { VENUES } from '../src/render/venues/index.ts';
import type { Slot } from '../src/render/bowl.ts';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function slot(row: number, piece: string, x: number): Slot {
  return { x, y: 1 + row * 0.42, z: -10.5, face: Math.PI, piece, row };
}

test('fans: only the first three rows of the lower tier get light 3D people, most seats stay taken', () => {
  const slots: Slot[] = [];
  for (let r = 0; r < 6; r++) for (let k = 0; k < 100; k++) slots.push(slot(r, 'lower s', k));
  for (let r = 0; r < 4; r++) for (let k = 0; k < 100; k++) slots.push(slot(r, 'upper s', k));
  slots.push({ ...slot(0, 'lower c', 500), taken: true });
  const rnd = seeded(7);
  const fans = pickFanSlots(slots, rnd);
  assert.ok(fans.length > 190 && fans.length < 265, `picked ${fans.length} of 300 first-row seats`);
  assert.ok(fans.every((s) => s.piece.startsWith('lower') && s.row < FAN_ROWS));
  assert.ok(fans.every((s) => s.taken === true));
  assert.ok(!fans.includes(slots[100 * 6 + 2 * 100 + 5]!), 'upper-tier seat never picked');
  assert.ok(!fans.some((s) => s.x === 500 && s.piece === 'lower c'), 'already taken seat left alone');
  // Rows further back stay free for scans and cards.
  for (let r = FAN_ROWS; r < 6; r++) for (let k = 0; k < 100; k++) assert.ok(!slots[r * 100 + k]!.taken);
  // The seats left free in the first rows stay available for the scanned people and the cards (about 1 in 5).
  const freeFront = slots.slice(0, 300).filter((s) => !s.taken).length;
  assert.ok(freeFront > 40 && freeFront < 110, `free front-row seats: ${freeFront}`);
  // A second pass can only pick among those free seats, never a seat already taken by a fan.
  const again = pickFanSlots(slots, rnd);
  assert.ok(again.length > 0 && again.every((s) => s.taken && s.row < FAN_ROWS && !fans.includes(s)));
});

test('fans: head yaw points at the ball, turns both ways and stops at the neck limit', () => {
  // Fan facing the court (+z is its front when yaw = 0): ball straight ahead.
  assert.ok(Math.abs(fanLookYaw(0, 0, 10, 0, 20)) < 1e-9);
  // Ball to the right (+x): turns right, small angle kept exact.
  const right = fanLookYaw(0, 0, 10, 3, 13);
  assert.ok(Math.abs(right - Math.PI / 4) < 1e-9);
  // Ball far to the right or behind: stopped at +-TURN_MAX.
  assert.equal(fanLookYaw(0, 0, 10, 50, 11), TURN_MAX);
  assert.equal(fanLookYaw(0, 0, 10, -50, 11), -TURN_MAX);
  // Fan facing -z (yaw = PI): ball in front of it (-z) needs no turn.
  assert.ok(Math.abs(fanLookYaw(Math.PI, 0, 10, 0, 0)) < 1e-9);
  // Angle wraps across +-PI instead of spinning the long way round: fan facing nearly -z, ball to its left (-x)
  // needs a turn to +x side of the neck range, not the opposite side.
  assert.equal(fanLookYaw(3.1, 0, 0, -5, 0), TURN_MAX);
});

test('fans: ovation timeline rises, claps, sits down; a stronger cheer lasts longer', () => {
  const s = 1.0;
  assert.deepEqual(fanOvation(-0.1, s), { rise: 0, clap: 0 });
  assert.deepEqual(fanOvation(0, s), { rise: 0, clap: 0 });
  const early = fanOvation(0.08, s);
  assert.ok(early.rise > 0 && early.rise < 1, 'rising smoothly');
  assert.equal(fanOvation(0.3, s).rise, 1, 'on their feet after the rise time');
  // Clapping wave spans nearly the whole 0..1 range while standing.
  let lo = 1;
  let hi = 0;
  for (let t = 0.3; t < 1.0; t += 0.005) {
    const { rise, clap } = fanOvation(t, s);
    assert.equal(rise, 1);
    lo = Math.min(lo, clap);
    hi = Math.max(hi, clap);
  }
  assert.ok(lo < 0.05 && hi > 0.95, `clap wave ${lo.toFixed(2)}..${hi.toFixed(2)}`);
  const end = 0.28 + 0.9 + 0.4 * s + 0.3;
  assert.equal(fanOvation(end - 0.05, s).rise < 1, true, 'sitting back down at the end');
  assert.deepEqual(fanOvation(end + 0.01, s), { rise: 0, clap: 0 });
  assert.equal(fanOvation(1.55, 1.3).rise, 1, 'a loud cheer keeps people standing longer');
  assert.ok(fanOvation(1.55, 0.8).rise < 1, 'a quiet cheer is already sitting back down');
  assert.deepEqual(fanOvation(2.1, 0.8), { rise: 0, clap: 0 }, 'a quiet cheer is over before a loud one');
  assert.ok(fanOvation(1.9, 1.3).rise > 0, 'the loud cheer is still finishing');
});

test('fans: every venue chooses 3 or 4 dress colours for its front rows', () => {
  for (const v of Object.values(VENUES)) {
    const colors = v.style.fans;
    assert.ok(Array.isArray(colors) && colors.length >= 3 && colors.length <= 4, `${v.name}: ${colors?.length} colours`);
  }
  // The Palazzetto front rows stay dark like its crowd.
  assert.ok(VENUES.indoor.style.fans!.every((c) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255) < 300));
});
