// Motion of the net, of the top tape and of the pocket where the ball pushes: pure numbers, no three.js.
// src/render/net.ts writes these offsets into the cord grid, the tape and the posts; tests/netMotion.test.ts checks them.
export type NetHitKind = 'net' | 'cord' | 'post';

/** One contact of the ball with the net: kind, point on the net (lateral z, height y), side the ball came from (+1 = +x) and speed (m/s). */
export type NetHitInfo = { id: number; kind: NetHitKind; z: number; y: number; side: -1 | 1; speed: number };

/** A running wobble after a contact. `amp` is the largest offset (m); the first half wave pushes the net away from the ball. */
export type NetImpulse = {
  kind: NetHitKind;
  z: number;
  y: number;
  side: -1 | 1;
  amp: number;
  age: number;
  life: number;
  omega: number; // rad/s
  tau: number; // damping time (s)
};

const TAU = Math.PI * 2;
const SIGMA_Z: Record<NetHitKind, number> = { net: 0.55, cord: 0.5, post: 0.45 }; // lateral width of the dent (m)
const SIGMA_Y = 0.5; // vertical width of the net pocket (m)
const TOP_FOLLOW = 0.28; // a cord hit moves only the upper part of the net, down to this distance from the tape (m)

/** Turn a contact into a wobble: bigger hits push farther; the tape and the post have a faster, shorter shiver. */
export function makeImpulse(hit: NetHitInfo): NetImpulse {
  const speed = Math.max(0, hit.speed);
  const base = { z: hit.z, y: hit.y, side: hit.side, age: 0 };
  if (hit.kind === 'cord') {
    return { ...base, kind: 'cord', amp: Math.min(0.085, Math.max(0.03, 0.025 + 0.003 * speed)), life: 0.7, omega: TAU * 3.4, tau: 0.16 };
  }
  if (hit.kind === 'post') {
    return { ...base, kind: 'post', amp: Math.min(0.05, Math.max(0.02, 0.018 + 0.0015 * speed)), life: 0.6, omega: TAU * 3, tau: 0.14 };
  }
  return { ...base, kind: 'net', amp: Math.min(0.28, Math.max(0.08, 0.06 + 0.009 * speed)), life: 0.9, omega: TAU * 2.6, tau: 0.2 };
}

/** Damped oscillation: 0 at age 0, positive in the first half wave, again 0 after its life. */
export function wave(imp: NetImpulse): number {
  if (imp.age <= 0 || imp.age >= imp.life) return 0;
  return Math.exp(-imp.age / imp.tau) * Math.sin(imp.omega * imp.age);
}

/** Add `dt` to every impulse and drop the finished ones. */
export function stepImpulses(imps: NetImpulse[], dt: number): NetImpulse[] {
  for (const imp of imps) imp.age += dt;
  return imps.filter((imp) => imp.age < imp.life);
}

export type NetOffset = { dx: number; dy: number };

/**
 * Displacement of the net at lateral `z` and height `y` (metres); `topY` is the height of the tape bottom at z.
 * Net body: the mesh dents away from the ball and springs back. Cord: the tape and the upper cords dip and whip.
 * Post: a small shiver of the mesh next to the post. `out` receives { dx, dy } to add to the resting point.
 */
export function netOffset(imps: readonly NetImpulse[], z: number, y: number, topY: number, out: NetOffset): NetOffset {
  let dx = 0;
  let dy = 0;
  for (const imp of imps) {
    const w = wave(imp);
    if (w === 0) continue;
    const dz = (z - imp.z) / SIGMA_Z[imp.kind];
    const gz = Math.exp(-dz * dz);
    if (gz < 1e-4) continue;
    if (imp.kind === 'cord') {
      const dTop = (topY - y) / TOP_FOLLOW;
      const k = imp.amp * w * gz * Math.exp(-dTop * dTop);
      dy -= k; // the tape is dragged down by the ball...
      dx -= imp.side * 0.55 * k; // ...and pushed to the other side, then it whips back
    } else {
      // Pocket: strongest at the point of contact, weaker toward the bottom cord and the tape.
      const dY = (y - imp.y) / SIGMA_Y;
      dx -= imp.side * imp.amp * w * gz * (0.35 + 0.65 * Math.exp(-dY * dY));
    }
  }
  out.dx = dx;
  out.dy = dy;
  return out;
}

/** Shift along x for the ball while it sits in the pocket of a net-body hit, so it presses the net instead of floating. */
export function ballPocketX(imps: readonly NetImpulse[], z: number, y: number): number {
  let dx = 0;
  for (const imp of imps) {
    if (imp.kind !== 'net') continue;
    const w = wave(imp);
    if (w === 0) continue;
    const dz = (z - imp.z) / SIGMA_Z.net;
    const dY = (y - imp.y) / SIGMA_Y;
    dx -= imp.side * imp.amp * w * Math.exp(-dz * dz) * (0.35 + 0.65 * Math.exp(-dY * dY));
  }
  return dx;
}

/** Lean of the post at lateral `zPost` (rotation about z in radians): a post hit pushes the post away from the ball. */
export function postTilt(imps: readonly NetImpulse[], zPost: number): number {
  let a = 0;
  for (const imp of imps) {
    if (imp.kind !== 'post' || Math.abs(imp.z - zPost) > 0.35) continue;
    a += imp.side * (imp.amp / 0.05) * 0.035 * wave(imp);
  }
  return a;
}
