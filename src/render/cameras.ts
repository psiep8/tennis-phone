// Camera views for the PC game (far, medium, close, player's eyes) and the cinematic shots of the slow-motion replay.
// 'lontana' = high far telephoto (Monte Carlo-like), 'media' = the old far camera, 'vicina' = court level behind
// the player (Madrid-like), 'pov' = the player's eyes. Positions and lenses live in RENDER.views (config.ts).
import * as THREE from 'three';
import { COURT, RENDER } from '../config.ts';
import { AI_X } from '../sim/ai.ts';
import type { SurfaceName } from '../sim/ball.ts';

export type CameraMode = 'lontana' | 'media' | 'vicina' | 'pov';
export const CAMERA_MODES: CameraMode[] = ['lontana', 'media', 'vicina', 'pov'];
export const CAMERA_LABEL: Record<CameraMode, string> = {
  lontana: 'Lontana',
  media: 'Media',
  vicina: 'Vicina',
  pov: 'POV occhi',
};

export type CameraTarget = { playerX: number; playerZ: number; ball: { x: number; y: number; z: number } };

/** Live camera for the selected view. `surface` gives the tarpaulin line of the venue (A6: Vicina stays in front of it). */
export function applyCamera(camera: THREE.PerspectiveCamera, mode: CameraMode, at: CameraTarget, surface: SurfaceName = 'hard'): void {
  const V = RENDER.views;
  const fov = mode === 'pov' ? 62 : mode === 'lontana' ? V.lontana.fov : mode === 'vicina' ? V.vicina.fov : RENDER.cameraFov;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  switch (mode) {
    case 'lontana':
      // Far telephoto, high behind the baseline: the whole venue is in view and the players are small.
      camera.position.set(V.lontana.pos.x, V.lontana.pos.y, V.lontana.pos.z);
      camera.lookAt(V.lontana.look.x, V.lontana.look.y, V.lontana.look.z);
      break;
    case 'media':
      // The classic match camera from config: midway between the high far view and the courtside.
      camera.position.set(RENDER.cameraPos.x, RENDER.cameraPos.y, RENDER.cameraPos.z);
      camera.lookAt(RENDER.cameraLook.x, RENDER.cameraLook.y, RENDER.cameraLook.z);
      break;
    case 'vicina': {
      // Court level right behind the player, at his shoulder height; it follows him forward/back and sideways.
      // A6: when the player backs up to the tarpaulin there is no room for the whole 3.3 m behind him: the camera
      // stops in front of the cloth and rises and shifts a little to keep the player and the court in view.
      const c = V.vicina;
      const limit = COURT.length / 2 + COURT.runBack[surface] - COURT.tarpGap - 0.25; // in front of the tarpaulin
      const room = Math.max(0.6, at.playerX + limit);
      const d = Math.min(c.behind, room);
      const squeezed = c.behind - d;
      camera.position.set(at.playerX - d, c.height + squeezed * 0.35, at.playerZ * c.followZ + c.sideZ + squeezed * 0.2);
      camera.lookAt(at.playerX + c.lookAhead, c.lookY, at.playerZ * c.lookSideZ);
      break;
    }
    case 'pov': {
      // Eyes of the player: 1.62 m above the ground, 0.25 m in front of the body, looking at the ball / opponent side.
      camera.position.set(at.playerX + 0.27, 1.62, at.playerZ + 0.08);
      const lookX = Math.min(AI_X, Math.max(at.playerX + 4.5, at.ball.x * 0.7 + AI_X * 0.15));
      const lookY = Math.max(0.95, Math.min(2.3, at.ball.y * 0.55 + 0.6));
      const lookZ = at.ball.z * 0.7;
      camera.lookAt(lookX, lookY, lookZ);
      break;
    }
  }
  camera.updateMatrixWorld(true);
}

// ---- Slow-motion replay shots ----
export type ReplayShot = 'venue' | 'court' | 'spalla' | 'gradoni';
export const REPLAY_SHOTS: ReplayShot[] = ['venue', 'court', 'spalla', 'gradoni'];
export const REPLAY_LABEL: Record<ReplayShot, string> = {
  venue: 'Venue dall’alto',
  court: 'Campo dal lato rete',
  spalla: 'Bassa dietro il giocatore',
  gradoni: 'Dagli spalti',
};

export type ReplayOverview = { r: number; y: number; a?: [number, number] }; // orbit radius, height and angle sweep of the 'venue' shot

/** Cinematic camera for a replay frame. `u` goes from 0 (start) to 1 (end) of the replay. */
export function applyReplayCamera(camera: THREE.PerspectiveCamera, shot: ReplayShot, at: CameraTarget, u: number, overview?: ReplayOverview): void {
  const fov = 44;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  switch (shot) {
    case 'venue': {
      // Slow crane/orbit above the stands, showing the whole venue and the court (above flags and roofs).
      const a = overview?.a ? overview.a[0] + u * (overview.a[1] - overview.a[0]) : -2.35 + u * 0.55;
      const r = overview?.r ?? 33;
      camera.position.set(-1.5 + Math.cos(a) * r, (overview?.y ?? 15.5) - u * 2, Math.sin(a) * r);
      camera.lookAt(-1 + at.ball.x * 0.12, 0.8, at.ball.z * 0.3);
      break;
    }
    case 'court': {
      // Low beside the net post on the -z side (free of the umpire chair), panning with the ball toward the +z stands.
      camera.position.set(0.9 + u * 0.6, 1.35, -8.3 + u * 0.5);
      camera.lookAt(at.ball.x * 0.8, Math.max(0.5, at.ball.y), at.ball.z * 0.85);
      break;
    }
    case 'spalla': {
      // Low behind the player's shoulder, following the ball down the court.
      camera.position.set(at.playerX - 2.4, 1.35, at.playerZ + 1.7);
      camera.lookAt(at.ball.x * 0.75, Math.max(0.6, at.ball.y), at.ball.z * 0.8);
      break;
    }
    case 'gradoni': {
      // From the front of the stands on the +z side (clear of every venue's front row): slow dolly along the court.
      camera.position.set(-3.2 + u * 2.2, 2.15 + u * 0.35, 9.65 - u * 0.25);
      camera.lookAt(at.ball.x * 0.8, Math.max(0.6, at.ball.y * 0.8), at.ball.z * 0.9);
      break;
    }
  }
  camera.updateMatrixWorld(true);
}
