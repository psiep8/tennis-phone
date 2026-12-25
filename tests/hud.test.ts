import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAMES, NAME_MAX, TWO_PLAYER_NAMES, feedbackForMatchEvent, scoreboardNames, scoreTexts, tvUiHidden } from '../src/ui/hud.ts';
import { awardPoint, newMatchState, type MatchEvent } from '../src/sim/match.ts';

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

test('hud (Tappa 3): in play the TV hides bar, hints, phone panel and clock; the menu or the H key shows them again', () => {
  assert.equal(tvUiHidden(false, false), true, 'live match: clean TV');
  assert.equal(tvUiHidden(false, true), false, 'H pressed (or ?comandi=1): controls shown');
  assert.equal(tvUiHidden(true, false), false, 'menu open: controls shown');
  assert.equal(tvUiHidden(true, true), false);
});

test('hud: two-player mode names the players GIOCATORE 1 / GIOCATORE 2 unless ?nomi= is given', () => {
  assert.deepEqual(scoreboardNames('', true), TWO_PLAYER_NAMES);
  assert.deepEqual(scoreboardNames('?nomi=MARCO,GIULIA', true), ['MARCO', 'GIULIA']);
  assert.deepEqual(scoreboardNames('?nomi=MARCO', true), ['MARCO', 'GIOCATORE 2']);
  assert.deepEqual(scoreboardNames('?nomi=,GIULIA', true), ['GIOCATORE 1', 'GIULIA']);
});

test('hud: score and feedback are read from each player side in two-player mode', () => {
  const s = newMatchState(1, 'normal', 1, 'hard', true);
  s.score = { ...s.score, points: [3, 2], games: [2, 1], sets: [1, 0] };
  assert.equal(scoreTexts(s, 0).points, '40-30');
  assert.equal(scoreTexts(s, 1).points, '30-40');
  assert.equal(scoreTexts(s, 0).games, '2-1');
  assert.equal(scoreTexts(s, 1).games, '1-2');
  assert.equal(scoreTexts(s, 1).sets, '0-1');
  s.score = { ...s.score, tiebreak: true, points: [3, 2] };
  assert.equal(scoreTexts(s, 0).points, 'Tie-break 3-2');
  assert.equal(scoreTexts(s, 1).points, 'Tie-break 2-3');
  // Advantage for player 0: "tu" on player 0's phone, "avv." on player 1's phone.
  s.score = { ...s.score, tiebreak: false, points: [3, 3] };
  awardPoint(s, 0, 'winner');
  assert.equal(scoreTexts(s, 0).points, 'Vantaggio tu');
  assert.equal(scoreTexts(s, 1).points, 'Vantaggio avv.');
  // Event texts follow the same rule: a clean winner by player 1 is "Vincente!" only for player 1.
  const point = (winner: 0 | 1): MatchEvent => ({ type: 'point', winner, reason: 'winner' });
  assert.deepEqual(feedbackForMatchEvent(point(1), 0), { text: 'Punto avversario', tone: 'bad' });
  assert.deepEqual(feedbackForMatchEvent(point(1), 1), { text: 'Vincente!', tone: 'good' });
  assert.deepEqual(feedbackForMatchEvent(point(0), 0), { text: 'Vincente!', tone: 'good' });
  const hit1: MatchEvent = { type: 'hit', by: 1, quality: 0.9, label: 'perfect', speedKmh: 90, serve: false };
  assert.equal(feedbackForMatchEvent(hit1, 0), null);
  assert.deepEqual(feedbackForMatchEvent(hit1, 1), { text: 'Perfetto!', tone: 'perfect' });
});
