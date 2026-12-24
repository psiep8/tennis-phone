// Phone controller page: pair with the PC, calibrate with 3 practice swings, send swing events.
// Fallback without gyroscope: swipe on the screen. Sensors are optional; the PC always accepts the keyboard.
import './style.css';
import { SWING } from '../config.ts';
import { nowMs } from '../net/clock.ts';
import type { MenuKey, StateMessage, Tone } from '../net/protocol.ts';
import { createPhoneLink, type PhoneLink, type PhoneStatus } from '../net/phone.ts';
import {
  SwingDetector,
  calibrateDirection,
  directionOffset,
  swipeSwing,
  type DirectionCalib,
  type MotionSample,
  type SwingEvent,
} from './swing.ts';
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
// F7: prompts of the three direction calibration swings (left, centre, right; SWING.calibrationSwings = 3).
const CALIB_PROMPTS = ['a sinistra', 'al centro', 'a destra'];
const TONE_BEEP: Record<Tone, number> = { perfect: 990, good: 740, weak: 520, bad: 260, none: 0 };
const TONE_VIBE: Record<Tone, number | number[]> = { perfect: [25, 30, 50], good: 35, weak: 25, bad: [50, 40, 50], none: 0 };

type Mode = 'idle' | 'calibrating' | 'playing' | 'swipe';

const room = new URLSearchParams(location.search).get('room') ?? '';
const detector = new SwingDetector();
const calibPeaks: number[] = [];
const calibDirs: number[] = []; // F7: raw gesture direction of each calibration swing
let dirCalib: DirectionCalib | null = null; // F7: left/right direction calibration (null = no correction)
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
    hintEl.textContent = paired ? 'Tocca «Attiva i sensori»: 3 prove di swing (sinistra, centro, destra).' : 'Tocca «Attiva i sensori»: intanto cerco il PC.';
  } else if (mode === 'calibrating') {
    const n = Math.min(calibPeaks.length, SWING.calibrationSwings - 1);
    hintEl.textContent = `Prova ${calibPeaks.length + 1}/${SWING.calibrationSwings}: fai uno swing ${CALIB_PROMPTS[n] ?? ''}.`;
  } else if (mode === 'playing') {
    hintEl.textContent = paired
      ? 'Muovi il braccio come una racchetta. Anticipo = incrociato, ritardo = lungolinea, al momento giusto = centro.'
      : 'Telefono scollegato dal PC: riprovo…';
  } else {
    hintEl.textContent = "Scivola il dito in alto (colpo) o in basso (slice); a destra o sinistra cambi l'angolo.";
  }
}

function setPower(v: number): void {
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
  if (mode === 'calibrating') {
    calibPeaks.push(ev.peakRate);
    calibDirs.push(ev.direction);
    setPower(ev.power);
    vibrate(15);
    beep(520, 40);
    if (calibPeaks.length >= SWING.calibrationSwings) {
      const avg = calibPeaks.reduce((a, b) => a + b, 0) / calibPeaks.length;
      detector.setPowerReference(avg * SWING.calibrationScale);
      // F7: the three swings (left, centre, right) set the direction correction; it stays off when they are too alike.
      dirCalib = calibrateDirection(calibDirs[0] ?? 0, calibDirs[1] ?? 0, calibDirs[2] ?? 0);
      calibrated = true;
      mode = 'playing';
      shotEl.textContent = 'Pronto!';
      vibrate([20, 40, 60]);
      beep(880, 90);
    } else {
      shotEl.textContent = `Prova ${calibPeaks.length}/${SWING.calibrationSwings} · ${CALIB_PROMPTS[calibPeaks.length] ?? ''}`;
    }
    updateHint();
    return;
  }
  if (mode !== 'playing' && mode !== 'swipe') return;
  // F7 (MD): power comes from the swing speed; the aim comes from the timing on the PC; the calibrated direction of
  // the gesture (left/right) adds at most a 30% correction (SHOT.aim.dirAim on the PC).
  const power = ev.power;
  const dir = mode === 'playing' ? directionOffset(ev.direction, dirCalib) : ev.direction;
  const off = link?.clock.offset() ?? null;
  link?.sendSwing({ tPeak: ev.tPeak, power, direction: dir, elevation: ev.elevation, faceRoll: ev.faceRoll, shot: ev.shot });
  setPower(power);
  debugSwings.push({ ...ev, direction: dir, pcT: off === null ? null : ev.tPeak + off });
  if (debugSwings.length > 20) debugSwings.shift();
  const side = Math.abs(dir) > SWING.directionDead ? (dir < 0 ? ' · verso sinistra' : ' · verso destra') : '';
  shotEl.textContent = `${SHOT_NAMES[ev.shot]} · ${Math.round(power * 100)}%${side}`;
  vibrate(25);
  beep(320, 35, 0.05);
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
    setPower(live);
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
      enableSwipe('Non ricevo dati dai sensori: scivola il dito sullo schermo per colpire.', false);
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
  drag = null;
  setPower(0);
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
  if (!calibrated) {
    calibPeaks.length = 0;
    calibDirs.length = 0;
  }
  mode = calibrated ? 'playing' : 'calibrating';
  startBtn.hidden = true;
  swipeBtn.hidden = false;
  swipeBtn.textContent = 'Usa le scivolate';
  shotEl.textContent = '';
  drag = null;
  setPower(0);
  beep(520, 60);
  updateHint();
}

// --- Touch on the gesture area: swipe fallback without gyroscope (a quick flick is a swing from its direction and speed) ---
let drag: { id: number; x: number; y: number; t: number } | null = null;
gestureEl.addEventListener('pointerdown', (e) => {
  if (mode !== 'swipe') return; // sensors: the racket is the arm, the screen does nothing
  unlockSound();
  try {
    gestureEl.setPointerCapture(e.pointerId);
  } catch {
    /* pointer already released or synthetic */
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: nowMs() };
});
gestureEl.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || mode !== 'swipe') return;
  const t = nowMs();
  const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  setPower(Math.min(1, dist / Math.max(1, t - drag.t) / SWING.swipeSpeedMax));
});
gestureEl.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const t = nowMs();
  const dt = t - drag.t;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag = null;
  setPower(0);
  if (mode !== 'swipe') return;
  const flick = swipeSwing(dx, dy, dt, t);
  if (!flick) return;
  const off = link?.clock.offset() ?? null;
  link?.sendSwing({
    tPeak: flick.tPeak, power: flick.power, direction: flick.direction, elevation: flick.elevation, faceRoll: flick.faceRoll, shot: flick.shot,
  });
  debugSwings.push({ ...flick, pcT: off === null ? null : flick.tPeak + off });
  if (debugSwings.length > 20) debugSwings.shift();
  const side = Math.abs(flick.direction) > SWING.directionDead ? (flick.direction < 0 ? ' · verso sinistra' : ' · verso destra') : '';
  shotEl.textContent = `${SHOT_NAMES[flick.shot]} · ${Math.round(flick.power * 100)}%${side}`;
  vibrate(25);
  beep(320, 35, 0.05);
});
gestureEl.addEventListener('pointercancel', () => {
  drag = null;
  setPower(0);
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
  else enableSwipe("Scivola il dito in alto per colpire, in basso per lo slice; a destra o sinistra cambi l'angolo.", true);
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

if (room) {
  link = createPhoneLink(room, getCid(), { onStatus, onWelcome, onState });
  setConn('Connessione…', 'connecting');
} else {
  startBtn.disabled = true;
  swipeBtn.disabled = true;
  setConn('Senza stanza', 'waiting');
}
updateHint();
