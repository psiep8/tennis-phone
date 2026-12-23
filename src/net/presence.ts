// Phone presence for the automatic pause: which slots the match waits for, and which of them are missing.
// Pure (no DOM, no PeerJS) so it can be tested.
export type PhoneNeed = [slot0: boolean, slot1: boolean]; // slots the match waits for (slot 1 only matters in two-player mode)

/** Needs at the start or restart of a match: both slots in two-player mode; a slot-0 phone only if one is connected. */
export function needAtStart(twoPlayer: boolean, present: readonly number[]): PhoneNeed {
  return [twoPlayer || present.includes(0), twoPlayer];
}

/** A phone that answers again is a phone the match waits for again (a slot-1 phone only counts in two-player mode). */
export function notePhonePresent(need: PhoneNeed, twoPlayer: boolean, present: readonly number[]): PhoneNeed {
  return [need[0] || present.includes(0), need[1] || (twoPlayer && present.includes(1))];
}

/** Slots that are waited for but are not present now (0 = Posto 1, 1 = Posto 2). */
export function missingPhones(need: PhoneNeed, present: readonly number[]): number[] {
  const missing: number[] = [];
  for (const s of [0, 1] as const) if (need[s] && !present.includes(s)) missing.push(s);
  return missing;
}

/** "Continua con la tastiera": player 1 can play on the keyboard, so slot 0 no longer holds the match. */
export function skipSlot0(need: PhoneNeed): PhoneNeed {
  return [false, need[1]];
}
