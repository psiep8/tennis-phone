// Windscreen tarpaulins (teloni) round the open-air courts (A6, Tappa 2): a 1.15 m fabric screen on thin steel
// posts, COURT.tarpGap inside the front wall of the stands, following the bowl plan (oval, octagon, rectangle).
// The fabric is a physical material with cloth sheen; folds and creases are real geometry (sag between the posts,
// gathered cloth near the ground, soft vertical waves) plus a generated wrinkle normal map. The posts and the top
// rail are brushed steel with anisotropy. No tarpaulins in the indoor hall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COURT } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import { loop } from './bowlPlan.ts';
import { venueFor } from './venues/index.ts';

export const TARP_HEIGHT = 1.15; // m
const POST_EVERY = 3.2; // m between two posts along the perimeter
const COL_STEP = 0.34; // m between two cloth columns
const ROWS = 8; // cloth rows from the ground to the top rail
const SAG = 0.035; // m the top edge sags between two posts

export type TarpLook = { cloth: number; sheen: number; post: number };
/** Cloth, sheen and post colours per outdoor venue (deep, slightly desaturated greens and navy). */
export const TARPS: Partial<Record<SurfaceName, TarpLook>> = {
  hard: { cloth: 0x1c2b45, sheen: 0x7d92b4, post: 0x3a4350 },
  clay: { cloth: 0x22362a, sheen: 0x8ea893, post: 0x403c34 },
  grass: { cloth: 0x1e3829, sheen: 0x8fae91, post: 0x36423a },
};

/** Tarp rectangle of a venue (same line the cloth follows on the straights): inside the front wall by tarpGap. */
export function tarpLine(surface: SurfaceName): { x: number; z: number; half: number } {
  const plan = venueFor(surface).plan;
  const poly: [number, number][] = [];
  for (const e of loop(plan, -COURT.tarpGap)) poly.push([e.ax, e.az]);
  let x = 0;
  let z = 0;
  for (const [px, pz] of poly) {
    x = Math.max(x, Math.abs(px));
    z = Math.max(z, Math.abs(pz));
  }
  const round = (v: number): number => Math.round(v * 1000) / 1000;
  return { x: round(x), z: round(z), half: COURT.tarpGap };
}

/** Tileable wrinkle normal map: vertical folds of cloth (linear data, no sRGB). */
function wrinkleNormal(): THREE.DataTexture {
  const S = 128;
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const v = y / S;
      h[y * S + x] =
        0.55 * Math.sin(2 * Math.PI * (u * 3 + 0.08 * Math.sin(2 * Math.PI * v))) +
        0.3 * Math.sin(2 * Math.PI * (u * 7 + 0.37 + 0.1 * Math.sin(2 * Math.PI * 2 * v))) +
        0.15 * Math.sin(2 * Math.PI * (u * 13 + v * 3));
    }
  }
  const at = (x: number, y: number): number => h[((y + S) % S) * S + ((x + S) % S)]!;
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 5;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 5;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * S + x) * 4;
      data[o] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

type Side = { ax: number; az: number; bx: number; bz: number; nx: number; nz: number; len: number };

/** Displacement of the cloth along the outward normal at (s metres along, v 0..1 up): folds, gathers, sag. */
export function clothOffset(s: number, v: number, phase: number): number {
  const wave = 0.045 * Math.sin(s * 2.1 + phase) + 0.024 * Math.sin(s * 5.3 + phase * 1.7);
  const gather = 0.018 * Math.sin(s * 12.7 + phase * 0.6);
  return (wave + gather) * (1 - 0.55 * v);
}

function buildCloth(sides: Side[], height: number): { geo: THREE.BufferGeometry; tex: THREE.DataTexture } {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let across = 0; // metres from the first post: cloth phase and UV are continuous round the loop
  for (const e of sides) {
    const n = Math.max(2, Math.ceil(e.len / COL_STEP));
    const base = pos.length / 3;
    for (let c = 0; c <= n; c++) {
      const t = c / n;
      const x = e.ax + (e.bx - e.ax) * t;
      const z = e.az + (e.bz - e.az) * t;
      const s = across + e.len * t;
      const frac = (e.len * t) / POST_EVERY;
      const sag = SAG * Math.sin(Math.PI * (frac - Math.floor(frac))) ** 2; // top edge dips between posts
      for (let r = 0; r <= ROWS; r++) {
        const v = r / ROWS;
        const w = clothOffset(s, v, across * 0.07);
        pos.push(x + e.nx * w, 0.01 + (height - sag) * v, z + e.nz * w);
        uv.push(s / 1.5, (v * height) / 1.15);
      }
    }
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < ROWS; r++) {
        const a = base + c * (ROWS + 1) + r;
        const b = a + (ROWS + 1);
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    across += e.len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, tex: wrinkleNormal() };
}

/** Posts every POST_EVERY metres round the loop and a thin top rail along every edge. */
function buildFrame(sides: Side[], height: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  let sincePost = 99;
  for (const e of sides) {
    // rail along the edge (slightly above the cloth top)
    const rail = new THREE.CylinderGeometry(0.017, 0.017, e.len + 0.04, 6);
    rail.rotateZ(Math.PI / 2);
    rail.rotateY(Math.atan2(-e.bz + e.az, e.bx - e.ax));
    rail.translate((e.ax + e.bx) / 2, height + 0.015, (e.az + e.bz) / 2);
    parts.push(rail);
    const n = Math.max(1, Math.round(e.len / POST_EVERY));
    for (let i = 0; i < n; i++) {
      if (i === 0 && sincePost < POST_EVERY * 0.6) continue; // corner shared with the previous edge
      const t = i / n;
      const post = new THREE.CylinderGeometry(0.021, 0.024, height + 0.07, 6);
      post.translate(e.ax + (e.bx - e.ax) * t + e.nx * 0.045, (height + 0.07) / 2, e.az + (e.bz - e.az) * t + e.nz * 0.045);
      parts.push(post);
      sincePost = 0;
    }
    sincePost += e.len;
  }
  const merged = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return merged;
}

/** Add the tarpaulins of an outdoor venue to `court`. Indoors there are none. */
export function addTarps(court: THREE.Group, surface: SurfaceName): THREE.Group | null {
  const look = TARPS[surface];
  if (!look) return null;
  const plan = venueFor(surface).plan;
  const sides: Side[] = loop(plan, -COURT.tarpGap).map((e) => ({ ax: e.ax, az: e.az, bx: e.bx, bz: e.bz, nx: e.nx, nz: e.nz, len: e.len }));
  const { geo, tex } = buildCloth(sides, TARP_HEIGHT);
  const cloth = new THREE.MeshPhysicalMaterial({
    color: look.cloth,
    roughness: 0.86,
    metalness: 0,
    sheen: 1, // cloth sheen: the grazing rim that makes the fabric read as woven, not plastic
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(look.sheen),
    normalMap: tex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    side: THREE.DoubleSide,
  });
  const frameMat = new THREE.MeshPhysicalMaterial({ color: look.post, roughness: 0.34, metalness: 0.85, anisotropy: 0.5 });
  const group = new THREE.Group();
  group.name = 'tarps';
  const clothMesh = new THREE.Mesh(geo, cloth);
  clothMesh.name = 'tarp-cloth';
  clothMesh.castShadow = false;
  clothMesh.receiveShadow = true;
  group.add(clothMesh);
  const frame = new THREE.Mesh(buildFrame(sides, TARP_HEIGHT), frameMat);
  frame.name = 'tarp-frame';
  frame.castShadow = false;
  frame.receiveShadow = true;
  group.add(frame);
  court.add(group);
  return group;
}
