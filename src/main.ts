// Entry point: collect input (keyboard + phone), step the match sim with a fixed accumulator, then render interpolated.
import * as THREE from 'three';
import './style.css';
import { DT, isSurfaceName, type SurfaceName } from './sim/ball.ts';
import { drainMatchEvents, newMatchState, stepMatch } from './sim/match.ts';
import { MatchRewindBuffer } from './sim/matchRewind.ts';
import type { MatchEvent } from './sim/matchTypes.ts';
import { AI_X, isDifficulty } from './sim/ai.ts';
import { createStage } from './render/scene.ts';
import { createCourt } from './render/court.ts';
import { createBallView } from './render/ball.ts';
import { createPlayerView } from './render/player.ts';
import { RACKETS } from './render/racket.ts';
import { dressCourt } from './render/court.ts';
import { dressStadium, type StadiumView } from './render/stadium.ts';
import { dressNature } from './render/nature.ts';
import { dressBleachers } from './render/bleachers.ts';
import { applyVenue } from './render/venue.ts';
import { createEffects } from './render/effects.ts';
import type { Mood } from './render/anim.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createHud, feedbackForMatchEvent, scoreTexts, type FeedbackTone } from './ui/hud.ts';
import { createPairing } from './ui/pairing.ts';
import { createLink } from './net/link.ts';
import { nowMs } from './net/clock.ts';
import { AI, NET, PLAYER } from './config.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

const stage = createStage(canvas);
const base = import.meta.env.BASE_URL;
const query = new URLSearchParams(location.search);
// Court surface: ?superficie=terra|erba|indoor|outdoor (default outdoor cement).
const surfaceParam = (query.get('superficie') ?? '').toLowerCase();
const surface: SurfaceName =
  surfaceParam === 'terra' || surfaceParam === 'clay' ? 'clay'
  : surfaceParam === 'erba' || surfaceParam === 'grass' ? 'grass'
  : surfaceParam === 'indoor' ? 'indoor'
  : 'hard';
const court = createCourt(surface);
stage.scene.add(court);
applyVenue(stage, court, surface);
const fx = createEffects(stage.scene, surface);
// Imported rackets and ball (see assets/CREDITS.md); pick others with ?racchetta=<id>&avversaria=<id>&palla=<id>&sedia=sketchfab.
// Defaults chosen from the preview: player sf-yanez, opponent sf-rhcreations, ball sf-cecile.
const racketFor = (id: string | null, color: number, fallback: string): { racket: number; racketUrl?: string } => {
  const model = RACKETS.find((r) => r.id === id) ?? RACKETS.find((r) => r.id === fallback) ?? RACKETS[0];
  return model.file ? { racket: color, racketUrl: `${base}models/rackets/${model.file}` } : { racket: color };
};
const ballModel = {
  mint67: 'ball-mint67.glb', grab3d: 'ball-grab3d.glb', '3dassets': 'ball-3dassets.glb',
  'sf-tentrox': 'ball-sf-tentrox.glb', 'sf-cecile': 'ball-sf-cecile.glb', 'sf-simple': 'ball-sf-simple.glb', 'sf-arman': 'ball-sf-arman.glb',
}[query.get('palla') ?? ''] ?? 'ball-sf-cecile.glb';
// Umpire chair: Mint by default, the Sketchfab one with ?sedia=sketchfab.
const chairFile = query.get('sedia') === 'sketchfab' ? 'umpire-chair/chair-sf.glb' : 'umpire-chair/chair-mint.glb';
// Stadium kit from Sketchfab (CC BY 4.0, see assets/CREDITS.md); ?stadio=0 turns it off.
const stadiumOn = query.get('stadio') !== '0';
const stadiumPromise: Promise<StadiumView | null> = stadiumOn ? dressStadium(court, base, surface === 'indoor') : Promise.resolve(null);
// Real grass tufts and clay soil models for the grass and clay courts (CC BY 4.0, see assets/CREDITS.md).
const naturePromise = dressNature(court, base, surface);
// Arena bleachers (Sketchfab, CC BY 4.0) as a complete ring around every outdoor court.
const groundColor = surface === 'clay' ? 0x4d3324 : surface === 'grass' ? 0x2c5230 : 0x23443a;
const bleachersPromise = surface === 'indoor' ? Promise.resolve() : dressBleachers(court, base, groundColor);
// Realistic human models (CC0, see assets/CREDITS.md). Same skeleton and poses for both players.
const [ballView, playerView, aiView, , stadiumView, , ] = await Promise.all([
  createBallView(stage.scene, `${base}models/balls/${ballModel}`),
  createPlayerView(stage.scene, { x: PLAYER.x, facing: 1, url: `${base}models/player.glb`, ...racketFor(query.get('racchetta'), 0x1b6fd1, 'sf-yanez') }),
  createPlayerView(stage.scene, { x: AI_X, facing: -1, url: `${base}models/opponent.glb`, ...racketFor(query.get('avversaria'), 0xf2c230, 'sf-rhcreations') }),
  dressCourt(court, base, chairFile),
  stadiumPromise,
  naturePromise,
  bleachersPromise,
]);
void isSurfaceName; // (type guard kept exported by the sim for callers)
const keys = createKeyboard();
const hud = createHud();
const pairing = createPairing();

// Difficulty can be picked with ?difficolta=easy|normal|hard (default from config).
const diffParam = query.get('difficolta') ?? '';
const difficulty = isDifficulty(diffParam) ? diffParam : AI.defaultDifficulty;
const match = newMatchState((Date.now() >>> 0) || 1, difficulty, 1, surface);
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
// Character moods after a point: the character only follows what the sim decided.
let moods: { player: Mood; ai: Mood; t: number } = { player: 'none', ai: 'none', t: 0 };

const sendState = (text: string | null, tone: FeedbackTone | 'none'): void => {
  const t = scoreTexts(match);
  link.sendState({ points: t.points, games: t.games, sets: t.sets, speedKmh: match.lastSpeedKmh, text, tone });
  stateSentAt = nowMs();
};

if (import.meta.env.DEV) {
  Object.assign(window, { renderer: stage.renderer, scene: stage.scene, camera: stage.camera, match, rewind, link, surface, fx, views: { player: playerView, ai: aiView, stadium: stadiumView }, rackets: RACKETS });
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
  const bx = pb.p.x + (b.p.x - pb.p.x) * alpha;
  const by = pb.p.y + (b.p.y - pb.p.y) * alpha;
  const bz = pb.p.z + (b.p.z - pb.p.z) * alpha;
  ballView.update(bx, by, bz);
  fx.update({ x: bx, y: by, z: bz, vy: b.v.y, prevVy: pb.v.y, prevY: pb.p.y, speed: Math.hypot(b.v.x, b.v.z), dt: frameDt, camera: stage.camera });
  const events: MatchEvent[] = drainMatchEvents(match);
  for (const e of events) {
    if (e.type === 'point') {
      moods = { player: e.winner === 0 ? 'celebrate' : 'down', ai: e.winner === 1 ? 'celebrate' : 'down', t: match.t };
    }
  }
  // Moods only show while the ball is dead; a new point brings everyone back to ready.
  if (match.phase === 'serve' || match.phase === 'serveFlight' || match.phase === 'rally') moods = { ...moods, player: 'none', ai: 'none' };
  const inPlay = match.phase === 'serveFlight' || match.phase === 'rally';
  const ball = match.ball;
  const moodT = match.t - moods.t;
  playerView.update({
    t: match.t,
    z: match.playerZ,
    swingT: match.swingT,
    serveT: match.phase === 'serve' && match.score.server === 0 ? match.serveT : -1,
    ball: ball.p,
    incoming: inPlay && match.lastHitBy === 1 && ball.v.x < 0,
    mood: moods.player,
    moodT,
  });
  aiView.update({
    t: match.t,
    z: match.ai.z,
    swingT: match.ai.swingT,
    serveT: match.phase === 'serve' && match.score.server === 1 ? match.ai.serveT : -1,
    ball: ball.p,
    incoming: inPlay && match.lastHitBy === 0 && ball.v.x > 0,
    mood: moods.ai,
    moodT,
  });

  stadiumView?.update(frameDt);

  hud.onEvents(events);
  hud.update(match);

  // Tell the phone the score and the last feedback (heartbeat has no text, so it never re-triggers feedback).
  let fb: { text: string; tone: FeedbackTone } | null = null;
  for (const e of events) fb = feedbackForMatchEvent(e) ?? fb;
  if (fb) sendState(fb.text, fb.tone);
  else if (nowMs() - stateSentAt >= NET.stateMs) sendState(null, 'none');

  stage.renderer.render(stage.scene, stage.camera);
});
