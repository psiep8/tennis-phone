import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES, NAME_MAX, scoreboardNames } from '../src/ui/hud.ts';

test('hud: ?nomi=NAME1,NAME2 sets the two scoreboard names, with defaults for missing ones', () => {
  assert.deepEqual(scoreboardNames(''), DEFAULT_NAMES);
  assert.deepEqual(scoreboardNames('?rovescio=1'), DEFAULT_NAMES);
  assert.deepEqual(scoreboardNames('?nomi=MURRAY,WANDER'), ['MURRAY', 'WANDER']);
  assert.deepEqual(scoreboardNames('?rovescio=1&nomi= murray , wander '), ['MURRAY', 'WANDER']);
  assert.deepEqual(scoreboardNames('?nomi=FEDERER%2CNADAL'), ['FEDERER', 'NADAL']);
  assert.deepEqual(scoreboardNames('?nomi=MURRAY'), ['MURRAY', 'AVVERSARIO']);
  assert.deepEqual(scoreboardNames('?nomi=,WANDER'), ['TU', 'WANDER']);
  assert.deepEqual(scoreboardNames('?nomi=MURRAY,WANDER,EXTRA'), ['MURRAY', 'WANDER']);
  const long = scoreboardNames(`?nomi=${'a'.repeat(40)},b`);
  assert.deepEqual(long, ['A'.repeat(NAME_MAX), 'B']);
  assert.equal(long[0].length, NAME_MAX);
});
