// Physical scoreboard of the "Club Open" (V5): a dark green board on two posts at the far-left corner of
// the court, with the same score as the TV HUD (names, set, game, points: 0 0 0 -> 0 0 15).
// The pure row builder (boardRows) is covered by tests; the board redraws its canvas only when the
// score text changes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type BoardScore = { points: [number, number]; games: [number, number]; sets: [number, number]; tiebreak: boolean };
export type BoardRow = { name: string; set: string; game: string; point: string };
export type ClubBoard = { update(rows: [BoardRow, BoardRow]): void };

/** Points cell of one player: 0/15/30/40, A for advantage, plain numbers during a tie-break. */
export function pointCell(points: [number, number], tiebreak: boolean, i: 0 | 1): string {
  if (tiebreak) return String(points[i]);
  const a = points[0];
  const b = points[1];
  if (a >= 3 && b >= 3) {
    if (a === b) return '40';
    return (a > b) === (i === 0) ? 'A' : '40';
  }
  return ['0', '15', '30', '40'][Math.min(3, points[i])]!;
}

/** Two rows of the physical board: name, set, game, points. */
export function boardRows(score: BoardScore, names: readonly [string, string]): [BoardRow, BoardRow] {
  const row = (i: 0 | 1): BoardRow => ({
    name: names[i].toUpperCase().slice(0, 9),
    set: String(score.sets[i]),
    game: String(score.games[i]),
    point: pointCell(score.points, score.tiebreak, i),
  });
  return [row(0), row(1)];
}

/** Board face: dark green, cream frame lines, two rows of big white text and three number columns. */
function paintFace(g: CanvasRenderingContext2D, W: number, H: number, rows: [BoardRow, BoardRow]): void {
  g.fillStyle = '#14332a';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e8e2cf';
  g.lineWidth = 10;
  g.strokeRect(14, 14, W - 28, H - 28);
  g.strokeStyle = '#b8913a';
  g.lineWidth = 4;
  g.strokeRect(28, 28, W - 56, H - 56);
  // Header and column headers.
  g.textBaseline = 'middle';
  g.fillStyle = '#efe8d4';
  g.font = '700 34px Arial, Helvetica, sans-serif';
  g.textAlign = 'left';
  g.fillText('CLUB OPEN', 56, 64);
  g.textAlign = 'center';
  g.font = '700 24px Arial, Helvetica, sans-serif';
  g.fillStyle = '#cfc7b2';
  const colX = [W - 370, W - 250, W - 118];
  ['SET', 'GAME', 'PUNTI'].forEach((t, i) => g.fillText(t, colX[i]!, 64));
  g.strokeStyle = '#e8e2cf';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(52, 100);
  g.lineTo(W - 52, 100);
  g.stroke();
  const rowY = [178, 318];
  rows.forEach((r, i) => {
    const y = rowY[i]!;
    // Name in a clean white band, like fresh flip letters.
    g.fillStyle = '#f3eedd';
    g.font = '800 58px Arial, Helvetica, sans-serif';
    g.textAlign = 'left';
    g.fillText(r.name, 64, y);
    g.fillStyle = '#ffffff';
    g.font = '800 76px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    [r.set, r.game, r.point].forEach((v, c) => g.fillText(v, colX[c]!, y + 2));
    g.strokeStyle = 'rgba(232,226,207,0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(52, y + 66);
    g.lineTo(W - 52, y + 66);
    g.stroke();
  });
  g.fillStyle = '#b8913a';
  g.fillRect(W / 2 - 100, H - 58, 200, 26);
  g.fillStyle = '#14332a';
  g.font = '700 18px Arial, Helvetica, sans-serif';
  g.textAlign = 'center';
  g.fillText('TABELLONE', W / 2, H - 45);
}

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
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

const BOARD_W = 2.5;
const BOARD_H = 1.7;
const BOARD_D = 0.16;
const POST_Y = 1.45; // bottom of the cabinet above the ground (top of the posts)
const GREEN = 0x16362c;
const TRIM = 0xe8e2cf;

/** Add the physical scoreboard: `x, z` is the board centre on the ground, `yaw` turns its face to the court. */
export function addClubBoard(court: THREE.Group, x: number, z: number, yaw: number, names: readonly [string, string]): ClubBoard {
  const parts: THREE.BufferGeometry[] = [];
  // Cabinet (frame around the painted face) and a shallow white-painted roof cap.
  parts.push(paint(new THREE.BoxGeometry(BOARD_W + 0.22, BOARD_H + 0.22, BOARD_D).translate(0, POST_Y + BOARD_H / 2, 0), GREEN));
  parts.push(paint(new THREE.BoxGeometry(BOARD_W + 0.34, 0.09, BOARD_D + 0.14).translate(0, POST_Y + BOARD_H + 0.18, 0), TRIM));
  // Two square posts and two feet.
  for (const s of [-1, 1]) {
    parts.push(paint(new THREE.BoxGeometry(0.12, POST_Y + 0.05, 0.12).translate(s * (BOARD_W / 2 - 0.28), (POST_Y + 0.05) / 2, 0), GREEN));
    parts.push(paint(new THREE.BoxGeometry(0.34, 0.08, 0.34).translate(s * (BOARD_W / 2 - 0.28), 0.04, 0), 0x1d2622));
  }
  const frame = new THREE.Mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 }));
  frame.name = 'club-board-frame';
  frame.castShadow = true;
  frame.receiveShadow = true;
  for (const p of parts) p.dispose();

  // Painted face on a canvas, redrawn only when the rows change.
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 696;
  const g = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let last = '';
  const update = (rows: [BoardRow, BoardRow]): void => {
    const key = JSON.stringify(rows);
    if (key === last) return;
    last = key;
    paintFace(g, cv.width, cv.height, rows);
    tex.needsUpdate = true;
  };
  update(boardRows({ points: [0, 0], games: [0, 0], sets: [0, 0], tiebreak: false }, names));

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_W, BOARD_H),
    // Emissive map keeps the flip letters readable when the face is in shade (the sun is behind it).
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.02, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.42 }),
  );
  face.name = 'club-board-face';
  face.position.set(0, POST_Y + BOARD_H / 2, BOARD_D / 2 + 0.006);

  const group = new THREE.Group();
  group.name = 'club-board';
  group.add(frame, face);
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  court.add(group);
  return { update };
}
