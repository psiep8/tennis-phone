// Phone controller page: pair with the PC, calibrate with 3 practice swings, send swing events.
// Fallback without gyroscope: swipe on the screen. Sensors are optional; the PC always accepts the keyboard.
import './style.css';
import { PHONE, SWING } from '../config.ts';
import { nowMs } from '../net/clock.ts';
import type { MenuKey, StateMessage, Tone } from '../net/protocol.ts';
import { createPhoneLink, type PhoneLink, type PhoneStatus } from '../net/phone.ts';
import { SwingDetector, swipeSwing, type MotionSample, type SwingEvent } from './swing.ts';
import { beginHold, holdCharge, holdMs, moveHold, type TouchHold } from './holdAim.ts';
import { listenMotion, requestMotionPermission, type MotionListener } from './sensors.ts';
import { beep, unlockSound, vibrate } from './sound.ts';

const $ = <T extends HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;

const connEl = $<HTMLElement>('#conn');
const feedbackEl = $<HTMLElement>('#feedback');
const fillEl = $<HTMLElement>('#power-fill');
const shotEl = $<HTMLElement>('#shot');
const pointsEl = $<HTMLElement>('#points');
const gamesEl = $<HTMLElement>('#games');
const setsEl = $<HTMLElement>('#sets');
const speedEl = $<HTMLElement>('#speed');
const gestureEl = $<HTMLElement>('#gesture');
const aimPadEl = $<HTMLElement>('#aim-pad');
const aimDotEl = $<HTMLElement>('#aim-dot');
const startBtn = $<HTMLButtonElement>('#start');
const swipeBtn = $<HTMLButtonElement>('#swipe-mode');
const hintEl = $<HTMLElement>('#hint');
const tvPadEl = $<HTMLElement>('#tv-pad');
const debugInfoEl = $<HTMLElement>('#debug-info');
const downloadBtn = $<HTMLButtonElement>('#debug-download');
const clearBtn = $<HTMLButtonElement>('#debug-clear');

const SHOT_NAMES: Record<SwingEvent['shot'], string> = {
  topspin: 'Topspin',
  slice: 'Slice',
  flat: 'Piatto',
  lob: 'Palloncino',
  drop: 'Palla corta',
};
const TONE_BEEP: Record<Tone, number> = { perfect: 990, good: 740, weak: 520, bad: 260, none: 0 };
const TONE_VIBE: Record<Tone, number | number[]> = { perfect: [25, 30, 50], good: 35, weak: 25, bad: [50, 40, 50], none: 0 };

type Mode = 'idle' | 'calibrating' | 'playing' | 'swipe';

const room = new URLSearchParams(location.search).get('room') ?? '';
const detector = new SwingDetector();
const calibPeaks: number[] = [];
let mode: Mode = 'idle';
let calibrated = false;
let paired = false;
let link: PhoneLink | null = null;
let motionListener: MotionListener | null = null;
let sensorTimer: ReturnType<typeof setInterval> | null = null;
let watchdog: ReturnType<typeof setTimeout> | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let notice = ''; // sticky line without tone ("Partita in pausa"), cleared by a state message with no text
let motionSamples = 0;
let liveSentAt = 0;
let powerHoldUntil = 0;
let hold: TouchHold | null = null; // F7: finger held on the screen (charge + aim)
let holdTimer: ReturnType<typeof setInterval> | null = null;
let wakeLock: { release(): Promise<void> } | null = null;
const debugSamples: MotionSample[] = [];
const debugSwings: (SwingEvent & { pcT: number | null })[] = [];

function getCid(): string {
  try {
    const key = 'tp-cid';
    let v = localStorage.getItem(key);
    if (!v) {
      v = Math.random().toString(36).slice(2, 10);
      localStorage.setItem(key, v);
    }
    return v;
  } catch {
    return 'c' + Math.random().toString(36).slice(2, 10);
  }
}

function setConn(text: string, state: string): void {
  connEl.textContent = text;
  connEl.dataset.state = state;
}

function updateHint(): void {
  if (!room) {
    hintEl.textContent = 'Apri il link dal QR mostrato sul PC.';
    return;
  }
  if (mode === 'idle') {
    hintEl.textContent = paired ? 'Tocca «Attiva i sensori» e fai 3 prove di swing.' : 'Tocca «Attiva i sensori»: intanto cerco il PC.';
  } else if (mode === 'calibrating') {
    hintEl.textContent = `Fai ${SWING.calibrationSwings} prove di swing (${calibPeaks.length}/${SWING.calibrationSwings}).`;
  } else if (mode === 'playing') {
    hintEl.textContent = paired
      ? 'Colpisci quando arriva la palla. Tieni premuto lo schermo per caricare, trascina per mirare, rilascia per colpire.'
      : 'Telefono scollegato dal PC: riprovo…';
  } else {
    hintEl.textContent = 'Tieni premuto per caricare, trascina per mirare, rilascia per colpire. Scivolata veloce = colpo dal gesto.';
  }
}

function setPower(v: number, hold: boolean): void {
  const t = nowMs();
  if (!hold && t < powerHoldUntil) return;
  if (hold) powerHoldUntil = t + 800;
  const p = Math.max(0, Math.min(1, v));
  fillEl.style.transform = `scaleX(${p.toFixed(3)})`;
}

function showFeedback(text: string, tone: Tone): void {
  notice = ''; // a short feedback replaces any notice on screen; the next state message brings the notice back
  feedbackEl.textContent = text;
  feedbackEl.dataset.tone = tone;
  feedbackEl.classList.remove('show');
  void feedbackEl.offsetWidth;
  feedbackEl.classList.add('show');
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => feedbackEl.classList.remove('show'), 1100);
  vibrate(TONE_VIBE[tone]);
  const f = TONE_BEEP[tone];
  if (f > 0) beep(f, tone === 'perfect' ? 90 : 60, 0.08);
}

/** Line without tone, e.g. "Partita in pausa": no beep, stays on screen until the PC sends no text. */
function showNotice(text: string): void {
  if (text === notice) return; // the heartbeat repeats it while paused
  notice = text;
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = null;
  feedbackEl.dataset.tone = 'none';
  feedbackEl.textContent = text;
  feedbackEl.classList.toggle('show', text !== '');
}

async function acquireWakeLock(): Promise<void> {
  try {
    const nav = navigator as Navigator & {
      wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> };
    };
    // Re-request after a screen lock or tab switch: drop the old lock first.
    if (wakeLock) {
      await wakeLock.release().catch(() => undefined);
      wakeLock = null;
    }
    wakeLock = (await nav.wakeLock?.request('screen')) ?? null;
  } catch {
    wakeLock = null; // not supported or not allowed
  }
}

function stopSensors(): void {
  motionListener?.stop();
  motionListener = null;
  if (sensorTimer) clearInterval(sensorTimer);
  sensorTimer = null;
  if (watchdog) clearTimeout(watchdog);
  watchdog = null;
}

function handleSwing(ev: SwingEvent): void {
  setPower(ev.power, true);
  if (mode === 'calibrating') {
    calibPeaks.push(ev.peakRate);
    vibrate(15);
    beep(520, 40);
    shotEl.textContent = `Prova ${calibPeaks.length}/${SWING.calibrationSwings}`;
    if (calibPeaks.length >= SWING.calibrationSwings) {
      const avg = calibPeaks.reduce((a, b) => a + b, 0) / calibPeaks.length;
      detector.setPowerReference(avg * SWING.calibrationScale);
      calibrated = true;
      mode = 'playing';
      shotEl.textContent = 'Pronto!';
      vibrate([20, 40, 60]);
      beep(880, 90);
    }
    updateHint();
    return;
  }
  if (mode !== 'playing' && mode !== 'swipe') return;
  // F7: a swing gesture during a touch hold uses the hold charge and aim; the hold is then used up (lifting the
  // finger does not swing again). Without a hold the gesture keeps its own power and centre aim.
  let power = ev.power;
  let aimX = 0;
  let aimY = 0;
  if (hold && !hold.used && holdMs(hold, nowMs()) >= PHONE.gestureHoldMinMs) {
    power = holdCharge(hold, nowMs());
    aimX = hold.aimX;
    aimY = hold.aimY;
    hold.used = true;
    finishHold(); // the hold is used up: lift the finger without a second swing, and the PC stops charging
  }
  const off = link?.clock.offset() ?? null;
  link?.sendSwing({
    tPeak: ev.tPeak,
    power,
    direction: ev.direction,
    elevation: ev.elevation,
    faceRoll: ev.faceRoll,
    shot: ev.shot,
    aimX,
    aimY,
  });
  debugSwings.push({ ...ev, power, pcT: off === null ? null : ev.tPeak + off });
  if (debugSwings.length > 20) debugSwings.shift();
  shotEl.textContent = `${SHOT_NAMES[ev.shot]} · ${Math.round(power * 100)}% · mira ${aimWords(aimX, aimY)}`;
  vibrate(25);
  beep(320, 35, 0.05);
}

/** Short words for the aim, shown on the phone while charging: left/centre/right and short/mid/deep. */
function aimWords(x: number, y: number): string {
  const side = x < -0.25 ? 'sinistra' : x > 0.25 ? 'destra' : 'centro';
  const depth = y < -0.25 ? 'corta' : y > 0.25 ? 'profonda' : 'media';
  return `${side} ${depth}`;
}

/** F7: draw the aim dot and the charge line on the phone (p = null: just hide the pad). */
function updateAimUi(p: number | null): void {
  aimPadEl.classList.toggle('on', p !== null);
  const x = hold?.aimX ?? 0;
  const y = hold?.aimY ?? 0;
  aimDotEl.style.transform = `translate(calc(-50% + ${(x * 28).toFixed(1)}px), calc(-50% - ${(y * 28).toFixed(1)}px))`;
  if (p !== null && hold) shotEl.textContent = `Carica ${Math.round(p * 100)}% · mira ${aimWords(x, y)}`;
}

function stopHoldTimer(): void {
  if (holdTimer) clearInterval(holdTimer);
  holdTimer = null;
}

/** Charge and aim live to the PC (unreliable channel; the swing itself carries the final power and aim). */
function pushHoldLive(): void {
  if (!hold) return;
  const t = nowMs();
  const p = holdCharge(hold, t);
  // Swipe mode: a short touch is a flick whose bar follows the swipe speed (see pointermove); longer presses charge.
  if (mode !== 'swipe' || holdMs(hold, t) >= PHONE.flickMaxMs) {
    setPower(p, true);
    updateAimUi(p);
  }
  link?.sendLive(p, { holding: true, aimX: hold.aimX, aimY: hold.aimY });
}

function startHold(id: number, x: number, y: number): void {
  stopHoldTimer();
  hold = beginHold(id, x, y, nowMs());
  holdTimer = setInterval(pushHoldLive, PHONE.liveEveryMs);
  pushHoldLive();
}

/** End the touch hold and tell the PC. Returns the finished hold (null if none). */
function finishHold(): TouchHold | null {
  stopHoldTimer();
  const h = hold;
  hold = null;
  if (h) link?.sendLive(0, { holding: false, aimX: h.aimX, aimY: h.aimY });
  aimPadEl.classList.remove('on');
  aimDotEl.style.transform = 'translate(-50%, -50%)';
  return h;
}

function startSensors(): void {
  stopSensors();
  motionSamples = 0;
  motionListener = listenMotion((m) => {
    const sample: MotionSample = { t: nowMs(), ...m };
    motionSamples++;
    debugSamples.push(sample);
    if (debugSamples.length > 240) debugSamples.shift();
    const ev = detector.push(sample);
    if (ev) handleSwing(ev);
    const live = Math.min(1, detector.lastRate / detector.powerReference);
    setPower(live, false);
    if (sample.t - liveSentAt >= 50 && link) {
      liveSentAt = sample.t;
      link.sendLive(live); // unreliable channel: live power only
    }
  });
  sensorTimer = setInterval(() => {
    const ev = detector.flush(nowMs());
    if (ev) handleSwing(ev);
  }, 40);
  watchdog = setTimeout(() => {
    watchdog = null;
    if (mode !== 'swipe' && motionSamples === 0) {
      enableSwipe('Non ricevo dati dai sensori: tieni premuto lo schermo e trascina per caricare e mirare, rilascia per colpire.', false);
    }
  }, 3000);
}

function enableSwipe(reason: string, canReturn: boolean): void {
  stopSensors();
  mode = 'swipe';
  startBtn.hidden = true;
  swipeBtn.hidden = !canReturn;
  swipeBtn.textContent = 'Usa i sensori';
  shotEl.textContent = '';
  finishHold();
  drag = null;
  setPower(0, true);
  hintEl.textContent = reason;
  vibrate(15);
}

async function onStart(): Promise<void> {
  unlockSound();
  if (!room || mode === 'playing' || mode === 'calibrating') return;
  const perm = await requestMotionPermission();
  if (perm !== 'granted') {
    startBtn.hidden = true;
    enableSwipe(perm === 'denied' ? 'Permesso sensori negato: scivola sullo schermo per colpire.' : 'Sensori non disponibili: scivola sullo schermo per colpire.', false);
    return;
  }
  startSensors();
  void acquireWakeLock();
  if (!calibrated) calibPeaks.length = 0;
  mode = calibrated ? 'playing' : 'calibrating';
  startBtn.hidden = true;
  swipeBtn.hidden = false;
  swipeBtn.textContent = 'Usa le scivolate';
  shotEl.textContent = '';
  finishHold();
  drag = null;
  setPower(0, true);
  beep(520, 60);
  updateHint();
}

// --- Touch on the gesture area: swipe fallback (pointer drag) and F7 hold-to-charge + aim (playing and swipe modes) ---
/** True while a touch can charge and aim: with sensors and in the swipe fallback. */
const holdEnabled = (): boolean => mode === 'playing' || mode === 'swipe';
let drag: { id: number; x: number; y: number; t: number } | null = null;
gestureEl.addEventListener('pointerdown', (e) => {
  unlockSound();
  if (!holdEnabled()) return;
  try {
    gestureEl.setPointerCapture(e.pointerId);
  } catch {
    /* pointer already released or synthetic */
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: nowMs() };
  startHold(e.pointerId, e.clientX, e.clientY);
});
gestureEl.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || !hold) return;
  moveHold(hold, e.clientX, e.clientY);
  const t = nowMs();
  const ms = holdMs(hold, t);
  if (mode === 'swipe' && ms < PHONE.flickMaxMs) {
    // A quick swipe: the bar shows the swipe speed (a hold starts charging after PHONE.flickMaxMs).
    const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    setPower(Math.min(1, dist / Math.max(1, ms) / SWING.swipeSpeedMax), true);
  } else {
    setPower(holdCharge(hold, t), true);
  }
  updateAimUi(holdCharge(hold, t));
});
gestureEl.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const t = nowMs();
  const dt = t - drag.t;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag = null;
  if (!hold) return;
  const h = hold;
  moveHold(h, e.clientX, e.clientY);
  const charge = holdCharge(h, t);
  const aimX = h.aimX;
  const aimY = h.aimY;
  // Swipe mode keeps its quick flick (shot from the swipe direction and speed); a longer press is hold-release.
  const flick = mode === 'swipe' && dt <= PHONE.flickMaxMs ? swipeSwing(dx, dy, dt, t) : null;
  finishHold();
  if (flick) {
    // The aim of the drag also counts on a flick (swipe right + up = topspin towards the right).
    const off = link?.clock.offset() ?? null;
    link?.sendSwing({ tPeak: flick.tPeak, power: flick.power, direction: flick.direction, elevation: flick.elevation, faceRoll: flick.faceRoll, shot: flick.shot, aimX, aimY });
    debugSwings.push({ ...flick, pcT: off === null ? null : flick.tPeak + off });
    if (debugSwings.length > 20) debugSwings.shift();
    shotEl.textContent = `${SHOT_NAMES[flick.shot]} · ${Math.round(flick.power * 100)}% · mira ${aimWords(aimX, aimY)}`;
    vibrate(25);
    beep(320, 35, 0.05);
    return;
  }
  if (h.used) return; // a motion swing already used this hold
  // F7 hold-release: topspin with the charged power and the dragged aim; the release time is the swing peak.
  const off = link?.clock.offset() ?? null;
  link?.sendSwing({ tPeak: t, power: charge, direction: 0, elevation: 0, faceRoll: 0, shot: 'topspin', aimX, aimY });
  debugSwings.push({
    tPeak: t, power: charge, direction: 0, elevation: 0, faceRoll: 0, shot: 'topspin',
    peakRate: charge * SWING.swipeRateForDisplay, durationMs: holdMs(h, t), pcT: off === null ? null : t + off,
  });
  if (debugSwings.length > 20) debugSwings.shift();
  shotEl.textContent = `${SHOT_NAMES.topspin} · ${Math.round(charge * 100)}% · mira ${aimWords(aimX, aimY)}`;
  vibrate(25);
  beep(320, 35, 0.05);
});
gestureEl.addEventListener('pointercancel', () => {
  drag = null;
  finishHold();
  setPower(0, true);
});

// --- Buttons and debug tools ---
tvPadEl.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-key]');
  if (!btn || !link) return; // the pad only works while the phone is connected to the PC
  unlockSound();
  link.sendKey(btn.dataset.key as MenuKey);
  vibrate(10);
  beep(600, 25, 0.05);
});
startBtn.addEventListener('click', () => void onStart());
swipeBtn.addEventListener('click', () => {
  if (mode === 'swipe') void onStart();
  else enableSwipe('Tieni premuto e trascina per caricare e mirare, rilascia per colpire. Scivolata veloce = colpo dal gesto.', true);
});
window.addEventListener('pointerdown', () => unlockSound(), { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && mode !== 'idle') void acquireWakeLock();
});
downloadBtn.addEventListener('click', () => {
  const log = {
    v: 1,
    at: new Date().toISOString(),
    ua: navigator.userAgent,
    room,
    powerRef: detector.powerReference,
    swings: debugSwings,
    samples: debugSamples,
  };
  const blob = new Blob([JSON.stringify(log)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tennis-swing-log-${Date.now()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
clearBtn.addEventListener('click', () => {
  debugSwings.length = 0;
  debugSamples.length = 0;
});
setInterval(() => {
  debugInfoEl.textContent = `stato: ${mode} · campioni: ${motionSamples} · rif. potenza: ${Math.round(detector.powerReference)} °/s · swing: ${debugSwings.length} · ora PC: ${link?.clock.offset() === null ? '—' : Math.round(link?.clock.offset() ?? 0)} ms`;
}, 500);

// --- Pairing with the PC ---
function onStatus(status: PhoneStatus, detail?: string): void {
  paired = status === 'paired';
  if (status === 'paired') {
    connEl.dataset.state = 'paired';
  } else if (status === 'connecting') {
    setConn('Connessione…', 'connecting');
  } else if (status === 'waiting') {
    setConn('Cerco il PC…', 'waiting');
  } else if (status === 'reconnecting') {
    setConn('Riconnessione…', 'reconnecting');
  } else {
    setConn('Già 2 telefoni collegati', 'rejected');
  }
  connEl.title = detail ?? '';
  updateHint();
}

function onWelcome(slot: number): void {
  paired = true;
  setConn(`Posto ${slot + 1} · collegato`, 'paired');
  updateHint();
}

function onState(s: StateMessage): void {
  pointsEl.textContent = s.points;
  gamesEl.textContent = s.games;
  setsEl.textContent = s.sets;
  speedEl.textContent = s.speedKmh > 0 ? `${s.speedKmh} km/h` : '';
  if (s.tone === 'none') showNotice(s.text ?? '');
  else if (s.text !== null) showFeedback(s.text, s.tone);
}

// F7: if the page is hidden mid-hold, drop the charge (no swing, no stale hold on the PC).
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') {
    drag = null;
    finishHold();
  }
});

if (room) {
  link = createPhoneLink(room, getCid(), { onStatus, onWelcome, onState });
  setConn('Connessione…', 'connecting');
} else {
  startBtn.disabled = true;
  swipeBtn.disabled = true;
  setConn('Senza stanza', 'waiting');
}
updateHint();
