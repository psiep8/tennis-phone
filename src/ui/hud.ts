// DOM heads-up display for the match: points, games, sets, server, serve timing bar, ball speed and calls.
import { SERVE } from '../config.ts';
import type { MatchEvent, MatchState } from '../sim/match.ts';
import { pointLabel } from '../sim/scoring.ts';

export type FeedbackTone = 'perfect' | 'good' | 'weak' | 'bad';
export type Feedback = { text: string; tone: FeedbackTone };
export type ScoreTexts = { points: string; games: string; sets: string };

export type Hud = {
  onEvents(events: MatchEvent[]): void;
  update(s: MatchState): void;
};

/** Score strings for the PC HUD and the phone. Player 0 is "tu" (the human), player 1 the opponent. */
export function scoreTexts(s: MatchState): ScoreTexts {
  const m = s.score;
  let points: string;
  if (m.tiebreak) points = `Tie-break ${m.points[0]}-${m.points[1]}`;
  else {
    points = pointLabel(m);
    if (points === 'Vantaggio 1') points = 'Vantaggio tu';
    else if (points === 'Vantaggio 2') points = 'Vantaggio avv.';
  }
  return { points, games: `${m.games[0]}-${m.games[1]}`, sets: `${m.sets[0]}-${m.sets[1]}` };
}

const HIT: Record<string, Feedback> = {
  perfect: { text: 'Perfetto!', tone: 'perfect' },
  good: { text: 'Buono', tone: 'good' },
  weak: { text: 'Debole', tone: 'weak' },
};

/** Short text and tone for a match event: shown on the PC HUD and sent to the phone. */
export function feedbackForMatchEvent(e: MatchEvent): Feedback | null {
  switch (e.type) {
    case 'hit':
      return e.by === 0 ? (HIT[e.label] ?? null) : null;
    case 'call':
      if (e.kind === 'fault') return { text: 'Fallo!', tone: 'bad' };
      if (e.kind === 'let') return { text: 'Nastro! Si rigioca', tone: 'weak' };
      return null; // out / net / double fault / ace text comes with the point event
    case 'point': {
      const mine = e.winner === 0;
      if (e.reason === 'ace') return mine ? { text: 'Ace!', tone: 'perfect' } : { text: 'Ace avversario', tone: 'bad' };
      if (e.reason === 'doubleFault') return mine ? { text: 'Doppio fallo avversario', tone: 'good' } : { text: 'Doppio fallo', tone: 'bad' };
      if (e.reason === 'out') return mine ? { text: 'Punto tuo', tone: 'good' } : { text: 'Fuori!', tone: 'bad' };
      if (e.reason === 'net') return mine ? { text: 'Punto tuo', tone: 'good' } : { text: 'Rete!', tone: 'bad' };
      return mine ? { text: 'Vincente!', tone: 'good' } : { text: 'Punto avversario', tone: 'bad' };
    }
    case 'game':
      return e.winner === 0 ? { text: 'Game!', tone: 'perfect' } : { text: 'Game avversario', tone: 'bad' };
    case 'set':
      return e.winner === 0 ? { text: 'Set!', tone: 'perfect' } : { text: 'Set avversario', tone: 'bad' };
    case 'match':
      return e.winner === 0 ? { text: 'Hai vinto!', tone: 'perfect' } : { text: 'Partita persa', tone: 'bad' };
  }
  return null;
}

export function createHud(): Hud {
  const pointsEl = document.querySelector<HTMLElement>('#points')!;
  const gamesEl = document.querySelector<HTMLElement>('#games')!;
  const setsEl = document.querySelector<HTMLElement>('#sets')!;
  const serverEl = document.querySelector<HTMLElement>('#server')!;
  const msgEl = document.querySelector<HTMLElement>('#message')!;
  const speedEl = document.querySelector<HTMLElement>('#speed')!;
  const serveEl = document.querySelector<HTMLElement>('#serve')!;
  const zoneEl = document.querySelector<HTMLElement>('#serve-zone')!;
  const fillEl = document.querySelector<HTMLElement>('#serve-fill')!;

  // Serve bar: 0 .. sweet + window seconds. The green zone is where the timing quality is at least 0.6.
  const total = SERVE.sweet + SERVE.window;
  const halfZone = SERVE.window * 0.4;
  zoneEl.style.left = `${((SERVE.sweet - halfZone) / total) * 100}%`;
  zoneEl.style.width = `${((halfZone * 2) / total) * 100}%`;

  let hideAt = 0;
  let lastPoints = '';
  let lastGames = '';
  let lastSets = '';
  let lastServer = '';
  let lastSpeed = -1;
  let lastBar = -1;

  const show = (text: string, tone: string) => {
    msgEl.textContent = text;
    msgEl.dataset.tone = tone;
    msgEl.classList.remove('show');
    void msgEl.offsetWidth; // restart the CSS transition
    msgEl.classList.add('show');
    hideAt = performance.now() + 1400;
  };

  return {
    onEvents(events) {
      for (const e of events) {
        const f = feedbackForMatchEvent(e);
        if (f) show(f.text, f.tone);
      }
    },
    update(s) {
      const t = scoreTexts(s);
      if (t.points !== lastPoints) {
        lastPoints = t.points;
        pointsEl.textContent = t.points;
      }
      if (t.games !== lastGames) {
        lastGames = t.games;
        gamesEl.textContent = t.games;
      }
      if (t.sets !== lastSets) {
        lastSets = t.sets;
        setsEl.textContent = t.sets;
      }
      const srv = `Servizio: ${s.score.server === 0 ? 'tu' : 'avv.'} · ${s.serveNumber}°`;
      if (srv !== lastServer) {
        lastServer = srv;
        serverEl.textContent = srv;
      }
      if (s.lastSpeedKmh !== lastSpeed) {
        lastSpeed = s.lastSpeedKmh;
        speedEl.textContent = s.lastSpeedKmh > 0 ? `${s.lastSpeedKmh} km/h` : '';
      }
      // Serve timing bar: only while the human is about to serve.
      const showBar = s.phase === 'serve' && s.score.server === 0;
      serveEl.classList.toggle('hidden', !showBar);
      if (showBar) {
        const pct = Math.round(Math.min(s.serveT / total, 1) * 1000) / 10;
        if (pct !== lastBar) {
          lastBar = pct;
          fillEl.style.left = `${pct}%`;
        }
      } else if (lastBar !== -1) {
        lastBar = -1;
      }
      if (hideAt > 0 && performance.now() > hideAt) {
        hideAt = 0;
        msgEl.classList.remove('show');
      }
    },
  };
}
