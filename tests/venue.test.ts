import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VENUES, venueFor, type SideName } from '../src/render/venues/index.ts';
import { INNER, loop, ovalPoint, type E } from '../src/render/bowlPlan.ts';
import { applyReplayCamera } from '../src/render/cameras.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;
const SIDES: SideName[] = ['near', 'far', 'left', 'right'];

test('venues: one description per surface, camera side always the lowest', () => {
  for (const s of SURFACES) {
    const v = venueFor(s);
    assert.equal(v, VENUES[s]);
    assert.ok(v.name.length > 0);
    assert.ok(v.near.rows <= v.far.rows, `${s}: near side is not higher than the others`);
    assert.ok(v.near.tiers <= v.far.tiers, `${s}: near side has no more tiers`);
    for (const k of SIDES) assert.ok([0.42, 0.55].includes(v[k].rise), `${s}.${k}: step rise 0.42 or 0.55`);
  }
});

test('Grande catino (cemento): oval, three high rings, cantilever roof on one long side only, its own landmarks', () => {
  const g = VENUES.hard;
  assert.equal(g.plan, 'oval');
  assert.equal(g.near.tiers, 1);
  for (const k of ['far', 'left', 'right'] as const) {
    assert.equal(g[k].tiers, 3, `${k}: three rings`);
    assert.ok(g[k].rows >= 10, `${k}: high rings`);
    assert.equal(g[k].rise, 0.55);
  }
  const roofs = SIDES.filter((k) => g[k].roof !== 'none');
  assert.equal(roofs.length, 1);
  assert.ok(roofs[0] === 'left' || roofs[0] === 'right', 'roof on one long side');
  assert.equal(g[roofs[0]!].tiers, 3);
  for (const l of ['floodlights', 'screen', 'skyline']) assert.ok(g.landmarks.includes(l));
  assert.ok(g.overview && g.overview.r > 40 && g.overview.y > 25, 'replay orbit outside the new bowl');
  // The other venues do not get the cemento landmarks for free.
  assert.ok(!VENUES.clay.landmarks.includes('skyline'));
  assert.ok(!VENUES.indoor.landmarks.includes('floodlights'));
  assert.ok(!VENUES.indoor.landmarks.includes('screen'));
});

test('wall line and plan: wall just outside the court surround, oval loop closed and outward', () => {
  assert.ok(INNER.x >= 18.2 && INNER.x <= 19, 'wall line at x +-18.5 (players reach x = 14.5)');
  assert.ok(INNER.z >= 10 && INNER.z <= 10.5, 'wall line at z +-10');
  const ring: E[] = loop('oval', 0);
  assert.equal(ring.length, 72);
  for (let i = 0; i < ring.length; i++) {
    const a: E = ring[i]!;
    const b: E = ring[(i + 1) % ring.length]!;
    assert.ok(Math.abs(a.bx - b.ax) < 1e-9 && Math.abs(a.bz - b.az) < 1e-9, 'edge chain closed');
    assert.ok(a.nx * a.mx + a.nz * a.mz > 0, 'normal points outwards');
    assert.equal(a.straight, true);
  }
  const count = (s: SideName) => ring.filter((e) => e.side === s).length;
  for (const s of SIDES) assert.ok(count(s) > 10, `${s}: enough edges`);
  const nearX = ring.filter((e) => e.side === 'near').map((e) => e.mx);
  assert.ok(Math.max(...nearX) < -10, 'near side is the -x end (behind the cameras)');
  const [x, z] = ovalPoint(0, 0);
  assert.ok(Math.abs(x - INNER.x) < 1e-9 && Math.abs(z) < 1e-9);
  // The octagon plan still serves the other three venues.
  assert.equal(loop('octagon', 0).length, 8);
});

test('replay venue camera: default orbit for small bowls, wider orbit from the venue overview', () => {
  const cam = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 900);
  const at = { playerX: 0, playerZ: 0, ball: { x: 0, y: 1, z: 0 } };
  applyReplayCamera(cam, 'venue', at, 0.5);
  const d0 = Math.hypot(cam.position.x + 1.5, cam.position.z);
  assert.ok(Math.abs(d0 - 33) < 1e-6, 'default radius 33 m');
  const ov = VENUES.hard.overview!;
  applyReplayCamera(cam, 'venue', at, 0.5, ov);
  const d1 = Math.hypot(cam.position.x + 1.5, cam.position.z);
  assert.ok(Math.abs(d1 - ov.r) < 1e-6, 'overview radius');
  assert.ok(cam.position.y > 25, 'overview above the roof');
});
