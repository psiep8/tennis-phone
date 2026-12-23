import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingPhones, needAtStart, notePhonePresent, skipSlot0 } from '../src/net/presence.ts';

test('presence: one player never waits for phones until a slot-0 phone is used', () => {
  // Keyboard-only match: nothing to wait for, even if the pairing server is down.
  assert.deepEqual(missingPhones(needAtStart(false, []), []), []);
  // A slot-0 phone connects and later drops: the match waits for it.
  let need = notePhonePresent(needAtStart(false, []), false, [0]);
  assert.deepEqual(need, [true, false]);
  assert.deepEqual(missingPhones(need, []), [0]);
  assert.deepEqual(missingPhones(need, [0]), []); // it is back: resume
  // A second phone in one-player mode has no racket: its drop does not pause the match.
  need = notePhonePresent(need, false, [0, 1]);
  assert.deepEqual(need, [true, false]);
  assert.deepEqual(missingPhones(need, [0]), []);
  assert.deepEqual(missingPhones(need, [1]), [0]); // slot 0 still missing, slot 1 does not count
  // "Continua con la tastiera": slot 0 no longer holds the match, until its phone answers again.
  need = skipSlot0(need);
  assert.deepEqual(need, [false, false]);
  assert.deepEqual(missingPhones(need, []), []);
  need = notePhonePresent(need, false, [0]);
  assert.deepEqual(missingPhones(need, []), [0]);
});

test('presence: a one-player match restarted with a connected phone waits for it', () => {
  assert.deepEqual(needAtStart(false, [0]), [true, false]);
  assert.deepEqual(needAtStart(false, [1]), [false, false]);
  assert.deepEqual(needAtStart(false, [0, 1]), [true, false]);
});

test('presence: two players wait for both slots', () => {
  const need = needAtStart(true, []);
  assert.deepEqual(need, [true, true]);
  assert.deepEqual(missingPhones(need, []), [0, 1]);
  assert.deepEqual(missingPhones(need, [0]), [1]);
  assert.deepEqual(missingPhones(need, [1]), [0]);
  assert.deepEqual(missingPhones(need, [1, 0]), []);
  // Both phones connected at the restart: no pause.
  assert.deepEqual(missingPhones(needAtStart(true, [0, 1]), [0, 1]), []);
  // "Continua con la tastiera" skips slot 0 only: slot 1 still holds the match.
  const skipped = skipSlot0(need);
  assert.deepEqual(missingPhones(skipped, [1]), []);
  assert.deepEqual(missingPhones(skipped, []), [1]);
  // The slot-0 phone answers again, then drops: the match waits for it again.
  const back = notePhonePresent(skipped, true, [0, 1]);
  assert.deepEqual(back, [true, true]);
  assert.deepEqual(missingPhones(back, [1]), [0]);
});
