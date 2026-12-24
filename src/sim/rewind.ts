// Ring buffer of the last ~200 ms of simulation states.
// A phone swing is judged at its true peak time: rewind to the step that covers the swing start
// (contactSweet before the peak, so the sweet spot is the peak) and replay to the present.
// Replaying from the swing start lets the ball be met before the peak (early contact → aims left)
// as well as after it (late contact → aims right).
// Pure TS: no DOM, no three.js. Rewind is capped at NET.rewindMs.
import { DT } from './ball.ts';
import { NET, PLAYER } from '../config.ts';
import { loadRally, saveRally, stepRally, type RallyInput, type RallySnapshot, type RallyState } from './rally.ts';
import type { SwingType } from '../net/protocol.ts';
import type { Player } from './scoring.ts';
import type { P2Input } from './matchTypes.ts';

/** Input recorded per step: the practice-rally input, a phone swing's power/aim (F7) and the second player's swing. */
export type RingInput = RallyInput & {
  power?: number; // F7: explicit swing power carried by a phone swing
  swingAimX?: number; // F4/F7: explicit aim latched by a swing (phone)
  swingAimY?: number;
  holdAimX?: number; // F7: absolute aim while a phone holds (replay keeps the same aim cursor)
  holdAimY?: number;
  swingTimingAim?: boolean; // F7: the swing inserted here aims with its timing (phone swing)
  p2?: P2Input;
};

/** F7: what a phone swing brings to the swing it inserts. Missing fields keep the normal defaults (topspin, base power, centre aim). */
export type SwingSpec = { shot?: SwingType; power?: number; aimX?: number; aimY?: number; timingAim?: boolean };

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
  input: RingInput; // the input that produced this step (swing, lead, shot, phone power/aim, second player)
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
      this.recs.push({ wallMs: -Infinity, input: { move: 0, swing: false }, snap: null });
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
    r.input = input.p2 ? { ...input, p2: { ...input.p2 } } : { ...input };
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
   * swing: the shot type, or (F7) the shot type plus the phone's power and aim (aimX/aimY -1..1).
   */
  applySwingAt(
    s: S,
    peakWallMs: number,
    nowWallMs: number,
    maxRewindMs = NET.rewindMs,
    swing: SwingType | SwingSpec = 'topspin',
    player: Player = 0,
  ): SwingResult {
    if (this.len === 0) return 'none';
    if (this.len < 2) return 'pending'; // need the snapshot before the first replayed step
    if (peakWallMs >= this.latestWallMs()) return 'pending';

    const oldest = this.at(0).wallMs;
    const target = Math.max(peakWallMs, nowWallMs - maxRewindMs, oldest);
    const sweet = PLAYER.swing.contactSweet;
    // The swing began `sweet` seconds before its peak: replay from the step that covers that start
    // (at least step 1, because step k needs the snapshot of step k - 1). History may be shorter than
    // sweet + maxRewind, so when the start is older than the buffer the swing starts already in progress
    // at step 1; the swing timer still reaches contactSweet exactly at `target`.
    const startMs = target - sweet * 1000;
    let k = 1;
    while (k < this.len - 1 && this.at(k).wallMs < startMs) k++;

    const spec: SwingSpec = typeof swing === 'string' ? { shot: swing } : swing;
    const shot = spec.shot ?? 'topspin';

    // Swing timer at the end of step k so that swingT == contactSweet at time `target` (the peak).
    const lead = Math.max(0, sweet + (this.at(k).wallMs - target) / 1000);

    // Keep the inputs of the steps we are about to replay (the snapshots get overwritten).
    // Step k gets the phone swing (with its F7 power and aim); the later steps replay as recorded.
    const inputs: RingInput[] = [];
    for (let i = k; i < this.len; i++) {
      const inp: RingInput = { ...this.at(i).input };
      if (i === k) {
        if (player === 0) {
          inp.swing = true;
          inp.swingLead = lead;
          inp.shot = shot;
          if (spec.power !== undefined) inp.power = spec.power;
          if (spec.aimX !== undefined) inp.swingAimX = spec.aimX;
          if (spec.aimY !== undefined) inp.swingAimY = spec.aimY;
          if (spec.timingAim !== undefined) inp.swingTimingAim = spec.timingAim;
        } else {
          const p2: P2Input = { ...(inp.p2 ?? { swing: false }), swing: true, swingLead: lead, shot };
          if (spec.power !== undefined) p2.power = spec.power;
          if (spec.aimX !== undefined) p2.aimX = spec.aimX;
          if (spec.aimY !== undefined) p2.aimY = spec.aimY;
          if (spec.timingAim !== undefined) p2.timingAim = spec.timingAim;
          inp.p2 = p2;
        }
      }
      inputs.push(inp);
    }

    const before = this.at(k - 1).snap!;
    const oldSeq = s.eventSeq;
    this.ops.load(s, before);

    for (let i = k; i < this.len; i++) {
      const inp = inputs[i - k]!;
      this.ops.step(s, inp, DT);
      const r = this.at(i);
      r.input = inp;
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
