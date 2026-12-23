// Pure model of the TV menu: choices (players, difficulty, surface, quality), rows, key navigation and the
// address used to reload the game on another court. No DOM: the screen part lives in menuView.ts.
import type { SurfaceName } from '../sim/ball.ts';
import { isDifficulty, type Difficulty } from '../sim/ai.ts';
import { AI } from '../config.ts';
import { QUALITY_TIERS, isQuality, type QualityTier } from '../render/quality.ts';
import type { MenuKey } from '../net/protocol.ts';

export type MenuQuality = 'auto' | QualityTier;
export type MenuChoices = { players: 1 | 2; difficulty: Difficulty; surface: SurfaceName; quality: MenuQuality };
export type MenuScreen = 'setup' | 'over';
export type MenuCommand = 'start' | 'rematch' | 'to-setup' | null;

export type MenuRow =
  | { kind: 'option'; id: 'players' | 'difficulty' | 'surface' | 'quality'; label: string; value: string; disabled: boolean }
  | { kind: 'action'; id: 'start' | 'rematch' | 'to-setup'; label: string };

export type MenuState = {
  screen: MenuScreen;
  choices: MenuChoices;
  row: number; // selected row (index into menuRows)
  title: string;
  subtitle: string;
};

export const MENU_KEY_BY_CODE: Record<string, MenuKey> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  NumpadEnter: 'ok',
};

const SURFACES: { id: SurfaceName; label: string }[] = [
  { id: 'hard', label: 'Cemento' },
  { id: 'clay', label: 'Terra' },
  { id: 'grass', label: 'Erba' },
  { id: 'indoor', label: 'Indoor' },
];
const DIFF_ORDER: Difficulty[] = ['easy', 'normal', 'hard'];
const DIFF_LABEL: Record<Difficulty, string> = { easy: 'Facile', normal: 'Normale', hard: 'Difficile' };
const QUALITY_ORDER: MenuQuality[] = ['auto', ...QUALITY_TIERS];
const QUALITY_LABEL: Record<MenuQuality, string> = { auto: 'Auto', bassa: 'Bassa', media: 'Media', alta: 'Alta' };

/** Court from ?superficie= (aliases: terra/clay, erba/grass, indoor, outdoor/hard; anything else = hard). */
export function surfaceFromParam(raw: string): SurfaceName {
  const s = raw.toLowerCase();
  if (s === 'terra' || s === 'clay') return 'clay';
  if (s === 'erba' || s === 'grass') return 'grass';
  if (s === 'indoor') return 'indoor';
  return 'hard';
}

/** Quality from ?qualita= (bassa|media|alta; anything else = auto, picked from the frame time). */
export function qualityFromParam(raw: string): MenuQuality {
  const q = raw.toLowerCase();
  return isQuality(q) ? q : 'auto';
}

/** Initial choices from the address: ?giocatori=2&difficolta=easy|normal|hard&superficie=...&qualita=... */
export function choicesFromQuery(search: string): MenuChoices {
  const q = new URLSearchParams(search);
  const d = q.get('difficolta') ?? '';
  return {
    players: q.get('giocatori') === '2' ? 2 : 1,
    difficulty: isDifficulty(d) ? d : AI.defaultDifficulty,
    surface: surfaceFromParam(q.get('superficie') ?? ''),
    quality: qualityFromParam(q.get('qualita') ?? ''),
  };
}

/**
 * Address to reload the game with these choices (`?avvio=1` skips the menu at load).
 * Unrelated parameters (?nomi=, ?stadio=0, ?vista=, ...) are kept; default values are left out.
 */
export function menuUrl(c: MenuChoices, search: string): string {
  const q = new URLSearchParams(search);
  q.set('avvio', '1');
  if (c.players === 2) q.set('giocatori', '2');
  else q.delete('giocatori');
  if (c.difficulty !== AI.defaultDifficulty) q.set('difficolta', c.difficulty);
  else q.delete('difficolta');
  if (c.surface !== 'hard') q.set('superficie', c.surface);
  else q.delete('superficie');
  if (c.quality !== 'auto') q.set('qualita', c.quality);
  else q.delete('qualita');
  return `?${q.toString()}`;
}

const cycle = <T>(order: readonly T[], cur: T, dir: 1 | -1): T => {
  const i = Math.max(0, order.indexOf(cur));
  return order[(i + dir + order.length) % order.length]!;
};

export function menuRows(m: MenuState): MenuRow[] {
  if (m.screen === 'over') {
    return [
      { kind: 'action', id: 'rematch', label: 'Rigioca' },
      { kind: 'action', id: 'to-setup', label: 'Cambia impostazioni' },
    ];
  }
  const c = m.choices;
  const two = c.players === 2;
  return [
    { kind: 'option', id: 'players', label: 'Giocatori', value: two ? '2 giocatori' : '1 giocatore', disabled: false },
    { kind: 'option', id: 'difficulty', label: 'Difficoltà', value: two ? 'Non serve' : DIFF_LABEL[c.difficulty], disabled: two },
    { kind: 'option', id: 'surface', label: 'Superficie', value: SURFACES.find((s) => s.id === c.surface)!.label, disabled: false },
    { kind: 'option', id: 'quality', label: 'Qualità', value: QUALITY_LABEL[c.quality], disabled: false },
    { kind: 'action', id: 'start', label: 'Inizia a giocare' },
  ];
}

export function newSetupMenu(choices: MenuChoices): MenuState {
  return {
    screen: 'setup',
    choices: { ...choices },
    row: 0,
    title: 'Tennis Phone',
    subtitle: 'Scegli come giocare e premi «Inizia a giocare».',
  };
}

export function newOverMenu(choices: MenuChoices, title: string): MenuState {
  return { screen: 'over', choices: { ...choices }, row: 0, title, subtitle: 'Vuoi giocare ancora?' };
}

/** Select a row with the mouse. */
export function menuSelect(m: MenuState, row: number): MenuState {
  const n = menuRows(m).length;
  return { ...m, row: Math.max(0, Math.min(n - 1, row)) };
}

/**
 * Apply one key to the menu. Returns the new menu state and, when the key activates an action, the command:
 * 'start' (setup: begin the match), 'rematch' (over: play again), 'to-setup' (over: back to the choices).
 */
export function menuKey(m: MenuState, key: MenuKey): { menu: MenuState; command: MenuCommand } {
  const rows = menuRows(m);
  let row = m.row;
  const choices = { ...m.choices };
  let command: MenuCommand = null;
  if (key === 'up') row = (row - 1 + rows.length) % rows.length;
  else if (key === 'down') row = (row + 1) % rows.length;

  if (m.screen === 'over') {
    // Two actions: left/right move between them too, OK activates the selected one.
    if (key === 'left' || key === 'right') row = (row + 1) % rows.length;
    if (key === 'ok') {
      const r = rows[row]!;
      if (r.kind === 'action') command = r.id === 'rematch' ? 'rematch' : 'to-setup';
    }
    return { menu: { ...m, choices, row }, command };
  }

  const cur = rows[row]!;
  if (cur.kind === 'action') {
    if (key === 'ok' || key === 'right') command = 'start';
  } else if (cur.disabled) {
    // e.g. difficulty in a two-player match: nothing to change.
  } else if (key === 'left' || key === 'right') {
    const dir = key === 'left' ? -1 : 1;
    if (cur.id === 'players') choices.players = choices.players === 1 ? 2 : 1;
    else if (cur.id === 'difficulty') choices.difficulty = cycle(DIFF_ORDER, choices.difficulty, dir);
    else if (cur.id === 'surface') choices.surface = cycle(SURFACES.map((s) => s.id), choices.surface, dir);
    else choices.quality = cycle(QUALITY_ORDER, choices.quality, dir);
  } else if (key === 'ok') {
    row = (row + 1) % rows.length; // OK on a choice confirms it and moves to the next row
  }
  return { menu: { ...m, choices, row }, command };
}
