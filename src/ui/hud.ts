// DOM heads-up display: rally streak, best streak, last ball speed and short messages.
import type { RallyEvent, RallyState } from '../sim/rally.ts';

export type Hud = {
  onEvents(events: RallyEvent[]): void;
  update(s: RallyState): void;
};

const MESSAGES: Record<string, { text: string; tone: string }> = {
  perfect: { text: 'Perfetto!', tone: 'perfect' },
  good: { text: 'Buono', tone: 'good' },
  weak: { text: 'Debole', tone: 'weak' },
  in: { text: 'In campo!', tone: 'good' },
  out: { text: 'Fuori!', tone: 'bad' },
  miss: { text: 'Mancato', tone: 'bad' },
};

export function createHud(): Hud {
  const rallyEl = document.querySelector<HTMLElement>('#rally')!;
  const bestEl = document.querySelector<HTMLElement>('#best')!;
  const msgEl = document.querySelector<HTMLElement>('#message')!;
  const speedEl = document.querySelector<HTMLElement>('#speed')!;

  let hideAt = 0;
  let lastRally = -1;
  let lastBest = -1;
  let lastSpeed = -1;

  const show = (text: string, tone: string) => {
    msgEl.textContent = text;
    msgEl.dataset.tone = tone;
    msgEl.classList.remove('show');
    void msgEl.offsetWidth; // restart the CSS transition
    msgEl.classList.add('show');
    hideAt = performance.now() + 1200;
  };

  return {
    onEvents(events) {
      for (const e of events) {
        if (e.type === 'hit') show(MESSAGES[e.label].text, MESSAGES[e.label].tone);
        else if (e.type === 'in') show(MESSAGES.in.text, MESSAGES.in.tone);
        else if (e.type === 'out') show(MESSAGES.out.text, MESSAGES.out.tone);
        else if (e.type === 'miss') show(MESSAGES.miss.text, MESSAGES.miss.tone);
      }
    },
    update(s) {
      if (s.rally !== lastRally) {
        lastRally = s.rally;
        rallyEl.textContent = String(s.rally);
      }
      if (s.best !== lastBest) {
        lastBest = s.best;
        bestEl.textContent = String(s.best);
      }
      if (s.lastSpeedKmh !== lastSpeed) {
        lastSpeed = s.lastSpeedKmh;
        speedEl.textContent = s.lastSpeedKmh > 0 ? `${s.lastSpeedKmh} km/h` : '';
      }
      if (hideAt > 0 && performance.now() > hideAt) {
        hideAt = 0;
        msgEl.classList.remove('show');
      }
    },
  };
}
