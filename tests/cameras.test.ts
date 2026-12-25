import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CAMERA_LABEL, CAMERA_MODES, applyCamera } from '../src/render/cameras.ts';
import { COURT, PLAYER, RENDER } from '../src/config.ts';

const ball = { x: 0, y: 1, z: 0 };
const newCam = () => new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 900);

test('views: four different views, and Lontana is the farthest and highest of the fixed cameras', () => {
  assert.deepEqual(CAMERA_MODES, ['lontana', 'media', 'vicina', 'pov']);
  assert.deepEqual(Object.keys(CAMERA_LABEL), CAMERA_MODES);
  const far = newCam();
  const mid = newCam();
  applyCamera(far, 'lontana', { playerX: PLAYER.x, playerZ: 0, ball });
  applyCamera(mid, 'media', { playerX: PLAYER.x, playerZ: 0, ball });
  assert.ok(far.position.x < mid.position.x, 'Lontana sits farther behind the baseline than Media');
  assert.ok(far.position.y > mid.position.y, 'Lontana sits higher than Media');
  assert.ok(far.fov < mid.fov, 'Lontana has the longer lens');
  assert.equal(far.position.x, RENDER.views.lontana.pos.x);
});

test('views: Lontana and Media do not move with the player; Vicina and POV follow him', () => {
  const at = (x: number, z: number) => ({ playerX: x, playerZ: z, ball });
  for (const mode of ['lontana', 'media'] as const) {
    const a = newCam();
    const b = newCam();
    applyCamera(a, mode, at(PLAYER.x, -3));
    applyCamera(b, mode, at(-8, 3));
    assert.ok(a.position.equals(b.position), `${mode} stays fixed`);
  }
  const nearA = newCam();
  const nearB = newCam();
  applyCamera(nearA, 'vicina', at(PLAYER.x, 0));
  applyCamera(nearB, 'vicina', at(-8, 2));
  assert.ok(nearB.position.x - nearA.position.x > 4, 'Vicina moves forward with the player');
  assert.ok(nearB.position.z > nearA.position.z, 'Vicina moves sideways with the player');
  const povA = newCam();
  const povB = newCam();
  applyCamera(povA, 'pov', at(PLAYER.x, 0));
  applyCamera(povB, 'pov', at(-8, 2));
  assert.ok(Math.abs(povA.position.y - 1.62) < 1e-9, 'POV is at eye height');
  assert.ok(Math.abs(povB.position.x - povA.position.x - 4.35) < 1e-9, 'POV follows the player in depth');
  assert.ok(Math.abs(povB.position.z - povA.position.z - 2) < 1e-9, 'POV follows the player sideways');
  assert.equal(povA.fov, 62);
  assert.equal(newCam().fov, RENDER.cameraFov);
});

test('A6: Vicina stays in front of the tarpaulin when the player backs up, and rises a little to keep him in view', () => {
  const ball = new THREE.Vector3(0, 1, 0);
  for (const s of ['hard', 'clay', 'grass', 'indoor'] as const) {
    const sp = PLAYER.space[s];
    const tarpX = COURT.length / 2 + COURT.runBack[s] - COURT.tarpGap;
    const mid = new THREE.PerspectiveCamera();
    applyCamera(mid, 'vicina', { playerX: -6, playerZ: 0, ball }, s);
    const deep = new THREE.PerspectiveCamera();
    applyCamera(deep, 'vicina', { playerX: sp.xMin, playerZ: 0, ball }, s);
    assert.ok(deep.position.x > -tarpX, `${s}: camera at ${deep.position.x.toFixed(2)} stays in front of the tarpaulin at -${tarpX.toFixed(2)}`);
    assert.ok(deep.position.x < sp.xMin, `${s}: camera still behind the player`);
    assert.ok(deep.position.y > mid.position.y + 0.2, `${s}: camera rises when squeezed (${mid.position.y.toFixed(2)} -> ${deep.position.y.toFixed(2)})`);
    // In the open (player near the net) the view is exactly the normal one: 3.3 m behind, 1.62 m high.
    const open = new THREE.PerspectiveCamera();
    applyCamera(open, 'vicina', { playerX: -3, playerZ: 0, ball }, s);
    assert.ok(Math.abs(open.position.x - (-3 - RENDER.views.vicina.behind)) < 1e-6, `${s}: normal distance when there is room`);
  }
});
