// Tier railings: tempered glass balustrade with a round steel handrail on the big oval bowl, painted steel
// tube railings with square posts in the other venues. Steel parts merge into the bowl steel mesh; the glass
// panels go into their own transparent mesh (one extra draw call for the whole bowl).
import { box, quad, tube, type Pts } from './bowlSweep.ts';
import type { E } from './bowlPlan.ts';

const RAIL_TOP = 1.06; // handrail height above the step (m)
const GLASS_TOP = 0.98;

/** Add the railing of one tier to the steel and glass lists. `edges` is the ring at the tier front. */
export function addTierRail(steel: Pts, glass: Pts, edges: E[], y: number, withGlass: boolean): void {
  for (const e of edges) {
    const at = (t: number): [number, number] => [e.ax + (e.bx - e.ax) * t, e.az + (e.bz - e.az) * t];
    const a = at(0);
    const b = at(1);
    const posts = Math.max(1, Math.round(e.len / 2.0));
    if (withGlass) {
      // Tempered glass panel in a steel shoe channel, round handrail on top, slim posts and base plates.
      quad(
        glass,
        [a[0], y + 0.10, a[1]],
        [b[0], y + 0.10, b[1]],
        [b[0], y + GLASS_TOP, b[1]],
        [a[0], y + GLASS_TOP, a[1]],
      );
      box(steel, e.len + 0.02, 0.07, 0.07, e.mx, y + 0.075, e.mz, e.yaw);
      tube(steel, [a[0], y + RAIL_TOP, a[1]], [b[0], y + RAIL_TOP, b[1]], 0.03, 8);
      for (let i = 0; i < posts; i++) {
        const [x, z] = at((i + 0.5) / posts);
        box(steel, 0.05, RAIL_TOP, 0.055, x, y + RAIL_TOP / 2, z, e.yaw);
        box(steel, 0.16, 0.022, 0.16, x, y + 0.011, z, e.yaw);
      }
    } else {
      // Painted steel: round handrail, two mid rails, square posts with base plates.
      tube(steel, [a[0], y + RAIL_TOP, a[1]], [b[0], y + RAIL_TOP, b[1]], 0.028, 8);
      tube(steel, [a[0], y + 0.72, a[1]], [b[0], y + 0.72, b[1]], 0.018, 6);
      tube(steel, [a[0], y + 0.38, a[1]], [b[0], y + 0.38, b[1]], 0.018, 6);
      for (let i = 0; i < posts; i++) {
        const [x, z] = at((i + 0.5) / posts);
        box(steel, 0.055, RAIL_TOP, 0.055, x, y + RAIL_TOP / 2, z, e.yaw);
        box(steel, 0.16, 0.022, 0.16, x, y + 0.011, z, e.yaw);
      }
    }
  }
}
