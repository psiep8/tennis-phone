import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_SPRITE } from '../src/audio/sprite.ts';
import { VENUE_MIX, cheerLevel, crowdLevel, musicLevel } from '../src/audio/mix.ts';

const SURFACES = ['hard', 'clay', 'grass', 'indoor'] as const;
const PHASES = ['serve', 'serveFlight', 'rally', 'dead', 'over'] as const;

test('mix: every venue has its own ambience loop in the sprite, and only the Palazzetto has music', () => {
  const loops = SURFACES.map((s) => VENUE_MIX[s].amb);
  assert.equal(new Set(loops).size, 4, 'four different loops');
  for (const s of SURFACES) assert.ok(loops.includes(VENUE_MIX[s].amb) && AUDIO_SPRITE[VENUE_MIX[s].amb], `${s} loop in sprite`);
  assert.deepEqual(SURFACES.filter((s) => VENUE_MIX[s].music), ['indoor'], 'music only indoor');
  // Hall reverb: full in the Palazzetto, barely there outdoors, strongest by far.
  assert.ok(VENUE_MIX.indoor.reverb > 0.3 && VENUE_MIX.indoor.reverb > VENUE_MIX.hard.reverb * 3, 'indoor reverb');
  assert.ok(VENUE_MIX.grass.reverb <= VENUE_MIX.hard.reverb && VENUE_MIX.clay.reverb <= VENUE_MIX.hard.reverb, 'open air almost dry');
  // Wide bowl is the loudest crowd and the biggest cheer; the garden is the most polite.
  assert.ok(VENUE_MIX.hard.crowd > VENUE_MIX.clay.crowd && VENUE_MIX.hard.crowd > VENUE_MIX.grass.crowd && VENUE_MIX.hard.crowd > VENUE_MIX.indoor.crowd, 'hard loudest crowd');
  assert.ok(VENUE_MIX.hard.cheer > VENUE_MIX.grass.cheer * 1.3, 'hard cheers bigger than grass');
});

test('mix: crowd murmur follows the phases of play, louder with a long rally, per venue', () => {
  for (const s of SURFACES) {
    const serve = crowdLevel(s, 'serve', 0);
    const rally0 = crowdLevel(s, 'rally', 0);
    const rallyLong = crowdLevel(s, 'rally', 12);
    const dead = crowdLevel(s, 'dead', 0);
    assert.ok(serve < rally0 && rally0 < dead, `${s}: serve < rally < dead`);
    assert.ok(rallyLong > rally0 && rallyLong <= rally0 + 0.08 * VENUE_MIX[s].crowd, `${s}: long rally fuller, capped`);
    assert.ok(crowdLevel(s, 'over', 0) === dead, `${s}: end of match as lively as a dead ball`);
  }
  assert.ok(crowdLevel('hard', 'rally', 4) > crowdLevel('grass', 'rally', 4), 'hard crowd louder than grass');
  assert.ok(crowdLevel('grass', 'dead', 0) < crowdLevel('clay', 'dead', 0), 'grass crowd softer than clay');
});

test('mix: between-point music plays only in the Palazzetto while the ball is dead or the match is over', () => {
  for (const s of SURFACES) {
    for (const ph of PHASES) {
      const v = musicLevel(s, ph);
      if (s === 'indoor' && (ph === 'dead' || ph === 'over')) assert.ok(v > 0.15 && v <= 0.45, `indoor ${ph}: ${v}`);
      else assert.equal(v, 0, `${s} ${ph}`);
    }
  }
});

test('mix: cheer volume per level stays in range and the garden claps softer than the big bowl', () => {
  for (const s of SURFACES) {
    let prev = 0;
    for (const level of [0, 1, 2] as const) {
      const v = cheerLevel(s, level);
      assert.ok(v > 0 && v <= 1, `${s} cheer ${level}: ${v}`);
      assert.ok(v >= prev, `${s}: bigger cheer is not quieter`);
      prev = v;
    }
    assert.ok(cheerLevel(s, 2) >= cheerLevel(s, 0), 'level 2 at least level 0');
  }
  for (const level of [0, 1, 2] as const) {
    assert.ok(cheerLevel('grass', level) < cheerLevel('clay', level), 'grass softer than clay');
    assert.ok(cheerLevel('clay', level) < cheerLevel('hard', level), 'hard louder than clay');
  }
});
