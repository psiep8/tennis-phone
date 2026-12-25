// Tappa 3 — TV direction (pure, no three.js): which broadcast camera shows the match now.
// Rules (a shot changes only while the ball is not in a rally, so there is never a cut during the exchange):
//  - 'serve': the low side camera ('bassa') waits with the server;
//  - 'serveFlight': the main high camera ('alta') shows the serve and its flight on the whole court;
//  - 'rally': the shoulder camera ('spalla') shows the whole rally (near player large, head to feet);
//  - 'dead' / 'over': the shot stays (the automatic slow-motion replay covers most of it).
// Entering the pre-serve shot waits at least RENDER.tv.minHold seconds after the previous cut, so short lets and
// faults never flicker; the serve and the return switch at once, because the ball is flying.
import { RENDER } from '../config.ts';
import type { MatchPhase } from '../sim/matchTypes.ts';
import type { TvShot } from './cameras.ts';

export type DirectorState = { phase: MatchPhase; t: number }; // t = match clock in seconds

export class Director {
  private shot: TvShot = 'alta';
  private lastCut = -Infinity;

  /** The shot in use right now (setRegia uses it to come back to TV without a wrong frame). */
  get current(): TvShot {
    return this.shot;
  }

  /** Shot to show now. Call every live frame with the match state. */
  update(s: DirectorState): TvShot {
    if (s.phase === 'rally') return this.switchTo('spalla', s.t);
    if (s.phase === 'serveFlight') return this.switchTo('alta', s.t);
    if (s.phase === 'serve' && this.shot !== 'bassa' && s.t - this.lastCut >= RENDER.tv.minHold) return this.switchTo('bassa', s.t);
    return this.shot;
  }

  private switchTo(shot: TvShot, t: number): TvShot {
    if (shot !== this.shot) {
      this.shot = shot;
      this.lastCut = t;
    }
    return this.shot;
  }

  reset(): void {
    this.shot = 'alta';
    this.lastCut = -Infinity;
  }
}
