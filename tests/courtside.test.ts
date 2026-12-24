import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { COURT } from '../src/config.ts';
import { VENUES, venueFor } from '../src/render/venues/index.ts';
import { layoutFor, type Layout } from '../src/render/courtside.ts';
import { CHAIR_FILES, JUDGE_HEIGHT, JUDGE_SPOTS, addCourtKit, bagSpots, chairFor, stoneBenchGeo } from '../src/render/courtsideKit.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;
const halfX = COURT.length / 2;
const halfZ = COURT.doublesWidth / 2;
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = (c: number) => Number.isInteger(c) && c >= 0 && c <= 0xffffff;

test('courtside kit: every venue has its own colours for bags, towels and line judges', () => {
  const looks = new Set<string>();
  for (const s of SURFACES) {
    const cs = venueFor(s).style.court;
    assert.ok(cs, `${s}: court style missing`);
    assert.ok(cs.chair === 'mint' || cs.chair === 'sf');
    for (const k of ['bag', 'bagDark', 'accent', 'towel', 'towelStripe', 'polo', 'trousers', 'cap'] as const) {
      assert.ok(valid(cs.kit[k]), `${s}.kit.${k}: not a colour`);
    }
    assert.ok(cs.kit.skin.length >= 2 && cs.kit.skin.every(valid), `${s}: skin tones`);
    const cols = new Set([cs.kit.bag, cs.kit.accent, cs.kit.towel, cs.kit.towelStripe, cs.kit.polo, cs.kit.trousers, cs.kit.cap].filter(
      (c, i, a) => a.indexOf(c) === i,
    ));
    assert.ok(cols.size >= 5, `${s}: kit too monochrome`);
    assert.notEqual(cs.kit.polo, cs.kit.trousers, `${s}: shirt and trousers would blend`);
    looks.add([cs.kit.bag, cs.kit.towelStripe, cs.kit.polo, cs.kit.cap, cs.kit.accent].join(','));
  }
  assert.equal(looks.size, 4, 'the four venues must not share the same courtside look');
});

test('courtside styles: stone bench only on clay, no umbrella indoors, second camera on hard and indoor', () => {
  assert.equal(VENUES.clay.style.court.bench, 'stone');
  assert.equal(VENUES.clay.style.benchColor, 0xb98f6c, 'stone bench uses the Arena antica bench colour');
  for (const s of ['hard', 'grass', 'indoor'] as const) assert.notEqual(VENUES[s].style.court.bench, 'stone', `${s}: keeps the park bench`);
  assert.equal(VENUES.indoor.style.court.umbrella, null, 'no umbrella under the Palazzetto roof');
  for (const s of ['hard', 'clay', 'grass'] as const) assert.notEqual(VENUES[s].style.court.umbrella, null, `${s}: keeps the umbrellas`);
  assert.notEqual(VENUES.clay.style.court.umbrella, undefined, 'clay tints its umbrellas');
  assert.equal(VENUES.hard.style.court.camera2, true);
  assert.equal(VENUES.indoor.style.court.camera2, true);
  assert.ok(!VENUES.clay.style.court.camera2 && !VENUES.grass.style.court.camera2);
  assert.equal(VENUES.hard.style.court.chair, 'sf');
  for (const s of ['clay', 'grass', 'indoor'] as const) assert.equal(VENUES[s].style.court.chair, 'mint');
  assert.equal(VENUES.clay.style.court.chairTint, 0xffd9b8);
  assert.equal(VENUES.indoor.style.court.chairTint, 0x9099ad);
  assert.ok(valid(VENUES.hard.style.court.chairTint ?? 0xffffff));
});

test('line judges: three, outside the lines and inside the surround, facing the court, clear of every prop', () => {
  assert.equal(JUDGE_SPOTS.length, 3);
  for (const j of JUDGE_SPOTS) {
    assert.ok(Math.abs(j.x) > halfX + 0.5 || Math.abs(j.z) > halfZ + 0.5, `judge at ${j.x},${j.z} stands on the court`);
    assert.ok(Math.abs(j.x) <= 17.5 && Math.abs(j.z) <= 8.5, `judge at ${j.x},${j.z} is outside the apron or in the wall`);
    const want = Math.atan2(-j.x, -j.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(j.yaw - want), Math.cos(j.yaw - want))) < 1e-6, 'judge faces the court centre');
  }
  for (const s of SURFACES) {
    const lay = layoutFor(s);
    const props: { x: number; z: number }[] = [{ x: 0, z: 7.9 }, { x: 0.9, z: 8.9 }]; // umpire chair and umpire figure
    for (const f of Object.keys(lay) as (keyof typeof lay)[]) props.push(...lay[f]);
    if (venueFor(s).style.court.camera2) props.push({ x: lay.camera[0]!.x, z: -lay.camera[0]!.z });
    props.push(...bagSpots(lay.bench));
    for (let i = 0; i < JUDGE_SPOTS.length; i++) {
      const j = JUDGE_SPOTS[i]!;
      for (const p of props) assert.ok(dist(j, p) >= 1.5, `${s}: judge ${i} too close to a prop at ${p.x},${p.z} (${dist(j, p).toFixed(2)} m)`);
      for (let k = i + 1; k < JUDGE_SPOTS.length; k++) assert.ok(dist(j, JUDGE_SPOTS[k]!) >= 3, 'judges far apart');
    }
  }
});

test('kit bags: on the ground beside the net-side end of each bench, inside the surround and clear of judges', () => {
  for (const s of SURFACES) {
    const lay = layoutFor(s);
    const bags = bagSpots(lay.bench);
    assert.equal(bags.length, lay.bench.length);
    assert.equal(bags.length, 2);
    for (let i = 0; i < bags.length; i++) {
      const b = bags[i]!;
      const bench = lay.bench[i]!;
      assert.ok(dist(b, bench) > 1.2 && dist(b, bench) < 1.6, `${s}: bag ${i} sits ${dist(b, bench).toFixed(2)} m from its bench`);
      assert.ok(Math.abs(b.x) < 16.5 && Math.abs(b.z) < 8.6, `${s}: bag ${i} outside the apron`);
      assert.ok(Math.abs(b.x) > halfX + 0.5 || Math.abs(b.z) > halfZ + 0.5, `${s}: bag ${i} on the court`);
      for (const j of JUDGE_SPOTS) assert.ok(dist(b, j) >= 1.5, `${s}: bag ${i} too close to a judge`);
      for (const f of Object.keys(lay) as (keyof typeof lay)[]) {
        if (f === 'bench') continue;
        for (const p of lay[f]) assert.ok(dist(b, p) >= 0.9, `${s}: bag ${i} too close to ${f} at ${p.x},${p.z}`);
      }
    }
    assert.ok(dist(bags[0]!, bags[1]!) > 5, 'the two bags are on opposite corners');
  }
});

test('court kit: one merged vertex-coloured mesh per venue, real triangles, all inside the surround', () => {
  for (const s of SURFACES) {
    const grp = new THREE.Group();
    addCourtKit(grp, s, layoutFor(s).bench);
    assert.equal(grp.children.length, 1, `${s}: the kit must be one draw call`);
    const mesh = grp.children[0] as THREE.Mesh;
    assert.equal(mesh.name, 'courtside-kit');
    assert.ok((mesh.material as THREE.MeshLambertMaterial).vertexColors, 'vertex colours');
    const g = mesh.geometry;
    const pos = g.attributes.position;
    const col = g.attributes.color;
    assert.ok(col && col.count === pos.count, 'one colour per vertex');
    const tris = pos.count / 3;
    assert.ok(tris > 1500 && tris < 6000, `${s}: kit has ${tris} triangles`);
    g.computeBoundingBox();
    const bb = g.boundingBox!;
    assert.ok(bb.min.y > -0.01 && bb.min.y < 0.05, `${s}: kit starts on the ground`);
    assert.ok(bb.max.y > JUDGE_HEIGHT - 0.1 && bb.max.y < JUDGE_HEIGHT + 0.1, `${s}: kit top is a judge head (${bb.max.y.toFixed(2)})`);
    assert.ok(bb.min.x > -17.8 && bb.max.x < 17.8 && bb.min.z > -9.0 && bb.max.z < 9.0, `${s}: kit stays in the apron`);
    assert.ok(bb.max.x > 14.4 && bb.min.x < -6.8, `${s}: kit on both x sides`);
    assert.ok(bb.max.z > 7 && bb.min.z < -7, `${s}: kit on both z sides`);
  }
  // The stone bench (Arena antica) is one slab on two blocks, about as wide as the park bench it replaces.
  const sb = stoneBenchGeo(0xb98f6c);
  sb.computeBoundingBox();
  const box = sb.boundingBox!;
  assert.ok(box.max.x - box.min.x > 1.8 && box.max.x - box.min.x < 1.9);
  assert.ok(box.max.y > 0.44 && box.max.y < 0.48, 'stone slab top near the seat height of the wooden bench');
});

test('courtside layouts: every venue has its own, and the oval Grande catino keeps its props inside the curve', () => {
  const key = (s: (typeof SURFACES)[number], f: keyof Layout) => JSON.stringify(layoutFor(s)[f].map((a) => [a.x, a.z]));
  for (const f of ['bench', 'umbrella', 'camera', 'planter', 'palm', 'boards'] as const) {
    assert.notEqual(key('hard', f), key('clay', f), `hard vs clay: ${f} still on the old corner spot`);
  }
  assert.notEqual(key('indoor', 'palm'), key('clay', 'palm'), 'indoor palm moved off the rounded corner');
  assert.notEqual(key('indoor', 'planter'), key('clay', 'planter'));
  // Front-row seat centres of the oval bowl at the +x/+z corner and their mirror (measured in the page).
  const seats: [number, number][] = [
    [19.0, 0.5], [18.59, 2.55], [17.67, 4.31], [16.27, 5.89], [15.4, 6.6], [14.42, 7.27], [13.34, 7.89], [12.15, 8.45], [10.87, 8.95],
    [-19.0, -0.5], [-18.59, -2.55], [-17.67, -4.31], [-16.27, -5.89], [-15.4, -6.6], [-14.42, -7.27], [-13.34, -7.89], [-12.15, -8.45], [-10.87, -8.95],
  ];
  const hard = layoutFor('hard');
  const props: { x: number; z: number }[] = [];
  for (const f of Object.keys(hard) as (keyof Layout)[]) props.push(...hard[f]);
  props.push(bagSpots(hard.bench)[0]!, bagSpots(hard.bench)[1]!);
  for (const p of props) {
    for (const s of seats) assert.ok(dist(p, { x: s[0], z: s[1] }) >= 0.8, `hard prop at ${p.x},${p.z} sits in the front rows (${dist(p, { x: s[0], z: s[1] }).toFixed(2)} m from a seat)`);
    assert.ok(Math.abs(p.x) <= 17.5 && Math.abs(p.z) <= 9.4, `hard prop at ${p.x},${p.z} outside the apron`);
  }
  // Octagon (clay) and horse-shoe (indoor): the chamfered corner wall runs at |x| + |z| = 18.5 + 10.05 - 5.4 = 23.15 m;
  // every prop, bag and judge stays inside that diagonal (umbrella canopy overhang aside).
  for (const s of ['clay', 'indoor'] as const) {
    const lay = layoutFor(s);
    const pts: { x: number; z: number }[] = [...JUDGE_SPOTS, ...bagSpots(lay.bench)];
    for (const f of Object.keys(lay) as (keyof Layout)[]) pts.push(...lay[f]);
    for (const p of pts) assert.ok(Math.abs(p.x) + Math.abs(p.z) <= 23.1, `${s}: prop at ${p.x},${p.z} reaches the chamfered corner wall`);
  }
});

test('chairFor: each venue picks its own umpire chair and tint; ?sedia= forces a model', () => {
  assert.deepEqual(chairFor('hard', null), { file: CHAIR_FILES.sf, tint: 0xffffff });
  assert.deepEqual(chairFor('clay', null), { file: CHAIR_FILES.mint, tint: 0xffd9b8 });
  assert.deepEqual(chairFor('grass', null), { file: CHAIR_FILES.mint, tint: 0xffffff });
  assert.deepEqual(chairFor('indoor', null), { file: CHAIR_FILES.mint, tint: 0x9099ad });
  // Forced model: no venue tint when the forced chair is not the venue's own.
  for (const s of SURFACES) assert.deepEqual(chairFor(s, 'sketchfab').file, CHAIR_FILES.sf);
  assert.equal(chairFor('clay', 'sketchfab').tint, 0xffffff);
  assert.equal(chairFor('indoor', 'sketchfab').tint, 0xffffff);
  assert.deepEqual(chairFor('hard', 'mint'), { file: CHAIR_FILES.mint, tint: 0xffffff });
  assert.deepEqual(chairFor('clay', 'mint'), { file: CHAIR_FILES.mint, tint: 0xffd9b8 });
  assert.equal(chairFor('grass', 'mint').file, CHAIR_FILES.mint);
});
