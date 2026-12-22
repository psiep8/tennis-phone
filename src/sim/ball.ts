// Tennis ball simulation. Pure TypeScript: no rendering, no DOM, deterministic.
// Units: metres, seconds, rad/s. Axes: x = along the court, y = up, z = across.
export type Vec3 = { x: number; y: number; z: number };
export type Ball = { p: Vec3; v: Vec3; w: Vec3 };
export type Surface = { restitution: number; friction: number };

export const BALL_RADIUS = 0.0335;
export const BALL_MASS = 0.0577;
export const DT = 1 / 240;
const GRAVITY = 9.81;
const AIR_DENSITY = 1.21;
const DRAG_COEFF = 0.507;
const INERTIA_FACTOR = 0.55; // I = factor * m * r^2 (hollow ball)
const AREA = Math.PI * BALL_RADIUS * BALL_RADIUS;

export type SurfaceName = 'clay' | 'hard' | 'indoor' | 'grass';

// Starting values for gameplay tuning, not official measurements.
// Pace order (CPR, see tests): clay (slow, high) < hard (outdoor cement) < indoor cement (slightly faster) < grass (fast, low).
export const SURFACES: Record<SurfaceName, Surface> = {
  clay: { restitution: 0.83, friction: 0.8 },
  hard: { restitution: 0.8, friction: 0.65 },
  indoor: { restitution: 0.8, friction: 0.61 },
  grass: { restitution: 0.74, friction: 0.55 },
};

export function isSurfaceName(v: string): v is SurfaceName {
  return v === 'clay' || v === 'hard' || v === 'indoor' || v === 'grass';
}

const len = (a: Vec3) => Math.hypot(a.x, a.y, a.z);
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export function acceleration(v: Vec3, w: Vec3): Vec3 {
  const speed = len(v);
  const a = { x: 0, y: -GRAVITY, z: 0 };
  if (speed < 1e-6) return a;
  const k = (0.5 * AIR_DENSITY * AREA) / BALL_MASS;
  a.x -= k * DRAG_COEFF * speed * v.x;
  a.y -= k * DRAG_COEFF * speed * v.y;
  a.z -= k * DRAG_COEFF * speed * v.z;
  const m = cross(w, v); // Magnus direction
  const mLen = len(m);
  if (mLen > 1e-6) {
    const spinSpeed = (BALL_RADIUS * mLen) / speed; // only spin across the flight path lifts
    const cl = 1 / (2.022 + 0.981 * (speed / spinSpeed));
    const f = (k * cl * speed * speed) / mLen;
    a.x += f * m.x;
    a.y += f * m.y;
    a.z += f * m.z;
  }
  return a;
}

/** Impact with a horizontal surface, including spin/friction coupling. */
export function bounce(ball: Ball, s: Surface): void {
  const jn = (1 + s.restitution) * Math.abs(ball.v.y); // normal impulse per unit mass
  const r = { x: 0, y: -BALL_RADIUS, z: 0 };
  const wr = cross(ball.w, r);
  const ux = ball.v.x + wr.x; // slip velocity of the contact point
  const uz = ball.v.z + wr.z;
  const slip = Math.hypot(ux, uz);
  ball.v.y = -s.restitution * ball.v.y;
  if (slip < 1e-6) return;
  const jt = Math.min(s.friction * jn, slip / (1 + 1 / INERTIA_FACTOR));
  const dv = { x: (-jt * ux) / slip, y: 0, z: (-jt * uz) / slip };
  const torque = cross(r, dv);
  const inv = 1 / (INERTIA_FACTOR * BALL_RADIUS * BALL_RADIUS);
  ball.v.x += dv.x;
  ball.v.z += dv.z;
  ball.w.x += torque.x * inv;
  ball.w.y += torque.y * inv;
  ball.w.z += torque.z * inv;
}

/** Advance one fixed step (midpoint integration). Returns true on a bounce. */
export function step(ball: Ball, surface: Surface, dt = DT): boolean {
  const a1 = acceleration(ball.v, ball.w);
  const mid = {
    x: ball.v.x + (a1.x * dt) / 2,
    y: ball.v.y + (a1.y * dt) / 2,
    z: ball.v.z + (a1.z * dt) / 2,
  };
  const a2 = acceleration(mid, ball.w);
  ball.p.x += mid.x * dt;
  ball.p.y += mid.y * dt;
  ball.p.z += mid.z * dt;
  ball.v.x += a2.x * dt;
  ball.v.y += a2.y * dt;
  ball.v.z += a2.z * dt;
  if (ball.p.y <= BALL_RADIUS && ball.v.y < 0) {
    ball.p.y = BALL_RADIUS;
    bounce(ball, surface);
    return true;
  }
  return false;
}

// --- Net ---
export type NetSpec = {
  halfWidth: number;
  centreHeight: number;
  postHeight: number;
  bandHeight: number;
  cordKeepMin: number;
  cordKeepMax: number;
  cordPopMin: number;
  cordPopMax: number;
  cordSideMax: number;
  bodyRebound: number;
  bodyDamp: number;
};

export type NetHit = 'none' | 'cord' | 'net';

/** Height of the top of the net (tape included) at lateral position z: parabolic from posts to centre. */
export function netHeight(z: number, net: NetSpec): number {
  const u = z / net.halfWidth;
  return net.centreHeight + (net.postHeight - net.centreHeight) * u * u + net.bandHeight;
}

/** Ball crossed the plane x = 0 during this step: check the net. rnd is called only on a net cord. */
function netCrossing(ball: Ball, net: NetSpec, p0x: number, p0y: number, p0z: number, rnd: () => number): NetHit {
  const dx = ball.p.x - p0x;
  if (dx === 0) return 'none';
  const f = -p0x / dx; // fraction of the step where x = 0
  if (f <= 0 || f > 1) return 'none';
  const yc = p0y + (ball.p.y - p0y) * f;
  const zc = p0z + (ball.p.z - p0z) * f;
  if (Math.abs(zc) > net.halfWidth) return 'none'; // around the post
  const top = netHeight(zc, net);
  if (yc > top + BALL_RADIUS) return 'none'; // cleared the net
  const side = p0x < 0 ? -1 : 1; // side the ball came from
  if (yc >= top - net.bandHeight) {
    // Net cord: clip the top tape. Keep 15-35% of the speed, small seeded pop and deflection.
    const keep = net.cordKeepMin + (net.cordKeepMax - net.cordKeepMin) * rnd();
    const pop = net.cordPopMin + (net.cordPopMax - net.cordPopMin) * rnd();
    const kick = (rnd() * 2 - 1) * net.cordSideMax;
    ball.v.x *= keep;
    ball.v.y = Math.max(ball.v.y * keep, 0) + pop;
    ball.v.z = ball.v.z * keep + kick;
    ball.w.x *= keep;
    ball.w.y *= keep;
    ball.w.z *= keep;
    ball.p.x = -side * (BALL_RADIUS + 0.002); // just past the net
    ball.p.y = Math.max(yc, BALL_RADIUS);
    ball.p.z = zc;
    return 'cord';
  }
  // Net body: the ball dies on the hitter's side.
  ball.v.x = side * Math.abs(ball.v.x) * net.bodyRebound;
  ball.v.y *= net.bodyDamp;
  ball.v.z *= net.bodyDamp;
  ball.w.x *= net.bodyDamp;
  ball.w.y *= net.bodyDamp;
  ball.w.z *= net.bodyDamp;
  ball.p.x = side * (BALL_RADIUS + 0.002);
  ball.p.y = Math.max(yc, BALL_RADIUS);
  ball.p.z = zc;
  return 'net';
}

/** Advance one fixed step with the net in the middle (swept test from the previous position). */
export function stepWithNet(
  ball: Ball,
  surface: Surface,
  net: NetSpec,
  rnd: () => number = () => 0.5,
  dt = DT,
): { bounced: boolean; net: NetHit } {
  const p0x = ball.p.x;
  const p0y = ball.p.y;
  const p0z = ball.p.z;
  const bounced = step(ball, surface, dt);
  let netHit: NetHit = 'none';
  if ((p0x < 0 && ball.p.x >= 0) || (p0x > 0 && ball.p.x <= 0)) {
    netHit = netCrossing(ball, net, p0x, p0y, p0z, rnd);
  }
  return { bounced, net: netHit };
}
