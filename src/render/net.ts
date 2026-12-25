// Tennis net: two posts, a bold cord grid that follows the catenary of the top tape, the white tape and the centre strap.
// Everything is built in code (the old arena-net.glb had a 6-12 cm gap under the tape at the centre and weighed 8.3 MB):
// the top cords end inside the tape, the cords are 1.5 cm thick so they read from the far camera, and grid, tape and
// posts bend when the ball hits them. match.netPing reports each contact; netMotion.ts gives the offsets.
import * as THREE from 'three';
import { COURT, NET_SPEC } from '../config.ts';
import {
  ballPocketX, makeImpulse, netOffset, postTilt, stepImpulses,
  type NetHitInfo, type NetImpulse, type NetOffset,
} from './netMotion.ts';

const Z_POST = COURT.doublesWidth / 2 + COURT.netPostOffset; // 6.399 m: posts at z = +/- Z_POST
const BOTTOM = 0.03; // bottom cord just above the court
const ROWS = 12; // gaps between the horizontal cords
const COL_STEP = 0.07; // lateral spacing of the vertical cords
const H_SEG = 56; // segments along a horizontal cord (shape of the dent)
const V_SEG = 7; // segments along a vertical cord
const CORD = 0.0075; // half side of a cord: 1.5 cm square, bold
const TAPE = NET_SPEC.bandHeight; // 5.5 cm white tape
const TAPE_HX = 0.013; // half thickness of the tape (a little fatter than the cords)
const TAPE_SEG = 80;
const POST_R = 0.05;

/** Height of the tape bottom (top of the net mesh) at lateral z: parabolic from the posts to the centre. */
const cordY = (z: number): number => COURT.netCentre + (COURT.netPost - COURT.netCentre) * (z / Z_POST) ** 2;

/** Collects quads with flat normals into one BufferGeometry (one draw call for the whole net). */
class Builder {
  pos: number[] = [];
  nor: number[] = [];
  idx: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], n: number[]): void {
    const i = this.pos.length / 3;
    for (const p of [a, b, c, d]) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.nor.push(n[0]!, n[1]!, n[2]!);
    }
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setIndex(this.idx);
    return g;
  }
}

/** Square-section cord between two points of a horizontal row. */
function hCord(b: Builder, zA: number, yA: number, zB: number, yB: number, hw: number, hx: number): void {
  b.quad([-hx, yA + hw, zA], [hx, yA + hw, zA], [hx, yB + hw, zB], [-hx, yB + hw, zB], [0, 1, 0]);
  b.quad([-hx, yA - hw, zA], [-hx, yB - hw, zB], [hx, yB - hw, zB], [hx, yA - hw, zA], [0, -1, 0]);
  b.quad([hx, yA - hw, zA], [hx, yB - hw, zB], [hx, yB + hw, zB], [hx, yA + hw, zA], [1, 0, 0]);
  b.quad([-hx, yA - hw, zA], [-hx, yA + hw, zA], [-hx, yB + hw, zB], [-hx, yB - hw, zB], [-1, 0, 0]);
}

/** Square-section cord between two heights of a vertical column. */
function vCord(b: Builder, z: number, yA: number, yB: number, hw: number, hx: number): void {
  b.quad([hx, yA, z - hw], [hx, yB, z - hw], [hx, yB, z + hw], [hx, yA, z + hw], [1, 0, 0]);
  b.quad([-hx, yA, z - hw], [-hx, yA, z + hw], [-hx, yB, z + hw], [-hx, yB, z - hw], [-1, 0, 0]);
  b.quad([-hx, yA, z + hw], [hx, yA, z + hw], [hx, yB, z + hw], [-hx, yB, z + hw], [0, 0, 1]);
  b.quad([-hx, yA, z - hw], [-hx, yB, z - hw], [hx, yB, z - hw], [hx, yA, z - hw], [0, 0, -1]);
}

function buildNet(): THREE.BufferGeometry {
  const b = new Builder();
  // Horizontal cords, from the bottom cord up to the tape bottom (the top cord sits inside the tape: no gap).
  for (let r = 0; r <= ROWS; r++) {
    const f = r / ROWS;
    for (let i = 0; i < H_SEG; i++) {
      const zA = -Z_POST + (2 * Z_POST * i) / H_SEG;
      const zB = -Z_POST + (2 * Z_POST * (i + 1)) / H_SEG;
      const yA = BOTTOM + (cordY(zA) - BOTTOM) * f;
      const yB = BOTTOM + (cordY(zB) - BOTTOM) * f;
      hCord(b, zA, yA, zB, yB, CORD, CORD);
    }
  }
  // Vertical cords every 7 cm, from the bottom cord to the tape bottom.
  const cols = Math.round((2 * Z_POST) / COL_STEP);
  for (let k = 0; k <= cols; k++) {
    const z = -Z_POST + (2 * Z_POST * k) / cols;
    const top = cordY(z);
    for (let s = 0; s < V_SEG; s++) {
      const yA = BOTTOM + ((top - BOTTOM) * s) / V_SEG;
      const yB = BOTTOM + ((top - BOTTOM) * (s + 1)) / V_SEG;
      vCord(b, z, yA, yB, CORD, CORD);
    }
  }
  return b.geometry();
}

function buildTape(): THREE.BufferGeometry {
  const b = new Builder();
  const hx = TAPE_HX;
  for (let i = 0; i < TAPE_SEG; i++) {
    const zA = -Z_POST + (2 * Z_POST * i) / TAPE_SEG;
    const zB = -Z_POST + (2 * Z_POST * (i + 1)) / TAPE_SEG;
    const bA = cordY(zA), bB = cordY(zB);
    const tA = bA + TAPE, tB = bB + TAPE;
    b.quad([-hx, bA, zA], [-hx, bB, zB], [-hx, tB, zB], [-hx, tA, zA], [-1, 0, 0]);
    b.quad([hx, bA, zA], [hx, tA, zA], [hx, tB, zB], [hx, bB, zB], [1, 0, 0]);
    b.quad([-hx, tA, zA], [hx, tA, zA], [hx, tB, zB], [-hx, tB, zB], [0, 1, 0]);
    b.quad([-hx, bA, zA], [-hx, bB, zB], [hx, bB, zB], [hx, bA, zA], [0, -1, 0]);
  }
  return b.geometry();
}

export type NetView = {
  group: THREE.Group;
  /** Start the wobble of a net, tape or post contact (see match.netPing). */
  hit(hit: NetHitInfo): void;
  /** Advance the wobble by dt seconds; restores the resting shape when everything has settled. */
  update(dt: number): void;
  /** Shift along x for the ball while it presses into the net pocket (0 otherwise). */
  ballOffsetX(y: number, z: number): number;
};

export function createNet(): NetView {
  const group = new THREE.Group();
  group.name = 'net';

  const netGeo = buildNet();
  const netPos = netGeo.attributes.position as THREE.BufferAttribute;
  const netMesh = new THREE.Mesh(netGeo, new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }));
  netMesh.name = 'netMesh';
  netMesh.castShadow = true;
  netMesh.receiveShadow = true;
  group.add(netMesh);

  const tapeGeo = buildTape();
  const tapePos = tapeGeo.attributes.position as THREE.BufferAttribute;
  const tapeMesh = new THREE.Mesh(tapeGeo, new THREE.MeshStandardMaterial({ color: 0xf2f4f0, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }));
  tapeMesh.castShadow = true;
  group.add(tapeMesh);

  // Centre strap: from the ground, over the tape, a little tab above it.
  const strapTop = cordY(0) + TAPE + 0.035;
  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(0.026, strapTop - 0.02, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xeef0ec, roughness: 0.7 }),
  );
  strap.position.set(0, (strapTop + 0.02) / 2, 0);
  strap.castShadow = true;
  group.add(strap);

  // Posts: pivot at the foot so a hit can tilt them.
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: 0.5, metalness: 0.2 });
  const postGeo = new THREE.CylinderGeometry(POST_R, POST_R, COURT.netPost, 14);
  postGeo.translate(0, COURT.netPost / 2, 0);
  const posts: { z: number; pivot: THREE.Group }[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, side * Z_POST);
    const post = new THREE.Mesh(postGeo, postMat);
    post.castShadow = true;
    pivot.add(post);
    group.add(pivot);
    posts.push({ z: side * Z_POST, pivot });
  }

  const netRest = (netPos.array as Float32Array).slice();
  const tapeRest = (tapePos.array as Float32Array).slice();
  let imps: NetImpulse[] = [];
  let deformed = false;
  const off: NetOffset = { dx: 0, dy: 0 };

  const writeNet = (): void => {
    const a = netPos.array as Float32Array;
    for (let i = 0; i < netPos.count; i++) {
      const o = i * 3;
      const z = netRest[o + 2]!;
      const top = cordY(z);
      const y = netRest[o + 1]!;
      netOffset(imps, z, y > top ? top : y, top, off);
      a[o] = netRest[o]! + off.dx;
      a[o + 1] = y + off.dy;
    }
    netPos.needsUpdate = true;
  };
  const writeTape = (): void => {
    const a = tapePos.array as Float32Array;
    for (let i = 0; i < tapePos.count; i++) {
      const o = i * 3;
      const z = tapeRest[o + 2]!;
      const top = cordY(z);
      netOffset(imps, z, top, top, off);
      a[o] = tapeRest[o]! + off.dx;
      a[o + 1] = tapeRest[o + 1]! + off.dy;
    }
    tapePos.needsUpdate = true;
  };
  const restore = (): void => {
    (netPos.array as Float32Array).set(netRest);
    netPos.needsUpdate = true;
    (tapePos.array as Float32Array).set(tapeRest);
    tapePos.needsUpdate = true;
    for (const p of posts) p.pivot.rotation.z = 0;
    deformed = false;
  };

  return {
    group,
    hit(hit) {
      imps.push(makeImpulse(hit));
      if (imps.length > 4) imps = imps.slice(-4);
    },
    update(dt) {
      if (imps.length === 0) {
        if (deformed) restore();
        return;
      }
      imps = stepImpulses(imps, dt);
      if (imps.length === 0) {
        restore();
        return;
      }
      writeNet();
      writeTape();
      for (const p of posts) p.pivot.rotation.z = postTilt(imps, p.z);
      deformed = true;
    },
    ballOffsetX(y, z) {
      return imps.length === 0 ? 0 : ballPocketX(imps, z, y);
    },
  };
}
