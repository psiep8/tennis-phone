// Tennis net (G4, Tappa 2): two posts with a crank, a white tape with soft folds (cloth sheen), a centre strap
// and a fine mesh drawn as an alpha-tested texture with mipmaps (crisp cords up close, depth written, no sorting;
// far away the alpha threshold drops so the averaged mip fades to a soft dark veil instead of a solid wall).
// The mesh follows the catenary of the tape bottom and, together with tape and posts, bends when the ball hits
// it (netMotion.ts). Posts are brushed steel with anisotropy. Everything is built in code; the old arena-net.glb
// had a 6-12 cm gap under the tape at the centre and weighed 8.3 MB.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT, NET_SPEC } from '../config.ts';
import {
  ballPocketX, makeImpulse, netOffset, postTilt, stepImpulses,
  type NetHitInfo, type NetImpulse, type NetOffset,
} from './netMotion.ts';

const Z_POST = COURT.doublesWidth / 2 + COURT.netPostOffset; // 6.399 m: posts at z = +/- Z_POST
const BOTTOM = 0.03; // bottom cord just above the court
const NET_COLS = 72; // grid along z for the bending mesh
const NET_ROWS = 8; // rows from the bottom cord to the tape
const NET_TILE = 0.26; // metres of net covered by one tile of the mesh texture (four diamond cells)
const TAPE = NET_SPEC.bandHeight; // 5.5 cm white tape
const TAPE_HX = 0.013; // half thickness of the tape
const TAPE_SEG = 96;
const POST_R = 0.052;

/** Height of the tape bottom (top of the net mesh) at lateral z: parabolic from the posts to the centre. */
const cordY = (z: number): number => COURT.netCentre + (COURT.netPost - COURT.netCentre) * (z / Z_POST) ** 2;

/** Fine diamond mesh on a transparent tile: two diagonal families, tileable, white (tinted by the material). */
function meshTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,1)';
  g.lineWidth = 9;
  g.lineCap = 'square';
  const step = S / 4; // four diamond cells per tile side
  for (let k = -S; k <= S; k += step) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + S, S);
    g.stroke();
    g.beginPath();
    g.moveTo(k + S, 0);
    g.lineTo(k, S);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Mesh grid between the bottom cord and the tape bottom (the top edge follows the catenary). */
function buildNet(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r <= NET_ROWS; r++) {
    for (let c = 0; c <= NET_COLS; c++) {
      const z = -Z_POST + (2 * Z_POST * c) / NET_COLS;
      const top = cordY(z);
      const y = BOTTOM + (top - BOTTOM) * (r / NET_ROWS);
      pos.push(0, y, z);
      uvs.push(z / NET_TILE, y / NET_TILE);
    }
  }
  for (let r = 0; r < NET_ROWS; r++) {
    for (let c = 0; c < NET_COLS; c++) {
      const a = r * (NET_COLS + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (NET_COLS + 1) + c;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Collector of flat-normal quads with one brightness per quad (the tape folds). */
class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], shade = 1): void {
    const i = this.pos.length / 3;
    for (const p of [a, b, c, d]) {
      this.pos.push(p[0]!, p[1]!, p[2]!);
      this.nor.push(n[0]!, n[1]!, n[2]!);
      this.col.push(shade, shade, shade);
    }
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

/** White tape along the catenary: gentle creases (shade per segment) and a slightly brighter top face. */
function buildTape(): THREE.BufferGeometry {
  const b = new Builder();
  const hx = TAPE_HX;
  for (let i = 0; i < TAPE_SEG; i++) {
    const zA = -Z_POST + (2 * Z_POST * i) / TAPE_SEG;
    const zB = -Z_POST + (2 * Z_POST * (i + 1)) / TAPE_SEG;
    const zm = (zA + zB) / 2;
    const bA = cordY(zA), bB = cordY(zB);
    const tA = bA + TAPE, tB = bB + TAPE;
    // Soft cloth folds: regular gentle waves plus a darker crease every ~1.1 m.
    const crease = Math.abs(Math.cos((zm / 1.12) * Math.PI)) ** 10;
    const shade = 0.9 + 0.055 * Math.sin(zm * 3.7 + 0.6) + 0.03 * Math.sin(zm * 11.3) - 0.11 * crease;
    b.quad([-hx, bA, zA], [-hx, bB, zB], [-hx, tB, zB], [-hx, tA, zA], [-1, 0, 0], shade * 0.98);
    b.quad([hx, bA, zA], [hx, tA, zA], [hx, tB, zB], [hx, bB, zB], [1, 0, 0], shade);
    b.quad([-hx, tA, zA], [hx, tA, zA], [hx, tB, zB], [-hx, tB, zB], [0, 1, 0], Math.min(1.04, shade + 0.05));
    b.quad([-hx, bA, zA], [-hx, bB, zB], [hx, bB, zB], [hx, bA, zA], [0, -1, 0], shade * 0.9);
  }
  return b.geometry();
}

/** Vertex-colour helper for the post parts. */
function tinted(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count;
  const c = new THREE.Color(color);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}

/** Real net post: dark steel post, cap, white tape band, base plate and a crank on the near side. */
function buildPost(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const H = COURT.netPost;
  parts.push(tinted(new THREE.CylinderGeometry(POST_R * 0.92, POST_R, H, 14).translate(0, H / 2, 0), 0x26342e));
  parts.push(tinted(new THREE.CylinderGeometry(POST_R * 1.12, POST_R * 1.12, 0.03, 14).translate(0, H + 0.015, 0), 0x1b2621)); // cap
  parts.push(tinted(new THREE.CylinderGeometry(POST_R * 1.06, POST_R * 1.06, 0.055, 14).translate(0, 0.9, 0), 0xe9ebe6)); // white tape tie
  parts.push(tinted(new THREE.CylinderGeometry(POST_R * 1.7, POST_R * 1.9, 0.025, 14).translate(0, 0.0125, 0), 0x1a211d)); // base
  // Crank: axle toward the near camera (-x), arm and knob.
  const axle = new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8).rotateZ(Math.PI / 2).translate(-POST_R - 0.045, 0.5, 0);
  parts.push(tinted(axle, 0x37443f));
  parts.push(tinted(new THREE.BoxGeometry(0.024, 0.17, 0.03).translate(-POST_R - 0.1, 0.42, 0), 0x37443f));
  parts.push(tinted(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 8).rotateZ(Math.PI / 2).translate(-POST_R - 0.12, 0.335, 0), 0x141b18));
  return mergeGeometries(parts)!;
}

export type NetView = {
  group: THREE.Group;
  /** Start the wobble of a net, tape or post contact (see match.netPing). */
  hit(hit: NetHitInfo): void;
  /** Advance the wobble by dt seconds; restores the resting shape when everything has settled. */
  update(dt: number): void;
  /** Shift along x for the ball while it presses into the net pocket (0 otherwise). */
  ballOffsetX(y: number, z: number): number;
  /** Camera distance from the net plane (m): close up the cords are alpha-tested and crisp, far away the mesh fades to a soft veil. */
  setDistance(d: number): void;
};

export function createNet(): NetView {
  const group = new THREE.Group();
  group.name = 'net';

  // Fine mesh: alpha-textured transparent sheet, no depth write, so mipmaps fade it to a soft dark veil at
  // distance instead of a solid black wall (castShadow off: a transparent sheet would shade as a full rectangle).
  const netGeo = buildNet();
  const netPos = netGeo.attributes.position as THREE.BufferAttribute;
  // Tappa 2: the mesh is alpha-tested close up (crisp cords, depth written, no sorting) and fades to the old
  // transparent veil far away, where the cords are thinner than a pixel and a binary alpha test would either
  // kill them or draw a solid black sheet. Both meshes share the geometry and the cord texture; setDistance()
  // cross-fades them between 9 and 14 m from the net plane.
  const netMap = meshTexture();
  const netMat = new THREE.MeshStandardMaterial({
    color: 0x141a1e, map: netMap, alphaTest: 0.35, roughness: 0.86, metalness: 0, side: THREE.DoubleSide,
  });
  const veilMat = new THREE.MeshStandardMaterial({
    color: 0x141a1e, map: netMap, roughness: 0.86, metalness: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  });
  const netMesh = new THREE.Mesh(netGeo, netMat);
  const veilMesh = new THREE.Mesh(netGeo, veilMat);
  veilMesh.name = 'netVeil';
  veilMesh.renderOrder = 1;
  veilMesh.castShadow = false;
  veilMesh.receiveShadow = false;
  veilMesh.visible = false;
  group.add(veilMesh);
  netMesh.name = 'netMesh';
  netMesh.castShadow = false;
  netMesh.receiveShadow = false;
  group.add(netMesh);

  const tapeGeo = buildTape();
  const tapePos = tapeGeo.attributes.position as THREE.BufferAttribute;
  const tapeMesh = new THREE.Mesh(tapeGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.68, metalness: 0, side: THREE.DoubleSide }));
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
  // Tappa 2: brushed steel posts, anisotropic metal.
  const postMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55, anisotropy: 0.55 });
  const postGeo = buildPost();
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
    setDistance(d) {
      const t = Math.min(1, Math.max(0, (d - 9) / 5));
      const fade = t * t * (3 - 2 * t);
      netMat.alphaTest = 0.35 + 0.8 * fade; // fade 1: threshold above 1, every cord texel is discarded
      netMesh.visible = fade < 1;
      veilMat.opacity = 0.88 * fade;
      veilMesh.visible = fade > 0;
    },
  };
}
