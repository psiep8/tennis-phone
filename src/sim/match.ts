// Full tennis match: serve, faults, lets, rally, points, games, sets, tie-break and an AI opponent.
// Pure TS: no DOM, no three.js, fixed step DT, seeded RNG. Shots live in matchShots.ts, types in matchTypes.ts.
import { BALL_RADIUS, DT, SURFACES, stepWithNet, type SurfaceName } from './ball.ts';
import { AI, FEED, MATCH, NET_SPEC, PLAYER, SERVE, SHOT, STAMINA, spaceOf } from '../config.ts';
import { gaussian, newRng, next } from './rng.ts';
import { newMatch, pointTo, serveSide, type Player } from './scoring.ts';
import { dirOf, hitQuality, inReach, isInOpponentCourt, isServeBoxIn, other, serveGeometry, timingDev } from './rules.ts';
import { AI_X, chooseAiShot, newAi, resetAi, stepAi, tuningOf, type Difficulty } from './ai.ts';
import { newAutoMove, resetAutoMove, stepAutoMoveAll } from './autoMove.ts';
import { chooseStroke } from './stroke.ts';
import { drainRun, drainSlide, powerCap, recover, speedMul } from './stamina.ts';
import { clamp, cloneBall, emit, hitBall, launchServe } from './matchShots.ts';
import type { MatchEvent, MatchInput, MatchState, PointReason } from './matchTypes.ts';

export type * from './matchTypes.ts';
export { launchServe } from './matchShots.ts';

/** Hand the collected events to the presentation layer and clear the queue. */
export function drainMatchEvents(s: MatchState): MatchEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

/** Keep the pre-step ball state for render interpolation (no allocation in the loop). */
function rememberPrev(s: MatchState): void {
  const { p, v, w } = s.ball;
  const q = s.prev;
  q.p.x = p.x;
  q.p.y = p.y;
  q.p.z = p.z;
  q.v.x = v.x;
  q.v.y = v.y;
  q.v.z = v.z;
  q.w.x = w.x;
  q.w.y = w.y;
  q.w.z = w.z;
}

/** Hold the ball in the server's hand and place both players for the next serve. */
function setupServe(s: MatchState): void {
  const server = s.score.server;
  const side = serveSide(s.score);
  const geo = serveGeometry(server, side);
  s.serveSide = side;
  s.serveT = 0;
  s.phase = 'serve';
  s.isServe = true;
  s.serveUnreturned = false;
  s.cord = false;
  s.lastHitBy = null;
  s.bounces = 0;
  const sx = server === 0 ? PLAYER.x : AI_X;
  s.ball = { p: { x: sx + dirOf(server) * 0.3, y: SERVE.hitHeight - 0.55, z: geo.serverZ }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } };
  s.prev = cloneBall(s.ball);
  s.playerX = PLAYER.x; // every point starts from the baseline
  if (server === 0) {
    s.playerZ = geo.serverZ;
    resetAi(s.ai, geo.receiverZ);
  } else {
    s.playerZ = geo.receiverZ;
    resetAi(s.ai, geo.serverZ);
  }
  resetAutoMove(s.auto);
  resetAutoMove(s.auto2);
  s.aiShot = 'topspin';
  s.rallyHits = 0; // F8: a new point starts a new rally (stamina carries over)
  // F4: every point starts with no charge and the aim back in the middle.
  s.holding = false;
  s.holdT = 0;
  s.holdShot = 'topspin';
  s.swingPower = SHOT.aim.basePower;
  s.swingAimX = 0;
  s.swingAimY = 0;
  s.swingTimingAim = false;
  s.p2Power = SHOT.aim.basePower;
  s.p2AimX = 0;
  s.p2AimY = 0;
  s.p2TimingAim = false;
  s.aimX = 0;
  s.aimY = 0;
}

export function newMatchState(seed = 1, difficulty: Difficulty = AI.defaultDifficulty, setsToWin = 1, surface: SurfaceName = 'hard', twoPlayer = false): MatchState {
  const s: MatchState = {
    t: 0,
    rng: newRng(seed),
    phase: 'serve',
    prev: cloneBall({ p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } }),
    ball: { p: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 } },
    score: newMatch(setsToWin, 0), // the human serves first
    serveNumber: 1,
    serveSide: 0,
    serveT: 0,
    isServe: true,
    serveUnreturned: false,
    cord: false,
    lastHitBy: null,
    bounces: 0,
    ballId: 0,
    deadT: 0,
    playerX: PLAYER.x,
    playerZ: 0,
    auto: newAutoMove(),
    swingT: -1,
    swingShot: 'topspin',
    swingStroke: 'forehand',
    holding: false,
    holdT: 0,
    holdShot: 'topspin',
    swingPower: SHOT.aim.basePower,
    swingAimX: 0,
    swingAimY: 0,
    swingTimingAim: false,
    p2Power: SHOT.aim.basePower,
    p2AimX: 0,
    p2AimY: 0,
    p2TimingAim: false,
    aimX: 0,
    aimY: 0,
    backhand: 2,
    ai: newAi(),
    aiStroke: 'forehand',
    aiShot: 'topspin',
    twoPlayer,
    auto2: newAutoMove(),
    difficulty,
    surface,
    stamina: [STAMINA.max, STAMINA.max],
    rallyHits: 0,
    lastSpeedKmh: 0,
    netPing: { id: 0, kind: 'net', z: 0, y: 0, side: 1, speed: 0 },
    events: [],
    eventSeq: 0,
  };
  setupServe(s);
  return s;
}

/** Give the point to `winner`: calls, point, game, set and match events. */
export function awardPoint(s: MatchState, winner: Player, reason: PointReason): void {
  if (s.phase === 'over' || s.phase === 'dead') return;
  const before = s.score;
  if (reason === 'out' || reason === 'net' || reason === 'doubleFault' || reason === 'ace') emit(s, { type: 'call', kind: reason });
  emit(s, { type: 'point', winner, reason });
  const m = pointTo(before, winner);
  s.score = m;
  s.phase = 'dead';
  s.isServe = false;
  s.serveUnreturned = false;
  s.cord = false;
  s.serveNumber = 1;
  s.deadT = MATCH.pointPause;
  const gameWon = m.games[0] !== before.games[0] || m.games[1] !== before.games[1];
  const setWon = m.sets[0] !== before.sets[0] || m.sets[1] !== before.sets[1];
  if (gameWon) {
    emit(s, { type: 'game', winner });
    s.deadT = MATCH.gamePause;
  }
  if (setWon) {
    emit(s, { type: 'set', winner });
    s.deadT = MATCH.setPause;
  }
  // F8: both players recover between points (+15); a changeover (an odd total of games after a game) gives +35;
  // a new set refills stamina completely.
  const changeover = gameWon && !setWon && (m.games[0] + m.games[1]) % 2 === 1;
  const gain = setWon ? STAMINA.recover.set : changeover ? STAMINA.recover.changeover : STAMINA.recover.point;
  s.stamina[0] = recover(s.stamina[0], gain);
  s.stamina[1] = recover(s.stamina[1], gain);
  if (m.winner !== null) {
    emit(s, { type: 'match', winner: m.winner });
    s.phase = 'over';
    s.deadT = MATCH.overPause;
  }
}

/** Serve fault: second serve after the first fault, double fault loses the point after the second. */
function fault(s: MatchState): void {
  if (s.serveNumber === 1) {
    emit(s, { type: 'call', kind: 'fault' });
    s.serveNumber = 2;
    s.phase = 'dead';
    s.isServe = false;
    s.cord = false;
    s.deadT = MATCH.faultPause;
  } else {
    awardPoint(s, other(s.score.server), 'doubleFault');
  }
}

function restartMatch(s: MatchState): void {
  s.score = newMatch(s.score.setsToWin, other(s.score.gameServer));
  s.serveNumber = 1;
  setupServe(s);
  s.lastSpeedKmh = 0;
  s.stamina = [STAMINA.max, STAMINA.max]; // F8: a new match starts fresh
}

/** Advance the whole match by one fixed step. */
export function stepMatch(s: MatchState, input: MatchInput, dt = DT): void {
  s.t += dt;
  rememberPrev(s);

  if (s.phase === 'dead' || s.phase === 'over') {
    // Ball rolls and bounces while the call is shown; then the next point (or a new match) starts.
    stepWithNet(s.ball, SURFACES[s.surface], NET_SPEC, () => next(s.rng), dt);
    s.deadT -= dt;
    if (s.deadT <= 0) {
      if (s.phase === 'over') restartMatch(s);
      else setupServe(s);
    }
    return;
  }

  // F4 — charge and aim (keyboard hold-release). While a shot key is held the power bar fills and the aim
  // arrows move the reticle; the player moves slower (PLAYER.chargeSlow). Also tracked while waiting to serve.
  let releasedHold = 0;
  let wasHolding = false;
  if (input.hold) {
    s.holding = true;
    s.holdT = Math.min(s.holdT + dt, 2);
    if (input.shot) s.holdShot = input.shot;
    // F4 arrows steer the aim cursor; F7 a phone hold sends the absolute aim instead.
    if (input.holdAimX !== undefined) s.aimX = clamp(input.holdAimX, -1, 1);
    else s.aimX = clamp(s.aimX + (input.aimX ?? 0) * SHOT.aim.cursorSpeed * dt, -1, 1);
    if (input.holdAimY !== undefined) s.aimY = clamp(input.holdAimY, -1, 1);
    else s.aimY = clamp(s.aimY + (input.aimY ?? 0) * SHOT.aim.cursorSpeed * dt, -1, 1);
  } else if (s.holding) {
    wasHolding = true;
    releasedHold = s.holdT;
    s.holding = false;
    s.holdT = 0;
  }
  let powerNow = input.power;
  if (powerNow === undefined) {
    if (input.holdMs !== undefined) powerNow = input.holdMs / 1000 / SHOT.power.chargeTime;
    else if (wasHolding) powerNow = releasedHold / SHOT.power.chargeTime;
    else if (s.holding) powerNow = s.holdT / SHOT.power.chargeTime;
    else powerNow = SHOT.aim.basePower;
  }
  powerNow = Math.min(clamp(powerNow, 0, 1), powerCap(s.stamina[0])); // F8: tired arms cannot reach full power

  if (s.phase === 'serve') {
    s.serveT += dt;
    if (s.score.server === 0) {
      // The human serves with a swing: timing against the sweet spot sets the quality.
      if (input.swing) {
        const qTime = 1 - clamp(Math.abs(s.serveT - SERVE.sweet) / SERVE.window, 0, 1);
        s.swingT = 0;
        s.swingStroke = 'serve';
        s.swingPower = powerNow;
        s.swingAimX = s.aimX;
        s.swingAimY = s.aimY;
        s.swingTimingAim = false;
        launchServe(s, qTime);
      }
    } else if (s.twoPlayer) {
      // Player 1 serves with the second phone, same timing rule as player 0.
      s.ai.serveT += dt;
      if (input.p2?.swing) {
        const qTime = 1 - clamp(Math.abs(s.serveT - SERVE.sweet) / SERVE.window, 0, 1);
        s.ai.swingT = 0;
        s.aiStroke = 'serve';
        launchServe(s, qTime);
      }
    } else {
      s.ai.serveT += dt;
      const cfg = tuningOf(s.difficulty);
      if (s.ai.serveT >= cfg.serveDelay) {
        const qTime = clamp(cfg.serveSkill + gaussian(s.rng) * AI.serveSigma, 0.05, 1);
        s.ai.serveT = 0;
        s.ai.swingT = 0;
        s.aiStroke = 'serve';
        launchServe(s, qTime);
      }
    }
    return;
  }

  // Ball in flight ('serveFlight' or 'rally').
  const sw = PLAYER.swing;
  const b = s.ball;
  // Player 0 movement. With a phone (auto = true) the autopilot moves him sideways and in depth when no key is
  // pressed: it follows the ball line, steps in for short rally balls and walks him back behind the baseline
  // once the ball is hit; arrows always win. With the keyboard alone (auto = false) nothing moves by itself:
  // the keys steer sideways (move) and forward/back (moveX).
  const px0 = s.playerX; // F8: positions at the start of the step, for the distance run
  const pz0 = s.playerZ;
  const ax0 = s.ai.x;
  const az0 = s.ai.z;
  const auto = input.auto ?? true;
  const incomingHuman = s.lastHitBy === 1 && b.v.x < 0;
  const view = { ball: b, ballId: s.ballId, incoming: incomingHuman, isServe: s.isServe, server: s.score.server, serveSide: s.serveSide, bounces: s.bounces, surface: s.surface };
  const slow = s.holding ? PLAYER.chargeSlow : 1; // F4: the player slows down while charging a shot
  const vig0 = speedMul(s.stamina[0]); // F8: tired legs move slower and start slower
  if (auto) {
    const slideBefore = s.auto.slideId; // F9: entering a slide costs stamina once (F8 drainSlide)
    const pos = stepAutoMoveAll(s.auto, s.playerX, s.playerZ, input.move, input.moveX ?? 0, view, dt, 0, slow, vig0);
    s.playerX = pos.x;
    s.playerZ = pos.z;
    if (s.auto.slideId !== slideBefore) s.stamina[0] = drainSlide(s.stamina[0], s.surface);
  } else {
    s.auto.planId = -1;
    s.auto.vz = 0;
    s.auto.vx = 0;
    s.auto.slideT = 0;
    s.auto.slideV0 = 0;
    s.auto.slipT = 0;
    const sp = spaceOf(s.surface); // A6: per-venue movement limits
    if (input.move !== 0) s.playerZ = clamp(s.playerZ + input.move * PLAYER.speed * slow * vig0 * dt, -sp.zLimit, sp.zLimit);
    const moveX = input.moveX ?? 0;
    if (moveX !== 0) s.playerX = clamp(s.playerX + moveX * PLAYER.speed * slow * vig0 * dt, sp.xMin, PLAYER.xMax);
  }
  if (s.swingT >= 0) {
    s.swingT += dt;
    if (s.swingT > sw.duration) s.swingT = -1;
  }
  if (input.swing && s.swingT < 0) {
    s.swingT = input.swingLead ?? 0;
    s.swingShot = input.shot ?? 'topspin'; // latched: the shot type stays for the whole swing
    s.swingPower = powerNow; // F4: power and aim are latched at swing start
    // F7: a phone swing brings its own aim; keyboard uses the aim cursor.
    s.swingAimX = input.swingAimX !== undefined ? clamp(input.swingAimX, -1, 1) : s.aimX;
    s.swingAimY = input.swingAimY !== undefined ? clamp(input.swingAimY, -1, 1) : s.aimY;
    s.swingTimingAim = input.swingTimingAim === true;
    s.swingStroke = chooseStroke({
      serve: false,
      ballY: b.p.y,
      ballZ: b.p.z - s.playerZ,
      bounces: s.bounces,
      shot: s.swingShot,
      backhand: s.backhand,
    });
  }

  const incomingAi = s.lastHitBy === 0 && b.v.x > 0;
  const view1 = { ball: b, ballId: s.ballId, incoming: incomingAi, isServe: s.isServe, server: s.score.server, serveSide: s.serveSide, bounces: s.bounces };
  let p1Start = false; // player 1 starts a swing this step
  if (s.twoPlayer) {
    // Player 1 is a human: the autopilot moves the character, the second phone swings.
    const slideBefore2 = s.auto2.slideId; // F9: the second human pays for his slides too
    const pos2 = stepAutoMoveAll(s.auto2, s.ai.x, s.ai.z, 0, 0, { ...view1, surface: s.surface }, dt, 1, 1, speedMul(s.stamina[1]));
    s.ai.x = pos2.x;
    s.ai.z = pos2.z;
    if (s.auto2.slideId !== slideBefore2) s.stamina[1] = drainSlide(s.stamina[1], s.surface);
    if (s.ai.swingT >= 0) {
      s.ai.swingT += dt;
      if (s.ai.swingT > sw.duration) s.ai.swingT = -1;
    }
    if (input.p2?.swing && s.ai.swingT < 0) {
      s.ai.swingT = input.p2.swingLead ?? 0;
      s.aiShot = input.p2.shot ?? 'topspin';
      // F7: the second phone brings its own power and aim.
      s.p2Power = Math.min(clamp(input.p2.power ?? SHOT.aim.basePower, 0, 1), powerCap(s.stamina[1])); // F8 power cap
      s.p2AimX = clamp(input.p2.aimX ?? 0, -1, 1);
      s.p2AimY = clamp(input.p2.aimY ?? 0, -1, 1);
      s.p2TimingAim = input.p2.timingAim === true;
      p1Start = true;
    }
  } else {
    p1Start = stepAi(s.ai, view1, tuningOf(s.difficulty), s.rng, dt, s.surface, speedMul(s.stamina[1]));
  }
  if (p1Start) {
    // AI: with the human at the net it answers with a lob or a passing shot (no extra RNG draws otherwise).
    if (!s.twoPlayer) s.aiShot = chooseAiShot(s.rng, s.playerX > AI.net.humanNetX);
    s.aiStroke = chooseStroke({
      serve: false,
      ballY: b.p.y,
      ballZ: s.ai.z - b.p.z, // character space: the far player faces -x, so its right side is -z
      bounces: s.bounces,
      shot: s.aiShot, // player 1 in two-player mode uses the shot of his phone swing
      backhand: 2,
    });
  }

  // F8: running costs stamina by the metre run (sprinting costs double). Both sides pay: humans and the AI alike.
  if (dt > 0) {
    const d0 = Math.hypot(s.playerX - px0, s.playerZ - pz0);
    s.stamina[0] = drainRun(s.stamina[0], d0, d0 / dt, s.surface);
    const d1 = Math.hypot(s.ai.x - ax0, s.ai.z - az0);
    s.stamina[1] = drainRun(s.stamina[1], d1, d1 / dt, s.surface);
  }

  const res = stepWithNet(b, SURFACES[s.surface], NET_SPEC, () => next(s.rng), dt);
  if (res.net !== 'none') {
    // Report the contact to the renderer (the net dents and springs back, the tape dips and whips, the post leans).
    const pv = s.prev;
    s.netPing = {
      id: s.netPing.id + 1,
      kind: res.net,
      z: b.p.z,
      y: b.p.y,
      side: pv.p.x < 0 ? -1 : 1,
      speed: Math.hypot(pv.v.x, pv.v.y, pv.v.z),
    };
  }
  if (res.net === 'net') {
    // Net body: the ball dies on the hitter's side.
    if (s.isServe) fault(s);
    else awardPoint(s, other(s.lastHitBy!), 'net');
    return;
  }
  if (res.net === 'cord') s.cord = true;

  if (res.bounced) {
    if (s.isServe) {
      const inBox = isServeBoxIn(s.score.server, s.serveSide, b.p.x, b.p.z);
      if (inBox && s.cord) {
        // Let: the serve clipped the net cord and landed in the box. Replay it, no fault used.
        emit(s, { type: 'call', kind: 'let' });
        s.phase = 'dead';
        s.isServe = false;
        s.cord = false;
        s.deadT = MATCH.faultPause;
        return;
      }
      if (!inBox) {
        fault(s);
        return;
      }
      s.cord = false;
      s.bounces = 1;
      s.phase = 'rally';
      s.isServe = false;
      s.serveUnreturned = true; // the receiver must hit it before the second bounce
    } else {
      s.bounces++;
      if (s.bounces === 1) {
        if (!isInOpponentCourt(s.lastHitBy!, b.p.x, b.p.z)) {
          // A cord that lands out is called out, like any other ball that lands outside the lines.
          awardPoint(s, other(s.lastHitBy!), 'out');
          return;
        }
      } else {
        awardPoint(s, s.lastHitBy!, s.serveUnreturned ? 'ace' : 'winner');
        return;
      }
    }
  }

  // Racket contact. A groundstroke needs one bounce on the hitter's side; a volley is met in the air before the
  // bounce (bounces === 0, not on a serve). The ball must be on the hitter's side of the net, never over it.
  const canHit = s.bounces >= 1 || (!s.isServe && s.bounces === 0);
  if (canHit) {
    if (
      s.lastHitBy === 1 &&
      b.v.x < 0 &&
      b.p.x <= -BALL_RADIUS &&
      s.swingT >= sw.contactStart && s.swingT <= sw.contactEnd &&
      inReach(b.p.x, b.p.y, b.p.z, s.playerX, PLAYER.contactX, s.playerZ)
    ) {
      hitBall(s, 0, hitQuality(s.swingT, b.p.y, b.p.z, s.playerZ), s.swingShot, {
        power: s.swingPower,
        aimX: s.swingAimX,
        aimY: s.swingAimY,
        dev: timingDev(s.swingT),
        timingAim: s.swingTimingAim,
      });
      return;
    }
    if (
      s.lastHitBy === 0 &&
      b.v.x > 0 &&
      b.p.x >= BALL_RADIUS &&
      s.ai.swingT >= sw.contactStart && s.ai.swingT <= sw.contactEnd &&
      inReach(b.p.x, b.p.y, b.p.z, s.ai.x, -PLAYER.contactX, s.ai.z)
    ) {
      // Player 1 in two-player mode is human too: same F4 aim, power and timing, from the second phone (F7).
      hitBall(s, 1, hitQuality(s.ai.swingT, b.p.y, b.p.z, s.ai.z), s.aiShot, {
        power: s.p2Power,
        aimX: s.p2AimX,
        aimY: s.p2AimY,
        dev: timingDev(s.ai.swingT),
        timingAim: s.p2TimingAim,
      });
      return;
    }
  }

  // A ball that already bounced in and is now behind a player was not returned: the last hitter wins.
  // (A ball flying past the baseline before its bounce is only out when it lands.)
  if (s.bounces >= 1 && (b.p.x < s.playerX - FEED.behind || b.p.x > AI_X + FEED.behind)) {
    awardPoint(s, s.lastHitBy!, s.serveUnreturned ? 'ace' : 'winner');
  }
}
