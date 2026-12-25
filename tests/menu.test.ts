import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  choicesFromQuery,
  MENU_KEY_BY_CODE,
  menuKey,
  menuRows,
  menuSelect,
  menuUrl,
  newOverMenu,
  newPauseMenu,
  newSetupMenu,
  qualityFromParam,
  surfaceFromParam,
  type MenuChoices,
  type MenuState,
} from '../src/ui/menu.ts';
import { parseMessage, type MenuKey } from '../src/net/protocol.ts';

const base: MenuChoices = { players: 1, difficulty: 'normal', surface: 'hard', quality: 'auto', ball: 'big' };

const press = (m: MenuState, ...keys: MenuKey[]) => {
  let state = m;
  let command: ReturnType<typeof menuKey>['command'] = null;
  for (const key of keys) {
    const res = menuKey(state, key);
    state = res.menu;
    command = res.command;
  }
  return { state, command };
};

test('menu: choices from the address, with defaults and aliases', () => {
  assert.deepEqual(choicesFromQuery(''), { players: 1, difficulty: 'normal', surface: 'hard', quality: 'auto', ball: 'big' });
  assert.deepEqual(choicesFromQuery('?giocatori=2&difficolta=hard&superficie=terra&qualita=alta&pallareale=1'), {
    players: 2, difficulty: 'hard', surface: 'clay', quality: 'alta', ball: 'real',
  });
  assert.equal(choicesFromQuery('?pallareale=0').ball, 'big');
  assert.equal(choicesFromQuery('?pallareale=1').ball, 'real', 'G4: real 6.7 cm ball');
  assert.equal(choicesFromQuery('?superficie=clay').surface, 'clay');
  assert.equal(choicesFromQuery('?superficie=grass').surface, 'grass');
  assert.equal(choicesFromQuery('?superficie=indoor').surface, 'indoor');
  assert.equal(choicesFromQuery('?superficie=outdoor').surface, 'hard');
  // Unknown values fall back to the defaults; ultra is a valid quality tier.
  assert.deepEqual(choicesFromQuery('?giocatori=3&difficolta=impossible&superficie=luna&qualita=impossibile'), base);
  assert.equal(choicesFromQuery('?qualita=ultra').quality, 'ultra');
  assert.equal(surfaceFromParam('ERBA'), 'grass');
  assert.equal(qualityFromParam('Media'), 'media');
  assert.equal(qualityFromParam('Ultra'), 'ultra');
  assert.equal(qualityFromParam(''), 'auto');
});

test('menu: menuUrl writes the choices with avvio=1 and keeps unrelated parameters', () => {
  const url = menuUrl({ players: 2, difficulty: 'hard', surface: 'clay', quality: 'bassa', ball: 'big' }, '?nomi=MARCO,GIULIA&stadio=0&avvio=1');
  const q = new URLSearchParams(url.slice(1));
  assert.equal(q.get('avvio'), '1');
  assert.equal(q.get('giocatori'), '2');
  assert.equal(q.get('difficolta'), 'hard');
  assert.equal(q.get('superficie'), 'clay');
  assert.equal(q.get('qualita'), 'bassa');
  assert.equal(q.get('nomi'), 'MARCO,GIULIA');
  assert.equal(q.get('stadio'), '0');
  assert.equal(q.has('pallareale'), false, 'default big ball leaves the parameter out');
  // Real ball writes ?pallareale=1 and survives the round-trip; default values are left out, old ones removed.
  const real = new URLSearchParams(menuUrl({ ...base, ball: 'real' }, '?palla=3dassets').slice(1));
  assert.equal(real.get('pallareale'), '1');
  assert.equal(real.get('palla'), '3dassets', 'ball model parameter kept');
  const d = new URLSearchParams(menuUrl(base, '?giocatori=2&difficolta=hard&superficie=indoor&qualita=alta&pallareale=1').slice(1));
  assert.equal(d.get('avvio'), '1');
  for (const k of ['giocatori', 'difficolta', 'superficie', 'qualita', 'pallareale']) assert.equal(d.has(k), false);
  // Round-trip.
  const c: MenuChoices = { players: 2, difficulty: 'easy', surface: 'grass', quality: 'media', ball: 'real' };
  assert.deepEqual(choicesFromQuery(menuUrl(c, '')), c);
});

test('menu: setup rows list players, difficulty, surface, quality, ball, character and start', () => {
  const rows = menuRows(newSetupMenu(base));
  assert.deepEqual(rows.map((r) => r.id), ['players', 'difficulty', 'surface', 'quality', 'ball', 'character', 'start']);
  assert.deepEqual(rows.map((r) => (r.kind === 'option' ? r.value : r.label)), ['1 giocatore', 'Normale', 'Cemento', 'Auto', 'Grande · 12 cm', 'Personaggio', 'Inizia a giocare']);
  assert.deepEqual(menuRows(newSetupMenu({ ...base, ball: 'real' }))[4], { kind: 'option', id: 'ball', label: 'Palla', value: 'Reale · 6,7 cm', disabled: false });
  assert.deepEqual(menuRows(newSetupMenu({ ...base, quality: 'ultra' }))[3], { kind: 'option', id: 'quality', label: 'Qualità', value: 'Ultra', disabled: false });
});

test('menu: left/right cycles every option and wraps around', () => {
  const m = newSetupMenu(base);
  assert.equal(press(m, 'right').state.choices.players, 2);
  assert.equal(press(m, 'right', 'right').state.choices.players, 1);
  assert.equal(press(m, 'down', 'right').state.choices.difficulty, 'hard');
  assert.equal(press(m, 'down', 'left').state.choices.difficulty, 'easy');
  assert.equal(press(m, 'down', 'down', 'right').state.choices.surface, 'clay');
  assert.equal(press(m, 'down', 'down', 'left').state.choices.surface, 'indoor');
  assert.equal(press(m, 'down', 'down', 'down', 'left').state.choices.quality, 'ultra'); // auto wraps back to ultra
  assert.equal(press(m, 'down', 'down', 'down', 'right').state.choices.quality, 'bassa');
  assert.equal(press(m, 'down', 'down', 'down', 'right', 'right').state.choices.quality, 'media');
  assert.equal(press(m, 'down', 'down', 'down', 'down', 'right').state.choices.ball, 'real');
  assert.equal(press(m, 'down', 'down', 'down', 'down', 'right', 'right').state.choices.ball, 'big');
});

test('menu: up/down move with wrap; OK on an option confirms and goes to the next row', () => {
  const m = newSetupMenu(base);
  assert.equal(press(m, 'up').state.row, 6);
  assert.equal(press(m, 'down', 'down').state.row, 2);
  assert.equal(press(m, 'ok').state.row, 1);
  assert.equal(menuSelect(m, 99).row, 6);
  assert.equal(menuSelect(m, -3).row, 0);
});

test('menu: OK or right on «Inizia a giocare» starts the match with the chosen values', () => {
  const m = newSetupMenu(base);
  // difficulty=hard, surface=clay, quality=bassa, then down past ball and character to the start row.
  const r = press(m, 'down', 'right', 'down', 'right', 'down', 'right', 'down', 'down', 'down');
  assert.equal(r.state.row, 6);
  assert.equal(r.command, null);
  assert.deepEqual(r.state.choices, { players: 1, difficulty: 'hard', surface: 'clay', quality: 'bassa', ball: 'big' });
  assert.equal(press(r.state, 'ok').command, 'start');
  assert.equal(press(r.state, 'right').command, 'start');
  // 2 players: difficulty stays as it was.
  assert.deepEqual(press(m, 'right').state.choices, { ...base, players: 2 });
});

test('menu: the «Personaggio» row opens the character creator (F10)', () => {
  const m = newSetupMenu(base);
  const r = press(m, 'down', 'down', 'down', 'down', 'down');
  assert.equal(r.state.row, 5);
  assert.equal(press(r.state, 'ok').command, 'character');
  assert.equal(press(r.state, 'right').command, 'character');
});

test('menu: with 2 players the difficulty row is disabled («Non serve») and does not change', () => {
  let s = press(newSetupMenu(base), 'right').state; // 2 players
  s = press(s, 'down').state;
  const row = menuRows(s)[1];
  assert.equal(row?.kind === 'option' && row.value, 'Non serve');
  assert.equal(row?.kind === 'option' && row.disabled, true);
  const after = press(s, 'left', 'right', 'ok').state;
  assert.equal(after.choices.difficulty, 'normal');
  assert.equal(after.row, 1); // OK on a disabled row stays there
});

test('menu: end-of-match screen offers Rigioca and Cambia impostazioni', () => {
  const over = newOverMenu(base, 'Ha vinto MARCO');
  assert.equal(over.screen, 'over');
  assert.deepEqual(menuRows(over), [
    { kind: 'action', id: 'rematch', label: 'Rigioca' },
    { kind: 'action', id: 'to-setup', label: 'Cambia impostazioni' },
  ]);
  const rematch = press(over, 'ok');
  assert.equal(rematch.command, 'rematch');
  assert.deepEqual(rematch.state.choices, base);
  // Down, up, left or right move between the two actions; OK on the second goes back to the setup menu.
  assert.equal(press(over, 'down', 'ok').command, 'to-setup');
  assert.equal(press(over, 'right', 'ok').command, 'to-setup');
  assert.equal(press(over, 'left', 'ok').command, 'to-setup');
  assert.equal(press(over, 'up', 'ok').command, 'to-setup');
  assert.equal(press(over, 'down', 'down', 'ok').command, 'rematch');
});

test('menu: pause screen when the slot-0 phone is missing offers the keyboard', () => {
  const names: [string, string] = ['MARCO', 'GIULIA'];
  const one = newPauseMenu(base, [0], names);
  assert.equal(one.screen, 'pause');
  assert.equal(one.title, 'Partita in pausa');
  assert.ok(one.subtitle.includes('QR') && one.subtitle.includes('tastiera'));
  assert.deepEqual(menuRows(one), [{ kind: 'action', id: 'keyboard', label: 'Continua con la tastiera' }]);
  assert.equal(menuKey(one, 'ok').command, 'keyboard');
  // Arrows do nothing on the pause screen.
  assert.equal(menuKey(one, 'up').command, null);
  assert.equal(menuKey(one, 'down').menu.row, 0);
  assert.equal(menuKey(one, 'left').command, null);
  assert.equal(menuKey(one, 'right').command, null);
  // Two players, slot 0 missing: names in the text, keyboard continues for player 1.
  const two = newPauseMenu({ ...base, players: 2 }, [0], names);
  assert.ok(two.subtitle.includes('Posto 1') && two.subtitle.includes('MARCO'));
  assert.equal(menuKey(two, 'ok').command, 'keyboard');
});

test('menu: pause screen without slot 0 only waits for the phone', () => {
  const names: [string, string] = ['MARCO', 'GIULIA'];
  const two: MenuChoices = { ...base, players: 2 };
  const only1 = newPauseMenu(two, [1], names);
  assert.ok(only1.subtitle.includes('Posto 2') && only1.subtitle.includes('GIULIA'));
  const both = newPauseMenu(two, [0, 1], names);
  assert.ok(both.subtitle.includes('due telefoni'));
  for (const m of [only1, both]) {
    assert.deepEqual(menuRows(m), []);
    assert.equal(menuKey(m, 'ok').command, null);
    assert.equal(menuKey(m, 'right').command, null);
    assert.equal(menuSelect(m, 5).row, 0);
  }
});

test('menu: keyboard codes map to menu keys; the key message is validated on the wire', () => {
  assert.equal(MENU_KEY_BY_CODE.ArrowUp, 'up');
  assert.equal(MENU_KEY_BY_CODE.ArrowDown, 'down');
  assert.equal(MENU_KEY_BY_CODE.ArrowLeft, 'left');
  assert.equal(MENU_KEY_BY_CODE.ArrowRight, 'right');
  assert.equal(MENU_KEY_BY_CODE.Enter, 'ok');
  assert.equal(MENU_KEY_BY_CODE.NumpadEnter, 'ok');
  assert.equal(MENU_KEY_BY_CODE.Space, undefined);

  assert.deepEqual(parseMessage(JSON.stringify({ v: 1, type: 'key', seq: 7, key: 'ok' })), { v: 1, type: 'key', seq: 7, key: 'ok' });
  for (const key of ['up', 'down', 'left', 'right'] as const) {
    assert.deepEqual(parseMessage(JSON.stringify({ v: 1, type: 'key', seq: 1, key })), { v: 1, type: 'key', seq: 1, key });
  }
  assert.equal(parseMessage(JSON.stringify({ v: 1, type: 'key', seq: 2, key: 'fire' })), null);
  assert.equal(parseMessage(JSON.stringify({ v: 1, type: 'key', seq: 3 })), null);
  assert.equal(parseMessage(JSON.stringify({ v: 1, type: 'key', seq: 4, key: 12 })), null);
});
