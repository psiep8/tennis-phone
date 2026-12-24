// Audience extras (tennis-stadiums skill): photo impostor crowd cards (one InstancedMesh whose texture cells
// are real seated scans baked into an atlas) filling the seats, the cheer reaction when a point ends, and
// optional camera flashes twinkling in the dark stands (Palazzetto notturno). If the atlas is not available
// the cards fall back to plain coloured silhouettes.
import * as THREE from 'three';
import { QUALITY } from '../config.ts';
import type { QualityTier } from './quality.ts';
import type { Slot } from './stands.ts';

const CHEER_DELAY = 0.18; // spread of the start times inside a cheer (s)
const CHEER_DUR = 0.9; // one person's jump lasts this long (s)
const CHEER_AMP = 0.2; // jump height of a full cheer (m)

/** Photo atlas baked from the four seated scans (three-quarter left, front, three-quarter right): 4 x 3 cells. */
export const ATLAS = { file: 'models/crowd/atlas.webp', cols: 4, rows: 3, cells: 12 };
/** Card size in metres: the seated scans are 1.36 m tall with feet 0.44 m below the seat step (hidden by the riser). */
export const CARD = { w: 0.8, h: 1.36, drop: 0.44 };

/** True 3D spectators (cloned animated scans and instanced photo scans) driven by the quality tier and the cheer. */
export type Spectators = {
  count: number;
  /** Show only the first `max` people; the others are hidden. */
  setVisible(max: number): void;
  /** t < 0: everyone back on their seat; else lift each person by the cheer jump at time t (seconds). */
  setCheer(t: number, amp: number): void;
};

/** Height of a jump `t` seconds after the person started cheering (0 before and after). */
export function cheerJump(t: number): number {
  if (t <= 0 || t >= CHEER_DUR) return 0;
  const u = t / CHEER_DUR;
  return Math.abs(Math.sin(u * Math.PI * 2.2)) * (1 - u) * CHEER_AMP;
}

/** Start delay of spectator `i` inside a cheer (s), spread over CHEER_DELAY. */
export function cheerDelay(i: number, mod: number): number {
  return (((i * 37) % mod) / mod) * CHEER_DELAY;
}

function cardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  // Seated spectator silhouette: head, shoulders, torso and lap. White, tinted per instance.
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(32, 12, 8.5, 9.5, 0, 0, Math.PI * 2); // head
  g.fill();
  g.beginPath();
  g.moveTo(8, 64);
  g.quadraticCurveTo(9, 26, 32, 23);
  g.quadraticCurveTo(55, 26, 56, 64);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)'; // shaded center fold so the crowd is not a flat block of colour
  g.fillRect(30, 30, 4, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Mostly everyday clothes (white, navy, denim, grey, beige, burgundy, olive) with a few brighter spots.
const CARD_COLORS = [
  0xe6e1d5, 0x26364d, 0x3d5f8f, 0x8a9bb0, 0x8f2f36, 0x4f6b4a, 0xcdb993, 0x2f3a45,
  0x5b7fa8, 0xa64a3a, 0xd9d2c3, 0x3c6e6a, 0x7a5a86, 0xc98a36, 0x1f2a3a, 0x6d7b5c,
  0xb7c4d2, 0x9c3f58, 0xefe9dc, 0x2f6f8f,
];

// A seated silhouette's head sits about 0.2 m above the step (the card base is lifted in the geometry).
const CARD_LIFT = 0.2;
const FLASH_DUR = 0.14; // one camera flash lasts this long (s)

export type CrowdLook = { dim?: number; flashes?: boolean };
export type Crowd = {
  mesh: THREE.InstancedMesh; // crowd cards
  flashes: THREE.InstancedMesh | null; // camera flashes (null unless the venue asks for them)
  setQuality(tier: QualityTier): void;
  cheer(strength: number): void;
  update(dt: number): void;
};

/** Soft four-point camera flash sprite (white core, warm halo). */
function flashTexture(): THREE.CanvasTexture {
  const S = 64;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,250,235,0.95)');
  gr.addColorStop(0.5, 'rgba(255,235,190,0.35)');
  gr.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillRect(S / 2 - 1.5, 4, 3, S - 8);
  g.fillRect(4, S / 2 - 1.5, S - 8, 3);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createCrowd(
  real: THREE.Group,
  people: Spectators,
  slots: Slot[],
  rnd: () => number,
  tier: QualityTier,
  photo: THREE.Texture | null = null,
  look: CrowdLook = {},
): Crowd {
  const dim = look.dim ?? 1; // < 1: dark-dressed crowd in the shadow of the stands
  // Seats taken by scanned 3D people get no card; every other seat gets a card spectator.
  const free = slots.filter((s) => !s.taken);
  // Fixed-seed shuffle: when a quality tier shows fewer cards than free seats, the empty ones stay spread all
  // round the bowl instead of leaving a solid block at the end of the slot list.
  let mix = 0x9e3779b9;
  for (let i = free.length - 1; i > 0; i--) {
    mix = (Math.imul(mix, 1664525) + 1013904223) >>> 0;
    const j = mix % (i + 1);
    const tmp = free[i]!;
    free[i] = free[j]!;
    free[j] = tmp;
  }
  const maxCards = [QUALITY.bassa.crowdCount, QUALITY.media.crowdCount, QUALITY.alta.crowdCount].reduce((a, b) => Math.max(a, b), 0);
  const n = Math.min(free.length, maxCards);
  const usePhoto = photo !== null;
  let geo: THREE.BufferGeometry;
  let mat: THREE.MeshBasicMaterial;
  const cells = usePhoto ? new Float32Array(n) : null;
  if (usePhoto) {
    geo = new THREE.PlaneGeometry(CARD.w, CARD.h);
    geo.translate(0, CARD.h / 2 - CARD.drop, 0);
    mat = new THREE.MeshBasicMaterial({ map: photo, alphaTest: 0.35, side: THREE.DoubleSide });
    const cols = ATLAS.cols.toFixed(1);
    const rows = ATLAS.rows.toFixed(1);
    const lastRow = (ATLAS.rows - 1).toFixed(1);
    // Each instance picks one atlas cell: patch the map UV once for all cards (one draw call).
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          float crowdCol = mod( aCell, ${cols} );
          float crowdRow = floor( aCell / ${cols} );
          vMapUv = vec2( ( crowdCol + uv.x ) / ${cols}, ( ${lastRow} - crowdRow + uv.y ) / ${rows} );`,
        );
    };
    mat.customProgramCacheKey = () => 'crowd-photo-atlas';
  } else {
    geo = new THREE.PlaneGeometry(0.5, 0.76);
    geo.translate(0, 0.38 + CARD_LIFT, 0);
    mat = new THREE.MeshBasicMaterial({ map: cardTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  }
  const cards = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
  const base: { x: number; y: number; z: number; face: number; k: number }[] = [];
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const C = new THREE.Color();
  const Y = new THREE.Vector3(0, 1, 0);
  const step = free.length / Math.max(1, n);
  for (let i = 0; i < n; i++) {
    const s = free[Math.floor(i * step) % free.length]!;
    const child = usePhoto && rnd() < 0.055; // a few children between the adults
    const k = child ? 0.68 + rnd() * 0.06 : 0.9 + rnd() * 0.14;
    base.push({ x: s.x, y: s.y, z: s.z, face: s.face + (rnd() - 0.5) * 0.16, k });
    if (cells) cells[i] = Math.floor(rnd() * ATLAS.cells);
    if (usePhoto) {
      const b = (0.8 + rnd() * 0.2) * dim;
      cards.setColorAt(i, C.setRGB(b * (0.97 + rnd() * 0.06), b * (0.97 + rnd() * 0.06), b * (0.94 + rnd() * 0.08)));
    } else {
      cards.setColorAt(i, C.setHex(CARD_COLORS[Math.floor(rnd() * CARD_COLORS.length)]!).multiplyScalar(dim));
    }
  }
  if (cells) geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 1));
  cards.count = n;
  if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
  cards.castShadow = false;
  cards.receiveShadow = false;
  cards.name = 'audience-cards';

  const writeCards = (cheerT: number, amp: number): void => {
    for (let i = 0; i < n; i++) {
      const b = base[i]!;
      const jump = cheerT < 0 ? 0 : cheerJump(cheerT - cheerDelay(i, 17)) * amp;
      P.set(b.x, b.y + jump, b.z);
      Q.setFromAxisAngle(Y, b.face);
      S.set(b.k, b.k, b.k);
      M.compose(P, Q, S);
      cards.setMatrixAt(i, M);
    }
    cards.instanceMatrix.needsUpdate = true;
  };
  writeCards(-1, 0);
  cards.computeBoundingSphere(); // over the placed instances, so the whole crowd culls as one sphere

  let cheerT = -1;
  let amp = 1;

  // ---- Camera flashes twinkling in the stands (one instanced draw call) ----
  let flashes: THREE.InstancedMesh | null = null;
  const flashPos: { x: number; y: number; z: number; yaw: number; size: number }[] = [];
  const flashNext: number[] = [];
  const flashLife: number[] = [];
  const FM = new THREE.Matrix4();
  const FQ = new THREE.Quaternion();
  const FP = new THREE.Vector3();
  const FS = new THREE.Vector3();
  const FC = new THREE.Color();
  const writeFlash = (i: number, k: number, bright: number): void => {
    const f = flashPos[i]!;
    FP.set(f.x, f.y, f.z);
    FQ.setFromAxisAngle(Y, f.yaw);
    FS.set(k, k, k);
    FM.compose(FP, FQ, FS);
    flashes!.setMatrixAt(i, FM);
    flashes!.setColorAt(i, FC.setRGB(bright, bright * 0.97, bright * 0.9));
  };
  if (look.flashes && n > 0) {
    const count = Math.max(8, Math.min(32, Math.round(n * 0.011)));
    flashes = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.9, 1.75, 1.45) }),
      count,
    );
    for (let i = 0; i < count; i++) {
      const s = free[Math.floor(rnd() * free.length)]!;
      flashPos.push({ x: s.x + Math.sin(s.face) * 0.42, y: s.y + 1.08 + rnd() * 0.32, z: s.z + Math.cos(s.face) * 0.42, yaw: s.face, size: 0.5 + rnd() * 0.55 });
      flashNext.push(0.2 + rnd() * 2.6);
      flashLife.push(-1);
      writeFlash(i, 0, 0);
    }
    flashes.instanceMatrix.needsUpdate = true;
    if (flashes.instanceColor) flashes.instanceColor.needsUpdate = true;
    flashes.castShadow = false;
    flashes.frustumCulled = false;
    flashes.name = 'audience-flashes';
  }
  const stepFlashes = (dt: number): void => {
    if (!flashes) return;
    let dirty = false;
    for (let i = 0; i < flashPos.length; i++) {
      const life = flashLife[i]!;
      if (life >= 0) {
        const t = life + dt;
        if (t >= FLASH_DUR) {
          flashLife[i] = -1;
          flashNext[i] = 0.35 + rnd() * rnd() * 3.2;
          writeFlash(i, 0, 0);
        } else {
          flashLife[i] = t;
          const u = t / FLASH_DUR;
          writeFlash(i, flashPos[i]!.size * (0.55 + 0.8 * u), 0.35 + 1.6 * Math.sin(Math.PI * u));
        }
        dirty = true;
      } else {
        const tn = flashNext[i]! - dt;
        if (tn <= 0) {
          flashLife[i] = 0;
          writeFlash(i, flashPos[i]!.size * 0.55, 0.4);
          dirty = true;
        } else {
          flashNext[i] = tn;
        }
      }
    }
    if (dirty) {
      flashes.instanceMatrix.needsUpdate = true;
      if (flashes.instanceColor) flashes.instanceColor.needsUpdate = true;
    }
  };

  const applyTier = (t: QualityTier): void => {
    // Cards fill the stands on every tier; scanned people join the front rows on medium and high.
    cards.count = Math.min(n, QUALITY[t].crowdCount);
    cards.visible = cards.count > 0;
    real.visible = QUALITY[t].realCrowd > 0;
    people.setVisible(QUALITY[t].realCrowd);
  };
  applyTier(tier);

  return {
    mesh: cards,
    flashes,
    setQuality: applyTier,
    cheer(strength) {
      amp = Math.max(0.4, Math.min(1.4, strength));
      cheerT = 0;
      if (flashes) {
        for (let k = 0; k < 6; k++) flashLife[Math.floor(rnd() * flashPos.length)] = 0; // a burst of flashes
      }
    },
    update(dt) {
      stepFlashes(dt);
      if (cheerT < 0) return;
      cheerT += dt;
      if (real.visible) people.setCheer(cheerT, amp);
      if (cards.visible) writeCards(cheerT, amp);
      if (cheerT >= CHEER_DELAY + CHEER_DUR) {
        people.setCheer(-1, 0);
        if (cards.visible) writeCards(-1, 0);
        cheerT = -1;
      }
    },
  };
}
