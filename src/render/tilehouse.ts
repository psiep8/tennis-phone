// Club house of the Circolo dei Pini (DOCUMENTO-REALTA § 9): a low two-storey pavilion in warm cream plaster with
// a terracotta "coppi" gable roof, green shutters, a wooden veranda along the court side, a chimney and a
// terracotta-tiled lean-to roof over the veranda. The tile roof uses a painted tile texture (rows of barrel
// tiles with highlights and shadow lips); everything else is vertex-coloured geometry merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HOUSE = { cx: 31.5, cz: -0.6, dx: 6.4, dz: 11.0, eave: 4.15, ridge: 6.9 };

const WALL = 0xf0dfc6;
const PLINTH = 0xb29c80;
const TRIM = 0x2f5a45; // dark green shutters and door frame
const GLASS = 0x2b3a46;
const WOOD = 0x7a5a3c;
const FLOOR = 0xcbb99b;

function paint(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    const k = 1 + 0.025 * Math.sin(pos.getX(i) * 2.7 + pos.getY(i) * 3.1 + pos.getZ(i) * 2.3);
    col[i * 3] = c.r * k;
    col[i * 3 + 1] = c.g * k;
    col[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

function bx(w: number, h: number, d: number, x: number, y: number, z: number, color: number): THREE.BufferGeometry {
  return paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
}

/** Gable triangle in the XY plane at z (the roof ridge runs along z, so the gable ends face +-z). */
function gable(z: number, x0: number, x1: number, eave: number, ridge: number, color: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(x0, eave);
  s.lineTo(x1, eave);
  s.lineTo((x0 + x1) / 2, ridge);
  s.closePath();
  return paint(new THREE.ShapeGeometry(s).translate(0, 0, z), color);
}

/** Painted terracotta barrel-tile texture: 8 tile columns and 10 rows, rib highlights and dark row lips. */
function tileTexture(): THREE.CanvasTexture {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#9d4a31';
  g.fillRect(0, 0, S, S);
  const cols = 8;
  const rows = 10;
  const cw = S / cols;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const grd = g.createLinearGradient(x, 0, x + cw, 0);
      grd.addColorStop(0, '#7c3623');
      grd.addColorStop(0.32, '#c4694a');
      grd.addColorStop(0.55, '#b85a3c');
      grd.addColorStop(1, '#74321f');
      g.fillStyle = grd;
      g.fillRect(x + 1, y, cw - 2, rh);
      // Row lip: light top edge, dark shadow under the overhang of the tile above.
      g.fillStyle = 'rgba(255,214,180,0.22)';
      g.fillRect(x + 1, y + 1, cw - 2, 2);
      g.fillStyle = 'rgba(40,12,6,0.45)';
      g.fillRect(x, y + rh - 4, cw, 4);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** One roof slope as a textured quad: `a` and `b` are the eave and ridge lines along z. */
function slope(
  out: { pos: number[]; uv: number[] },
  x0: number, y0: number, x1: number, y1: number,
  z0: number, z1: number,
): void {
  const L = Math.hypot(x1 - x0, y1 - y0);
  const u0 = z0 / 0.9;
  const u1 = z1 / 0.9;
  const v1 = L / 0.9;
  // two triangles; uv v grows from the eave (0) to the ridge (v1)
  out.pos.push(x0, y0, z0, x0, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x1, y1, z0);
  out.uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
}

/** Add the club house to `court`. */
export function addTileHouse(court: THREE.Group): void {
  const { cx, cz, dx, dz, eave, ridge } = HOUSE;
  const x0 = cx - dx / 2;
  const x1 = cx + dx / 2;
  const z0 = cz - dz / 2;
  const z1 = cz + dz / 2;
  const parts: THREE.BufferGeometry[] = [];
  // ---- Body: cream plaster box on a stone plinth, gable ends, cornice ----
  parts.push(bx(dx, eave, dz, cx, eave / 2, cz, WALL));
  parts.push(bx(dx + 0.08, 0.55, dz + 0.08, cx, 0.275, cz, PLINTH));
  parts.push(bx(dx + 0.22, 0.16, dz + 0.22, cx, eave - 0.02, cz, 0xead7bb)); // eave cornice
  parts.push(gable(z0, x0, x1, eave + 0.05, ridge - 0.05, WALL));
  parts.push(gable(z1, x0, x1, eave + 0.05, ridge - 0.05, WALL));
  // ---- Windows with green shutters on the court facade (-x) and on both gable ends ----
  const win = (x: number, y: number, z: number, facing: 'x' | 'z'): void => {
    const f = 0.06;
    if (facing === 'x') {
      parts.push(bx(0.08, 1.55, 1.0, x - 0.02, y, z, 0xf7ecd8)); // frame
      parts.push(bx(0.1, 1.35, 0.8, x - 0.03, y, z, GLASS));
      parts.push(bx(0.07, 1.35, 0.34, x - 0.06, y, z - 0.57, TRIM)); // shutters
      parts.push(bx(0.07, 1.35, 0.34, x - 0.06, y, z + 0.57, TRIM));
    } else {
      const s = Math.sign(x - cx);
      parts.push(bx(1.0, 1.55, 0.08, x + s * 0.02, y, z, 0xf7ecd8));
      parts.push(bx(0.8, 1.35, 0.1, x + s * 0.03, y, z, GLASS));
      parts.push(bx(0.34, 1.35, 0.07, x + s * 0.06, y, z - 0.57, TRIM));
      parts.push(bx(0.34, 1.35, 0.07, x + s * 0.06, y, z + 0.57, TRIM));
    }
    void f;
  };
  for (const z of [-3.3, -0.6, 2.1]) win(x0, 2.85, cz + z, 'x');
  for (const x of [cx - 1.35, cx + 1.35]) win(x, 2.85, z0, 'z');
  for (const x of [cx - 1.35, cx + 1.35]) win(x, 2.85, z1, 'z');
  // Door onto the veranda and two upper-floor windows in the gables.
  parts.push(bx(0.1, 2.25, 1.15, x0 - 0.03, 1.4, cz + 0.75, TRIM));
  parts.push(bx(0.12, 2.0, 0.9, x0 - 0.04, 1.35, cz + 0.75, WOOD));
  for (const x of [cx - 0.75, cx + 0.75]) {
    parts.push(bx(0.65, 0.85, 0.08, x, eave + 1.05, z0 - 0.02, 0xf7ecd8));
    parts.push(bx(0.65, 0.85, 0.08, x, eave + 1.05, z1 + 0.02, 0xf7ecd8));
  }
  // Chimney on the ridge.
  parts.push(bx(0.7, 1.9, 0.85, cx + 0.25, ridge + 0.55, cz + 2.9, WALL));
  parts.push(bx(0.9, 0.16, 1.05, cx + 0.25, ridge + 1.58, cz + 2.9, 0xb2603f));
  // ---- Veranda along the court side: stone floor, posts, beam and a slim tiled lean-to roof ----
  const vx0 = 25.9; // outer edge of the veranda
  const vz0 = z0 + 0.4;
  const vz1 = z1 - 0.4;
  parts.push(bx(x0 - vx0 + 0.1, 0.22, vz1 - vz0, (x0 + vx0) / 2, 0.11, (vz0 + vz1) / 2, FLOOR));
  for (const z of [vz0 + 0.25, (vz0 + vz1) / 2, vz1 - 0.25]) {
    parts.push(bx(0.17, 2.95, 0.17, vx0 + 0.18, 0.22 + 1.475, z, 0xe8d8bd)); // plastered posts
    parts.push(bx(0.3, 0.16, 0.3, vx0 + 0.18, 0.3, z, PLINTH)); // post bases
  }
  parts.push(bx(0.14, 0.2, vz1 - vz0, vx0 + 0.18, 3.22, (vz0 + vz1) / 2, WOOD)); // veranda beam
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (merged) {
    const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }));
    mesh.name = 'club-house';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    court.add(mesh);
  }
  // ---- Terracotta coppi roofs: two gable slopes, the veranda lean-to and the ridge ----
  const roof: { pos: number[]; uv: number[] } = { pos: [], uv: [] };
  const OX = 0.42; // eave overhang (m)
  const OZ = 0.55; // gable overhang (m)
  const slopeAng = (ridge - eave) / (dx / 2);
  slope(roof, x0 - OX, eave - OX * slopeAng, cx, ridge, z0 - OZ, z1 + OZ);
  slope(roof, x1 + OX, eave - OX * slopeAng, cx, ridge, z0 - OZ, z1 + OZ);
  // Veranda lean-to: from the wall (y 3.35) down to just below the veranda beam at the outer posts.
  slope(roof, x0, 3.42, vx0 - 0.28, 2.98, vz0 - 0.25, vz1 + 0.25);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(roof.pos, 3));
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(roof.uv, 2));
  rg.computeVertexNormals();
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  const roofMesh = new THREE.Mesh(rg, tileMat);
  roofMesh.name = 'club-house-roof';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  court.add(roofMesh);
  // Ridge row of tiles and the fascia boards under both eaves.
  const ridgePts = paint(new THREE.BoxGeometry(0.34, 0.14, dz + 2 * OZ + 0.05).translate(cx, ridge + 0.04, cz), 0xa3502f);
  const ridgeMesh = new THREE.Mesh(ridgePts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }));
  ridgeMesh.name = 'club-house-ridge';
  ridgeMesh.castShadow = true;
  court.add(ridgeMesh);
}
