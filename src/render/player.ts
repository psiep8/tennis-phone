// Character view: owns a realistic human model and feeds the pure animation with sim state.
// Animation never drives the sim.
import type * as THREE from 'three';
import { PLAYER } from '../config.ts';
import { HOP_TIME, type Mood } from './anim.ts';
import { poseFor } from './poses.ts';
import { createHuman } from './human.ts';

export type PlayerViewOptions = { x: number; facing: 1 | -1; url: string; racket: number; racketUrl?: string };

/** What the view needs from the sim / presentation each frame. */
export type PlayerInput = {
  t: number; // match time (s)
  z: number; // lateral position on the court (m)
  swingT: number; // -1 idle, else seconds since the swing started
  serveT: number; // >= 0 while this character is preparing to serve, else -1
  ball: { x: number; y: number; z: number }; // world ball position
  incoming: boolean; // the ball is flying toward this character
  mood: Mood;
  moodT: number; // seconds since the mood started
};

export type PlayerView = { update(input: PlayerInput): void; readonly root: THREE.Group };

export async function createPlayerView(scene: THREE.Scene, opts: PlayerViewOptions): Promise<PlayerView> {
  const human = await createHuman(scene, opts);

  let lastZ = 0;
  let lastT = -1;
  let vz = 0;
  let prevSwingT = -1;
  let prevIncoming = false;
  let hop = 0;
  let swingKind: 'rally' | 'serve' = 'rally';
  let swingSide: 1 | -1 = 1;
  let serveArmed = false;

  return {
    root: human.root,
    update(inp) {
      const dt = lastT >= 0 ? Math.min(Math.max(inp.t - lastT, 0), 0.1) : 0;
      if (lastT >= 0 && inp.t > lastT + 1e-4) {
        const v = (inp.z - lastZ) / (inp.t - lastT);
        vz = Math.abs(v) > PLAYER.speed * 2 ? 0 : Math.max(-PLAYER.speed, Math.min(PLAYER.speed, v)); // ignore rewind jumps
      } else if (inp.t < lastT) {
        vz = 0;
      }
      lastZ = inp.z;
      lastT = inp.t;

      // Latch which swing this is (serve or rally) and on which side, at its start.
      if (inp.serveT >= 0) serveArmed = true;
      if (inp.swingT >= 0 && prevSwingT < 0) {
        swingKind = serveArmed ? 'serve' : 'rally';
        serveArmed = false;
        swingSide = (inp.ball.z - inp.z) * opts.facing >= 0 ? 1 : -1;
      }
      prevSwingT = inp.swingT;

      // Split-step hop when the ball starts coming toward this character.
      if (inp.incoming && !prevIncoming) hop = HOP_TIME;
      prevIncoming = inp.incoming;
      hop = Math.max(0, hop - dt);

      const pose = poseFor({
        t: inp.t,
        vz,
        swingT: inp.swingT,
        swingKind,
        swingSide,
        ballY: inp.ball.y,
        ballZ: (inp.ball.z - inp.z) * opts.facing,
        serveT: inp.serveT,
        hop,
        mood: inp.mood,
        moodT: inp.moodT,
      });
      human.root.position.z = inp.z;
      human.apply(pose);
    },
  };
}
