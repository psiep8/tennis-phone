// Clock sync between phone and PC (pure TS).
// Phone sends ping at t0 (phone clock). PC answers pong with t1 = PC time when it arrived.
// Phone receives the pong at t3. Then RTT = t3 - t0 and offset = PC clock - phone clock.
// The lowest-RTT sample is the most trustworthy, so it is kept until it gets old.

export type ClockSync = {
  /** Feed a received pong. Returns true when this sample became the best one. */
  onPong(t0: number, t1: number, t3: number): boolean;
  /** PC clock minus phone clock, or null before the first pong. */
  offset(): number | null;
  rtt(): number | null;
  /** Convert a phone timestamp (ms) to the PC clock, or null before the first pong. */
  toPc(phoneTime: number): number | null;
};

/** Clock source shared by both devices: ms since the performance time origin (epoch-like, monotonic). */
export function nowMs(): number {
  return performance.timeOrigin + performance.now();
}

export type ClockSyncOptions = {
  maxAgeMs?: number; // an old best sample is replaced even by a slower one
  maxRttMs?: number; // samples slower than this are ignored
};

export function createClockSync(opts: ClockSyncOptions = {}): ClockSync {
  const maxAgeMs = opts.maxAgeMs ?? 30000;
  const maxRttMs = opts.maxRttMs ?? 2000;
  let best: { offset: number; rtt: number; at: number } | null = null;

  return {
    onPong(t0, t1, t3) {
      const rtt = t3 - t0;
      // t1 cannot be later than t3 measured from the same start; allow small clock skew but not nonsense.
      if (!Number.isFinite(rtt) || rtt < 0 || rtt > maxRttMs) return false;
      const sample = { offset: t1 - (t0 + rtt / 2), rtt, at: t3 };
      if (!best || sample.rtt < best.rtt || t3 - best.at > maxAgeMs) {
        best = sample;
        return true;
      }
      return false;
    },
    offset() {
      return best ? best.offset : null;
    },
    rtt() {
      return best ? best.rtt : null;
    },
    toPc(phoneTime) {
      return best ? phoneTime + best.offset : null;
    },
  };
}
