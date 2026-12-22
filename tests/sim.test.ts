import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, DT, SURFACES, step, bounce, stepWithNet, netHeight, type Ball } from '../src/sim/ball.ts';
import { newMatch, pointTo, pointLabel, playerPointLabel, type Match, type Player } from '../src/sim/scoring.ts';
import { COURT, NET_SPEC } from '../src/config.ts';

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

test('indoor cement is slightly faster than outdoor hard and still slower than grass', () => {
  const cpr = (s: keyof typeof SURFACES) => 100 * (1 - SURFACES[s].friction) + 150 * (0.81 - SURFACES[s].restitution);
  assert.ok(cpr('indoor') > cpr('hard'));
  assert.ok(cpr('indoor') < cpr('grass'));
  // With backspin the contact slips, so the friction value itself decides the grip: a faster court keeps more speed.
  const hit = (s: keyof typeof SURFACES) => { const b = ball([0, BALL_RADIUS, 0], [25, -9, 0], [0, 0, 150]); bounce(b, SURFACES[s]); return b.v; };
  assert.ok(hit('indoor').x > hit('hard').x && hit('indoor').x < hit('grass').x);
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

test('player point labels: 0/15/30/40, deuce 40-40, AD, and raw tie-break points', () => {
  let m = newMatch();
  assert.equal(playerPointLabel(m, 0), '0');
  m = play(m, 0, 1);
  assert.equal(playerPointLabel(m, 0), '15');
  m = play(m, 0, 2);
  assert.equal(playerPointLabel(m, 0), '40');
  assert.equal(playerPointLabel(m, 1), '0');
  let d = play(play(newMatch(), 0, 3), 1, 3);
  assert.equal(playerPointLabel(d, 0), '40');
  assert.equal(playerPointLabel(d, 1), '40');
  d = pointTo(d, 1);
  assert.equal(playerPointLabel(d, 0), '40');
  assert.equal(playerPointLabel(d, 1), 'AD');
  let tb = newMatch();
  for (let g = 0; g < 6; g++) tb = play(play(tb, 0, 4), 1, 4);
  tb = play(tb, 0, 2);
  assert.equal(playerPointLabel(tb, 0), '2');
  assert.equal(playerPointLabel(tb, 1), '0');
});

test('set history records games and tie-break points of completed sets', () => {
  const game = (m: Match, p: number) => play(m, p as Player, 4);
  let m = newMatch(3);
  assert.deepEqual(m.history, []);
  m = [0, 1, 0, 1, 0, 1, 0, 1, 0, 0].reduce(game, m); // 6-4
  assert.deepEqual(m.sets, [1, 0]);
  assert.deepEqual(m.games, [0, 0]);
  assert.deepEqual(m.history, [{ games: [6, 4], tiebreak: null }]);
  m = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1].reduce(game, m); // 6-6
  assert.ok(m.tiebreak);
  m = play(m, 1, 3);
  m = play(m, 0, 7); // tie-break 7-3
  assert.deepEqual(m.sets, [2, 0]);
  assert.equal(m.winner, null);
  assert.deepEqual(m.history, [{ games: [6, 4], tiebreak: null }, { games: [7, 6], tiebreak: [7, 3] }]);
  assert.deepEqual(m.games, [0, 0]);
  // A new match starts with an empty history.
  const fresh = newMatch(3);
  assert.deepEqual(fresh.history, []);
});

test('net: a low ball hits the net body and dies on the hitter side', () => {
  const b = ball([-2, 0.5, 0], [18, 0, 0]);
  let hit = 'none';
  for (let i = 0; i < 60 && hit === 'none'; i++) hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net;
  assert.equal(hit, 'net');
  assert.ok(b.p.x < 0, `stays on the hitter side, x=${b.p.x}`);
  assert.ok(b.v.x < 0 && b.v.x > -18 * 0.2, `lost most of its speed, vx=${b.v.x}`);
  // It falls and bounces on the hitter's side.
  let bounced = false;
  for (let i = 0; i < 240 * 2; i++) {
    if (stepWithNet(b, SURFACES.hard, NET_SPEC).bounced) bounced = true;
    assert.ok(b.p.x < 0.05, `never crosses the net, x=${b.p.x}`);
  }
  assert.ok(bounced);
});

test('net: a high ball clears the centre and a ball outside the posts passes', () => {
  const b = ball([-2, 1.6, 0], [14, 3, 0]);
  let hit = 'none';
  for (let i = 0; i < 90; i++) {
    const r = stepWithNet(b, SURFACES.hard, NET_SPEC);
    if (r.net !== 'none') hit = r.net;
  }
  assert.equal(hit, 'none');
  assert.ok(b.p.x > 0.5);
  const c = ball([-2, 0.4, 7.0], [16, 0, 0]);
  let outside = 'none';
  for (let i = 0; i < 60; i++) {
    const r = stepWithNet(c, SURFACES.hard, NET_SPEC);
    if (r.net !== 'none') outside = r.net;
  }
  assert.equal(outside, 'none');
  assert.ok(c.p.x > 0.5);
  // Net height: centre and posts include the top tape.
  assert.ok(Math.abs(netHeight(0, NET_SPEC) - (COURT.netCentre + NET_SPEC.bandHeight)) < 1e-9);
  assert.ok(Math.abs(netHeight(NET_SPEC.halfWidth, NET_SPEC) - (COURT.netPost + NET_SPEC.bandHeight)) < 1e-9);
});

test('net cord: keeps 15-35% of the speed, pops up and lands past the net', () => {
  const b = ball([-1, 1.0, 0], [20, 0, 0]); // flying at the tape of the net centre
  let hit = 'none';
  let vxBefore = 20;
  for (let i = 0; i < 40 && hit === 'none'; i++) {
    vxBefore = b.v.x;
    hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net;
  }
  assert.equal(hit, 'cord');
  const keep = b.v.x / vxBefore;
  assert.ok(keep > 0.2 && keep < 0.3, `kept ${keep.toFixed(2)} of the speed`);
  assert.ok(b.p.x > 0, 'placed just past the net');
  assert.ok(b.v.x > 0 && b.v.y > 0, 'flies on and pops up');
  let bounced = false;
  for (let i = 0; i < 240 && !bounced; i++) bounced = stepWithNet(b, SURFACES.hard, NET_SPEC).bounced;
  assert.ok(bounced && b.p.x > 0 && b.p.x < 7, `landed past the net at x=${b.p.x.toFixed(2)}`);
});

test('net cord: seeded parameters change keep and side kick, and are deterministic', () => {
  const run = (r: number[]) => {
    const b = ball([-1, 1.0, 0], [20, 0, 0]);
    let i = 0;
    let hit = 'none';
    for (let k = 0; k < 40 && hit === 'none'; k++) hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => r[Math.min(i++, r.length - 1)]).net;
    return { hit, vx: b.v.x, vz: b.v.z };
  };
  assert.deepEqual(run([0, 0, 0]), run([0, 0, 0]));
  assert.ok(run([1, 0, 0]).vx > run([0, 0, 0]).vx, 'a higher keep value keeps more speed');
  assert.ok(run([0, 0, 1]).vz > 0.3 && run([0, 0, 0]).vz < -0.3, 'side kick follows the seeded value');
});

test('net: a ball travelling the other way is sent back to its own side', () => {
  const b = ball([2, 0.5, 0], [-18, 0, 0]);
  let hit = 'none';
  for (let i = 0; i < 60 && hit === 'none'; i++) hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net;
  assert.equal(hit, 'net');
  assert.ok(b.p.x > 0 && b.v.x > 0);
});

test('net tape: the lower half pushes the ball down and back on the hitter side', () => {
  const y = netHeight(0, NET_SPEC) - NET_SPEC.bandHeight * 0.75; // inside the tape, below its centre line
  const b = ball([-1, y, 0], [20, 0, 0]);
  let hit = 'none';
  for (let i = 0; i < 40 && hit === 'none'; i++) hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net;
  assert.equal(hit, 'net');
  assert.ok(b.p.x < 0 && b.v.x < 0, `sent back to the hitter side, x=${b.p.x.toFixed(3)} vx=${b.v.x.toFixed(2)}`);
  assert.ok(b.v.y <= 0, 'pushed down, never popped up');
  let bounced = false;
  for (let i = 0; i < 240 * 2; i++) {
    if (stepWithNet(b, SURFACES.hard, NET_SPEC).bounced) bounced = true;
    assert.ok(b.p.x < 0.05, `never crosses the net, x=${b.p.x}`);
  }
  assert.ok(bounced, 'drops and bounces on the hitter side');
});

test('net post: a ball hitting the post rebounds and stays in play', () => {
  const zPost = NET_SPEC.halfWidth - 0.04;
  const b = ball([-1.5, 0.6, zPost], [20, 0.5, 0]);
  let hit = 'none';
  for (let i = 0; i < 60 && hit === 'none'; i++) hit = stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net;
  assert.equal(hit, 'post');
  assert.ok(b.p.x < 0, `stays on the hitter side, x=${b.p.x.toFixed(3)}`);
  assert.ok(b.v.x < 0, `rebounds away from the net, vx=${b.v.x.toFixed(2)}`);
  // The post is elastic: the ball keeps a real rebound speed, unlike the dead net body.
  assert.ok(Math.hypot(b.v.x, b.v.z) > 4, 'lively rebound');
  // A ball passing outside the post clears the net line with no contact.
  const c = ball([-1.5, 0.6, NET_SPEC.halfWidth + 0.15], [20, 0, 0]);
  let other = 'none';
  for (let i = 0; i < 60; i++) {
    const r = stepWithNet(c, SURFACES.hard, NET_SPEC);
    if (r.net !== 'none') other = r.net;
  }
  assert.equal(other, 'none');
  assert.ok(c.p.x > 0.3);
});

test('net tape: a ball passing just above the tape clears with no contact', () => {
  const y = netHeight(0, NET_SPEC) + BALL_RADIUS + NET_SPEC.bandHeight / 2 + 0.01;
  const b = ball([-1.5, y, 0], [20, 0, 0]);
  let hit = 'none';
  for (let i = 0; i < 60; i++) {
    const r = stepWithNet(b, SURFACES.hard, NET_SPEC);
    if (r.net !== 'none') hit = r.net;
  }
  assert.equal(hit, 'none');
  assert.ok(b.p.x > 0.3);
});

test('net tape: same hit, same result (deterministic) and rnd is only used on a cord', () => {
  const run = () => {
    const b = ball([-1, 1.0, 0], [20, 0, 0]);
    for (let i = 0; i < 40; i++) if (stepWithNet(b, SURFACES.hard, NET_SPEC, () => 0.5).net !== 'none') break;
    return b;
  };
  assert.deepEqual(run(), run());
  let calls = 0;
  const count = () => { calls++; return 0.5; };
  const low = ball([-2, 0.5, 0], [18, 0, 0]);
  for (let i = 0; i < 60; i++) stepWithNet(low, SURFACES.hard, NET_SPEC, count);
  assert.equal(calls, 0, 'no random calls on the net body');
  const over = ball([-2, 1.6, 0], [14, 3, 0]);
  for (let i = 0; i < 90; i++) stepWithNet(over, SURFACES.hard, NET_SPEC, count);
  assert.equal(calls, 0, 'no random calls on a clean clearance');
  const cord = ball([-1, 1.0, 0], [20, 0, 0]);
  for (let i = 0; i < 40; i++) if (stepWithNet(cord, SURFACES.hard, NET_SPEC, count).net !== 'none') break;
  assert.equal(calls, 3, 'keep, pop and side kick are the three seeded values');
});
