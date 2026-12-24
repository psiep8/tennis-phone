// Manual flip-board scoreboard of the "Club del giardino": a dark green painted wooden cabinet on two posts
// behind the far stand, its face drawn on a canvas like big cream flip cards (sets and points), with a
// little white roof on top. Two meshes: painted frame (vertex colours) and the printed face.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 4.6; // board width (m)
const H = 2.5; // board height (m)
const D = 0.22; // cabinet depth (m)
const GREEN = 0x1f4436;
const CREAM = 0xf2eee2;

function paint(geo: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Painted board face: cream frame, club title, four flip-card columns for the two players. */
function faceTexture(): THREE.CanvasTexture {
  const Wc = 1024;
  const Hc = 556;
  const cv = document.createElement('canvas');
  cv.width = Wc;
  cv.height = Hc;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#1d4033';
  g.fillRect(0, 0, Wc, Hc);
  g.strokeStyle = '#efe8d4';
  g.lineWidth = 10;
  g.strokeRect(16, 16, Wc - 32, Hc - 32);
  g.strokeStyle = '#b8913a';
  g.lineWidth = 4;
  g.strokeRect(30, 30, Wc - 60, Hc - 60);
  g.fillStyle = '#efe8d4';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 46px Georgia, "Times New Roman", serif';
  g.fillText('CLUB DEL GIARDINO', Wc / 2, 78);
  g.fillStyle = '#b8913a';
  g.fillRect(200, 112, Wc - 400, 5);
  const colX = [560, 690, 820, 935];
  const heads = ['1° SET', '2° SET', '3° SET', 'PUNTI'];
  g.font = '700 24px Arial, Helvetica, sans-serif';
  g.fillStyle = '#e3d9bf';
  heads.forEach((t, i) => g.fillText(t, colX[i]!, 160));
  const rows = [
    { name: 'TU', y: 258, cards: ['6', '3', '0', '30'] },
    { name: 'AVVERSARIO', y: 418, cards: ['4', '6', '0', '15'] },
  ];
  const cw = 104;
  const ch = 132;
  for (const row of rows) {
    g.fillStyle = '#efe8d4';
    g.textAlign = 'left';
    g.font = '700 40px Arial, Helvetica, sans-serif';
    g.fillText(row.name, 66, row.y);
    colX.forEach((cx, i) => {
      const card = row.cards[i]!;
      const tilt = (((i * 7 + row.y) % 5) - 2) * 0.012;
      g.save();
      g.translate(cx, row.y);
      g.rotate(tilt);
      g.fillStyle = 'rgba(0,0,0,0.28)'; // shadow behind the card
      g.fillRect(-cw / 2 + 5, -ch / 2 + 7, cw, ch);
      g.fillStyle = '#f4eedb';
      g.fillRect(-cw / 2, -ch / 2, cw, ch);
      g.strokeStyle = '#c9bfa3';
      g.lineWidth = 3;
      g.strokeRect(-cw / 2 + 2, -ch / 2 + 2, cw - 4, ch - 4);
      g.strokeStyle = 'rgba(60,50,30,0.25)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-cw / 2 + 4, 0);
      g.lineTo(cw / 2 - 4, 0);
      g.stroke(); // flip-card hinge line
      g.fillStyle = '#1f3a2e';
      g.textAlign = 'center';
      g.font = `900 ${card.length > 1 ? 76 : 92}px Arial, Helvetica, sans-serif`;
      g.fillText(card, 0, 4);
      g.restore();
    });
  }
  g.fillStyle = '#b8913a';
  g.fillRect(Wc / 2 - 130, Hc - 78, 260, 34); // brass plate
  g.fillStyle = '#1d4033';
  g.font = '700 22px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.fillText('TABELLONE', Wc / 2, Hc - 60);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Add the manual scoreboard: `x, yBottom, z` is the bottom centre of the board, `yaw` turns its face to the court. */
export function addFlipBoard(court: THREE.Group, x: number, yBottom: number, z: number, yaw: number): void {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(paint(new THREE.BoxGeometry(W + 0.26, H + 0.26, D).translate(0, H / 2, 0), GREEN));
  const top = H + 0.13;
  // Two little cream roof slabs over the cabinet, with a green ridge cap.
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(W + 0.5, 0.07, 0.4);
    g.rotateX(s * 0.42);
    g.translate(0, top + 0.13, s * 0.17);
    parts.push(paint(g, CREAM));
  }
  parts.push(paint(new THREE.BoxGeometry(W + 0.56, 0.09, 0.14).translate(0, top + 0.25, 0), GREEN));
  // Two posts below the cabinet.
  for (const s of [-1, 1]) {
    parts.push(paint(new THREE.BoxGeometry(0.17, yBottom, 0.17).translate(s * (W / 2 - 0.35), -yBottom / 2, 0), GREEN));
  }
  const frame = new THREE.Mesh(
    mergeGeometries(parts)!,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 }),
  );
  frame.name = 'club-flipboard';
  frame.receiveShadow = true;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ map: faceTexture(), roughness: 0.62, metalness: 0.02 }),
  );
  face.position.set(0, H / 2, D / 2 + 0.006);
  face.name = 'club-flipboard-face';
  const group = new THREE.Group();
  group.add(frame, face);
  group.position.set(x, yBottom, z);
  group.rotation.y = yaw;
  court.add(group);
}
