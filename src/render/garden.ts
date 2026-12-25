// Garden of the "Arena antica": tall Italian cypresses and umbrella stone pines behind the brick arcade,
// and big striped umbrellas on the concourse deck. Shapes are generated here, coloured per vertex and
// merged into two meshes (all trees in one, all umbrellas in another): two draw calls in total.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INNERS, loop } from './bowlPlan.ts';
import type { VenueSpec } from './venues/types.ts';

export type ArenaInfo = { outerOff: number; wallTop: number };

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Vertex colours: gradient from `bot` (y0) to `top` (y1) with a smooth, position-based mottling. */
function paint(geo: THREE.BufferGeometry, top: THREE.Color, bot: THREE.Color, y0: number, y1: number, vary: number): void {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (y - y0) / Math.max(0.001, y1 - y0)));
    const n = Math.sin(x * 2.9 + y * 3.7 + z * 2.3);
    c.copy(bot).lerp(top, t).multiplyScalar(1 + vary * n);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/** Italian cypress: a tall, slim, slightly irregular column of dark foliage. */
function cypress(h: number, rad: number, bot: THREE.Color, top: THREE.Color): THREE.BufferGeometry {
  const prof: [number, number][] = [
    [0.06, 0], [0.3, 0.06], [0.6, 0.16], [0.84, 0.3], [0.96, 0.44], [0.92, 0.57], [0.76, 0.7], [0.55, 0.82], [0.3, 0.93], [0.02, 1],
  ];
  const lathe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * rad, y * h)), 12);
  const pos = lathe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const k = 1 + 0.1 * Math.sin(y * 1.9 + ang * 4) + 0.06 * Math.cos(x * 3.4 - z * 2.6 + y * 1.4);
    // A slight lean and wobble so no two cypresses are straight cones.
    pos.setXYZ(i, x * k + Math.sin(y * 0.42) * rad * 0.12, y, z * k + Math.cos(y * 0.37) * rad * 0.1);
  }
  lathe.computeVertexNormals();
  const geo = lathe.toNonIndexed();
  lathe.dispose();
  paint(geo, top, bot, 0, h, 0.12);
  return geo;
}

/** Umbrella stone pine: bare trunk with a wide, flat, lumpy crown made of several noisy lobes. */
function pine(h: number, rnd: () => number): THREE.BufferGeometry {
  const trunkH = h * 0.66;
  const crown = h * 0.36;
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.15, 0.33, trunkH, 7, 1).toNonIndexed();
  trunk.translate(0, trunkH / 2, 0);
  const bark = new THREE.Color(0x5a4535);
  paint(trunk, bark, bark.clone().multiplyScalar(0.76), 0, trunkH, 0.08);
  parts.push(trunk);
  const leaf = new THREE.Color(0x4a6338);
  const lobe = (dx: number, dz: number, sx: number, sy: number, sz: number, lift: number) => {
    const g = new THREE.SphereGeometry(1, 12, 7).toNonIndexed();
    g.scale(crown * sx, crown * sy, crown * sz);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const k = 1 + 0.2 * Math.sin(x * 2.1 + y * 5.3) * Math.cos(z * 2.9 - y * 1.9) + 0.08 * Math.sin(x * 5.1 + z * 4.3);
      pos.setXYZ(i, x * k, y * (0.82 + 0.18 * k) * 0.86, z * k);
    }
    g.computeVertexNormals();
    g.translate(dx, trunkH + lift, dz);
    paint(g, leaf.clone().multiplyScalar(1.14), leaf.clone().multiplyScalar(0.66), trunkH + lift - crown * sy, trunkH + lift + crown * sy, 0.2);
    parts.push(g);
  };
  lobe(0, 0, 0.92, 0.26, 0.92, crown * 0.3);
  const a0 = rnd() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i / 4) * Math.PI * 2 + (rnd() - 0.5) * 0.6;
    const r = crown * (0.44 + rnd() * 0.2);
    lobe(Math.cos(a) * r, Math.sin(a) * r, 0.5 + rnd() * 0.14, 0.2 + rnd() * 0.06, 0.48 + rnd() * 0.14, crown * (0.25 + rnd() * 0.16));
  }
  const merged = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return merged;
}

/** Add the cypresses and stone pines: a belt round the tall half, outside the arcade. */
export function addGarden(court: THREE.Group, spec: VenueSpec, info: ArenaInfo): void {
  const rnd = seeded(7061 + spec.name.length * 31);
  const rx = INNERS.octagon.x + info.outerOff + 7.4; // Arena antica front wall line (A6)
  const rz = INNERS.octagon.z + info.outerOff + 7.4;
  const parts: THREE.BufferGeometry[] = [];
  const slots = 28;
  for (let i = 0; i < slots; i++) {
    const a = -1.98 + (i / (slots - 1)) * 3.96 + (rnd() - 0.5) * 0.06;
    const rr = 1 + (rnd() - 0.5) * 0.08;
    const x = Math.cos(a) * rx * rr;
    const z = Math.sin(a) * rz * rr;
    const yaw = rnd() * Math.PI * 2;
    let g: THREE.BufferGeometry;
    let far = 1;
    if (rnd() < 0.24) {
      // Stone pine: a little further out so the wide crown clears the arcade; taller than the arcade top.
      const h = 14.2 + rnd() * 2.4;
      g = pine(h, rnd);
      far = 1.13;
    } else {
      const h = 11.4 + rnd() * 4.0;
      const rad = 0.85 + rnd() * 0.32;
      const dark = new THREE.Color().setHSL(0.29 + rnd() * 0.05, 0.3 + rnd() * 0.1, 0.16 + rnd() * 0.05);
      g = cypress(h, rad, dark, dark.clone().offsetHSL(0.01, 0.04, 0.06));
    }
    g.rotateY(yaw);
    g.translate(x * far, 0, z * far);
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  if (!merged) return;
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.name = 'arena-garden';
  court.add(mesh);
}

/** One big octagonal parasol: striped canopy with a hanging valance and a wooden pole. */
function umbrellaGeo(c1: THREE.Color, c2: THREE.Color): THREE.BufferGeometry {
  const R = 1.5;
  const H = 0.8;
  const POLE = 2.35;
  const parts: THREE.BufferGeometry[] = [];
  const canopy = new THREE.ConeGeometry(R, H, 8, 1, true).toNonIndexed();
  canopy.translate(0, POLE + H / 2, 0);
  const skirt = new THREE.CylinderGeometry(R, R, 0.14, 8, 1, true).toNonIndexed();
  skirt.translate(0, POLE - 0.07, 0);
  for (const g of [canopy, skirt]) {
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      // Alternate colours per panel (45 deg each): the vertex angle gives its panel.
      const sector = Math.floor(((Math.atan2(pos.getX(i), pos.getZ(i)) + Math.PI) / (Math.PI * 2)) * 8 + 0.002) % 2;
      c.copy(sector === 0 ? c1 : c2);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  const pole = new THREE.CylinderGeometry(0.035, 0.05, POLE + 0.1, 6, 1).toNonIndexed();
  pole.translate(0, (POLE + 0.1) / 2, 0);
  const pc = new Float32Array(pole.attributes.position.count * 3);
  for (let i = 0; i < pc.length; i += 3) {
    pc[i] = 0.36;
    pc[i + 1] = 0.28;
    pc[i + 2] = 0.2;
  }
  pole.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  parts.push(pole);
  const merged = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return merged;
}

/** Add striped umbrellas standing on the concourse deck along both tall sides (visible above the back wall). */
export function addUmbrellas(court: THREE.Group, spec: VenueSpec, info: ArenaInfo): void {
  const es = loop(spec.plan, info.outerOff + 1.3).filter((e) => e.side === 'left' || e.side === 'right' || (e.side === 'far' && e.straight));
  const palette: [number, number][] = [[0xf1e5d2, 0xc4593e], [0xf1e5d2, 0xe0b23c], [0xc4593e, 0xf1e5d2]];
  const parts: THREE.BufferGeometry[] = [];
  let k = 0;
  for (const e of es) {
    const n = Math.max(2, Math.round(e.len / 8.5));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const pal = palette[k % palette.length]!;
      const g = umbrellaGeo(new THREE.Color(pal[0]), new THREE.Color(pal[1]));
      g.rotateY(k * 0.7);
      g.translate(e.ax + (e.bx - e.ax) * t, info.wallTop + 0.02, e.az + (e.bz - e.az) * t);
      parts.push(g);
      k++;
    }
  }
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  if (!merged) return;
  const mesh = new THREE.Mesh(
    merged,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }),
  );
  mesh.name = 'arena-umbrellas';
  court.add(mesh);
}
