// Brick arcade of the "Arena antica": a ring of round arches behind the tall sides of the octagonal bowl
// (invented architecture, no real monument). One mesh for the brick wall (PBR brick photo from pbr.ts, or
// the drawn bricks when the photo is missing) and one for the stone deck and cornice (concrete photo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loop } from './bowlPlan.ts';
import { box, quad, type Pts } from './bowlSweep.ts';
import { boxUV, pbrMaterial, PBR_TILES, type PbrLibrary } from './pbr.ts';
import type { VenueSpec } from './venues/types.ts';

const DEPTH = 0.75; // arcade wall thickness (m)
const BAY = 3.5; // nominal bay width (m)
const RISE = 3.7; // arcade height above the top of the back wall (m)
const BAND = 0.7; // solid band above the arches (m)
const PIER = 0.62; // pier width on either side of an opening (m)
const GAP = 2.6; // concourse depth between the back wall and the arcade (m)
const TILE = 1.6; // metres of wall covered by one brick texture tile
const STONE = 0xd7c2a4;

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Terracotta bricks with mortar joints, colour variation per brick and soft weathering streaks (tiling). */
function brickTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#b7a086'; // mortar
  g.fillRect(0, 0, S, S);
  const rnd = seeded(77);
  const rows = 20;
  const bh = S / rows;
  const bw = S / 5;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let c = -1; c < 6; c++) {
      const x = c * bw + off + 2;
      const y = r * bh + 2;
      const hue = 11 + rnd() * 9;
      const sat = 40 + rnd() * 14;
      const lig = 35 + rnd() * 15;
      g.fillStyle = `hsl(${hue}, ${sat}%, ${lig}%)`;
      g.fillRect(x, y, bw - 4, bh - 4);
      g.fillStyle = 'rgba(255,236,214,0.10)'; // lit top edge
      g.fillRect(x, y, bw - 4, 2.5);
      g.fillStyle = 'rgba(40,16,8,0.18)'; // shaded foot
      g.fillRect(x, y + bh - 7, bw - 4, 3);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * S;
    g.fillStyle = `rgba(${30 + rnd() * 30}, ${18 + rnd() * 16}, 12, ${0.03 + rnd() * 0.05})`;
    g.fillRect(x, 0, 6 + rnd() * 26, S);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / TILE, 1 / TILE); // ExtrudeGeometry UVs are in metres
  t.anisotropy = 8;
  return t;
}

/** One bay of the arcade: a solid pier-and-band wall `w` wide and `h` tall with a round-arched opening. */
function bayGeometry(w: number, h: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, h);
  shape.lineTo(0, h);
  shape.closePath();
  const x0 = PIER;
  const x1 = w - PIER;
  const r = (x1 - x0) / 2;
  const spring = h - BAND - r;
  const hole = new THREE.Path();
  hole.moveTo(x0, 0);
  hole.lineTo(x0, spring);
  hole.absarc(x0 + r, spring, r, Math.PI, 0, true);
  hole.lineTo(x1, 0);
  hole.closePath();
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -DEPTH / 2);
  return geo;
}

/** Add the brick arcade, the stone deck and the cornice. `outerOff` = back wall offset, `wallTop` = its top. */
export function addArcade(court: THREE.Group, spec: VenueSpec, outerOff: number, wallTop: number, lib: PbrLibrary = {}): void {
  const off = outerOff + GAP;
  const H = wallTop + RISE;
  const es = loop(spec.plan, off).filter((e) => e.side !== 'near');
  const geos: THREE.BufferGeometry[] = [];
  const stone: Pts = [];
  for (const e of es) {
    const n = Math.max(1, Math.round(e.len / BAY));
    const w = e.len / n;
    for (let i = 0; i < n; i++) {
      const g = bayGeometry(w, H);
      g.translate(-e.len / 2 + (i + 0.5) * w, 0, 0);
      g.rotateY(e.yaw);
      g.translate(e.mx, 0, e.mz);
      geos.push(g);
    }
    box(stone, e.len + 0.08, 0.3, DEPTH + 0.34, e.mx, H - 0.15, e.mz, e.yaw); // cornice
  }
  // Deck between the back wall and the arcade, at the level of the last row (nothing hangs in the air).
  const inner = loop(spec.plan, outerOff + 0.15);
  const outer = loop(spec.plan, off - DEPTH / 2);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i]!;
    const b = outer[i]!;
    if (a.side === 'near') continue;
    quad(stone, [a.ax, wallTop + 0.01, a.az], [a.bx, wallTop + 0.01, a.bz], [b.bx, wallTop + 0.01, b.bz], [b.ax, wallTop + 0.01, b.az]);
  }
  const merged = mergeGeometries(geos);
  for (const g of geos) g.dispose();
  if (merged) {
    let mat: THREE.MeshStandardMaterial;
    if (lib.brick) {
      // ExtrudeGeometry UVs are in metres: scale them to tiles of the photo.
      const uv = merged.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / PBR_TILES.brick, uv.getY(i) / PBR_TILES.brick);
      uv.needsUpdate = true;
      mat = pbrMaterial(lib, 'brick', { color: 0xffffff, roughness: 0.93, gain: 1.2 });
    } else {
      mat = new THREE.MeshStandardMaterial({ map: brickTexture(), roughness: 0.95, metalness: 0 });
    }
    const brick = new THREE.Mesh(merged, mat);
    brick.name = 'arena-arcade';
    brick.castShadow = false;
    brick.receiveShadow = true;
    court.add(brick);
  }
  if (stone.length > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(stone, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(boxUV(stone, PBR_TILES.concrete), 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, pbrMaterial(lib, 'concrete', { color: STONE, roughness: 0.9, side: THREE.DoubleSide, gain: 1.35 }));
    m.name = 'arena-arcade-stone';
    m.receiveShadow = true;
    court.add(m);
  }
}
