// Types of the match state, its inputs and its events. Pure TS, no DOM.
import type { Ball, SurfaceName } from './ball.ts';
import type { Rng } from './rng.ts';
import type { Match, Player } from './scoring.ts';
import type { AiState, Difficulty } from './ai.ts';
import type { AutoMoveState } from './autoMove.ts';
import type { StrokeName } from './stroke.ts';
import type { SwingType } from '../net/protocol.ts';

export type MatchPhase = 'serve' | 'serveFlight' | 'rally' | 'dead' | 'over';
export type HitLabel = 'perfect' | 'good' | 'weak';
export type PointReason = 'ace' | 'winner' | 'out' | 'net' | 'doubleFault';
export type HitTiming = 'early' | 'late'; // F4: human swing far from the sweet moment (Presto / Tardi)
export type CallKind = 'fault' | 'let' | 'out' | 'net' | 'doubleFault' | 'ace';

/** Last contact of the ball with the net (for the net, tape and post animation). id grows on every contact. */
export type NetPing = { id: number; kind: 'net' | 'cord' | 'post'; z: number; y: number; side: -1 | 1; speed: number };

export type MatchEvent =
  | { type: 'hit'; by: Player; quality: number; label: HitLabel; speedKmh: number; serve: boolean; timing?: HitTiming }
  | { type: 'call'; kind: CallKind }
  | { type: 'point'; winner: Player; reason: PointReason }
  | { type: 'game'; winner: Player }
  | { type: 'set'; winner: Player }
  | { type: 'match'; winner: Player };

/** Input of player 1 (far side) when a second phone plays that side. */
export type P2Input = {
  swing: boolean;
  swingLead?: number;
  shot?: SwingType;
  /** F7: power 0..1 and aim from the second phone, latched when its swing starts. */
  power?: number;
  aimX?: number;
  aimY?: number;
  /** F7: phone swing: timing aims the shot (early = left, late = right); aimX is only the gesture direction offset. */
  timingAim?: boolean;
};

export type MatchInput = {
  move: -1 | 0 | 1; // player 0 sideways: +1 = to his right (+z)
  moveX?: -1 | 0 | 1; // player 0 along the court: +1 = forward toward the net, -1 = back
  /** Autopilot for player 0 (Wii style) when no key is pressed. Default true (phone play); false = keyboard only, no automatic movement. */
  auto?: boolean;
  swing: boolean;
  swingLead?: number;
  shot?: SwingType;
  /** F4: shot key held down this step (charge and aim); `shot` is the held shot type. */
  hold?: boolean;
  /** F4: how long the released shot key was held, in ms (also catches taps shorter than one sim step). */
  holdMs?: number;
  /** F4: explicit shot power 0..1 (overrides the hold time; used by phones from F7 and by tests). */
  power?: number;
  /** F4: aim axis this step while holding: -1..1 left/right (+ = the striker's right). */
  aimX?: number;
  /** F4: aim axis this step while holding: -1..1 depth (-1 short, +1 deep). */
  aimY?: number;
  /** F7: absolute aim while a phone holds (overrides the arrow cursor), -1..1. */
  holdAimX?: number;
  holdAimY?: number;
  /** F4/F7: explicit aim latched by the swing starting this step (phone); default = the aim cursor. */
  swingAimX?: number;
  swingAimY?: number;
  /** F7: phone swing: the timing (dev) aims the shot on top of swingAimX; the keyboard leaves this off. */
  swingTimingAim?: boolean;
  p2?: P2Input;
};

export type MatchState = {
  t: number;
  rng: Rng;
  phase: MatchPhase;
  prev: Ball; // ball state before the last step, for render interpolation
  ball: Ball;
  score: Match;
  serveNumber: 1 | 2;
  serveSide: 0 | 1;
  serveT: number; // seconds since the serve became ready
  isServe: boolean; // the current flight is still a serve (first bounce must be in the box)
  serveUnreturned: boolean; // the serve bounced in and the receiver has not hit it yet (ace check)
  cord: boolean; // the current flight clipped the net cord
  lastHitBy: Player | null;
  bounces: number; // bounces since the last hit (or serve)
  ballId: number; // increments on every serve or hit
  deadT: number; // countdown while the ball is dead
  playerX: number; // depth of the human player (m): PLAYER.x behind the baseline, up to PLAYER.xMax one metre from the net
  playerZ: number;
  auto: AutoMoveState; // automatic movement of the human player (Wii style)
  swingT: number; // -1 idle, else seconds since the human swing started
  swingShot: SwingType; // shot type latched when the current swing started
  swingStroke: StrokeName; // stroke animation latched when the human swing started
  holding: boolean; // F4: a shot key is held (charging the power bar and moving the aim)
  holdT: number; // seconds the shot key has been held
  holdShot: SwingType; // shot type of the held key
  swingPower: number; // F4: power 0..1 latched when the current swing started
  swingAimX: number; // F4: aim left/right -1..1 latched when the current swing started
  swingAimY: number; // F4: aim depth -1..1 latched when the current swing started
  swingTimingAim: boolean; // F7: the latched swing aims with its timing (phone swing)
  p2Power: number; // F7: power 0..1 latched when player 1's (second phone) swing started
  p2AimX: number; // F7: aim left/right off player 1's swing
  p2AimY: number; // F7: aim depth of player 1's swing
  p2TimingAim: boolean; // F7: player 1's swing aims with its timing (second phone)
  aimX: number; // F4: current aim cursor left/right (-1..1, + = the striker's right)
  aimY: number; // F4: current aim cursor depth (-1 short .. +1 deep)
  backhand: 1 | 2; // hands on the backhand animation (?rovescio=1|2)
  ai: AiState;
  aiStroke: StrokeName; // stroke animation latched when the player 1 swing started
  aiShot: SwingType; // shot type of the player 1 swing (the AI plays topspin, or a lob when the human is at the net)
  twoPlayer: boolean; // player 1 is a second human on a phone instead of the AI
  auto2: AutoMoveState; // automatic movement of player 1 in two-player mode
  difficulty: Difficulty;
  surface: SurfaceName; // court surface for the bounce physics and shot solving
  stamina: [number, number]; // F8: 0–100 for player 0 and player 1 (same for the AI)
  rallyHits: number; // F8: hits since the serve (long rallies cost stamina)
  lastSpeedKmh: number;
  netPing: NetPing; // last net contact (post, tape or mesh); id 0 = none yet
  events: MatchEvent[];
  eventSeq: number;
};
