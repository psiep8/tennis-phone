// Ring buffer of the last ~200 ms of rally states.
// A phone swing is judged at its true peak time: rewind to the step that contains the peak,
// start the swing there so its contact-sweet moment is the peak, then replay to the present.
// Pure TS: no DOM, no three.js. Rewind is capped at NET.rewindMs.
import { DT } from './ball.ts';
import { NET, PLAYER } from '../config.ts';
import { loadRally, saveRally, stepRally, type RallyInput, type RallySnapshot, type RallyState } from './rally.ts';

type StepRecord = {
  wallMs: number; // PC clock time at the end of this step
  move: RallyInput['move'];
  swing: boolean;
  swingLead: number;
  snap: RallySnapshot | null; // state AFTER this step
};

export type SwingResult =
  | 'applied' // swing inserted in the recorded history and replayed
  | 'pending' // peak is now or later: caller should start the swing at the next step
  | 'none'; // no history to rewind into

export class RewindBuffer {
  private readonly recs: StepRecord[] = [];
  private readonly capacity: number;
  private head = 0; // next slot to write
  private len = 0;

  constructor(capacity: number = NET.rewindSteps) {
    this.capacity = capacity;
    for (let i = 0; i < capacity; i++) {
      this.recs.push({ wallMs: -Infinity, move: 0, swing: false, swingLead: 0, snap: null });
    }
  }

  get count(): number {
    return this.len;
  }

  private at(i: number): StepRecord {
    return this.recs[(this.head - this.len + i + this.capacity) % this.capacity];
  }

  /** Remember the state after one sim step (call right after stepRally). */
  record(wallMs: number, input: RallyInput, s: RallyState): void {
    const r = this.recs[this.head];
    r.wallMs = wallMs;
    r.move = input.move;
    r.swing = input.swing;
    r.swingLead = input.swingLead ?? 0;
    r.snap = saveRally(s, r.snap ?? undefined);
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
   */
  applySwingAt(s: RallyState, peakWallMs: number, nowWallMs: number, maxRewindMs = NET.rewindMs): SwingResult {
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
    const inputs: { move: RallyInput['move']; swing: boolean; swingLead: number }[] = [];
    for (let i = k; i < this.len; i++) {
      const r = this.at(i);
      inputs.push(
        i === k
          ? { move: r.move, swing: true, swingLead: lead }
          : { move: r.move, swing: r.swing, swingLead: r.swingLead },
      );
    }

    const before = this.at(k - 1).snap!;
    const oldSeq = s.eventSeq;
    loadRally(s, before);

    for (let i = k; i < this.len; i++) {
      const inp = inputs[i - k];
      stepRally(s, { move: inp.move, swing: inp.swing, swingLead: inp.swingLead }, DT);
      const r = this.at(i);
      r.swing = inp.swing;
      r.swingLead = inp.swingLead;
      r.snap = saveRally(s, r.snap ?? undefined);
    }

    // The queue holds only undrained events: drop the regenerated ones that were already emitted.
    const already = oldSeq - before.eventSeq;
    if (already > 0) s.events.splice(0, Math.min(already, s.events.length));
    return 'applied';
  }
}
