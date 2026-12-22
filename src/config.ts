// Gameplay, physics and feel constants. Tune here; logic files read from this file only.
// Units: metres, seconds, rad/s. Axes follow src/sim/ball.ts: x along the court, y up, z across.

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
  runBack: 6.4, // visual surround behind each baseline
  runSide: 3.66, // visual surround beyond each doubles sideline
} as const;

export const PLAYER = {
  x: -12.35, // player 0 stands just behind the baseline
  speed: 7.0, // m/s across the court
  zLimit: 4.6,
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
} as const;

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

export const RENDER = {
  pixelRatioCap: 1.5,
  ballVisualRadius: 0.06, // slightly larger than the real ball for readability
  cameraFov: 36,
  cameraPos: { x: -24, y: 7.5, z: 0 },
  cameraLook: { x: -4, y: 0, z: 0 },
} as const;
