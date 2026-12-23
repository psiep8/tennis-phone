// Camera views for the PC game (far, medium, low, close, player's eyes) and the cinematic shots of the slow-motion replay.
// The four reference looks: 'lontana' = high far telephoto (Monte Carlo-like), 'bassa' = far telephoto with a flat
// pitch that squashes the court (Paris-like), 'media' = the old far camera, 'vicina' = court level behind the player
// (Madrid-like). Positions and lenses live in RENDER.views (config.ts).
import * as THREE from 'three';
import { RENDER } from '../config.ts';
import { AI_X } from '../sim/ai.ts';

export type CameraMode = 'lontana' | 'media' | 'bassa' | 'vicina' | 'pov';
export const CAMERA_MODES: CameraMode[] = ['lontana', 'media', 'bassa', 'vicina', 'pov'];
export const CAMERA_LABEL: Record<CameraMode, string> = {
  lontana: 'Lontana',
  media: 'Media',
  bassa: 'Bassa',
  vicina: 'Vicina',
  pov: 'POV occhi',
};

export type CameraTarget = { playerX: number; playerZ: number; ball: { x: number; y: number; z: number } };

/** Live camera for the selected view. */
export function applyCamera(camera: THREE.PerspectiveCamera, mode: CameraMode, at: CameraTarget): void {
  const v = camera.userData as { lastMode?: CameraMode };
  const V = RENDER.views;
  const fov = mode === 'pov' ? 62 : mode === 'lontana' ? V.lontana.fov : mode === 'bassa' ? V.bassa.fov : mode === 'vicina' ? V.vicina.fov : RENDER.cameraFov;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (v.lastMode !== mode) camera.userData.lastMode = mode;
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
    case 'bassa':
      // Far telephoto with a flatter pitch: depth is compressed and the court looks squat and square.
      camera.position.set(V.bassa.pos.x, V.bassa.pos.y, V.bassa.pos.z);
      camera.lookAt(V.bassa.look.x, V.bassa.look.y, V.bassa.look.z);
      break;
    case 'vicina': {
      // Court level right behind the player, at his shoulder height; it follows him forward/back and sideways.
      const c = V.vicina;
      camera.position.set(at.playerX - c.behind, c.height, at.playerZ * c.followZ + c.sideZ);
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

/** Cinematic camera for a replay frame. `u` goes from 0 (start) to 1 (end) of the replay. */
export function applyReplayCamera(camera: THREE.PerspectiveCamera, shot: ReplayShot, at: CameraTarget, u: number): void {
  const fov = 44;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.userData.lastMode = undefined;
  switch (shot) {
    case 'venue': {
      // Slow crane/orbit high above the stands, showing the whole venue and the court.
      const a = -2.35 + u * 0.55;
      const r = 31;
      camera.position.set(-1.5 + Math.cos(a) * r, 12.5 - u * 2.5, Math.sin(a) * r);
      camera.lookAt(-1 + at.ball.x * 0.12, 0.6, at.ball.z * 0.3);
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
