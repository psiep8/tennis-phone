// Character view: owns a realistic human model and feeds the pure animation with sim state.
// Animation never drives the sim.
import type * as THREE from 'three';
import { PLAYER } from '../config.ts';
import type { SurfaceName } from '../sim/ball.ts';
import type { SwingType } from '../net/protocol.ts';
import { chooseStroke, type StrokeName } from '../sim/stroke.ts';
import { HOP_TIME, ease, type Mood } from './anim.ts';
import { poseFor } from './poses.ts';
import { createHuman } from './human.ts';
import { createMocapDriver, loadStrokes } from './mocapPlayer.ts';
import { createRunDriver, RUN_MIN_SPEED, type RunDriver } from './mocapRun.ts';
import { withLegs } from './mocapClips.ts';
import { gripFor, type GripName } from './grip.ts';

const MIX = 0.12; // cross-fade between the procedural pose and the mocap run (s)
export type PlayerViewOptions = { x: number; facing: 1 | -1; url: string; racket: number; racketUrl?: string; backhand?: 1 | 2; mocapUrl?: string; gaitUrl?: string; tint?: number };

/** What the view needs from the sim / presentation each frame. */
export type PlayerInput = {
  t: number; // match time (s)
  x?: number; // depth position on the court (m); default: the fixed x given at creation
  z: number; // lateral position on the court (m)
  swingT: number; // -1 idle, else seconds since the swing started
  serveT: number; // >= 0 while this character is preparing to serve, else -1
  ball: { x: number; y: number; z: number }; // world ball position
  incoming: boolean; // the ball is flying toward this character
  mood: Mood;
  moodT: number; // seconds since the mood started
  shot?: SwingType; // shot type of the swing (rally; default topspin)
  bounces?: number; // bounces since the last hit (0 = volley, from Tappa 7)
  stroke?: StrokeName; // stroke latched by the sim (or recorded in the replay); overrides the lookup
  vx?: number; // forward speed (m/s), + = toward the net (from Tappa 7)
  slide?: boolean; // F9: sliding toward a far ball (lunge pose, no run)
  slideDir?: number; // F9: lateral slide direction (+ = toward +z)
  surface?: SurfaceName; // F9: court surface (grass = low stance, small steps)
};

export type PlayerView = { update(input: PlayerInput): void; readonly root: THREE.Group; readonly stroke: StrokeName };

export async function createPlayerView(scene: THREE.Scene, opts: PlayerViewOptions): Promise<PlayerView> {
  // Mocap strokes in the match; ?pose=vecchie (no mocapUrl) keeps the old three-point poses.
  const [human, strokes, gait] = await Promise.all([
    createHuman(scene, opts),
    opts.mocapUrl ? loadStrokes(opts.mocapUrl) : Promise.resolve(null),
    opts.gaitUrl ? loadStrokes(opts.gaitUrl) : Promise.resolve(null),
  ]);
  const driver = strokes ? createMocapDriver(strokes) : null;
  const run: RunDriver | null = strokes && gait ? createRunDriver(gait, strokes) : null;
  let runEnter = 0; // 0..1 ramp when the mocap run replaces the procedural pose
  let runLeave = 0; // seconds left of the cross-fade back to the procedural pose

  const baseX = opts.x;
  let lastX = baseX;
  let lastZ = 0;
  let lastT = -1;
  let vx = 0;
  let vz = 0;
  let prevSwingT = -1;
  let prevIncoming = false;
  let hop = 0;
  let swingKind: 'rally' | 'serve' = 'rally';
  let swingSide: 1 | -1 = 1;
  let stroke: StrokeName = 'forehand';
  let serveArmed = false;

  return {
    root: human.root,
    get stroke() {
      return stroke;
    },
    update(inp) {
      const dt = lastT >= 0 ? Math.min(Math.max(inp.t - lastT, 0), 0.1) : 0;
      const nowX = inp.x ?? baseX;
      if (lastT >= 0 && inp.t > lastT + 1e-4) {
        const span = inp.t - lastT;
        const v = (inp.z - lastZ) / span;
        vz = Math.abs(v) > PLAYER.speed * 2 ? 0 : Math.max(-PLAYER.speed, Math.min(PLAYER.speed, v)); // ignore rewind jumps
        const u = (nowX - lastX) / span;
        vx = Math.abs(u) > PLAYER.speed * 2 ? 0 : Math.max(-PLAYER.speed, Math.min(PLAYER.speed, u)); // serve resets x in one step
      } else if (inp.t < lastT) {
        vz = 0;
        vx = 0;
      }
      lastZ = inp.z;
      lastX = nowX;
      lastT = inp.t;

      // Latch which swing this is (serve or rally), on which side, and the stroke, at its start.
      if (inp.serveT >= 0) serveArmed = true;
      if (inp.swingT >= 0 && prevSwingT < 0) {
        swingKind = serveArmed ? 'serve' : 'rally';
        serveArmed = false;
        swingSide = (inp.ball.z - inp.z) * opts.facing >= 0 ? 1 : -1;
        stroke = chooseStroke({
          serve: swingKind === 'serve',
          ballY: inp.ball.y,
          ballZ: (inp.ball.z - inp.z) * opts.facing,
          bounces: inp.bounces ?? 1,
          shot: inp.shot ?? 'topspin',
          backhand: opts.backhand ?? 2,
        });
      }
      if (inp.stroke) stroke = inp.stroke; // the sim decided it (live) or the replay recorded it
      prevSwingT = inp.swingT;

      // Split-step hop when the ball starts coming toward this character.
      if (inp.incoming && !prevIncoming) hop = HOP_TIME;
      prevIncoming = inp.incoming;
      hop = Math.max(0, hop - dt);

      const pose = poseFor({
        t: inp.t,
        vz,
        vx,
        swingT: inp.swingT,
        swingKind,
        swingSide,
        stroke,
        ballY: inp.ball.y,
        ballZ: (inp.ball.z - inp.z) * opts.facing,
        serveT: inp.serveT,
        hop,
        mood: inp.mood,
        moodT: inp.moodT,
        slide: inp.slide,
        slideDir: inp.slideDir,
        surface: inp.surface,
      });
      human.root.position.x = nowX;
      human.root.position.z = inp.z;
      const m = driver?.update({
        t: inp.t, x: nowX, z: inp.z, facing: opts.facing, backhand: opts.backhand ?? 2,
        swingT: inp.swingT, serveT: inp.serveT, incoming: inp.incoming, stroke, ball: inp.ball,
      });
      // A1: grip of the stroke (changed in preparation: the mocap clip names the stroke before contact).
      const idleGrip: GripName = inp.serveT >= 0 && inp.swingT < 0 ? 'continental' : gripFor(stroke, inp.shot);
      const clipGrip: GripName = m?.clip ? gripFor(m.clip as StrokeName, inp.shot) : idleGrip;
      if (m?.frame) {
        // Still moving while preparing or finishing the stroke: the legs keep running (never during the serve,
        // and only planted around contact), otherwise the character slides over the court in a frozen stance.
        let frame = m.frame;
        const speed = Math.hypot(vx, vz);
        if (run && inp.serveT < 0 && !inp.slide && speed >= RUN_MIN_SPEED) {
          const r = run.update({ t: inp.t, forward: vx * opts.facing, right: vz * opts.facing });
          const fromContact = inp.swingT < 0 ? Infinity : Math.abs(inp.swingT - PLAYER.swing.contactSweet);
          const u = Math.min(1, (speed - RUN_MIN_SPEED) / 0.9) * Math.max(0, Math.min(1, (fromContact - 0.08) / 0.2));
          if (r.moving) frame = withLegs(frame, r.frame, u);
        }
        human.applyFrame(frame, m.blend, { aim: m.aim, grip: clipGrip });
        runEnter = 0;
        runLeave = 0;
      } else {
        // M4: mocap run while the ball is not being played (no serve stance, split-step hop, slide or mood).
        const free = inp.swingT < 0 && inp.serveT < 0 && inp.mood === 'none' && hop <= 0 && !inp.slide && (!m || m.blend >= 1);
        const r = free && run ? run.update({ t: inp.t, forward: vx * opts.facing, right: vz * opts.facing }) : null;
        if (r && r.moving && r.weight > 0.001) {
          runEnter = Math.min(1, runEnter + dt / MIX);
          runLeave = MIX;
          human.applyMix(pose, r.frame, r.weight * ease(runEnter), { grip: idleGrip });
        } else if (runLeave > 0) {
          const b = 1 - runLeave / MIX;
          runLeave = Math.max(0, runLeave - dt);
          runEnter = 0;
          human.apply(pose, Math.max(m ? m.blend : 1, b), idleGrip);
        } else {
          runEnter = 0;
          human.apply(pose, m ? m.blend : 1, idleGrip);
        }
      }
    },
  };
}
