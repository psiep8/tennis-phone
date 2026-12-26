// Entry point: collect input (keyboard + phone), step the match sim with a fixed accumulator, then render interpolated.
import * as THREE from 'three';
import './style.css';
import { DT, type SurfaceName } from './sim/ball.ts';
import { drainMatchEvents, newMatchState, stepMatch } from './sim/match.ts';
import type { StrokeName } from './sim/stroke.ts';
import { MatchRewindBuffer } from './sim/matchRewind.ts';
import type { MatchEvent, MatchInput, NetPing } from './sim/matchTypes.ts';
import { aimTarget } from './sim/matchShots.ts';
import { AI_X, type Difficulty } from './sim/ai.ts';
import { createStage, type Stage } from './render/scene.ts';
import { createPost } from './render/post.ts';
import { createQualityControl } from './render/quality.ts';
import { createCourt, dressCourt } from './render/court.ts';
import { createBallView } from './render/ball.ts';
import { createContactShadows } from './render/contactShadow.ts';
import { boardRows } from './render/clubBoard.ts';
import { createPlayerView } from './render/player.ts';
import { PLAYER_RACKET_ID, RACKETS } from './render/racket.ts';
import { dressAudience, type StadiumView } from './render/stadium.ts';
import { dressNature } from './render/nature.ts';
import { dressVenue } from './render/stands.ts';
import { venueFor } from './render/venues/index.ts';
import { applyVenue } from './render/venue.ts';
import { dressSky } from './render/sky.ts';
import { dressApron, loadPbr } from './render/pbr.ts';
import { dressBackdrop } from './render/backdrop.ts';
import { dressCourtside } from './render/courtside.ts';
import { dressFloorDetail } from './render/floorDetail.ts';
import { chairFor } from './render/courtsideKit.ts';
import { createEffects } from './render/effects.ts';
import {
  applyCamera,
  applyReplayCamera,
  CAMERA_MODES,
  REPLAY_SHOTS,
  REPLAY_LABEL,
  TV_SHOTS,
  TvCamera,
  type CameraMode,
  type ReplayShot,
  type TvShot,
} from './render/cameras.ts';
import { Director } from './render/director.ts';
import type { Mood } from './render/anim.ts';
import { createGameAudio } from './audio/game-audio.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createHud, feedbackForMatchEvent, scoreboardNames, scoreTexts, tvUiHidden, type FeedbackTone } from './ui/hud.ts';
import { createPairing } from './ui/pairing.ts';
import { createMenuView } from './ui/menuView.ts';
import { createCreatorView } from './ui/creatorView.ts';
import { loadCharacter, saveCharacter, RACKET_COLORS, modelOf } from './character/character.ts';
import { choicesFromQuery, menuUrl, MENU_KEY_BY_CODE, type MenuChoices, type MenuCommand } from './ui/menu.ts';
import { createLink, type LinkSwing } from './net/link.ts';
import { nowMs } from './net/clock.ts';
import type { SwingType } from './net/protocol.ts';
import { missingPhones, needAtStart, notePhonePresent, skipSlot0, type PhoneNeed } from './net/presence.ts';
import { MATCH, NET, PLAYER, QUALITY, RENDER, SHOT, STAMINA } from './config.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

// three.js needs WebGL2: if the browser cannot create it, say so plainly instead of leaving a black page.
let stage: Stage;
try {
  stage = createStage(canvas);
} catch (err) {
  const m = document.querySelector<HTMLDivElement>('#message');
  if (m) {
    m.textContent = 'Questo browser non riesce ad avviare la grafica 3D (WebGL2). Aggiorna Chrome, Edge o Firefox, oppure attiva l’accelerazione hardware nelle impostazioni del browser.';
    m.dataset.tone = 'bad';
    // The popup style is one big short line (score calls): wrap this longer note instead.
    m.style.cssText = 'white-space:normal;width:max-content;max-width:min(760px,90vw);font-size:clamp(18px,2.4vw,30px);line-height:1.35;text-align:center;padding:18px 26px;border-radius:14px;background:rgba(10,14,24,0.82);';
    m.classList.add('show');
  }
  throw err;
}
const post = createPost(stage);
const base = import.meta.env.BASE_URL;
const query = new URLSearchParams(location.search);
// Start choices from the address: ?giocatori=2, ?difficolta=easy|normal|hard, ?superficie=terra|erba|indoor|outdoor,
// ?qualita=bassa|media|alta|ultra (quality "auto" = picked from the first seconds of frame time; ultra only by hand). The TV menu can change them.
const startChoices = choicesFromQuery(location.search);
const forcedQuality = startChoices.quality === 'auto' ? null : startChoices.quality;
const ballChoice = startChoices.ball; // G4: readable ball (12 cm) or the real 6.7 cm ball
const ballRadius = ballChoice === 'real' ? RENDER.ballRealRadius : RENDER.ballVisualRadius;
const surface: SurfaceName = startChoices.surface;
const courtView = createCourt(surface);
const court = courtView.group;
const netView = courtView.net; // net, tape and posts: they bend when the ball hits them
stage.scene.add(court);
applyVenue(stage, court, surface);
const fx = createEffects(stage.scene, surface);
const contactShadows = createContactShadows(stage.scene); // G6: soft contact shadow under both players
// F4: ground mark of the aimed target, shown while charging a shot on Easy and Normal (not on Hard).
const aimMark = new THREE.Mesh(
  new THREE.RingGeometry(0.24, 0.36, 40),
  new THREE.MeshBasicMaterial({ color: 0xffe66b, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }),
);
aimMark.rotation.x = -Math.PI / 2;
aimMark.position.y = 0.022;
aimMark.renderOrder = 3;
aimMark.visible = false;
stage.scene.add(aimMark);
const audio = createGameAudio(base, surface);
// Imported rackets and ball (see assets/CREDITS.md); pick others with ?racchetta=<id>&avversaria=<id>&palla=<id>&sedia=sketchfab.
// Defaults chosen from the preview: player sf-yanez (real GLB, its frame takes the colour chosen in the creator),
// opponent sf-rhcreations, ball sf-cecile.
const racketFor = (id: string | null, color: number, fallback: string): { racket: number; racketUrl: string } => {
  // A1: always a real racket GLB (no racket drawn by code); an unknown id falls back to the real default.
  const model = RACKETS.find((r) => r.id === id) ?? RACKETS.find((r) => r.id === fallback) ?? RACKETS[0]!;
  return { racket: color, racketUrl: `${base}models/rackets/${model.file}` };
};
const ballModel = {
  mint67: 'ball-mint67.glb', grab3d: 'ball-grab3d.glb', '3dassets': 'ball-3dassets.glb',
  'sf-tentrox': 'ball-sf-tentrox.glb', 'sf-cecile': 'ball-sf-cecile.glb', 'sf-simple': 'ball-sf-simple.glb', 'sf-arman': 'ball-sf-arman.glb',
}[query.get('palla') ?? ''] ?? 'ball-sf-cecile.glb';
// Umpire chair: each venue has its own (courtsideKit.ts); ?sedia=sketchfab|mint forces a model.
const chair = chairFor(surface, query.get('sedia'));
// Each surface has its own venue (stands around the court, floodlights, scoreboard), from Sketchfab CC BY 4.0 models.
// ?stadio=0 turns stands and spectators off.
const stadiumOn = query.get('stadio') !== '0';
// Real grass tufts and clay soil models for the grass and clay courts (CC BY 4.0, see assets/CREDITS.md).
const naturePromise = dressNature(court, base, surface);
// Sky and materials (MD 3.5): the HDRI photo is the visible sky and the image-based light; PBR textures dress
// the bowl (stands.ts loads the same library once) and the concrete apron round the court.
const skyPromise = dressSky(stage, base, surface);
const pbrPromise = loadPbr(base).then((lib) => dressApron(court, lib, surface));
// Distant scenery (hills, mountains, village, night city; CC BY 4.0) so non-cement venues never float in the void.
const backdropPromise = dressBackdrop(stage.scene, base, surface, skyPromise);
// Courtside dressing: benches, umbrellas, planters, TV camera, ball kids and neutral boards (Sketchfab CC BY 4.0).
const courtsidePromise = dressCourtside(court, base, surface);
// Realistic human models (Renderpeople and others, see assets/CREDITS.md). Same skeleton and poses for both players.
// Mocap strokes in the match; ?pose=vecchie keeps the old three-point poses.
const mocapUrl = query.get('pose') === 'vecchie' ? undefined : `${base}mocap/strokes.json`;
const gaitUrl = mocapUrl ? `${base}mocap/gait.json` : undefined; // M4 run clips
const backhandHands = query.get('rovescio') === '1' ? 1 : 2;
// F10: the player's character is a real Grab3D model (saved by the creator in localStorage); the opponent keeps opponent.glb.
const profile = loadCharacter();
const playerModel = modelOf(profile);
// The MPFB athletes (characters/athlete-*.glb) deform badly with the mocap retargeter (arms behind the back,
// skin through the clothes): until they are fixed the defaults are the Grab3D models, which pose correctly.
// ?atleta=mpfb loads them again, to compare while fixing.
const mpfb = query.get('atleta') === 'mpfb';
const playerFile = mpfb ? 'characters/athlete-m.glb' : playerModel.file;
const opponentFile = mpfb ? 'characters/athlete-o.glb' : 'opponent.glb';
// Tappa 2: KTX2 asphalt photo base + state map on the cement floors, loading in parallel with the models.
const floorDetailPromise = dressFloorDetail(court, base, stage.renderer, surface);
const [ballView, playerView, aiView, , venueView, natureView] = await Promise.all([
  createBallView(stage.scene, `${base}models/balls/${ballModel}`, ballRadius),
  createPlayerView(stage.scene, { x: PLAYER.x, facing: 1, url: `${base}models/${playerFile}`, backhand: backhandHands, mocapUrl, gaitUrl, tint: playerModel.skin, ...racketFor(query.get('racchetta'), parseInt(RACKET_COLORS[profile.racket]!.slice(1), 16), PLAYER_RACKET_ID) }),
  createPlayerView(stage.scene, { x: AI_X, facing: -1, url: `${base}models/${opponentFile}`, backhand: backhandHands, mocapUrl, gaitUrl, ...racketFor(query.get('avversaria'), 0xf2c230, 'sf-rhcreations') }),
  dressCourt(court, base, chair.file, chair.tint, surface),
  stadiumOn ? dressVenue(court, base, surface) : Promise.resolve({ slots: [], crowdDim: undefined, flashes: undefined, fans: undefined, bench: undefined, board: undefined }),
  naturePromise,
  backdropPromise,
  courtsidePromise,
  pbrPromise,
]);
const floorDetail = await floorDetailPromise;
const stadiumView: StadiumView | null = stadiumOn
  ? await dressAudience(court, base, venueView.slots, forcedQuality ?? 'media', { dim: venueView.crowdDim, flashes: venueView.flashes, colors: venueView.fans, bench: venueView.bench })
  : null;
// Quality can change at runtime (auto pick, button, key Q): update renderer, bloom, crowd, grass tufts and clay marks.
const quality = createQualityControl(forcedQuality, (tier) => {
  stage.setQuality(tier);
  post.setTier(tier); // render chain of the tier: plain / N8AO / N8AO + TAA + bloom (post.ts)
  stadiumView?.setQuality(tier);
  natureView.setTufts(QUALITY[tier].tufts);
  fx.setMarks(QUALITY[tier].clayMarks);
});
const keys = createKeyboard();
// Two players: ?giocatori=2 or the TV menu — the far player (1) is a second human on phone slot 1 instead of the AI.
let twoPlayer = startChoices.players === 2;
const hud = createHud(twoPlayer);
const pairing = createPairing();
// Hint line under the score: keyboard controls for player 1; in two-player mode the far player uses the second phone.
function updateHint(): void {
  const hint = document.querySelector<HTMLElement>('#hint');
  if (!hint) return;
  hint.textContent = twoPlayer
    ? '2 giocatori · Giocatore 1 (vicino): telefono o tastiera · Giocatore 2 (lontano): secondo telefono con lo stesso QR · 1–4 viste · 0 regia TV · R replay'
    : '← → ↑ ↓ muovi · Tieni premuto Spazio/J/K/L/I e mira con le frecce, rilascia per colpire · 1–4 viste · 0 regia TV · R replay';
}
updateHint();
// Tappa 3: in play the TV hides bottom bar, hints, clock and phone panel; the H key (or ?comandi=1) shows them again.
let showUi = query.get('comandi') === '1';
const menuView = createMenuView(onMenuCommand); // TV menu: setup at start, screen at the end of the match, phone pause
const creatorView = createCreatorView(); // F10: character creator screen on top of the setup menu
let phoneNeed: PhoneNeed = [false, false]; // phone slots the running match waits for while they are missing
let pauseKey = ''; // last phone-pause screen shown (missing slots + mode): rebuilt only when it changes

// ---- Camera views (far / medium / close / POV) and slow-motion replays ----
const REPLAY_SPEED = 0.35; // slow motion: recorded time advances at 35%
const REC_N = 1200; // history ring: 5 s at 240 Hz
const REC_WINDOW = 440; // replay window: about 1.8 s of play
/** One recorded sim step (everything the views need to show it again). */
type Rec = {
  bx: number; by: number; bz: number; bvx: number; bvy: number; bvz: number;
  px: number; pz: number; az: number; ax: number; pSw: number; aSw: number; pSv: number; aSv: number; hitBy: number; inPlay: number; t: number;
  pStroke: StrokeName; aStroke: StrokeName;
  npId: number; npKind: NetPing['kind'] | ''; npZ: number; npY: number; npSide: number; npSpeed: number; // net contact (for the replay)
};
const hist: Rec[] = Array.from({ length: REC_N }, () => ({
  bx: 0, by: 0, bz: 0, bvx: 0, bvy: 0, bvz: 0, px: PLAYER.x, pz: 0, az: 0, ax: AI_X, pSw: -1, aSw: -1, pSv: -1, aSv: -1, hitBy: -1, inPlay: 0, t: 0,
  pStroke: 'forehand', aStroke: 'forehand',
  npId: 0, npKind: '', npZ: 0, npY: 0, npSide: 1, npSpeed: 0,
}));
let histN = 0;
const recordStep = (): void => {
  const r = hist[histN % REC_N];
  const b = match.ball;
  const serving = match.phase === 'serve';
  r.bx = b.p.x; r.by = b.p.y; r.bz = b.p.z;
  r.bvx = b.v.x; r.bvy = b.v.y; r.bvz = b.v.z;
  r.px = match.playerX;
  r.pz = match.playerZ;
  r.az = match.ai.z;
  r.ax = match.ai.x;
  r.pSw = match.swingT;
  r.aSw = match.ai.swingT;
  r.pStroke = match.swingStroke;
  r.aStroke = match.aiStroke;
  r.pSv = serving && match.score.server === 0 ? match.serveT : -1;
  r.aSv = serving && match.score.server === 1 ? match.ai.serveT : -1;
  r.hitBy = match.lastHitBy ?? -1;
  r.inPlay = match.phase === 'serveFlight' || match.phase === 'rally' ? 1 : 0;
  r.t = match.t;
  const np = match.netPing;
  r.npId = np.id; r.npKind = np.id ? np.kind : ''; r.npZ = np.z; r.npY = np.y; r.npSide = np.side; r.npSpeed = np.speed;
  histN++;
};
let camMode: CameraMode = 'lontana';
// Tappa 3: one fixed view chosen by the player (keys 1-4/C or ?vista=...) is the default. The automatic TV direction
// is optional: key 0/T, the "Regia TV" button, ?regia=tv or ?tv=alta|bassa|spalla (pinned shot for measures).
let regia: 'tv' | 'manuale' = 'manuale';
const tvCam = new TvCamera();
const director = new Director();
const tvParam = (query.get('tv') ?? '').toLowerCase(); // ?tv=alta|bassa|spalla pins a TV shot (measures and screenshots)
const tvPin: TvShot | null = (TV_SHOTS as string[]).includes(tvParam) ? (tvParam as TvShot) : null;
const viewButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('#views button[data-view]'));
const regiaBtn = document.querySelector<HTMLButtonElement>('#regia-btn');
const replayBtn = document.querySelector<HTMLButtonElement>('#replay-btn')!;
const replayBanner = document.querySelector<HTMLElement>('#replay-banner')!;
const replayShotEl = document.querySelector<HTMLElement>('#replay-shot')!;
function updateViewButtons(): void {
  const manual = regia === 'manuale';
  viewButtons.forEach((b) => b.classList.toggle('on', manual && b.dataset.view === camMode));
  regiaBtn?.classList.toggle('on', !manual);
}
function setCamMode(m: CameraMode): void {
  camMode = m;
  regia = 'manuale';
  updateViewButtons();
}
function setRegia(r: 'tv' | 'manuale'): void {
  regia = r;
  if (r === 'tv') tvCam.cut(tvPin ?? director.current); // back to TV: start from the right shot at once
  updateViewButtons();
}
viewButtons.forEach((b) => b.addEventListener('click', () => setCamMode(b.dataset.view as CameraMode)));
regiaBtn?.addEventListener('click', () => setRegia(regia === 'tv' ? 'manuale' : 'tv'));
type ReplayState = { from: number; to: number; cursor: number; shot: ReplayShot };
let replay: ReplayState | null = null;
let replayShotIdx = 0;
let lastLiveNet = 0; // last net contact already played live (match.netPing.id)
let lastReplayNet = 0; // last net contact already played in the slow-motion replay
function startReplay(shot?: ReplayShot): void {
  if (histN < 30) return;
  const to = histN;
  const from = Math.max(0, to - Math.min(REC_WINDOW, histN));
  if (to - from < 30) return;
  const s = shot ?? REPLAY_SHOTS[replayShotIdx % REPLAY_SHOTS.length]!;
  replayShotIdx++;
  replay = { from, to, cursor: from, shot: s };
  lastReplayNet = from > 0 ? hist[(from - 1) % REC_N]!.npId : 0; // only contacts inside the replay window play
  replayShotEl.textContent = REPLAY_LABEL[s];
  replayBanner.classList.add('show');
  replayBtn.classList.add('on');
}
function stopReplay(): void {
  replay = null;
  lastLiveNet = match.netPing.id; // whatever happened during the replay is not played again live
  replayBanner.classList.remove('show');
  replayBtn.classList.remove('on');
}
/** Play a net contact recorded in the replay history (step r). */
function replayNet(r: Rec): void {
  lastReplayNet = r.npId;
  if (r.npKind === '') return;
  netView.hit({ id: r.npId, kind: r.npKind, z: r.npZ, y: r.npY, side: r.npSide < 0 ? -1 : 1, speed: r.npSpeed });
}
replayBtn.addEventListener('click', () => (replay ? stopReplay() : startReplay()));
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (creatorView.open) {
    // Character creator: arrows, Enter and OK from the phone drive it; Esc cancels without saving.
    const mk = MENU_KEY_BY_CODE[e.code];
    if (mk) {
      e.preventDefault();
      creatorView.key(mk);
    } else if (e.code === 'Escape') {
      e.preventDefault();
      creatorView.cancel();
    }
    return;
  }
  if (menuView.open) {
    // While the TV menu is open the arrows and Enter drive it, like the phone's "Menu TV" pad.
    const mk = MENU_KEY_BY_CODE[e.code];
    if (mk) {
      e.preventDefault();
      menuView.key(mk);
    }
    return;
  }
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (digit >= 0) setCamMode(CAMERA_MODES[digit]!);
  else if (e.code === 'KeyC') setCamMode(CAMERA_MODES[(CAMERA_MODES.indexOf(camMode) + 1) % CAMERA_MODES.length]!);
  else if (e.code === 'Digit0' || e.code === 'KeyT') setRegia('tv');
  else if (e.code === 'KeyH') showUi = !showUi; // show or hide bar, hints, clock and phone panel while playing
  else if (e.code === 'KeyR') {
    if (replay) stopReplay();
    else startReplay();
  }
});
const vistaParam = (query.get('vista') ?? '').toLowerCase();
if ((CAMERA_MODES as string[]).includes(vistaParam)) setCamMode(vistaParam as CameraMode);
else if ((query.get('regia') ?? '').toLowerCase() === 'tv' || tvPin !== null) setRegia('tv');
else setRegia('manuale');

// Difficulty for a one-player match: ?difficolta=easy|normal|hard (default from config) or the TV menu.
let difficulty: Difficulty = startChoices.difficulty;
const match = newMatchState((Date.now() >>> 0) || 1, difficulty, 1, surface, twoPlayer);
// Backhand animation hands: ?rovescio=1|2 (default two hands).
match.backhand = query.get('rovescio') === '1' ? 1 : 2;
const rewind = new MatchRewindBuffer();
const MAX_STEPS = 12;

// Swings from the phone, with their peak on the PC clock (ms). They are judged at their peak time below.
// The swing is replayed from 0.13 s before the peak, so the ball can be met before the peak (aims left) or after it (aims right).
const phoneSwings: LinkSwing[] = [];
const link = createLink({
  onSwing: (sw) => phoneSwings.push(sw),
  onKey: (k) => (creatorView.open ? creatorView.key(k) : menuView.key(k)), // phone "Menu TV" pad: menu or creator
  onStatus: (s) => {
    // A phone that answers again is a phone the match waits for again (slot 1 only matters in two-player mode).
    phoneNeed = notePhonePresent(phoneNeed, twoPlayer, s.slots);
    pairing.update({
      state: s.state,
      room: s.room,
      controllerUrl: s.controllerUrl,
      phones: s.phones,
      slot: s.slot,
      message: s.message,
    });
  },
});
// Initial needs: a direct start (?avvio=1) in two-player mode waits for both phones from the first frame.
phoneNeed = needAtStart(twoPlayer, link.status().slots);

const timer = new THREE.Timer();
timer.connect(document);
let acc = 0;
let pendingSwing = false;
let pendingLead = 0;
let pendingShot: SwingType = 'topspin';
let pendingHoldMs = 0; // F4: hold time of the released keyboard shot key (sets the power)
let pendingPower: number | undefined; // F7: power and direction offset of a phone swing that starts now (peak was now or later)
let pendingAimX: number | undefined;
let pendingAimY: number | undefined;
let pendingTimingAim = false; // F7: phone swing: the timing aims (MD)
let pendingSwing2 = false; // second phone (player 1) swing when the rewind could not apply it
let pendingLead2 = 0;
let pendingShot2: SwingType = 'topspin';
let pendingPower2: number | undefined;
let pendingAimX2: number | undefined;
let pendingAimY2: number | undefined;
let pendingTimingAim2 = false;
let stateSentAt = -Infinity;
// Character moods after a point: the character only follows what the sim decided.
let moods: { player: Mood; ai: Mood; t: number } = { player: 'none', ai: 'none', t: 0 };
let rallyHits = 0; // hits in the current rally: drives crowd murmur and cheer size
let lastPx = match.playerX; // previous player x and z, for footsteps
let lastPz = match.playerZ;
let lastAiZ = match.ai.z; // previous far player z, for footsteps in two-player mode
// F9: slide dust and skid mark (live only) for both human players: remembers where each slide began.
const slideFx = [false, false];
const slideFxX = [0, 0];
const slideFxZ = [0, 0];
const footX = [0, 0]; // last footfall stamped on the floor state map (Tappa 2)
const footZ = [0, 0];
// The match waits while the TV menu or the phone-pause screen is open (menuView.open).
let overAt = -1; // PC clock time when the end-of-match screen opens (after celebration and slow-motion replay)

// Score and feedback for the phones. Slot 0 reads for player 0; in two-player mode slot 1 reads for player 1 and gets
// `second` as its feedback line (no line when missing).
const sendState = (text: string | null, tone: FeedbackTone | 'none', second?: { text: string | null; tone: FeedbackTone | 'none' }): void => {
  const partsFor = (me: 0 | 1) => {
    const t = scoreTexts(match, me);
    return { points: t.points, games: t.games, sets: t.sets, speedKmh: match.lastSpeedKmh };
  };
  const first = { ...partsFor(0), text, tone };
  if (twoPlayer) link.sendState(first, { ...partsFor(1), text: second?.text ?? null, tone: second?.tone ?? 'none' });
  else link.sendState(first);
  stateSentAt = nowMs();
};

// ---- TV menu: setup at start (skipped with ?avvio=1) and choice at the end of the match ----
// ms after the match event: lets the celebration and the slow-motion replay play, then stops the match before
// the sim's own restart (MATCH.overPause) and opens the end-of-match screen.
const OVER_MENU_DELAY = MATCH.overPause * 1000 - 800;
// Line shown on the phones while the automatic phone pause is open (no tone: no beep, and it stays until cleared).
const PAUSE_TEXT = 'Partita in pausa';
const PAUSE_LINE = { text: PAUSE_TEXT, tone: 'none' } as const;

/** Choices the game is playing with right now (quality may also change with the Q key or the button). */
function currentChoices(): MenuChoices {
  return { players: twoPlayer ? 2 : 1, difficulty, surface, quality: quality.auto ? 'auto' : quality.current, ball: ballChoice };
}

/** Start or restart a match in place with these choices (same court). */
function resetMatch(c: MenuChoices): void {
  twoPlayer = c.players === 2;
  difficulty = c.difficulty;
  if (c.quality === 'auto') quality.autoPick();
  else quality.set(c.quality);
  hud.setMode(twoPlayer);
  updateHint();
  phoneNeed = needAtStart(twoPlayer, link.status().slots);
  pauseKey = '';
  Object.assign(match, newMatchState((Date.now() >>> 0) || 1, difficulty, 1, surface, twoPlayer));
  match.backhand = query.get('rovescio') === '1' ? 1 : 2;
  rewind.reset();
  histN = 0;
  stopReplay();
  director.reset();
  tvCam.reset();
  moods = { player: 'none', ai: 'none', t: 0 };
  rallyHits = 0;
  slideFx[0] = slideFx[1] = false;
  footX[0] = footX[1] = 1e9; // next rally: stamp the first step again
  pendingSwing = false;
  pendingSwing2 = false;
  pendingLead = 0;
  pendingLead2 = 0;
  pendingHoldMs = 0;
  pendingPower = undefined;
  pendingAimX = undefined;
  pendingAimY = undefined;
  pendingPower2 = undefined;
  pendingAimX2 = undefined;
  pendingAimY2 = undefined;
  pendingTimingAim = false;
  pendingTimingAim2 = false;
  phoneSwings.length = 0;
  lastPx = match.playerX;
  lastPz = match.playerZ;
  lastAiZ = match.ai.z;
  acc = 0;
  overAt = -1;
  stateSentAt = -Infinity;
  sendState(null, 'none');
}

/** The TV menu asked for something: start, rematch or back to the choices. */
function onMenuCommand(cmd: Exclude<MenuCommand, null>, choices: MenuChoices): void {
  if (cmd === 'character') {
    // F10: save the new character, then reload on the setup screen with the same choices so the avatar is rebuilt.
    creatorView.show((c) => {
      if (!c) return;
      saveCharacter(c);
      const u = new URLSearchParams(menuUrl(currentChoices(), location.search).slice(1));
      u.delete('avvio');
      location.search = `?${u.toString()}`;
    });
    return;
  }
  if (cmd === 'to-setup') {
    menuView.openSetup(currentChoices());
    return;
  }
  if (cmd === 'keyboard') {
    // Paused for a missing phone: go on with the keyboard (slot 0 no longer holds the match).
    phoneNeed = skipSlot0(phoneNeed);
    pauseKey = '';
    menuView.close();
    pairing.hold(false);
    sendState(null, 'none');
    return;
  }
  const use = cmd === 'rematch' ? currentChoices() : choices;
  if (use.surface !== surface || use.ball !== ballChoice) {
    // Another court: the venue is built at load, so reload with the new address (?avvio=1 skips this menu).
    location.search = menuUrl(use, location.search);
    return;
  }
  resetMatch(use);
  menuView.close();
}

/** End of the match: the replay has played; now offer "Rigioca" on the TV (OK on the phone restarts). */
function openOverMenu(): void {
  overAt = -1;
  stopReplay();
  const winner = match.score.winner ?? 0;
  const names = scoreboardNames(location.search, twoPlayer);
  const title = winner === 0 && !twoPlayer ? 'Hai vinto!' : `Ha vinto ${names[winner]}`;
  menuView.openOver(currentChoices(), title);
}

/**
 * Automatic pause: the match waits while a phone it needs is missing, and resumes by itself when the phones are back
 * in their slots. The QR panel stays visible above the menu, so a dropped phone reconnects with the same QR.
 */
function syncPhonePause(): void {
  const screen = menuView.screen;
  if (screen === 'setup' || screen === 'over') return; // those screens handle their own wait
  const missing = missingPhones(phoneNeed, link.status().slots);
  if (missing.length === 0) {
    if (screen === 'pause') {
      menuView.close();
      pauseKey = '';
      pairing.hold(false);
      sendState(null, 'none');
    }
    return;
  }
  const key = missing.join(',');
  if (screen === 'pause' && key === pauseKey) return; // already shown for these missing slots
  pauseKey = key;
  pairing.hold(true); // the QR must stay on screen to scan it again, even if another phone is still connected
  menuView.openPause(currentChoices(), missing, scoreboardNames(location.search, twoPlayer));
  sendState(PAUSE_TEXT, 'none', PAUSE_LINE);
}

// Start menu (skipped with ?avvio=1): the court is ready behind it and the match waits for "Inizia a giocare".
if (query.get('avvio') !== '1') menuView.openSetup(startChoices);

if (import.meta.env.DEV) {
  Object.assign(window, {
    renderer: stage.renderer, scene: stage.scene, camera: stage.camera, match, rewind, link, surface, fx, hud, post, quality, audio, menu: menuView, creator: creatorView, aimMark, keys,
    views: { player: playerView, ai: aiView, stadium: stadiumView, ball: ballView }, rackets: RACKETS, net: netView,
    // Development helper: pretend a phone in `slot` swung (same path as a real phone swing; opts: F7 power, calibrated
    // gesture direction (-1 left .. +1 right) and how long ago the peak was).
    swing: (slot: number, shot: SwingType = 'topspin', opts: { power?: number; dir?: number; agoMs?: number } = {}) =>
      phoneSwings.push({
        slot, t: nowMs() - (opts.agoMs ?? 0), shot, power: opts.power ?? 0.8, direction: opts.dir ?? 0, elevation: 0,
        aimX: 0, aimY: 0,
      }),
    cam: {
      setCamMode, setRegia, startReplay, stopReplay,
      get mode() { return camMode; },
      get regia() { return regia; },
      get replay() { return replay; },
      hist: () => histN,
      tv: tvCam, director,
    },
  });
  // Live mirror for debugging: twoPlayer changes when the TV menu switches mode in place.
  Object.defineProperty(window, 'twoPlayer', { get: () => twoPlayer, configurable: true });
}

stage.renderer.setAnimationLoop(() => {
  timer.update();
  const frameDt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  quality.tick(frameDt);
  const frameWall = nowMs();
  syncPhonePause(); // automatic pause for missing phones; closes itself when they are back
  const keyShot = keys.consumeSwing(); // released shot key (the swing request); read also in the menu
  const keyHoldMs = keys.holdMs(); // how long it was held (F4 power)
  const keyHeld = keys.heldShot(); // shot key currently held (F4 charge and aim)
  if (menuView.open) {
    phoneSwings.length = 0; // TV menu open: the match waits and phone swings are dropped
  } else {
    if (keyShot) {
      pendingSwing = true;
      pendingLead = 0;
      pendingShot = keyShot;
      pendingHoldMs = keyHoldMs;
    }

    // Phone swings: rewind to the phone's peak (capped) and replay from the swing start (0.13 s before the peak),
    // so its sweet-spot moment is the peak and the ball can be met either before it (aims left) or after it (aims right).
    // Slot 0 is the near player; in two-player mode slot 1 swings for the far player. Other slots have no racket.
    let phoneSwung = false;
    while (phoneSwings.length > 0) {
      const sw = phoneSwings.shift()!;
      const second = twoPlayer && sw.slot === 1;
      if (sw.slot !== 0 && !second) continue;
      // F7 (MD): the phone swing aims with its timing; the calibrated gesture direction adds at most 30% to the side.
      const dirAim = Math.min(1, Math.max(-1, sw.direction * SHOT.aim.dirAim));
      const spec = { shot: sw.shot, power: sw.power, aimX: dirAim, aimY: 0, timingAim: true };
      const nowSw = nowMs();
      const res = rewind.applySwingAt(match, sw.t, nowSw, NET.rewindMs, spec, second ? 1 : 0);
      if (res === 'applied') phoneSwung = true;
      else {
        // Peak now or later, or history too short: start the swing at the next step. If the peak is still ahead,
        // the swing starts earlier in its arc (lower lead), so the ball can also be met before the peak.
        const lead = Math.max(0, PLAYER.swing.contactSweet - Math.max(0, sw.t - nowSw) / 1000);
        if (second) {
          pendingSwing2 = true;
          pendingLead2 = lead;
          pendingShot2 = sw.shot;
          pendingPower2 = sw.power;
          pendingAimX2 = dirAim;
          pendingAimY2 = 0;
          pendingTimingAim2 = true;
        } else {
          pendingSwing = true;
          pendingLead = lead;
          pendingShot = sw.shot;
          pendingPower = sw.power;
          pendingAimX = dirAim;
          pendingAimY = 0;
          pendingTimingAim = true;
        }
      }
    }
    // A swing request ends the replay at once and gives control back to the live match.
    if (replay && (pendingSwing || pendingSwing2 || phoneSwung)) stopReplay();

    // With a phone on slot 0 the character moves by itself (Wii style); on the keyboard alone every move is manual.
    const phoneAuto = link.status().slots.includes(0);
    const accStart = acc + frameDt;
    let steps = 0;
    while (accStart - steps * DT >= DT && steps < MAX_STEPS) {
      // F4 keyboard: holding a shot key charges and aims (arrows steer the reticle, the player stands still);
      // releasing it swings. F7 phone: the swing itself carries its power (swing speed), its direction correction and
      // its timing aim; a phone never holds, so the arrows move the player. Without a hold the arrows move the player.
      const holding = keyHeld !== null;
      const input: MatchInput = {
        move: holding ? 0 : keys.move(),
        moveX: holding ? 0 : keys.moveX(),
        auto: phoneAuto,
        swing: pendingSwing,
        swingLead: pendingLead,
        shot: keyHeld ?? pendingShot,
        hold: holding,
        holdMs: pendingSwing ? pendingHoldMs : undefined,
        power: pendingSwing ? pendingPower : undefined,
        aimX: keyHeld !== null ? keys.move() : 0,
        aimY: keyHeld !== null ? keys.moveX() : 0,
        swingAimX: pendingSwing ? pendingAimX : undefined,
        swingAimY: pendingSwing ? pendingAimY : undefined,
        swingTimingAim: pendingSwing ? pendingTimingAim : false,
      };
      if (twoPlayer) {
        input.p2 = {
          swing: pendingSwing2, swingLead: pendingLead2, shot: pendingShot2, power: pendingPower2,
          aimX: pendingAimX2, aimY: pendingAimY2, timingAim: pendingTimingAim2,
        };
      }
      pendingSwing = false;
      pendingLead = 0;
      pendingShot = 'topspin';
      pendingHoldMs = 0;
      pendingPower = undefined;
      pendingAimX = undefined;
      pendingAimY = undefined;
      pendingTimingAim = false;
      pendingSwing2 = false;
      pendingLead2 = 0;
      pendingShot2 = 'topspin';
      pendingPower2 = undefined;
      pendingAimX2 = undefined;
      pendingAimY2 = undefined;
      pendingTimingAim2 = false;
      stepMatch(match, input, DT);
      steps++;
      // Wall time at the end of this step, for the rewind history.
      rewind.record(frameWall - (accStart - steps * DT) * 1000, input, match);
      recordStep();
    }
    acc = accStart - steps * DT;
    if (steps === MAX_STEPS) acc = 0;

    // Slow-motion replay clock: recorded time advances at REPLAY_SPEED.
    if (replay) {
      replay.cursor += (frameDt * REPLAY_SPEED) / DT;
      if (replay.cursor >= replay.to - 1) stopReplay();
    }
  }

  const events: MatchEvent[] = drainMatchEvents(match);
  let autoReplay = false;
  let cheer: { level: 0 | 1 | 2; strength: number } | null = null; // one cheer per batch: game/set/match replaces the point cheer
  for (const e of events) {
    if (e.type === 'hit') {
      rallyHits++;
      const shot = e.serve ? 'serve' : e.by === 0 ? match.swingShot : twoPlayer ? match.aiShot : 'topspin';
      audio.hit(shot, e.label, e.by === 0 || twoPlayer);
      // Tappa 3: light impact shake on the TV camera (it decays by itself in a fraction of a second).
      if (!replay) tvCam.kick(0.4 + 0.6 * Math.min(1, e.speedKmh / 150));
    } else if (e.type === 'call') {
      if (e.kind === 'let') audio.net('cord');
      else if (e.kind === 'net') audio.net('body');
    } else if (e.type === 'point') {
      moods = { player: e.winner === 0 ? 'celebrate' : 'down', ai: e.winner === 1 ? 'celebrate' : 'down', t: match.t };
      autoReplay = true;
      cheer = rallyHits >= 6 ? { level: 2, strength: 1.3 } : rallyHits >= 3 ? { level: 1, strength: 1.05 } : { level: 0, strength: 0.8 };
      rallyHits = 0;
    } else if (e.type === 'game' || e.type === 'set' || e.type === 'match') {
      cheer = { level: 2, strength: 1.4 };
      // End of the match: the slow-motion replay plays, then the TV menu offers "Rigioca".
      if (e.type === 'match') overAt = nowMs() + OVER_MENU_DELAY;
    }
  }
  // Net contact just happened live: the net dents, the tape dips or the post leans (in replay the recorded contacts play).
  if (!replay && match.netPing.id !== lastLiveNet) {
    lastLiveNet = match.netPing.id;
    netView.hit(match.netPing);
  }
  if (cheer) {
    audio.cheer(cheer.level);
    stadiumView?.cheer(cheer.strength);
  }
  if (overAt > 0 && nowMs() >= overAt && !menuView.open) openOverMenu();
  // Every point is shown again in slow motion; the replay ends on its own or as soon as the player swings again.
  if (autoReplay && !replay) startReplay();
  // Moods only show while the ball is dead; a new point brings everyone back to ready.
  if (match.phase === 'serve' || match.phase === 'serveFlight' || match.phase === 'rally') moods = { ...moods, player: 'none', ai: 'none' };
  const inPlay = match.phase === 'serveFlight' || match.phase === 'rally';
  const ball = match.ball;
  const moodT = match.t - moods.t;
  // F8: under 30 stamina the player bends over and breathes between points (dead ball and while waiting to serve).
  const tiredMood = (stamina: number, base: Mood): Mood =>
    (match.phase === 'dead' || match.phase === 'serve') && stamina < STAMINA.tiredAt && base !== 'celebrate' ? 'tired' : base;

  // F4: the aimed-target mark lives only on the live court, only while charging, and not on Hard.
  aimMark.visible = false;
  if (replay) {
    // ---- Replay frame: interpolate the recorded steps and use a cinematic camera ----
    const c = Math.min(replay.cursor, replay.to - 1.0001);
    const i0 = Math.floor(c);
    const f = c - i0;
    const r0 = hist[i0 % REC_N];
    const r1 = hist[Math.min(i0 + 1, replay.to - 1) % REC_N];
    if (r0.npId !== lastReplayNet) replayNet(r0); // a net contact falls inside this replay frame
    const L = (a: number, b: number) => a + (b - a) * f;
    const rbx = L(r0.bx, r1.bx), rby = L(r0.by, r1.by), rbz = L(r0.bz, r1.bz);
    const rvx = L(r0.bvx, r1.bvx), rvy = L(r0.bvy, r1.bvy), rvz = L(r0.bvz, r1.bvz);
    const rt = L(r0.t, r1.t);
    const rbxO = rbx + netView.ballOffsetX(rby, rbz); // the ball presses into the net pocket
    const rBall = { x: rbxO, y: rby, z: rbz };
    stadiumView?.update(frameDt, rBall); // the front rows watch the recorded ball in replays
    const rPlay = r0.inPlay === 1;
    ballView.update(rbxO, rby, rbz);
    fx.update({ x: rbxO, y: rby, z: rbz, vy: rvy, prevVy: r0.bvy, prevY: r0.by, speed: Math.hypot(rvx, rvz), dt: frameDt, camera: stage.camera });
    playerView.update({
      t: rt, x: L(r0.px, r1.px), z: L(r0.pz, r1.pz), swingT: r0.pSw, stroke: r0.pStroke,
      serveT: r0.pSv, ball: rBall, incoming: rPlay && r0.hitBy === 1 && rvx < 0, mood: 'none', moodT: 0, surface,
    });
    aiView.update({
      t: rt, x: L(r0.ax, r1.ax), z: L(r0.az, r1.az), swingT: r0.aSw, stroke: r0.aStroke,
      serveT: r0.aSv, ball: rBall, incoming: rPlay && r0.hitBy === 0 && rvx > 0, mood: 'none', moodT: 0, surface,
    });
    contactShadows.update(L(r0.px, r1.px), L(r0.pz, r1.pz), L(r0.ax, r1.ax), L(r0.az, r1.az));
    const u = (replay.cursor - replay.from) / Math.max(1, replay.to - 1 - replay.from);
    applyReplayCamera(stage.camera, replay.shot, { playerX: L(r0.px, r1.px), playerZ: L(r0.pz, r1.pz), ball: rBall }, Math.max(0, Math.min(1, u)), venueFor(surface).overview);
  } else {
    // ---- Live frame: render between the previous and current sim state ----
    const alpha = acc / DT;
    const pb = match.prev;
    const bx = pb.p.x + (ball.p.x - pb.p.x) * alpha;
    const by = pb.p.y + (ball.p.y - pb.p.y) * alpha;
    const bz = pb.p.z + (ball.p.z - pb.p.z) * alpha;
    const bxO = bx + netView.ballOffsetX(by, bz); // the ball presses into the net pocket
    stadiumView?.update(frameDt, { x: bxO, y: by, z: bz });
    ballView.update(bxO, by, bz);
    fx.update({ x: bxO, y: by, z: bz, vy: ball.v.y, prevVy: pb.v.y, prevY: pb.p.y, speed: Math.hypot(ball.v.x, ball.v.z), dt: frameDt, camera: stage.camera });
    // F9: dust at the feet while sliding, then the skid mark along the slide when it ends (both human players).
    const slidingNow = match.auto.slideT > 0;
    const sliding2 = twoPlayer && match.auto2.slideT > 0;
    const trackSlide = (side: 0 | 1, x: number, z: number, auto: typeof match.auto, sliding: boolean): void => {
      if (sliding) {
        if (!slideFx[side]) {
          slideFx[side] = true;
          slideFxX[side] = x;
          slideFxZ[side] = z;
        }
        fx.slideDust(x, z, Math.sign(auto.slideV0) || 1, frameDt);
      } else if (slideFx[side]) {
        fx.slideMark(slideFxX[side]!, slideFxZ[side]!, x, z);
        floorDetail.scuff(slideFxX[side]!, slideFxZ[side]!, x, z); // rubber scuff on the state map
        slideFx[side] = false;
      }
    };
    trackSlide(0, match.playerX, match.playerZ, match.auto, slidingNow);
    trackSlide(1, match.ai.x, match.ai.z, match.auto2, sliding2);
    // Tappa 2: real footfalls on the floor state map, one soft mark every ~0.32 m of running.
    const trackFoot = (side: 0 | 1, x: number, z: number): void => {
      if (Math.hypot(x - footX[side]!, z - footZ[side]!) < 0.32) return;
      footX[side] = x;
      footZ[side] = z;
      floorDetail.stamp('foot', x, z);
    };
    trackFoot(0, match.playerX, match.playerZ);
    trackFoot(1, match.ai.x, match.ai.z);
    floorDetail.update(frameDt);
    // Bounce sound: same condition the effects use to launch the bounce debris.
    if (pb.v.y < -0.6 && ball.v.y > 0.05 && pb.p.y <= 0.45 && ball.p.y <= 0.2) {
      audio.bounce(surface, Math.min(1.5, -pb.v.y / 9));
      floorDetail.stamp('bounce', ball.p.x, ball.p.z);
    }
    playerView.update({
      t: match.t,
      x: match.playerX,
      z: match.playerZ,
      swingT: match.swingT,
      stroke: match.swingStroke,
      serveT: match.phase === 'serve' && match.score.server === 0 ? match.serveT : -1,
      ball: ball.p,
      incoming: inPlay && match.lastHitBy === 1 && ball.v.x < 0,
      mood: tiredMood(match.stamina[0], moods.player),
      moodT,
      // F9: slide toward a far ball (lunge pose) and surface stance (grass = low, small steps).
      slide: slidingNow,
      slideDir: Math.sign(match.auto.slideV0) || (match.auto.vz >= 0 ? 1 : -1),
      surface,
    });
    aiView.update({
      t: match.t,
      x: match.ai.x,
      z: match.ai.z,
      swingT: match.ai.swingT,
      stroke: match.aiStroke,
      serveT: match.phase === 'serve' && match.score.server === 1 ? match.ai.serveT : -1,
      ball: ball.p,
      incoming: inPlay && match.lastHitBy === 0 && ball.v.x > 0,
      mood: tiredMood(match.stamina[1], moods.ai),
      moodT,
      // F9: the far player slides too in two-player mode; the AI never slides.
      slide: sliding2,
      slideDir: Math.sign(match.auto2.slideV0) || (match.auto2.vz >= 0 ? 1 : -1),
      surface,
    });
    if (regia === 'tv') {
      // Tappa 3: automatic TV direction (no cuts during a rally) or a pinned shot for measures and screenshots.
      // While the TV menu is open the camera stays on the high shot; the manual views keep applyCamera below.
      const shot = tvPin ?? (menuView.open ? 'alta' : director.update({ phase: match.phase, t: match.t }));
      if (tvCam.shot !== shot) tvCam.cut(shot);
      const serverX = match.score.server === 0 ? match.playerX : match.ai.x;
      const serverZ = match.score.server === 0 ? match.playerZ : match.ai.z;
      tvCam.update(stage.camera, menuView.open ? 0 : frameDt, { playerX: match.playerX, playerZ: match.playerZ, ball: ball.p, serverX, serverZ }, surface);
    } else {
      applyCamera(stage.camera, camMode, { playerX: match.playerX, playerZ: match.playerZ, ball: ball.p }, surface);
    }
    contactShadows.update(match.playerX, match.playerZ, match.ai.x, match.ai.z);
    const showAim = !menuView.open && match.holding && (match.phase === 'serveFlight' || match.phase === 'rally') && difficulty !== 'hard';
    if (showAim) {
      const tg = aimTarget(match.aimX, match.aimY, match.holdShot);
      aimMark.position.x = tg.x;
      aimMark.position.z = tg.z;
      aimMark.visible = true;
    }
  }

  // Footsteps follow the humans' real speed (both in two-player mode); crowd murmur follows phase and rally length.
  const pSpeed = frameDt > 0 ? Math.hypot(match.playerX - lastPx, match.playerZ - lastPz) / frameDt : 0;
  lastPx = match.playerX;
  lastPz = match.playerZ;
  const p2Speed = twoPlayer && frameDt > 0 ? Math.abs(match.ai.z - lastAiZ) / frameDt : 0;
  lastAiZ = match.ai.z;
  audio.tick(frameDt, { phase: match.phase, rally: rallyHits, speed: Math.max(pSpeed, p2Speed), surface });

  hud.onEvents(events);
  hud.update(match);
  // Tappa 3: clean broadcast TV in play in TV direction only (H or ?comandi=1 brings bar, hints, clock and phone panel back);
  // the manual views keep the bottom bar and hints as before.
  document.body.classList.toggle('tv', regia === 'tv' && tvUiHidden(menuView.open, showUi));
  // Physical scoreboard (when the venue has one): same rows as the TV HUD (set, game, points).
  venueView.board?.update(boardRows(match.score, scoreboardNames(location.search, twoPlayer)));

  // Tell the phones the score and the last feedback (heartbeat has no text, so it never re-triggers feedback).
  // While paused the heartbeat repeats "Partita in pausa", so a phone that reconnects during the pause sees it too.
  let fbEvent: MatchEvent | null = null;
  for (const e of events) if (feedbackForMatchEvent(e, 0) || feedbackForMatchEvent(e, 1)) fbEvent = e;
  if (fbEvent) {
    const f0 = feedbackForMatchEvent(fbEvent, 0);
    const f1 = feedbackForMatchEvent(fbEvent, 1);
    sendState(f0?.text ?? null, f0?.tone ?? 'none', f1 ? { text: f1.text, tone: f1.tone } : undefined);
  } else if (nowMs() - stateSentAt >= NET.stateMs) {
    const paused = menuView.screen === 'pause';
    sendState(paused ? PAUSE_TEXT : null, 'none', paused ? PAUSE_LINE : undefined);
  }

  // Net, tape and posts settle; they move in slow motion during a replay and stay frozen while the TV menu is open.
  if (!menuView.open) netView.update(replay ? frameDt * REPLAY_SPEED : frameDt);
  post.render();
});
