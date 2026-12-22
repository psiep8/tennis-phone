import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, DT, SURFACES, step, bounce, type Ball } from '../src/sim/ball.ts';
import { newMatch, pointTo, pointLabel, type Match, type Player } from '../src/sim/scoring.ts';

const ball = (p: [number, number, number], v: [number, number, number], w: [number, number, number] = [0, 0, 0]): Ball => ({
  p: { x: p[0], y: p[1], z: p[2] }, v: { x: v[0], y: v[1], z: v[2] }, w: { x: w[0], y: w[1], z: w[2] },
});
function flyUntilBounce(b: Ball) {
  for (let t = 0; t < 10; t += DT) if (step(b, SURFACES.hard)) return b.p.x;
  throw new Error('no bounce');
}

test('ITF drop test: 254 cm drop rebounds 135-147 cm on a rigid block', () => {
  const rigid = { restitution: 0.765, friction: 0.6 };
  const b = ball([0, 2.54 + BALL_RADIUS, 0], [0, 0, 0]);
  while (!step(b, rigid));
  let top = 0;
  while (b.v.y > 0) { step(b, rigid); top = Math.max(top, b.p.y - BALL_RADIUS); }
  assert.ok(top > 1.35 && top < 1.47, `rebound ${top}`);
});

test('topspin lands shorter, backspin longer', () => {
  const shot = (wz: number) => flyUntilBounce(ball([0, 1, 0], [28, 4, 0], [0, 0, wz]));
  assert.ok(shot(-250) < shot(0));
  assert.ok(shot(150) > shot(0));
});

test('sidespin curves the ball and mirrors exactly', () => {
  const side = (wy: number) => { const b = ball([0, 1, 0], [28, 4, 0], [0, wy, 0]); flyUntilBounce(b); return b.p.z; };
  assert.ok(Math.abs(side(200)) > 0.3);
  assert.ok(Math.abs(side(200) + side(-200)) < 1e-9);
});

test('clay bounces higher and slower than grass', () => {
  const hit = (s: keyof typeof SURFACES) => { const b = ball([0, BALL_RADIUS, 0], [25, -9, 0]); bounce(b, SURFACES[s]); return b.v; };
  assert.ok(hit('clay').y > hit('grass').y);
  assert.ok(hit('clay').x < hit('grass').x);
});

test('surface values fall in the intended ITF pace categories', () => {
  const cpr = (s: keyof typeof SURFACES) => 100 * (1 - SURFACES[s].friction) + 150 * (0.81 - SURFACES[s].restitution);
  assert.ok(cpr('clay') < 30);
  assert.ok(cpr('hard') >= 35 && cpr('hard') < 40);
  assert.ok(cpr('grass') >= 45);
});

const play = (m: Match, p: Player, n: number) => { for (let i = 0; i < n; i++) m = pointTo(m, p); return m; };

test('deuce, advantage, game', () => {
  let m = play(play(newMatch(), 0, 3), 1, 3);
  assert.equal(pointLabel(m), 'Parità');
  m = pointTo(m, 0);
  assert.equal(pointLabel(m), 'Vantaggio 1');
  m = pointTo(m, 0);
  assert.deepEqual(m.games, [1, 0]);
  assert.equal(m.server, 1);
});

test('tie-break serve order and set win', () => {
  let m = newMatch();
  for (let g = 0; g < 6; g++) m = play(play(m, 0, 4), 1, 4);
  assert.ok(m.tiebreak);
  const first = m.server;
  const order: Player[] = [];
  for (let i = 0; i < 6; i++) { order.push(m.server); m = pointTo(m, (i % 2) as Player); }
  const second = (1 - first) as Player;
  assert.deepEqual(order, [first, second, second, first, first, second]);
  m = play(m, 0, 4);
  assert.equal(m.winner, 0);
});
