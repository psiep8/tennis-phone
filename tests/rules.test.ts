import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, pointTo, serveSide, type Match } from '../src/sim/scoring.ts';
import { serveGeometry, isServeBoxIn, isInOpponentCourt, hitQuality, inReach } from '../src/sim/rules.ts';
import { PLAYER } from '../src/config.ts';

const play = (m: Match, p: 0 | 1, n: number): Match => {
  for (let i = 0; i < n; i++) m = pointTo(m, p);
  return m;
};

test('serve side: right court on even points, left on odd; tie-break order', () => {
  let m: Match = newMatch();
  assert.equal(serveSide(m), 0);
  m = pointTo(m, 0);
  assert.equal(serveSide(m), 1);
  m = pointTo(m, 1);
  assert.equal(serveSide(m), 0);
  m = pointTo(m, 1);
  assert.equal(serveSide(m), 1);

  // 6-6: tie-break. First point from the right, then two ad, two deuce, ...
  let t: Match = newMatch();
  for (let g = 0; g < 6; g++) t = play(play(t, 0, 4), 1, 4);
  assert.ok(t.tiebreak);
  const order: number[] = [serveSide(t)];
  for (let i = 0; i < 5; i++) {
    t = pointTo(t, (i % 2) as 0 | 1);
    order.push(serveSide(t));
  }
  assert.deepEqual(order, [0, 1, 1, 0, 0, 1]);
});

test('serve geometry: server and receiver on opposite halves, diagonal box', () => {
  const p0Deuce = serveGeometry(0, 0);
  assert.ok(p0Deuce.serverZ > 0 && p0Deuce.receiverZ < 0 && p0Deuce.boxZSign === -1);
  const p0Ad = serveGeometry(0, 1);
  assert.ok(p0Ad.serverZ < 0 && p0Ad.receiverZ > 0 && p0Ad.boxZSign === 1);
  const p1Deuce = serveGeometry(1, 0);
  assert.ok(p1Deuce.serverZ < 0 && p1Deuce.receiverZ > 0 && p1Deuce.boxZSign === 1);
  const p1Ad = serveGeometry(1, 1);
  assert.ok(p1Ad.serverZ > 0 && p1Ad.receiverZ < 0 && p1Ad.boxZSign === -1);
  // Both players serve from their own right side: the same z side in this mirror geometry.
  assert.equal(p0Deuce.serverZ, p1Ad.serverZ);
});

test('service box and court bounds: lines are in', () => {
  // Player 0 serving from the deuce court: box x in [0, 6.4], z in [-4.115, 0].
  assert.equal(isServeBoxIn(0, 0, 5, -2), true);
  assert.equal(isServeBoxIn(0, 0, 6.4, -2), true);
  assert.equal(isServeBoxIn(0, 0, 6.5, -2), false); // beyond the service line
  assert.equal(isServeBoxIn(0, 0, 5, 0.3), false); // wrong half
  assert.equal(isServeBoxIn(0, 0, 5, -4.14), true); // touching the singles sideline
  assert.equal(isServeBoxIn(0, 0, 5, -4.2), false);
  assert.equal(isServeBoxIn(0, 1, 5, 2), true); // ad court
  assert.equal(isServeBoxIn(0, 1, 5, -2), false);
  // Player 1 serving from the ad court: box x in [-6.4, 0], z in [-4.115, 0].
  assert.equal(isServeBoxIn(1, 1, -5, -2), true);
  assert.equal(isServeBoxIn(1, 1, -5, 2), false);
  assert.equal(isServeBoxIn(1, 0, -5, 2), true);
  // Whole singles court for rally shots.
  assert.equal(isInOpponentCourt(0, 10, 3.9), true);
  assert.equal(isInOpponentCourt(0, 12.0, 0), false);
  assert.equal(isInOpponentCourt(0, 5, 4.2), false);
  assert.equal(isInOpponentCourt(1, -10, -3.9), true);
  assert.equal(isInOpponentCourt(1, 2, 0), false);
});

test('hit quality and reach are shared by both players', () => {
  const sw = PLAYER.swing;
  const perfect = hitQuality(sw.contactSweet, PLAYER.sweetHeight, 1.0, 1.0);
  assert.equal(perfect.q, 1);
  assert.equal(perfect.qTime, 1);
  const late = hitQuality(sw.contactEnd + 0.05, PLAYER.sweetHeight, 1.0, 1.0);
  assert.equal(late.qTime, 0);
  assert.ok(late.q < perfect.q);
  const far = hitQuality(sw.contactSweet, PLAYER.sweetHeight, 3.0, 1.0);
  assert.equal(far.qLateral, 0);
  assert.equal(inReach(PLAYER.x + PLAYER.contactX, 0.9, 0, PLAYER.x, PLAYER.contactX, 0), true);
  assert.equal(inReach(PLAYER.x + PLAYER.contactX, 0.9, 1.5, PLAYER.x, PLAYER.contactX, 0), false);
  assert.equal(inReach(PLAYER.x + PLAYER.contactX, 3.0, 0, PLAYER.x, PLAYER.contactX, 0), false);
});
