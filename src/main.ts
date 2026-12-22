// Entry point: collect input (keyboard + phone), step the match sim with a fixed accumulator, then render interpolated.
import * as THREE from 'three';
import './style.css';
import { DT } from './sim/ball.ts';
import { drainMatchEvents, MatchRewindBuffer, newMatchState, stepMatch, type MatchEvent } from './sim/match.ts';
import { AI_X, isDifficulty } from './sim/ai.ts';
import { createStage } from './render/scene.ts';
import { createCourt } from './render/court.ts';
import { createBallView } from './render/ball.ts';
import { createPlayerView } from './render/player.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createHud, feedbackForMatchEvent, scoreTexts, type FeedbackTone } from './ui/hud.ts';
import { createPairing } from './ui/pairing.ts';
import { createLink } from './net/link.ts';
import { nowMs } from './net/clock.ts';
import { AI, NET, PLAYER } from './config.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

const stage = createStage(canvas);
stage.scene.add(createCourt());
const ballView = createBallView(stage.scene);
const playerView = createPlayerView(stage.scene, { x: PLAYER.x, facing: 1 });
const aiView = createPlayerView(stage.scene, { x: AI_X, facing: -1, shirt: 0xe4572e, racket: 0xf2c230 });
const keys = createKeyboard();
const hud = createHud();
const pairing = createPairing();

// Difficulty can be picked with ?difficolta=easy|normal|hard (default from config).
const diffParam = new URLSearchParams(location.search).get('difficolta') ?? '';
const difficulty = isDifficulty(diffParam) ? diffParam : AI.defaultDifficulty;
const match = newMatchState((Date.now() >>> 0) || 1, difficulty, 1);
const rewind = new MatchRewindBuffer();
const MAX_STEPS = 12;

// Swing peaks from the phone, on the PC clock (ms). They are judged at their peak time below.
const phonePeaks: number[] = [];
const link = createLink({
  onSwing: (t) => phonePeaks.push(t),
  onStatus: (s) =>
    pairing.update({
      state: s.state,
      room: s.room,
      controllerUrl: s.controllerUrl,
      phones: s.phones,
      slot: s.slot,
      message: s.message,
    }),
});

const timer = new THREE.Timer();
timer.connect(document);
let acc = 0;
let pendingSwing = false;
let pendingLead = 0;
let stateSentAt = -Infinity;

const sendState = (text: string | null, tone: FeedbackTone | 'none'): void => {
  const t = scoreTexts(match);
  link.sendState({ points: t.points, games: t.games, sets: t.sets, speedKmh: match.lastSpeedKmh, text, tone });
  stateSentAt = nowMs();
};

if (import.meta.env.DEV) {
  Object.assign(window, { renderer: stage.renderer, scene: stage.scene, match, rewind, link });
}

stage.renderer.setAnimationLoop(() => {
  timer.update();
  const frameDt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  const frameWall = nowMs();
  if (keys.consumeSwing()) {
    pendingSwing = true;
    pendingLead = 0;
  }

  // Phone swings: rewind to the phone's peak (capped) and start the swing with its sweet spot there.
  while (phonePeaks.length > 0) {
    const peak = phonePeaks.shift()!;
    const res = rewind.applySwingAt(match, peak, nowMs(), NET.rewindMs);
    if (res !== 'applied') {
      pendingSwing = true;
      pendingLead = PLAYER.swing.contactSweet;
    }
  }

  const accStart = acc + frameDt;
  let steps = 0;
  while (accStart - steps * DT >= DT && steps < MAX_STEPS) {
    const input = { move: keys.move(), swing: pendingSwing, swingLead: pendingLead };
    pendingSwing = false;
    pendingLead = 0;
    stepMatch(match, input, DT);
    steps++;
    // Wall time at the end of this step, for the rewind history.
    rewind.record(frameWall - (accStart - steps * DT) * 1000, input, match);
  }
  acc = accStart - steps * DT;
  if (steps === MAX_STEPS) acc = 0;

  // Render between the previous and current sim state.
  const alpha = acc / DT;
  const b = match.ball;
  const pb = match.prev;
  ballView.update(pb.p.x + (b.p.x - pb.p.x) * alpha, pb.p.y + (b.p.y - pb.p.y) * alpha, pb.p.z + (b.p.z - pb.p.z) * alpha);
  playerView.update(match.playerZ, match.swingT);
  aiView.update(match.ai.z, match.ai.swingT);

  const events: MatchEvent[] = drainMatchEvents(match);
  hud.onEvents(events);
  hud.update(match);

  // Tell the phone the score and the last feedback (heartbeat has no text, so it never re-triggers feedback).
  let fb: { text: string; tone: FeedbackTone } | null = null;
  for (const e of events) fb = feedbackForMatchEvent(e) ?? fb;
  if (fb) sendState(fb.text, fb.tone);
  else if (nowMs() - stateSentAt >= NET.stateMs) sendState(null, 'none');

  stage.renderer.render(stage.scene, stage.camera);
});
