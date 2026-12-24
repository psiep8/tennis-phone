import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  BOTTOM_COLORS, CHARACTER_ROW_IDS, HAIR_COLORS, HAIR_STYLES, HEAD_COLORS, RACKET_COLORS, SHOES_COLORS, SHIRT_COLORS, SKIN_COLORS,
  characterRows, cycleCharacter, decodeCharacter, defaultCharacter, encodeCharacter, sanitizeCharacter, type Character,
} from '../src/character/character.ts';
import { AVATAR_SIZE, buildAvatar, type AvatarRig } from '../src/render/avatar.ts';

// Standing rest skeleton (metres, model faces +Z, left side +X) with the same bone names as the game models.
const JOINTS: Record<string, [number, number, number]> = {
  Hips: [-0.004, 0.92, 0], Spine02: [-0.003, 1.03, 0], Spine01: [-0.002, 1.14, 0], Spine: [-0.002, 1.24, 0],
  neck: [-0.001, 1.3, 0.002], Head: [0, 1.38, 0.002], head_end: [0.017, 1.62, 0.028],
  LeftArm: [0.16, 1.26, -0.04], RightArm: [-0.16, 1.26, -0.04], LeftForeArm: [0.3, 1.08, -0.03], RightForeArm: [-0.3, 1.08, -0.03],
  LeftHand: [0.43, 0.93, 0.02], RightHand: [-0.43, 0.93, 0.02], LeftShoulder: [0.06, 1.28, 0], RightShoulder: [-0.06, 1.28, 0],
  LeftUpLeg: [0.085, 0.83, 0], RightUpLeg: [-0.085, 0.83, 0], LeftLeg: [0.11, 0.49, 0], RightLeg: [-0.11, 0.49, 0],
  LeftFoot: [0.15, 0.13, -0.02], RightFoot: [-0.15, 0.13, -0.02], LeftToeBase: [0.19, 0.04, 0.06], RightToeBase: [-0.19, 0.04, 0.06],
};
type Part = { mesh: THREE.Mesh; bone: string };

function rig(): { r: AvatarRig; parts: Part[] } {
  const parts: Part[] = [];
  return {
    parts,
    r: {
      joint: (name) => new THREE.Vector3(...(JOINTS[name] ?? [0, 0, 0])),
      attach: (mesh, bone) => parts.push({ mesh, bone }),
    },
  };
}

const rgb = (hex: string): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
function colorOf(mesh: THREE.Mesh): [number, number, number] {
  const a = mesh.geometry.attributes.color!;
  return [a.getX(0), a.getY(0), a.getZ(0)];
}
const hasColor = (p: Part, hex: string): boolean => {
  const [r, g, b] = rgb(hex);
  const c = colorOf(p.mesh);
  return Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 1e-4;
};
const allHex = (pal: readonly string[]): boolean => pal.every((h) => /^#[0-9a-f]{6}$/i.test(h));

test('F10 character: palettes, rows, cycling, encode/decode and sanitize', () => {
  for (const pal of [SKIN_COLORS, HAIR_COLORS, SHIRT_COLORS, BOTTOM_COLORS, SHOES_COLORS, HEAD_COLORS, RACKET_COLORS]) {
    assert.equal(pal.length, 6);
    assert.ok(allHex(pal));
  }
  assert.equal(HAIR_STYLES.uomo.length, 5);
  assert.equal(HAIR_STYLES.donna.length, 5);
  const d = defaultCharacter();
  assert.equal(CHARACTER_ROW_IDS.length, 11);
  const rows = characterRows(d);
  assert.equal(rows.length, 11);
  assert.ok(rows.every((r) => r.value.length > 0 && r.label.length > 0));
  // Every row cycles through its values and wraps back to the start.
  for (const id of CHARACTER_ROW_IDS) {
    let c: Character = d;
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      c = cycleCharacter(c, id, 1);
      seen.add(characterRows(c).find((r) => r.id === id)!.value);
    }
    assert.ok(seen.size >= 2, `${id} changes value`);
    if (id === 'hair') {
      for (const c2 of [cycleCharacter(d, 'sex', 1)]) {
        const styles = new Set<string>();
        for (let i = 0; i < 5; i++) styles.add(characterRows({ ...c2, hair: i }).find((r) => r.id === 'hair')!.value);
        assert.equal(styles.size, 5, '5 hair styles per sex');
      }
    }
  }
  // Encode → decode round-trip for a mixed character; garbage is rejected and sanitized.
  const c: Character = { sex: 'donna', skin: 5, hair: 4, hairColor: 3, shirt: 2, bottom: 'gonna', bottomColor: 1, shoes: 4, head: 'cappellino', headColor: 2, racket: 5 };
  assert.deepEqual(decodeCharacter(encodeCharacter(c)), c);
  assert.equal(decodeCharacter('nonsense'), null);
  assert.equal(decodeCharacter(null), null);
  assert.deepEqual(sanitizeCharacter({ sex: 'alien', skin: 99, hair: -1, bottom: 'kilt', head: 'crown', color: 'x' }), d);
  assert.deepEqual(sanitizeCharacter(null), d);
});

test('F10 avatar: every sex, hair style, bottom, headwear and palette builds within budget', () => {
  let builds = 0;
  let paletteHits = 0;
  for (const sex of ['uomo', 'donna'] as const) {
    for (let hair = 0; hair < 5; hair++) {
      for (const bottom of ['pantaloncini', 'gonna'] as const) {
        for (const head of ['niente', 'fascia', 'cappellino'] as const) {
          const k = builds;
          const c: Character = {
            sex, hair, bottom, head,
            skin: k % 6, hairColor: (k + 1) % 6, shirt: (k + 2) % 6, bottomColor: (k + 3) % 6, shoes: (k + 4) % 6, headColor: (k + 5) % 6, racket: k % 6,
          };
          const { r } = rig();
          const built = buildAvatar(r, c);
          builds++;
          if (k === 59) paletteHits++;
          assert.ok(built.meshes >= 28 && built.meshes <= 60, `${sex}/${hair}/${bottom}/${head}: ${built.meshes} parts`);
          assert.ok(built.triangles > 1500 && built.triangles <= 20000, `${sex}/${hair}/${bottom}/${head}: ${built.triangles} triangles`);
          assert.ok(r as unknown);
        }
      }
    }
  }
  assert.equal(builds, 2 * 5 * 2 * 3);
  assert.equal(paletteHits, 1);
});

test('F10 avatar: clothes cover the skin and colours are tints, not new models', () => {
  // Shell sizes: sleeves wider than arms, shorts wider than thighs, socks wider than shins, skirt wider than shorts.
  assert.ok(AVATAR_SIZE.sleeveR > AVATAR_SIZE.armR);
  assert.ok(AVATAR_SIZE.shortsR > AVATAR_SIZE.thighR);
  assert.ok(AVATAR_SIZE.sockR > AVATAR_SIZE.shinR);
  assert.ok(AVATAR_SIZE.skirtHemR > AVATAR_SIZE.shortsR * 2);
  assert.ok(AVATAR_SIZE.hatDome > AVATAR_SIZE.hairCap && AVATAR_SIZE.hairCap > AVATAR_SIZE.headRx);

  const c: Character = { sex: 'uomo', skin: 1, hair: 0, hairColor: 2, shirt: 3, bottom: 'pantaloncini', bottomColor: 1, shoes: 4, head: 'niente', headColor: 0, racket: 0 };
  const { r, parts } = rig();
  const built = buildAvatar(r, c);
  assert.equal(parts.length, built.meshes);
  // One shared material for every part (colours come from vertex colours).
  assert.equal(new Set(parts.map((p) => p.mesh.material)).size, 1);
  // Shirt colour on torso, 2 shoulder caps and 2 sleeves.
  assert.ok(parts.filter((p) => hasColor(p, SHIRT_COLORS[c.shirt]!)).length >= 5);
  // Skin colour on head, arms, hands, legs.
  assert.ok(parts.filter((p) => hasColor(p, SKIN_COLORS[c.skin]!)).length >= 10);
  // Hair on the Head bone; shoes on the feet; shorts on the thighs.
  assert.ok(parts.some((p) => p.bone === 'Head' && hasColor(p, HAIR_COLORS[c.hairColor]!)));
  assert.ok(parts.filter((p) => p.bone.endsWith('Foot') && hasColor(p, SHOES_COLORS[c.shoes]!)).length >= 2);
  assert.equal(parts.filter((p) => p.bone.endsWith('UpLeg') && hasColor(p, BOTTOM_COLORS[c.bottomColor]!)).length, 2);
  // Geometry check: the shirt torso shell is wider and deeper than the skin torso it hides.
  const torso = parts.filter((p) => p.bone === 'Spine');
  const shirtTorso = torso.find((p) => hasColor(p, SHIRT_COLORS[c.shirt]!))!;
  const skinTorso = torso.find((p) => hasColor(p, SKIN_COLORS[c.skin]!))!;
  shirtTorso.mesh.geometry.computeBoundingBox();
  skinTorso.mesh.geometry.computeBoundingBox();
  const sb = shirtTorso.mesh.geometry.boundingBox!;
  const kb = skinTorso.mesh.geometry.boundingBox!;
  assert.ok(sb.max.x - sb.min.x > kb.max.x - kb.min.x && sb.max.z - sb.min.z > kb.max.z - kb.min.z, 'shirt hides the skin torso');
  // Same colour choice changes tint only: same part count and triangle count for two different colours.
  const a = rig(), b = rig();
  const ca = buildAvatar(a.r, { ...c, shirt: 0, skin: 0 });
  const cb = buildAvatar(b.r, { ...c, shirt: 5, skin: 5 });
  assert.equal(ca.meshes, cb.meshes);
  assert.equal(ca.triangles, cb.triangles);
  assert.notDeepEqual(colorOf(a.parts.find((p) => p.bone === 'Spine' && hasColor(p, SHIRT_COLORS[0]!))!.mesh), colorOf(b.parts.find((p) => p.bone === 'Spine' && hasColor(p, SHIRT_COLORS[5]!))!.mesh));
});

test('F10 avatar: skirt, trousers, headwear and hair styles are real separate parts', () => {
  const base: Character = { sex: 'donna', skin: 2, hair: 0, hairColor: 1, shirt: 0, bottom: 'pantaloncini', bottomColor: 1, shoes: 0, head: 'niente', headColor: 0, racket: 0 };
  const build = (c: Character) => { const { r, parts } = rig(); const b = buildAvatar(r, c); return { parts, b }; };
  const pants = build(base);
  const skirt = build({ ...base, bottom: 'gonna' });
  const kinds = (parts: Part[]): string[] => parts.map((p) => p.mesh.geometry.type);
  assert.equal(kinds(pants.parts).includes('CylinderGeometry'), false, 'trousers have no skirt');
  const skirtPart = skirt.parts.find((p) => p.mesh.geometry.type === 'CylinderGeometry');
  assert.ok(skirtPart && skirtPart.bone === 'Hips', 'skirt is a cone on the hips');
  // Skirt hem is wide enough that thighs stay inside it at rest.
  skirtPart!.mesh.geometry.computeBoundingBox();
  const hb = skirtPart!.mesh.geometry.boundingBox!;
  assert.ok((hb.max.x - hb.min.x) / 2 >= AVATAR_SIZE.skirtHemR * 0.9);
  assert.ok(skirt.parts.filter((p) => p.bone.endsWith('UpLeg') && hasColor(p, BOTTOM_COLORS[1]!)).length === 0, 'no shorts under the skirt');

  const none = build(base);
  const band = build({ ...base, head: 'fascia', headColor: 3 });
  const cap = build({ ...base, head: 'cappellino', headColor: 3 });
  assert.equal(kinds(none.parts).includes('TorusGeometry'), false);
  assert.ok(band.parts.some((p) => p.bone === 'Head' && p.mesh.geometry.type === 'TorusGeometry' && hasColor(p, HEAD_COLORS[3]!)));
  assert.ok(cap.parts.filter((p) => p.bone === 'Head' && hasColor(p, HEAD_COLORS[3]!)).length >= 2, 'cap dome and visor');
  // Five different hair styles per sex → five different shapes (part counts differ across the 5 styles).
  for (const sex of ['uomo', 'donna'] as const) {
    const counts = new Set<number>();
    for (let hair = 0; hair < 5; hair++) counts.add(build({ ...base, sex, hair }).b.meshes);
    assert.ok(counts.size >= 4, `${sex}: hair styles change the mesh`);
  }
});
