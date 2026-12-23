// Audience extras (tennis-stadiums skill): the low-tier card crowd (one InstancedMesh of coloured person
// silhouettes on the seats) and the cheer reaction when a point ends (cheap jump of people and cards).
import * as THREE from 'three';
import { QUALITY } from '../config.ts';
import type { QualityTier } from './quality.ts';
import type { Slot } from './stands.ts';

const CHEER_DELAY = 0.18; // spread of the start times inside a cheer (s)
const CHEER_DUR = 0.9; // one person's jump lasts this long (s)
const CHEER_AMP = 0.2; // jump height of a full cheer (m)

/** Height of a jump `t` seconds after the person started cheering (0 before and after). */
export function cheerJump(t: number): number {
  if (t <= 0 || t >= CHEER_DUR) return 0;
  const u = t / CHEER_DUR;
  return Math.abs(Math.sin(u * Math.PI * 2.2)) * (1 - u) * CHEER_AMP;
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

// A seated spectator's head sits about 0.2 m above the step (the card base is lifted in the geometry).
const CARD_LIFT = 0.2;

export type Crowd = {
  mesh: THREE.InstancedMesh; // card crowd, shown only on the low tier
  setQuality(tier: QualityTier): void;
  cheer(strength: number): void;
  update(dt: number): void;
};

export function createCrowd(real: THREE.Group, people: THREE.Object3D[], slots: Slot[], rnd: () => number, tier: QualityTier): Crowd {
  // Seats taken by scanned 3D people get no card; every other seat gets a coloured card spectator.
  const free = slots.filter((s) => !s.taken);
  const maxCards = [QUALITY.bassa.crowdCount, QUALITY.media.crowdCount, QUALITY.alta.crowdCount].reduce((a, b) => Math.max(a, b), 0);
  const n = Math.min(free.length, maxCards);
  const geo = new THREE.PlaneGeometry(0.5, 0.76);
  geo.translate(0, 0.38 + CARD_LIFT, 0);
  const cards = new THREE.InstancedMesh(
    geo,
    new THREE.MeshBasicMaterial({ map: cardTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }),
    Math.max(1, n),
  );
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
    base.push({ x: s.x, y: s.y, z: s.z, face: s.face, k: 0.86 + rnd() * 0.24 });
    cards.setColorAt(i, C.setHex(CARD_COLORS[Math.floor(rnd() * CARD_COLORS.length)]!));
  }
  cards.count = n;
  if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
  cards.castShadow = false;
  cards.receiveShadow = false;
  cards.name = 'audience-cards';

  const delayOf = (i: number, mod: number): number => (((i * 37) % mod) / mod) * CHEER_DELAY;
  const writeCards = (cheerT: number, amp: number): void => {
    for (let i = 0; i < n; i++) {
      const b = base[i]!;
      const jump = cheerT < 0 ? 0 : cheerJump(cheerT - delayOf(i, 17)) * amp;
      P.set(b.x, b.y + jump, b.z);
      Q.setFromAxisAngle(Y, b.face);
      S.set(b.k, b.k, b.k);
      M.compose(P, Q, S);
      cards.setMatrixAt(i, M);
    }
    cards.instanceMatrix.needsUpdate = true;
  };
  writeCards(-1, 0);

  let cheerT = -1;
  let amp = 1;

  const applyTier = (t: QualityTier): void => {
    // Cards fill the stands on every tier; scanned people join the front rows on medium and high.
    cards.count = Math.min(n, QUALITY[t].crowdCount);
    cards.visible = cards.count > 0;
    real.visible = QUALITY[t].realCrowd > 0;
    const max = QUALITY[t].realCrowd;
    for (let i = 0; i < people.length; i++) people[i]!.visible = i < max;
  };
  applyTier(tier);

  return {
    mesh: cards,
    setQuality: applyTier,
    cheer(strength) {
      amp = Math.max(0.4, Math.min(1.4, strength));
      cheerT = 0;
    },
    update(dt) {
      if (cheerT < 0) return;
      cheerT += dt;
      if (real.visible) {
        for (let i = 0; i < people.length; i++) {
          const p = people[i]!;
          if (p.visible) p.position.y = (p.userData.baseY as number) + cheerJump(cheerT - delayOf(i, 13)) * amp;
        }
      }
      if (cards.visible) writeCards(cheerT, amp);
      if (cheerT >= CHEER_DELAY + CHEER_DUR) {
        for (let i = 0; i < people.length; i++) {
          const p = people[i]!;
          p.position.y = p.userData.baseY as number;
        }
        if (cards.visible) writeCards(-1, 0);
        cheerT = -1;
      }
    },
  };
}
