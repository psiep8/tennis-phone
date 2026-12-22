// Rollback for phone swings in a match: snapshots of the match state for RewindRing.
import { RewindRing } from './rewind.ts';
import { stepMatch } from './match.ts';
import type { MatchState } from './matchTypes.ts';

export function saveMatch(s: MatchState): MatchState {
  const snap = structuredClone(s);
  snap.events = [];
  return snap;
}

export function loadMatch(s: MatchState, snap: MatchState): void {
  const events = s.events;
  Object.assign(s, structuredClone(snap));
  s.events = events; // the event queue stays; RewindRing drops the regenerated events
}

export class MatchRewindBuffer extends RewindRing<MatchState, MatchState> {
  constructor(capacity?: number) {
    super({ step: (s, i, dt) => stepMatch(s, i, dt), save: saveMatch, load: loadMatch }, capacity);
  }
}
