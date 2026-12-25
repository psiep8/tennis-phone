// DOM heads-up display for the match: broadcast scoreboard, server, serve timing bar, ball speed and calls.
import { SERVE, SHOT, STAMINA } from '../config.ts';
import type { MatchEvent, MatchState } from '../sim/match.ts';
import { playerPointLabel, pointLabel, type Player } from '../sim/scoring.ts';

export type FeedbackTone = 'perfect' | 'good' | 'weak' | 'bad';
export type Feedback = { text: string; tone: FeedbackTone };
export type ScoreTexts = { points: string; games: string; sets: string };

export type Hud = {
  onEvents(events: MatchEvent[]): void;
  update(s: MatchState): void;
  /** Names follow the match mode when the TV menu switches between 1 and 2 players (?nomi= still wins). */
  setMode(twoPlayer: boolean): void;
};

/** Score strings for the PC HUD and the phones, read from `me`'s side (default player 0: "tu", the other is the opponent). */
export function scoreTexts(s: MatchState, me: Player = 0): ScoreTexts {
  const m = s.score;
  const opp: Player = me === 0 ? 1 : 0;
  let points: string;
  if (m.tiebreak) points = `Tie-break ${m.points[me]}-${m.points[opp]}`;
  else {
    const raw = pointLabel(m);
    if (raw === 'Vantaggio 1') points = me === 0 ? 'Vantaggio tu' : 'Vantaggio avv.';
    else if (raw === 'Vantaggio 2') points = me === 0 ? 'Vantaggio avv.' : 'Vantaggio tu';
    else if (raw.includes('-')) {
      const [a, b] = raw.split('-');
      points = me === 0 ? raw : `${b}-${a}`;
    } else points = raw; // 'Parità'
  }
  return { points, games: `${m.games[me]}-${m.games[opp]}`, sets: `${m.sets[me]}-${m.sets[opp]}` };
}

const HIT: Record<string, Feedback> = {
  perfect: { text: 'Perfetto!', tone: 'perfect' },
  good: { text: 'Buono', tone: 'good' },
  weak: { text: 'Debole', tone: 'weak' },
};

/** Short text and tone for a match event: shown on the PC HUD and sent to the phones, read from `me`'s side. */
export function feedbackForMatchEvent(e: MatchEvent, me: Player = 0): Feedback | null {
  switch (e.type) {
    case 'hit':
      if (e.by !== me) return null;
      // F4: a swing far from the sweet moment is called out by its side.
      if (e.timing === 'early') return { text: 'Presto!', tone: 'weak' };
      if (e.timing === 'late') return { text: 'Tardi!', tone: 'weak' };
      return HIT[e.label] ?? null;
    case 'call':
      if (e.kind === 'fault') return { text: 'Fallo!', tone: 'bad' };
      if (e.kind === 'let') return { text: 'Nastro! Si rigioca', tone: 'weak' };
      return null; // out / net / double fault / ace text comes with the point event
    case 'point': {
      const mine = e.winner === me;
      if (e.reason === 'ace') return mine ? { text: 'Ace!', tone: 'perfect' } : { text: 'Ace avversario', tone: 'bad' };
      if (e.reason === 'doubleFault') return mine ? { text: 'Doppio fallo avversario', tone: 'good' } : { text: 'Doppio fallo', tone: 'bad' };
      if (e.reason === 'out') return mine ? { text: 'Punto tuo', tone: 'good' } : { text: 'Fuori!', tone: 'bad' };
      if (e.reason === 'net') return mine ? { text: 'Punto tuo', tone: 'good' } : { text: 'Rete!', tone: 'bad' };
      return mine ? { text: 'Vincente!', tone: 'good' } : { text: 'Punto avversario', tone: 'bad' };
    }
    case 'game':
      return e.winner === me ? { text: 'Game!', tone: 'perfect' } : { text: 'Game avversario', tone: 'bad' };
    case 'set':
      return e.winner === me ? { text: 'Set!', tone: 'perfect' } : { text: 'Set avversario', tone: 'bad' };
    case 'match':
      return e.winner === me ? { text: 'Hai vinto!', tone: 'perfect' } : { text: 'Partita persa', tone: 'bad' };
  }
  return null;
}

type SetColumn = { games: [number, number]; tiebreak: [number, number] | null; live: boolean };

export const DEFAULT_NAMES: [string, string] = ['TU', 'AVVERSARIO'];
export const TWO_PLAYER_NAMES: [string, string] = ['GIOCATORE 1', 'GIOCATORE 2'];
export const NAME_MAX = 16; // longest scoreboard name kept (extra characters are cut)
const NAME_LONG = 11; // above this length the name is shown in a smaller font

/**
 * Player names from the query string: "?nomi=MURRAY,WANDER" → uppercase, first two entries, defaults for missing ones.
 * Defaults are TU / AVVERSARIO in a one-player match, GIOCATORE 1 / GIOCATORE 2 in a two-player match.
 */
export function scoreboardNames(search: string, twoPlayer = false): [string, string] {
  const raw = new URLSearchParams(search).get('nomi') ?? '';
  const parts = raw.split(',').map((p) => p.trim().toUpperCase().slice(0, NAME_MAX));
  const def = twoPlayer ? TWO_PLAYER_NAMES : DEFAULT_NAMES;
  return [parts[0] || def[0], parts[1] || def[1]];
}

/**
 * Tappa 3 — clean broadcast TV in play: while a match is live (no menu open) the TV hides the bottom bar with the
 * view buttons and hints, the phone panel and the match clock; the H key (or ?comandi=1) shows them again.
 */
export function tvUiHidden(menuOpen: boolean, showUi: boolean): boolean {
  return !menuOpen && !showUi;
}

export function createHud(twoPlayer = false): Hud {
  const sbEl = document.querySelector<HTMLElement>('#scoreboard')!;
  const clockEl = document.querySelector<HTMLElement>('#sb-clock')!;
  const nameEls: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-name-0')!, document.querySelector<HTMLElement>('#sb-name-1')!];
  let names = scoreboardNames(location.search, twoPlayer);
  const applyNames = (): void => {
    for (const i of [0, 1] as const) {
      nameEls[i].textContent = names[i];
      nameEls[i].parentElement?.classList.toggle('long', names[i].length > NAME_LONG);
    }
  };
  applyNames();
  const rowEls: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-row-0')!, document.querySelector<HTMLElement>('#sb-row-1')!];
  const pointEls: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-points-0')!, document.querySelector<HTMLElement>('#sb-points-1')!];
  const setEls: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-sets-0')!, document.querySelector<HTMLElement>('#sb-sets-1')!];
  const stamEls: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-stam-0')!, document.querySelector<HTMLElement>('#sb-stam-1')!];
  const stamBoxes: [HTMLElement, HTMLElement] = [document.querySelector<HTMLElement>('#sb-stam-box-0')!, document.querySelector<HTMLElement>('#sb-stam-box-1')!];
  const serverEl = document.querySelector<HTMLElement>('#server')!;
  const msgEl = document.querySelector<HTMLElement>('#message')!;
  const speedEl = document.querySelector<HTMLElement>('#speed')!;
  const serveEl = document.querySelector<HTMLElement>('#serve')!;
  const zoneEl = document.querySelector<HTMLElement>('#serve-zone')!;
  const fillEl = document.querySelector<HTMLElement>('#serve-fill')!;
  const powerEl = document.querySelector<HTMLElement>('#power')!;
  const powerFillEl = document.querySelector<HTMLElement>('#power-fill')!;
  const flashEl = document.querySelector<HTMLElement>('#flash');

  // Serve bar: 0 .. sweet + window seconds. The green zone is where the timing quality is at least 0.6.
  const total = SERVE.sweet + SERVE.window;
  const halfZone = SERVE.window * 0.4;
  zoneEl.style.left = `${((SERVE.sweet - halfZone) / total) * 100}%`;
  zoneEl.style.width = `${((halfZone * 2) / total) * 100}%`;

  let hideAt = 0;
  let lastClock = '';
  let lastPoints: [string, string] = ['', ''];
  let lastSets = '';
  let lastServerRow = -1;
  let setCount = 0;
  let clockBase = -1;
  let lastServer = '';
  let lastSpeed = -1;
  let lastBar = -1;
  let lastPower = -1;
  let lastStam: [number, number] = [-1, -1];

  const show = (text: string, tone: string) => {
    msgEl.textContent = text;
    msgEl.dataset.tone = tone;
    msgEl.classList.remove('show');
    void msgEl.offsetWidth; // restart the CSS transition
    msgEl.classList.add('show');
    // F4: perfect timing gets a short flash around the screen.
    if (tone === 'perfect' && flashEl) {
      flashEl.classList.remove('go');
      void flashEl.offsetWidth;
      flashEl.classList.add('go');
    }
    hideAt = performance.now() + 1400;
  };

  return {
    onEvents(events) {
      for (const e of events) {
        const f = feedbackForMatchEvent(e);
        if (f) show(f.text, f.tone);
      }
    },
    setMode(two) {
      names = scoreboardNames(location.search, two);
      applyNames();
    },
    update(s) {
      const m = s.score;
      // Match clock: sim time since the current match started (a new match resets the sets to 0-0).
      const totalSets = m.sets[0] + m.sets[1];
      if (clockBase < 0 || totalSets < setCount) clockBase = s.t;
      setCount = totalSets;
      const secs = Math.max(0, Math.floor(s.t - clockBase));
      const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      if (clock !== lastClock) {
        lastClock = clock;
        clockEl.textContent = clock;
      }
      for (const i of [0, 1] as const) {
        const p = playerPointLabel(m, i);
        if (p !== lastPoints[i]) {
          lastPoints[i] = p;
          pointEls[i].textContent = p;
        }
      }
      // Set columns: completed sets plus the live set while the match is running.
      const cols: SetColumn[] = m.history.map((h) => ({ games: h.games, tiebreak: h.tiebreak, live: false }));
      if (m.winner === null) cols.push({ games: m.games, tiebreak: null, live: true });
      const key = cols.map((c) => `${c.games[0]}-${c.games[1]}${c.tiebreak ? `(${c.tiebreak.join('-')})` : ''}${c.live ? '*' : ''}`).join('|');
      if (key !== lastSets) {
        lastSets = key;
        sbEl.style.setProperty('--cols', String(cols.length));
        for (const i of [0, 1] as const) {
          setEls[i].replaceChildren(
            ...cols.map((c) => {
              const cell = document.createElement('div');
              cell.className = c.live ? 'sb-set live' : 'sb-set';
              cell.textContent = String(c.games[i]);
              if (c.tiebreak) {
                const sup = document.createElement('sup');
                sup.textContent = String(c.tiebreak[i]);
                cell.appendChild(sup);
              }
              return cell;
            }),
          );
        }
      }
      if (m.server !== lastServerRow) {
        lastServerRow = m.server;
        rowEls[0].classList.toggle('serving', m.server === 0);
        rowEls[1].classList.toggle('serving', m.server === 1);
      }
      const srv = s.twoPlayer
        ? `Servizio: ${names[s.score.server]} · ${s.serveNumber}°`
        : `Servizio: ${s.score.server === 0 ? 'tu' : 'avv.'} · ${s.serveNumber}°`;
      if (srv !== lastServer) {
        lastServer = srv;
        serverEl.textContent = srv;
      }
      if (s.lastSpeedKmh !== lastSpeed) {
        lastSpeed = s.lastSpeedKmh;
        speedEl.textContent = s.lastSpeedKmh > 0 ? `${s.lastSpeedKmh} km/h` : '';
      }
      // F8: small stamina bar under each name; orange below STAMINA.tiredAt (the player bends over between points).
      for (const i of [0, 1] as const) {
        const pct = Math.round(Math.min(100, Math.max(0, s.stamina[i])));
        if (pct !== lastStam[i]) {
          lastStam[i] = pct;
          stamEls[i].style.width = `${pct}%`;
          stamBoxes[i].classList.toggle('low', pct < STAMINA.tiredAt);
        }
      }
      // Serve timing bar: while a human is about to serve (in two-player mode both players serve by hand).
      const showBar = s.phase === 'serve' && (s.score.server === 0 || s.twoPlayer);
      serveEl.classList.toggle('hidden', !showBar);
      if (showBar) {
        const pct = Math.round(Math.min(s.serveT / total, 1) * 1000) / 10;
        if (pct !== lastBar) {
          lastBar = pct;
          fillEl.style.left = `${pct}%`;
        }
      }
      // F4 power bar: fills while a shot key is held (holdT), stays a moment at impact showing the latched power.
      const inPlay = s.phase === 'serve' || s.phase === 'serveFlight' || s.phase === 'rally';
      const showPower = inPlay && (s.holding || (s.swingT >= 0 && s.swingT <= 0.2));
      powerEl.classList.toggle('hidden', !showPower);
      if (showPower) {
        const p = Math.min(1, Math.max(0, s.holding ? s.holdT / SHOT.power.chargeTime : s.swingPower));
        const pct = Math.round(p * 1000) / 10;
        if (pct !== lastPower) {
          lastPower = pct;
          powerFillEl.style.width = `${pct}%`;
        }
        powerEl.classList.toggle('max', pct >= 80);
      }
      if (hideAt > 0 && performance.now() > hideAt) {
        hideAt = 0;
        msgEl.classList.remove('show');
      }
    },
  };
}
