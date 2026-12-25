// Gameplay, physics and feel constants. Tune here; logic files read from this file only.
// Units: metres, seconds, rad/s. Axes follow src/sim/ball.ts: x along the court, y up, z across.
import type { SwingType } from './net/protocol.ts';
import type { SurfaceName } from './sim/ball.ts';

export const COURT = {
  length: 23.77, // baseline to baseline
  singlesWidth: 8.23,
  doublesWidth: 10.97,
  serviceLine: 6.4, // distance from the net
  netCentre: 0.914,
  netPost: 1.07,
  netPostOffset: 0.914, // posts stand this far outside the doubles court
  lineWidth: 0.06,
  centreMark: 0.1,
  // A6: run-off around the playing rectangle, per venue (metres from the baseline / from the doubles sideline to
  // the front wall of the stands): Arena antica 9.75 x 6.4 (clay-court size), Club del giardino 8.23 x 6.5,
  // Grande catino 9.0 x 5.8, Palazzetto 8.23 x 4.6. They match the per-venue front wall line (bowlPlan.ts INNERS).
  runBack: { hard: 9.0, clay: 9.75, grass: 8.23, indoor: 8.23 },
  runSide: { hard: 5.8, clay: 6.4, grass: 6.5, indoor: 4.6 },
  tarpGap: 1.2, // the tarpaulins (teloni) stand this far inside the front wall; cameras and planters sit behind them
} as const;

/** Size of the court world rectangle (playing area + surround) of one venue. */
export function courtWorld(surface: SurfaceName): { w: number; d: number } {
  return { w: COURT.length + 2 * COURT.runBack[surface], d: COURT.doublesWidth + 2 * COURT.runSide[surface] };
}

export const PLAYER = {
  x: -12.35, // player 0 stands just behind the baseline
  speed: 7.0, // m/s across and along the court
  xMax: -1.0, // how far the player can move forward: one metre from the net (volleys and net play) (m)
  // A6: how far the player can move back behind the baseline (xMin < 0) and sideways (zLimit) per venue.
  // zLimit 7.5 puts the doubles line (5.485 m) inside the run-off: angled balls are chased beyond it.
  // Clay has the deepest run-off (xMin -19); every venue keeps the player at least 0.8 m from the tarpaulin.
  space: {
    hard: { xMin: -18.0, zLimit: 7.5 },
    clay: { xMin: -19.0, zLimit: 7.5 },
    grass: { xMin: -18.0, zLimit: 7.5 },
    indoor: { xMin: -18.0, zLimit: 7.5 },
  },
  chargeSlow: 0.45, // F4: movement speed multiplier while a shot key is held (the player slows down)
  contactX: 0.55, // racket reaches this far in front of the player
  reachX: 0.55, // half length of the contact box
  reachZ: 1.15, // half width of the contact box
  minHeight: 0.12,
  maxHeight: 2.35,
  sweetHeight: 0.95,
  heightRange: 0.85, // height error that zeroes the height score
  swing: {
    duration: 0.42,
    contactStart: 0.02,
    contactEnd: 0.24,
    contactSweet: 0.13,
  },
  // Automatic movement (Wii style), used while a phone is connected (the phone only swings):
  // with the keyboard alone there is no autopilot, see MatchInput.auto.
  auto: {
    reaction: 0.15, // s before it reacts to a new incoming ball
    speed: 6.0, // m/s max speed across and along the court
    accel: 18, // m/s^2
    offset: 0.7, // m: the player stands this far to the side of the ball line, not on the body
    // Depth autopilot (F6 completion): a short rally ball makes the player step in; after the shot he goes home.
    shortX: 6.6, // a rally ball bouncing nearer the net than this on the player's side is short (m, service box = 6.4)
    shortMarginMin: 0.35, // first try: meet the ball this far behind its bounce (m)
    shortMarginMax: 2.6, // last try: fall back closer to the baseline (m)
    shortMarginStep: 0.25, // spacing between the stances tried (m)
    stanceStep: 0.3, // deep / kick balls: step back by this much (m) until the ball arrives in the racket zone
    comfortMin: 0.6, // m: a deep ball arriving lower than this at the baseline is met by stepping back (A6)
    comfortMax: 1.9, // m: ... or higher than this
  },
} as const;

/** Player movement limits of one venue (A6): PLAYER.space[surface]. */
export type PlayerSpace = { xMin: number; zLimit: number };
export const spaceOf = (surface: SurfaceName = 'hard'): PlayerSpace => PLAYER.space[surface];

export const SHOT = {
  speedEasy: 21, // m/s at quality 0
  speedSweet: 27, // m/s at quality 1
  topspin: 190, // rad/s around z (sign set by shot direction)
  sidespin: 25, // rad/s around y, random left/right curl
  aimDepthMin: 7.2, // target x on the far side
  aimDepthMax: 10.6,
  aimSpread: 3.0, // max |z| of the aimed target
  aimMaxZ: 6.2, // clamp for a scattered target
  errorZ: 2.0, // metres of aim error at quality 0
  errorX: 1.0,
  perfectAt: 0.8,
  goodAt: 0.5,
  quality: { time: 0.45, height: 0.35, lateral: 0.2 },
  // F4 — aim, power and timing for the human player (keyboard hold-release; the phone uses these from F7).
  aim: {
    depthRange: 1.8, // aimY -1..+1 moves the target this much shallower/deeper around the shot's natural depth (m)
    depthMin: 1.2, // the target never lands nearer the net than this (m)
    depthMax: 11.0, // ... or deeper than this (m)
    sideRange: 3.1, // aimX -1..+1 moves the target this far to the left/right (m, from the striker's view)
    cursorSpeed: 2.0, // aim units per second while an aim arrow is held (full range in 0.5 s)
    timingAim: 1.6, // F7: phone swings aim with timing: aimX moves 1.6 per unit of dev (full side at |dev| 0.62); early = left, late = right
    dirAim: 0.3, // F7: most a calibrated gesture direction can correct the aim (fraction of full side; MD says 30%)
    basePower: 0.5, // power when a swing arrives without hold data (phone default until F7)
    baseError: 0.085, // m: aim error at normal difficulty, perfect timing, power 0.5, sweet contact
    difficulty: { easy: 0.85, normal: 1, hard: 1.15 }, // base(difficoltà) multiplier of the player's error
    discomfortHeight: 0.5, // scomodità: +50% error when the height score is 0
    discomfortLateral: 0.5, // scomodità: +50% error when the lateral score is 0
  },
  power: {
    chargeTime: 0.8, // s to fill the bar from 0 to 1
    speedGain: 0.4, // speed multiplier = 1 + speedGain * (power - 0.5): 0.8x at 0, 1.2x at 1
  },
  timing: {
    perfectDev: 0.3, // |timing error| up to this: perfect timing (Perfetto, flash, sound, extra speed)
    labelDev: 0.45, // |timing error| from this up: «Presto» / «Tardi» and the ball is pulled to a side
    sideShift: 1.1, // m of sideways pull at timing error ±1 (early = left, late = right, from the striker's view)
    perfectSpeed: 0.04, // +4% ball speed on perfect timing
    badDev: 0.6, // |timing error| beyond this: the launch angle changes (early lowers it → net; late raises it → out)
    lowerK: 0.45, // vertical speed cut at the worst early swing (fraction of vy)
    raiseK: 0.35, // vertical speed added at the worst late swing (fraction of vy)
  },
} as const;

// Shot types. speed multiplies the quality speed, spin is around z in topspin convention (+ = topspin, rad/s),
// depthMin..depthMax is the target landing distance from the net (m). Starting values: tune by playing.
// The lob uses the high branch of the shot solver (steep launch, angles beyond the range peak).
export const SHOT_TABLE: Record<SwingType, { speed: number; spin: number; depthMin: number; depthMax: number }> = {
  flat: { speed: 1.08, spin: 60, depthMin: 8, depthMax: 10.6 },
  topspin: { speed: 1.0, spin: 260, depthMin: 7.5, depthMax: 10.6 },
  slice: { speed: 0.8, spin: -170, depthMin: 7, depthMax: 10 },
  lob: { speed: 0.65, spin: 120, depthMin: 9.5, depthMax: 11 },
  drop: { speed: 0.45, spin: -120, depthMin: 1.8, depthMax: 3 },
};

// Stroke animation thresholds (sim/stroke.ts): which move the character plays.
export const STROKE = {
  smashHeight: 1.8, // ball higher than this at swing start: overhead smash (m)
  recoverLateral: 0.85, // ball farther than this to the side: stretched lunge (m)
} as const;

export const FEED = {
  startX: 6.0, // ball machine on the far side
  startY: 1.0,
  speed: 16.5,
  targetX: -8.4, // first bounce on the player's side
  targetJitterX: 1.2,
  targetZ: 2.6, // bounce target stays within +/- this
  sideSpread: 1.4, // machine start offset from the bounce target
  topspin: 170,
  sidespin: 20,
  delay: 1.25, // seconds between balls
  firstDelay: 0.9,
  behind: 1.2, // metres behind the player before the ball is lost
} as const;

// Net collision (physics) and match flow constants.
export const NET_SPEC = {
  halfWidth: COURT.doublesWidth / 2 + COURT.netPostOffset, // posts at z = +/-6.399
  centreHeight: COURT.netCentre,
  postHeight: COURT.netPost,
  bandHeight: 0.055, // white top tape above the cord height
  cordKeepMin: 0.15, // a net cord keeps 15-35% of the speed
  cordKeepMax: 0.35,
  cordPopMin: 0.4, // upward pop after clipping the tape (m/s)
  cordPopMax: 1.2,
  cordSideMax: 0.45, // seeded sideways deflection (m/s)
  bodyRebound: 0.12, // fraction of speed sent back by the net body
  bodyDamp: 0.2, // vertical and sideways speed kept after the net body
} as const;

export const SERVE = {
  hitHeight: 2.3, // contact height of the serve (m)
  z: 1.6, // server's lateral offset from the centre line (m)
  receiveZ: 1.3, // receiver's starting lateral offset (m)
  sweet: 0.85, // ideal swing time after the serve is ready (s)
  window: 0.6, // timing score falls to zero this far from sweet (s)
  speedMin: 17, // m/s at quality 0 (the solver needs a lofted arc from the 2.3 m contact)
  speedMax: 23.5, // m/s at quality 1
  topspin: 70, // rad/s
  sidespin: 25,
  targetXMin: 2.6, // aim inside the service box (box ends at 6.4 m)
  targetXMax: 5.6,
  aimZ: 1.9, // aim centre inside the correct half box
  aimZSpread: 0.9,
  errorX: 1.7, // metres of depth error at quality 0
  errorZ: 1.35,
  secondSafety: 0.35, // fraction of error removed on a second serve
} as const;

export const MATCH = {
  pointPause: 1.7, // seconds the ball is dead between points
  faultPause: 1.3,
  gamePause: 2.2,
  setPause: 2.8,
  overPause: 6, // restart a new match after this
} as const;

export const AI = {
  defaultDifficulty: 'normal',
  serveSigma: 0.13, // serve quality noise
  presets: {
    easy: { speed: 3.8, accel: 7.5, reactionMs: 420, timingSigma: 0.055, aimErrorScale: 1.15, risk: 0.15, serveSkill: 0.55, serveDelay: 1.6 },
    normal: { speed: 5.0, accel: 11, reactionMs: 300, timingSigma: 0.034, aimErrorScale: 0.85, risk: 0.3, serveSkill: 0.72, serveDelay: 1.3 },
    hard: { speed: 6.2, accel: 15, reactionMs: 200, timingSigma: 0.022, aimErrorScale: 0.6, risk: 0.45, serveSkill: 0.86, serveDelay: 1.1 },
  },
  plan: {
    depthDeep: 10.4,
    depthMid: 8.4,
    depthShort: 6.0,
    depthSpread: 0.8,
    crossZ: 2.9,
    lineZ: 3.0,
    middleZ: 0.7,
    zSpread: 0.7,
    riskZ: 3.9, // aiming close to the singles sideline
    riskDepth: 11.1, // aiming close to the baseline
  },
  // Net play (F6): the AI attacks the net on short balls and, when the human is at the net, passes or lobs.
  net: {
    shortBounceX: 7.4, // a ball bouncing nearer the net than this on the AI side invites the AI to approach (m)
    standX: 2.2, // where the AI stands when it plays at the net (m from the net)
    minX: 1.0, // closest the AI can get to the net (m)
    humanNetX: -4.0, // the human counts as "at the net" when closer than this (m)
    lobChance: 0.4, // chance the AI answers the net player with a lob instead of a passing shot
    passDepthMin: 7.2, // passing shot landing depth on the human side (m from the net)
    passDepthMax: 10.2,
    passZMin: 2.4, // passing shot lands at least this far from the centre line, on the open side (m)
    passZMax: 3.9,
    lobDepthMin: 10.2, // lob landing depth on the human side (m from the net)
    lobDepthMax: 11.2,
    lobZMin: 0.6,
    lobZMax: 2.4,
  },
} as const;

export const NET = {
  roomPrefix: 'tp', // PeerJS room ids start with this; the phone finds the room in the QR link
  maxPhones: 2, // one phone = one player slot
  clockPingMs: 2000, // ping/pong period for clock sync
  rewindMs: 150, // phone swings are judged at their peak, at most this far back
  rewindSteps: 48, // history ring at 240 Hz = 200 ms
  stateMs: 1500, // heartbeat with the game state to the phone
  phoneSilentMs: 7000, // a connected phone that sends nothing for this long counts as lost (it pings every clockPingMs)
  phoneCheckMs: 500, // how often silent phones are checked
} as const;

export const SWING = {
  bufferMs: 500, // detector ring buffer
  startDegPerSec: 160, // rotation speed that starts a swing
  endDegPerSec: 55, // rotation speed that ends it
  minPeak: 220, // slower gestures are not swings
  maxSwingMs: 450,
  staleMs: 90, // no samples for this long: the device stopped moving, close the swing
  cooldownMs: 250,
  powerRefDegPerSec: 700, // default before calibration; replaced by the user's practice swings
  calibrationSwings: 3,
  calibrationScale: 0.9,
  // shot type thresholds
  topspinElevation: 0.22,
  sliceElevation: -0.22,
  topspinPower: 0.3,
  lobElevation: 0.15,
  lobPower: 0.45,
  dropMaxMs: 150,
  dropPowerBelow: 0.7,
  gravityFallback: 9.81, // used when there are too few calm samples before the swing
  // F7 direction calibration (three swings: left, centre, right). Raw direction is -1..1; the left and right swings
  // set the two ends. If they differ by less than 2 * directionMinHalf the calibration is ignored (no correction).
  directionMinHalf: 0.12,
  directionDead: 0.15, // normalized directions nearer than this to the centre count as no correction
  // swipe fallback (screen pixels and milliseconds)
  swipeMinPx: 24,
  swipeMinMs: 20,
  swipeSpeedMax: 1.6,
  swipeRateForDisplay: 700,
} as const;

// F8 — stamina (0–100 per player). Drains with running, sprinting, full-power shots, lunges, slides and long rallies;
// recovers between points (+15), at changeovers (+35) and fully at each set. Effects start below `effectsFrom`.
export const STAMINA = {
  max: 100,
  effectsFrom: 60, // effects start below this value
  speedLoss: 0.2, // up to -20% movement speed at 0
  accelLoss: 0.2, // up to -20% acceleration (slower start) at 0
  errorGain: 0.6, // up to +60% aim error at 0
  powerLoss: 0.12, // up to -12% maximum shot power at 0
  tiredAt: 30, // below this the player bends over and breathes between points
  sprintSpeed: 5.0, // m/s above which running counts as a sprint (costs double per metre)
  drain: {
    perMetre: 0.7, // stamina lost per metre run
    fullPowerFrom: 0.9, // swing power at or above this is a full-power shot
    fullPower: 1.5, // stamina lost for a full-power shot
    lungeQ: 0.45, // lateral contact quality below this is a lunge
    lunge: 1.5, // stamina lost for a lunge
    lateRallyFrom: 8, // hits in the rally before long rallies start costing
    lateRallyHit: 0.6, // stamina lost for every hit after that
    slide: 1.2, // stamina lost for a slide (F9 movement will use it)
  },
  surface: { clay: 1.25, hard: 1, indoor: 1, grass: 0.8 }, // drain multiplier: clay hurts more, grass less
  recover: { point: 15, changeover: 35, set: 100 }, // between points, at changeovers, full at each set
} as const;

// F9 — legs and surfaces (sim/footwork.ts, autoMove.ts; poses.ts and effects.ts for looks).
// Each surface changes how the legs start, brake and turn, and how the player slides toward a difficult ball.
// Accelerations multiply PLAYER.auto.accel; slides happen only toward a far ball and above 4 m/s.
export const FOOTWORK = {
  slideMinSpeed: 4.0, // m/s: a slide starts only above this speed (MD)
  slideLead: 0.3, // m: the slide may start when the spot is at most slideMax + this away
  farBall: 1.4, // m: ball line farther than this from the player = far ball (clay)
  slipSpeed: 4.5, // m/s: grass loses footing only on hard cuts above this lateral speed
  slipEvery: 6, // grass: one hard cut in this many loses footing (deterministic, rare)
  slipTime: 0.18, // s off balance after a slip
  slipGrip: 0.12, // share of acceleration kept while off balance
  surface: {
    // clay: slow start, long brake, slides 0.5–1.5 m toward a far ball.
    clay: { accel: 0.72, brake: 0.4, turn: 0.85, slideMin: 0.5, slideMax: 1.5, stretchFar: 0 },
    // grass: small steps and low stance (render), slow direction changes, no slide, rare slips.
    grass: { accel: 0.62, brake: 0.75, turn: 0.5, slideMin: 0, slideMax: 0, stretchFar: 0 },
    // hard / indoor: quick restart, sharp stop, short slide only when stretching for a far ball.
    hard: { accel: 1, brake: 1.7, turn: 1.25, slideMin: 0.2, slideMax: 0.5, stretchFar: 2.0 },
    indoor: { accel: 1, brake: 1.7, turn: 1.25, slideMin: 0.2, slideMax: 0.5, stretchFar: 2.0 },
  },
} as const;

export const RENDER = {
  pixelRatioCap: 1.5,
  ballVisualRadius: 0.06, // slightly larger than the real ball for readability (G4: "Palla: grande")
  ballRealRadius: 0.0335, // ITF type 2 ball: 6.54-6.86 cm diameter (G4: "Palla: reale")
  cameraFov: 36,
  cameraPos: { x: -24, y: 7.5, z: 0 },
  cameraLook: { x: -4, y: 0, z: 0 },
  // Other live views (render/cameras.ts). 'media' is cameraPos/cameraLook/cameraFov above, the old far camera.
  views: {
    // 'lontana': far telephoto, high behind the baseline (Monte Carlo-like): whole venue in view, small players.
    // y = 17 / look y = 1.0 clear the top of the near stand (back wall + crowd) along the bottom edge of the frame.
    lontana: { pos: { x: -45, y: 17, z: 0 }, look: { x: -4, y: 1.0, z: 0 }, fov: 16.5 },
    // 'vicina': court level right behind the player (Madrid-like); follows his depth and sideways position.
    vicina: { behind: 3.3, height: 2.05, sideZ: 0.35, followZ: 0.9, lookAhead: 7.5, lookY: 1.0, lookSideZ: 0.9, fov: 46 },
  },
  // Tappa 3 — TV camera model (render/cameras.ts TvCamera, render/director.ts), shots of a real tennis broadcast:
  // alta = main camera, high and fixed behind the near baseline on the centre line: it only pans a little and zooms
  // with the lens (fov = lens with the ball far, zoom = +degrees with the ball at the near baseline); bassa = low side camera 1.00 m high beside the net (in front
  // of the tarpaulin, clear of the umpire chair) waiting with the server; spalla = low shoulder camera behind the near
  // player, head to feet, him about a third of the frame. damp = smoothing times in seconds (pos 0 = never moves).
  tv: {
    alta: { x: -30, y: 8, z: 0, fov: 22.5, zoom: 1.5, lookX: -1.5, lookY: 0.4, panX: 0.18, panZ: 0.15, damp: { pos: 0, look: 0.45, fov: 0.6 } },
    bassa: { x: 0.9, y: 1.0, z: -8.3, fov: 24, lookY: 1.35, damp: { pos: 0, look: 0.3, fov: 0.3 } },
    spalla: { behind: 6.2, height: 1.9, sideZ: 0.3, fov: 46, lookAhead: 8.5, lookY: 0.95, lookSideZ: 0.9, damp: { pos: 0.08, look: 0.22, fov: 0.3 } },
    shake: { deg: 0.08, decay: 2.5 }, // light impact shake: at most deg degrees, gone in 0.4 s
    minHold: 0.8, // s: the pre-serve cut waits at least this long after the previous cut
  },
} as const;

// Graphics quality tiers (render/quality.ts; the render chain of each tier is in render/post.ts). Chosen
// automatically from the first seconds of frame time (auto never picks ultra), or forced with
// ?qualita=bassa|media|alta|ultra / the "Qualità" button / key Q.
// resHeight: render height cap; shadowMap: shadow map size in px (0 = no shadow map: low keeps contact shadows);
// crowd/realCrowd: card spectators, scanned 3D people and light fans (fans.ts); tufts: grass tufts; clayMarks:
// persistent bounce marks on clay; ao: N8AO ambient occlusion ('off' | low | medium | high, half resolution on
// low/medium, full on high); taa: temporal antialiasing + light camera motion blur; bloom: light bloom.
// Chain: bassa = plain renderer; media = N8AO(low, half res) + OutputPass; alta = N8AO(medium, half res) + TAA +
// bloom + OutputPass; ultra = N8AO(high, full res) + TAA + bloom + OutputPass.
export const QUALITY = {
  bassa: { resHeight: 720, shadowMap: 0, crowd: 'cards', crowdCount: 3400, realCrowd: 0, tufts: false, clayMarks: false, ao: 'off', taa: false, bloom: false },
  media: { resHeight: 1080, shadowMap: 1024, crowd: 'real', crowdCount: 6000, realCrowd: 40, tufts: true, clayMarks: false, ao: 'low', taa: false, bloom: false },
  alta: { resHeight: 1440, shadowMap: 2048, crowd: 'real', crowdCount: 7600, realCrowd: 72, tufts: true, clayMarks: true, ao: 'medium', taa: true, bloom: true },
  ultra: { resHeight: 2160, shadowMap: 4096, crowd: 'real', crowdCount: 9000, realCrowd: 96, tufts: true, clayMarks: true, ao: 'high', taa: true, bloom: true },
} as const;
