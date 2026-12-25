import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { spaceOf } from '../src/config.ts';
import { AI_X } from '../src/sim/ai.ts';
import { VENUES, venueFor } from '../src/render/venues/index.ts';
import { layoutFor, type Layout } from '../src/render/courtside.ts';
import { CHAIR_FILES, JUDGE_HEIGHT, addCourtKit, bagSpots, chairFor, stoneBenchGeo } from '../src/render/courtsideKit.ts';
import { insideBowl, innerOf } from '../src/render/bowlPlan.ts';
import { TARPS, tarpLine } from '../src/render/tarps.ts';
import { cameraSpots, judgeSpotsFor, type At, type Prop } from '../src/render/courtsideLayouts.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = (c: number) => Number.isInteger(c) && c >= 0 && c <= 0xffffff;

/** Radius (m) of each prop footprint, for the bowl and lane checks. */
const RADIUS: Record<Prop | 'board' | 'judge' | 'bag', number> = {
  bench: 0.5, umbrella: 0.3, planter: 0.3, palm: 0.25, monstera: 0.3, camera: 0.35, 'ballkid-a': 0.3, 'ballkid-b': 0.3,
  board: 0.25, judge: 0.3, bag: 0.25,
};

/** True when a point is inside the running lanes (A6): near side back to xMin, far side to the AI home, both sides to zLimit, plus body radius. */
function inRunLane(surface: (typeof SURFACES)[number], p: { x: number; z: number }): boolean {
  const sp = spaceOf(surface);
  return p.x > -sp.xMin - 0.6 && p.x < AI_X + 0.6 && Math.abs(p.z) <= sp.zLimit + 0.6;
}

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

test('A6 line judges: three per venue, outside the run-off and the walls, facing the court, clear of every prop', () => {
  for (const s of SURFACES) {
    const judges = judgeSpotsFor(s);
    assert.equal(judges.length, 3);
    const plan = venueFor(s).plan;
    for (const j of judges) {
      assert.equal(inRunLane(s, j), false, `${s}: judge at ${j.x},${j.z} stands in the running lane`);
      assert.ok(insideBowl(plan, j.x, j.z, RADIUS.judge), `${s}: judge at ${j.x},${j.z} outside the front wall`);
      const want = Math.atan2(-j.x, -j.z);
      assert.ok(Math.abs(Math.atan2(Math.sin(j.yaw - want), Math.cos(j.yaw - want))) < 1e-6, 'judge faces the court centre');
    }
    const lay = layoutFor(s);
    const props: { x: number; z: number }[] = [];
    for (const f of Object.keys(lay) as (keyof typeof lay)[]) props.push(...lay[f]);
    props.push(...cameraSpots(s, venueFor(s).style.court.camera2 === true));
    props.push(...bagSpots(lay.bench));
    for (let i = 0; i < judges.length; i++) {
      const j = judges[i]!;
      for (const p of props) assert.ok(dist(j, p) >= 1.2, `${s}: judge ${i} too close to a prop at ${p.x},${p.z} (${dist(j, p).toFixed(2)} m)`);
      for (let k = i + 1; k < judges.length; k++) assert.ok(dist(j, judges[k]!) >= 3, 'judges far apart');
    }
  }
});

test('A6 kit bags: on the ground beside the net-side end of each bench, outside the run-off, inside the bowl', () => {
  for (const s of SURFACES) {
    const lay = layoutFor(s);
    const bags = bagSpots(lay.bench);
    assert.equal(bags.length, 2);
    for (let i = 0; i < bags.length; i++) {
      const b = bags[i]!;
      const bench = lay.bench[i]!;
      assert.ok(dist(b, bench) > 1.2 && dist(b, bench) < 1.6, `${s}: bag ${i} sits ${dist(b, bench).toFixed(2)} m from its bench`);
      assert.equal(inRunLane(s, b), false, `${s}: bag ${i} in the running lane`);
      assert.ok(insideBowl(venueFor(s).plan, b.x, b.z, RADIUS.bag), `${s}: bag ${i} outside the front wall`);
      for (const j of judgeSpotsFor(s)) assert.ok(dist(b, j) >= 1.2, `${s}: bag ${i} too close to a judge`);
      for (const f of Object.keys(lay) as (keyof typeof lay)[]) {
        if (f === 'bench') continue;
        for (const p of lay[f]) assert.ok(dist(b, p) >= 0.9, `${s}: bag ${i} too close to ${f} at ${p.x},${p.z}`);
      }
    }
    assert.ok(dist(bags[0]!, bags[1]!) > 5, 'the two bags are on opposite sides');
  }
});

test('court kit: one merged vertex-coloured mesh per venue, real triangles, all inside the front wall', () => {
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
    const inner = innerOf(venueFor(s).plan);
    assert.ok(bb.min.y > -0.01 && bb.min.y < 0.05, `${s}: kit starts on the ground`);
    assert.ok(bb.max.y > JUDGE_HEIGHT - 0.1 && bb.max.y < JUDGE_HEIGHT + 0.1, `${s}: kit top is a judge head (${bb.max.y.toFixed(2)})`);
    assert.ok(bb.min.x > -inner.x + 0.3 && bb.max.x < inner.x - 0.3, `${s}: kit stays inside the front wall in x`);
    assert.ok(bb.min.z > -inner.z + 0.3 && bb.max.z < inner.z - 0.3, `${s}: kit stays inside the front wall in z`);
    assert.ok(bb.max.x > 14.4 && bb.min.x < -3.2, `${s}: kit on both x sides (far judge and side judges)`);
    assert.ok(bb.max.z > 8 && bb.min.z < -8, `${s}: kit on both z sides, at the tarpaulin`);
  }
  // The stone bench (Arena antica) is one slab on two blocks, about as wide as the park bench it replaces.
  const sb = stoneBenchGeo(0xb98f6c);
  sb.computeBoundingBox();
  const box = sb.boundingBox!;
  assert.ok(box.max.x - box.min.x > 1.8 && box.max.x - box.min.x < 1.9);
  assert.ok(box.max.y > 0.44 && box.max.y < 0.48, 'stone slab top near the seat height of the wooden bench');
});

test('A6 courtside layouts: no prop in the running lanes, every prop inside its bowl, layouts differ per venue', () => {
  const key = (s: (typeof SURFACES)[number], f: keyof Layout) => JSON.stringify(layoutFor(s)[f].map((a) => [a.x, a.z]));
  for (const f of ['bench', 'umbrella', 'camera', 'planter', 'palm', 'boards'] as const) {
    assert.notEqual(key('hard', f), key('clay', f), `hard vs clay: ${f} should follow the different run-off`);
  }
  assert.notEqual(key('indoor', 'palm'), key('clay', 'palm'), 'indoor palm moved off the rounded corner');
  assert.notEqual(key('indoor', 'planter'), key('clay', 'planter'));
  assert.notEqual(key('grass', 'camera'), key('clay', 'camera'));
  for (const s of SURFACES) {
    const lay = layoutFor(s);
    const plan = venueFor(s).plan;
    const tl = tarpLine(s);
    const all: { what: string; p: At; r: number }[] = [];
    for (const f of Object.keys(lay) as (keyof typeof lay)[]) for (const a of lay[f]) all.push({ what: f, p: a, r: f === 'boards' ? RADIUS.board : RADIUS[f] });
    for (const c of cameraSpots(s, venueFor(s).style.court.camera2 === true)) all.push({ what: 'camera', p: c, r: RADIUS.camera });
    for (const j of judgeSpotsFor(s)) all.push({ what: 'judge', p: j, r: RADIUS.judge });
    for (const b of bagSpots(lay.bench)) all.push({ what: 'bag', p: b, r: RADIUS.bag });
    for (const { what, p, r } of all) {
      assert.equal(inRunLane(s, p), false, `${s}: ${what} at ${p.x},${p.z} stands in the running lane`);
      assert.ok(insideBowl(plan, p.x, p.z, r), `${s}: ${what} at ${p.x},${p.z} is outside the front wall`);
      // Inside the running enclosure (inside the tarpaulin): every prop stays within 1 m of the tarpaulin (A6).
      // Bench, umbrella, ball kids, boards, bag, side judges: inside the tarpaulin within 1 m of the cloth. The far
      // baseline judge (x = 14.5) and the behind-tarp props (camera, planter, palm, monstera) are not in that band.
      const insideTarp = Math.abs(p.x) < 12 && Math.abs(p.z) < tl.z && !(what === 'camera' || what === 'planter' || what === 'palm' || what === 'monstera');
      if (insideTarp) {
        const d = Math.min(tl.x - Math.abs(p.x), tl.z - Math.abs(p.z));
        assert.ok(d <= 1.0, `${s}: ${what} at ${p.x},${p.z} is ${d.toFixed(2)} m from the tarpaulin (max 1 m)`);
      }
    }
  }
  assert.equal(layoutFor('hard').bench.length, 2);
  assert.equal(layoutFor('clay').boards.length, 4, 'four boards along the long sides');
  assert.equal(cameraSpots('hard', true).length, 2);
  assert.equal(cameraSpots('clay', false).length, 1);
});

test('A6 tarpaulins: cloth with sheen and wrinkles on the open-air courts, none in the indoor hall', () => {
  assert.ok(TARPS.hard && TARPS.clay && TARPS.grass, 'three outdoor venues have tarpaulins');
  assert.equal(TARPS.indoor, undefined, 'no tarpaulins under the Palazzetto roof');
  for (const s of ['hard', 'clay', 'grass'] as const) {
    assert.ok(tarpLine(s).x < innerOf(venueFor(s).plan).x && tarpLine(s).z < innerOf(venueFor(s).plan).z, `${s}: tarpaulin inside the front wall`);
  }
});

test('chairFor: each venue picks its own umpire chair and tint; ?sedia= forces a model', () => {
  assert.deepEqual(chairFor('hard', null), { file: CHAIR_FILES.sf, tint: 0xffffff });
  assert.deepEqual(chairFor('clay', null), { file: CHAIR_FILES.mint, tint: 0xffd9b8 });
  assert.deepEqual(chairFor('grass', null), { file: CHAIR_FILES.mint, tint: 0xffffff });
  assert.deepEqual(chairFor('indoor', null), { file: CHAIR_FILES.mint, tint: 0x9099ad });
  for (const s of SURFACES) assert.deepEqual(chairFor(s, 'sketchfab').file, CHAIR_FILES.sf);
  assert.equal(chairFor('clay', 'sketchfab').tint, 0xffffff);
  assert.equal(chairFor('indoor', 'sketchfab').tint, 0xffffff);
  assert.deepEqual(chairFor('hard', 'mint'), { file: CHAIR_FILES.mint, tint: 0xffffff });
  assert.deepEqual(chairFor('clay', 'mint'), { file: CHAIR_FILES.mint, tint: 0xffd9b8 });
  assert.equal(chairFor('grass', 'mint').file, CHAIR_FILES.mint);
});
