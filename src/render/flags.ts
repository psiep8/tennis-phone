// Small waving flags (two-colour bands, not real flags) on poles along the top of the bowl; one mesh, one atlas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loop, type E } from './bowlPlan.ts';
import { box, type Pts } from './bowlSweep.ts';
import type { VenueSpec } from './venues/types.ts';

function hex(c: number): string {
  return `#${c.toString(16).padStart(6, '0')}`;
}

export function addFlags(court: THREE.Group, spec: VenueSpec, backOff: number, yBase: number, rnd: () => number): void {
  const colors = spec.style.flags;
  if (colors.length === 0) return;
  const n = colors.length;
  const cv = document.createElement('canvas');
  cv.width = 64 * n;
  cv.height = 40;
  const g = cv.getContext('2d')!;
  for (let i = 0; i < n; i++) {
    g.fillStyle = hex(colors[i]!);
    g.fillRect(i * 64, 0, 64, 40);
    g.fillStyle = hex(colors[(i + 1) % n]!);
    g.fillRect(i * 64, 13, 64, 14);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const es = loop(spec.plan, backOff + 0.15);
  const spots: { x: number; z: number; tx: number; tz: number }[] = [];
  const screen = spec.landmarks.includes('screen');
  const push = (e: E, t: number) => {
    const tx = (e.bx - e.ax) / e.len;
    const tz = (e.bz - e.az) / e.len;
    const x = e.ax + (e.bx - e.ax) * t;
    const z = e.az + (e.bz - e.az) * t;
    if (screen && spec.plan === 'oval' && x > 0 && Math.abs(z) < 7.0) return; // keep the big screen clear
    spots.push({ x, z, tx, tz });
  };
  if (spec.plan === 'oval') {
    // One pole every ~7.5 m on the tall arc only: none between the cameras and the court.
    let next = 4.5;
    for (const e of es) {
      if (e.side === 'near') {
        next = Math.max(next, e.at + e.len + 4.5);
        continue;
      }
      while (next < e.at + e.len) {
        push(e, (next - e.at) / e.len);
        next += 7.5;
      }
    }
  } else {
    for (const idx of [0, 2, 6]) {
      const e = es[idx]!;
      const count = Math.max(3, Math.round(e.len / 7));
      for (let i = 0; i < count; i++) push(e, (i + 0.5) / count);
    }
  }
  const poles: Pts = [];
  const fw = 1.7;
  const fh = 1.05;
  const geos: THREE.BufferGeometry[] = [];
  spots.forEach((s, k) => {
    box(poles, 0.07, 4.0, 0.07, s.x, yBase + 2.0, s.z);
    const geo = new THREE.PlaneGeometry(fw, fh, 8, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const phase = rnd() * 6;
    const cell = k % n;
    for (let j = 0; j < pos.count; j++) {
      const u = (pos.getX(j) + fw / 2) / fw; // 0 at the pole, 1 at the loose edge
      pos.setZ(j, Math.sin(u * 5 + phase) * 0.13 * u);
      pos.setY(j, pos.getY(j) - u * 0.08);
      uv.setX(j, (cell + uv.getX(j)) / n);
    }
    geo.computeVertexNormals();
    geo.rotateY(Math.atan2(-s.tz, s.tx));
    geo.translate(s.x + s.tx * (fw / 2), yBase + 3.15, s.z + s.tz * (fw / 2));
    geos.push(geo);
  });
  const merged = mergeGeometries(geos);
  if (merged) {
    const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.85 }));
    m.name = 'bowl-flags';
    court.add(m);
    for (const geo of geos) geo.dispose();
  }
  addPoles(court, poles);
}

function addPoles(court: THREE.Group, pts: Pts): void {
  if (pts.length === 0) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xbfc8d0, roughness: 0.35, metalness: 0.75 }));
  m.name = 'bowl-flagpoles';
  court.add(m);
}
