import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { dirFromAzEl, SKIES, skyFor, toneMappingFor, veiledSky, veilAt, type ToneName } from '../src/render/sky.ts';
import { boxUV, pbrFile, pbrMaterial, PBR_KINDS, PBR_MAPS, PBR_TILES, type PbrLibrary } from '../src/render/pbr.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;

test('MD 3.5 skies: one landscape HDRI per venue in public/sky, 1K-2K Radiance files within the weight budget', () => {
  let total = 0;
  for (const s of SURFACES) {
    const sky = SKIES[s];
    assert.ok(sky.file.endsWith('.hdr'), `${s}: Radiance HDRI`);
    const path = `public/sky/${sky.file}`;
    assert.ok(existsSync(path), `${path} exists`);
    const b = statSync(path).size;
    assert.ok(b > 800 * 1024 && b <= 6.5 * 1024 * 1024, `${path}: ${Math.round(b / 1024)} KB (1K-2K HDRI)`);
    total += b;
    assert.ok(sky.background >= 0.25 && sky.background <= 1.4, `${s}: background intensity (HDR sky photos need a low display gain)`);
    assert.ok(sky.environment >= 0.1 && sky.environment <= 1.2, `${s}: environment intensity`);
    assert.ok(sky.exposure >= 0.6 && sky.exposure <= 1.6, `${s}: exposure`);
    assert.ok(sky.fogNear >= 30 && sky.fogFar <= 280 && sky.fogNear < sky.fogFar, `${s}: fog range`);
    assert.ok(Number.isInteger(sky.fog) && sky.fog >= 0 && sky.fog <= 0xffffff, `${s}: fog colour`);
    assert.ok(Number.isFinite(sky.rotation), `${s}: rotation`);
  }
  assert.equal(skyFor('clay'), SKIES.clay);
  assert.equal(new Set(SURFACES.map((s) => SKIES[s].file)).size, 4, 'four different skies');
  // Three landscape HDRIs (2K afternoon/day, 1K dusk) + the 1K night sky: budget raised from 12 to 16 MB in Tappa 1.
  assert.ok(total <= 16 * 1024 * 1024, `skies weigh ${(total / 1048576).toFixed(2)} MB (budget 16 MB)`);
  assert.equal(SKIES.grass.file, 'day.hdr');
  assert.equal(SKIES.clay.file, 'afternoon.hdr'); // Tappa 4: warm late afternoon replaces the Belfast sunset
  assert.equal(SKIES.hard.file, 'dusk.hdr');
  assert.equal(SKIES.indoor.file, 'night.hdr');
});

test('Tappa 1 light: tone mapping curve per venue and key light on the photo sun (grass, clay) or venue lamps', () => {
  const tones: Record<ToneName, THREE.ToneMapping> = {
    neutral: THREE.NeutralToneMapping,
    aces: THREE.ACESFilmicToneMapping,
    agx: THREE.AgXToneMapping,
  };
  for (const s of SURFACES) {
    const sky = SKIES[s];
    assert.ok(sky.toneMapping in tones, `${s}: known tone mapping name`);
    assert.equal(toneMappingFor(sky.toneMapping), tones[sky.toneMapping]);
    assert.ok(sky.key.azimuth >= 0 && sky.key.azimuth < 360, `${s}: key azimuth in degrees`);
    assert.ok(sky.key.elevation > 0 && sky.key.elevation < 90, `${s}: key elevation in degrees`);
    assert.ok(sky.key.distance >= 20 && sky.key.distance <= 80, `${s}: key light distance`);
    assert.ok(sky.key.intensity >= 1 && sky.key.intensity <= 5, `${s}: key intensity`);
    const d = dirFromAzEl(sky.key.azimuth, sky.key.elevation);
    assert.ok(Math.abs(Math.hypot(d[0], d[1], d[2]) - 1) < 1e-9, `${s}: key direction is a unit vector`);
  }
  // Outdoor sun venues: the key azimuth is the photo sun turned by the sky rotation (rotation about +y moves the
  // image sun azimuth by minus the rotation, in degrees); grass keeps the sun elevation, clay lifts it above the stands.
  for (const s of ['grass', 'clay'] as const) {
    const sky = SKIES[s];
    assert.ok(sky.sun, `${s}: photo sun measured`);
    assert.equal(sky.key.source, 'sun', `${s}: key is the photo sun`);
    const worldAz = sky.sun!.azimuth - (sky.rotation * 180) / Math.PI;
    const diff = ((((worldAz - sky.key.azimuth) % 360) + 540) % 360) - 180;
    assert.ok(Math.abs(diff) < 0.2, `${s}: key azimuth ${sky.key.azimuth} on the photo sun ${worldAz.toFixed(1)}`);
    assert.ok(sky.key.elevation >= sky.sun!.elevation - 0.1, `${s}: key not below the photo sun`);
  }
  assert.ok(Math.abs(SKIES.grass.key.elevation - SKIES.grass.sun!.elevation) < 0.2, 'grass: key elevation = photo sun elevation');
  assert.ok(SKIES.clay.key.elevation > SKIES.clay.sun!.elevation + 5, 'clay: low photo sun lifted so the wall and the pines do not shade the whole court');
  assert.ok(SKIES.clay.sun!.elevation >= 15 && SKIES.clay.sun!.elevation <= 25, 'clay: late afternoon photo sun (measured 19.25 deg)');
  assert.ok(SKIES.clay.key.elevation >= 30 && SKIES.clay.key.elevation <= 45, 'clay: key sun 30-45 deg above the horizon (DOCUMENTO-REALTA § 1)');
  assert.ok(SKIES.clay.shadow && SKIES.clay.shadow.halfH > 28 && SKIES.clay.shadow.halfW > 18, 'clay: shadow camera wide enough for the pines outside the wall');
  for (const s of ['hard', 'grass', 'indoor'] as const) assert.equal(SKIES[s].shadow, undefined, `${s}: default shadow frustum`);
  // Evening arena and closed hall: no sun in the photo, key from the floodlights / the overhead hall light.
  assert.equal(SKIES.hard.sun, null);
  assert.equal(SKIES.hard.key.source, 'floodlights');
  assert.equal(SKIES.indoor.sun, null);
  assert.equal(SKIES.indoor.key.source, 'hall');
});

test('26/12 sky e luce: cumuli sull\'erba, tramonto arancio-rosso sul hard senza scaldare il campo, pomeriggio caldo sulla terra', () => {
  assert.equal(SKIES.grass.source, 'kloofendal_48d_partly_cloudy', 'grass: partly cloudy photo with white cumulus');
  assert.equal(SKIES.hard.source, 'the_sky_is_on_fire', 'hard: sunset photo');
  assert.equal(SKIES.clay.source, 'qwantani_late_afternoon', 'clay: warm late afternoon photo');
  // Hard: the orange-red sunset is a veil over the visible sky only; the light stays on the floodlights with low
  // sky ambient, so the painted blue court keeps its rendered colour (measured R/B 0.545 after vs 0.543 before).
  assert.equal(SKIES.hard.key.source, 'floodlights');
  assert.ok(SKIES.hard.environment <= 0.25, 'hard: low warm sky ambient so the blue court does not shift warm');
  assert.ok(SKIES.hard.veil, 'hard: orange-red sunset veil');
  // Grass: high midday photo sun measured at 35.9 deg / 47.9 deg; the key light stays on it.
  assert.ok(SKIES.grass.sun!.elevation > 45 && SKIES.grass.sun!.elevation < 50, 'grass: high midday sun (measured 47.9 deg)');
  const gAz = SKIES.grass.sun!.azimuth - (SKIES.grass.rotation * 180) / Math.PI;
  assert.ok(Math.abs(gAz - SKIES.grass.key.azimuth) < 0.2, 'grass: key azimuth on the new photo sun');
  // Hard: the photo glow (azimuth 61.2 deg) turned +46.2 deg sits at world azimuth 15 deg, behind the far skyline.
  assert.ok(SKIES.hard.veil && Math.abs(SKIES.hard.veil.azimuth - 15) < 0.5, 'hard: glow behind the far end');
  assert.ok(Math.abs(61.2 - (SKIES.hard.rotation * 180) / Math.PI - 15) < 0.2, 'hard: photo glow aligned to the veil');
  // Warm afternoon on the clay: golden haze, subtler than the hard sunset.
  assert.ok(SKIES.clay.veil, 'clay: warm afternoon veil');
  const aH = veilAt(SKIES.hard.veil!, SKIES.hard.veil!.azimuth, 2)[3];
  const aC = veilAt(SKIES.clay.veil!, SKIES.clay.veil!.azimuth, 2)[3];
  assert.ok(aH > 0.6 && aC > 0.1 && aC < 0.5, 'veil strengths: strong sunset on hard, soft golden haze on clay');
});

test('sky veil: glow sits around its azimuth, fades overhead and below the horizon, wraps around the circle', () => {
  const v = SKIES.hard.veil!;
  const glow = veilAt(v, v.azimuth, 2);
  const opposite = veilAt(v, (v.azimuth + 180) % 360, 2);
  const high = veilAt(v, v.azimuth, 75);
  const below = veilAt(v, v.azimuth, -3);
  assert.ok(glow[3] > opposite[3] + 0.3, 'glow strongest at its own azimuth');
  assert.ok(glow[3] > high[3], 'stronger at the horizon than overhead');
  assert.equal(below[3], 0, 'no tint below the horizon');
  assert.ok(glow[0] > glow[1] && glow[1] > glow[2], 'sunset glow is orange-red (r > g > b)');
  const near = veilAt({ ...v, azimuth: 0 }, 359, 2)[3];
  const far = veilAt({ ...v, azimuth: 0 }, 181, 2)[3];
  assert.ok(near > far, 'azimuth wraps around the circle');
});

test('baked sky veil: tints the background copy only near the glow, leaves the ground and the source light untouched', () => {
  const w = 4;
  const h = 2;
  const src = new Float32Array(w * h * 4).fill(1);
  const hdr = new THREE.DataTexture(src, w, h, THREE.RGBAFormat, THREE.FloatType);
  hdr.flipY = true;
  const bg = veiledSky(hdr, SKIES.hard);
  assert.ok(bg, 'hard: veiled background created');
  const out = (bg!.image.data as Float32Array);
  // Row 0 is elevation +45 deg; columns sit at world azimuth -181.2, -91.2, -1.2 (near the 15 deg glow) and 88.8.
  const nearGlow = 2 * 4;
  const opposite = 0 * 4;
  assert.ok(out[nearGlow + 2]! < out[opposite + 2]! - 0.05, 'near the glow the blue drops (warmer sunset sky)');
  assert.ok(out[nearGlow]! > out[nearGlow + 1]! && out[nearGlow + 1]! > out[nearGlow + 2]!, 'glow colour is r > g > b');
  for (let k = 0; k < 4; k++) assert.equal(out[w * 4 + k], 1, 'below the horizon the sky photo is unchanged');
  assert.equal(src[2], 1, 'the environment light texture is not modified');
  assert.equal(veiledSky(hdr, SKIES.grass), null, 'grass has no veil');
});

test('MD 3.5 materials: concrete, brick and metal maps exist as 1K WebP and stay light', () => {
  let total = 0;
  for (const kind of PBR_KINDS) {
    const tile = PBR_TILES[kind];
    assert.ok(tile >= 0.9 && tile <= 3, `${kind}: tile size in metres`);
    for (const map of PBR_MAPS) {
      const path = `public/textures/${pbrFile(kind, map)}`;
      assert.ok(existsSync(path), `${path} exists`);
      const file = readFileSync(path);
      total += file.length;
      assert.ok(file.length > 5000 && file.length <= 400 * 1024, `${path}: ${Math.round(file.length / 1024)} KB`);
      const head = file.subarray(0, 12).toString('latin1');
      assert.ok(head.startsWith('RIFF') && head.includes('WEBP'), `${path}: WebP file`);
    }
  }
  assert.ok(total <= 1.6 * 1024 * 1024, `textures weigh ${(total / 1024).toFixed(0)} KB (budget 1.6 MB)`);
});

test('box projection UVs: continuous on a quad, metres over tile, flat surfaces use x/z and walls use y', () => {
  // A horizontal tread: 3 x 1.2 m at y = 2 m, two triangles.
  const tread = [0, 2, 0, 3, 2, 0, 3, 2, 1.2, 0, 2, 0, 3, 2, 1.2, 0, 2, 1.2];
  const uv = boxUV(tread, 1.5);
  assert.equal(uv.length, 12);
  const near = (got: ArrayLike<number>, want: number[], label: string): void => {
    assert.equal(got.length, want.length, label);
    for (let i = 0; i < want.length; i++) assert.ok(Math.abs(got[i]! - want[i]!) < 1e-6, `${label}: value ${i} = ${got[i]} (want ${want[i]})`);
  };
  near(uv.slice(0, 6), [0, 0, 2, 0, 2, 0.8], 'first triangle in tiles');
  near(uv.slice(6, 12), [0, 0, 2, 0.8, 0, 0.8], 'second triangle shares the corner UVs');
  // A wall along z at x = 4 m: u follows z, v follows height.
  const wall = [4, 0, 1, 4, 3, 1, 4, 0, 3];
  const w = boxUV(wall, 2);
  near(w, [0.5, 0, 0.5, 1.5, 1.5, 0], 'wall projection');
  for (const v of w) assert.ok(Number.isFinite(v));
});

test('pbrMaterial: flat venue colour without textures, tinted photo maps with normal and roughness when present', () => {
  const flat = pbrMaterial({}, 'concrete', { color: 0xb6c0ca, roughness: 0.9, side: THREE.DoubleSide });
  assert.equal(flat.map, null);
  assert.equal(flat.color.getHex(), 0xb6c0ca);
  assert.equal(flat.roughness, 0.9);
  assert.equal(flat.side, THREE.DoubleSide);
  const fake = (): THREE.DataTexture => new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  const lib: PbrLibrary = { brick: { map: fake(), normalMap: fake(), roughnessMap: fake() } };
  const mat = pbrMaterial(lib, 'brick', { color: 0x808080, roughness: 0.88, gain: 1.5, normal: 0.8 });
  assert.ok(mat.map && mat.normalMap && mat.roughnessMap, 'all three maps attached');
  assert.ok(mat.color.r > 0.3 && mat.color.r < 0.345, 'tint multiplied by gain (0.216 * 1.5)');
  assert.equal(mat.normalScale.x, 0.8);
  assert.equal(pbrMaterial(lib, 'concrete', { color: 0xffffff, roughness: 1 }).map, null, 'missing kind falls back to flat');
});
