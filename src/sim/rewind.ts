// Ring buffer of the last ~200 ms of simulation states.
// A phone swing is judged at its true peak time: rewind to the step that contains the peak,
// start the swing there so its contact-sweet moment is the peak, then replay to the present.
// Pure TS: no DOM, no three.js. Rewind is capped at NET.rewindMs.
import { DT } from './ball.ts';
import { NET, PLAYER } from '../config.ts';
import { loadRally, saveRally, stepRally, type RallyInput, type RallySnapshot, type RallyState } from './rally.ts';
import type { SwingType } from '../net/protocol.ts';
import type { Player } from './scoring.ts';

/** Input recorded per step: the practice-rally input plus the second player's swing (two-player match). */
export type RingInput = RallyInput & { p2?: { swing: boolean; swingLead?: number; shot?: SwingType } };

export type SwingResult =
  | 'applied' // swing inserted in the recorded history and replayed
  | 'pending' // peak is now or later: caller should start the swing at the next step
  | 'none'; // no history to rewind into

export type Rewindable = { events: unknown[]; eventSeq: number };

export type RewindOps<S extends Rewindable, Snap extends { eventSeq: number }> = {
  step(s: S, input: RingInput, dt: number): void;
  save(s: S): Snap; // snapshot without the event queue
  load(s: S, snap: Snap): void; // restore; must leave s.events untouched
};

type StepRecord<Snap> = {
  wallMs: number; // PC clock time at the end of this step
  move: RallyInput['move'];
  swing: boolean;
  swingLead: number;
  shot: SwingType;
  p2: boolean; // second player's swing (player 1 in two-player mode)
  p2Lead: number;
  p2Shot: SwingType;
  snap: Snap | null; // state AFTER this step
};

export class RewindRing<S extends Rewindable, Snap extends { eventSeq: number }> {
  private readonly recs: StepRecord<Snap>[] = [];
  private readonly capacity: number;
  private readonly ops: RewindOps<S, Snap>;
  private head = 0; // next slot to write
  private len = 0;

  constructor(ops: RewindOps<S, Snap>, capacity: number = NET.rewindSteps) {
    this.ops = ops;
    this.capacity = capacity;
    for (let i = 0; i < capacity; i++) {
      this.recs.push({ wallMs: -Infinity, move: 0, swing: false, swingLead: 0, shot: 'topspin', p2: false, p2Lead: 0, p2Shot: 'topspin', snap: null });
    }
  }

  get count(): number {
    return this.len;
  }

  private at(i: number): StepRecord<Snap> {
    return this.recs[(this.head - this.len + i + this.capacity) % this.capacity];
  }

  /** Remember the state after one sim step (call right after the step function). */
  record(wallMs: number, input: RingInput, s: S): void {
    const r = this.recs[this.head];
    r.wallMs = wallMs;
    r.move = input.move;
    r.swing = input.swing;
    r.swingLead = input.swingLead ?? 0;
    r.shot = input.shot ?? 'topspin';
    r.p2 = input.p2?.swing ?? false;
    r.p2Lead = input.p2?.swingLead ?? 0;
    r.p2Shot = input.p2?.shot ?? 'topspin';
    r.snap = this.ops.save(s);
    this.head = (this.head + 1) % this.capacity;
    if (this.len < this.capacity) this.len++;
  }

  reset(): void {
    this.len = 0;
    this.head = 0;
  }

  /** PC clock time at the end of the last recorded step. */
  latestWallMs(): number {
    return this.len > 0 ? this.at(this.len - 1).wallMs : -Infinity;
  }

  /**
   * Insert a swing whose peak happened at `peakWallMs` (PC clock) and replay to the present.
   * `nowWallMs` caps how far back the swing may reach (maxRewindMs).
   * player: whose racket swung (0 = near player, 1 = far player in two-player mode).
   */
  applySwingAt(s: S, peakWallMs: number, nowWallMs: number, maxRewindMs = NET.rewindMs, shot: SwingType = 'topspin', player: Player = 0): SwingResult {
    if (this.len === 0) return 'none';
    if (peakWallMs >= this.latestWallMs()) return 'pending';

    const oldest = this.at(0).wallMs;
    const target = Math.max(peakWallMs, nowWallMs - maxRewindMs, oldest);
    // First record whose end time is >= target: the step during which the peak happened.
    let k = this.len - 1;
    while (k > 0 && this.at(k - 1).wallMs >= target) k--;
    if (k === 0) return 'pending'; // history too short to cover the peak

    // Swing timer at the end of step k so that swingT == contactSweet at time `target`.
    const lead = PLAYER.swing.contactSweet + (this.at(k).wallMs - target) / 1000;

    // Keep the inputs of the steps we are about to replay (the snapshots get overwritten).
    const inputs: RingInput[] = [];
    for (let i = k; i < this.len; i++) {
      const r = this.at(i);
      const p2 = { swing: r.p2, swingLead: r.p2Lead, shot: r.p2Shot };
      inputs.push(
        i === k
          ? player === 0
            ? { move: r.move, swing: true, swingLead: lead, shot, p2 }
            : { move: r.move, swing: r.swing, swingLead: r.swingLead, shot: r.shot, p2: { swing: true, swingLead: lead, shot } }
          : { move: r.move, swing: r.swing, swingLead: r.swingLead, shot: r.shot, p2 },
      );
    }

    const before = this.at(k - 1).snap!;
    const oldSeq = s.eventSeq;
    this.ops.load(s, before);

    for (let i = k; i < this.len; i++) {
      const inp = inputs[i - k]!;
      this.ops.step(s, inp, DT);
      const r = this.at(i);
      r.swing = inp.swing;
      r.swingLead = inp.swingLead ?? 0;
      r.shot = inp.shot ?? 'topspin';
      r.p2 = inp.p2?.swing ?? false;
      r.p2Lead = inp.p2?.swingLead ?? 0;
      r.p2Shot = inp.p2?.shot ?? 'topspin';
      r.snap = this.ops.save(s);
    }

    // The queue holds only undrained events: drop the regenerated ones that were already emitted.
    const already = oldSeq - before.eventSeq;
    if (already > 0) s.events.splice(0, Math.min(already, s.events.length));
    return 'applied';
  }
}

/** Rewind buffer for the M0 practice rally. */
export class RewindBuffer extends RewindRing<RallyState, RallySnapshot> {
  constructor(capacity: number = NET.rewindSteps) {
    super({ step: (s, i, dt) => stepRally(s, i, dt), save: (s) => saveRally(s), load: loadRally }, capacity);
  }
}
