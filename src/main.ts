// Entry point: collect input, step the sim with a fixed accumulator, then render interpolated.
import * as THREE from 'three';
import './style.css';
import { DT } from './sim/ball.ts';
import { drainEvents, newRally, stepRally, type RallyEvent } from './sim/rally.ts';
import { createStage } from './render/scene.ts';
import { createCourt } from './render/court.ts';
import { createBallView } from './render/ball.ts';
import { createPlayerView } from './render/player.ts';
import { createKeyboard } from './input/keyboard.ts';
import { createHud } from './ui/hud.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Canvas #game not found');

const stage = createStage(canvas);
stage.scene.add(createCourt());
const ballView = createBallView(stage.scene);
const playerView = createPlayerView(stage.scene);
const keys = createKeyboard();
const hud = createHud();

const rally = newRally((Date.now() >>> 0) || 1);
const MAX_STEPS = 12;

const timer = new THREE.Timer();
timer.connect(document);
let acc = 0;
let pendingSwing = false;

if (import.meta.env.DEV) {
  Object.assign(window, { renderer: stage.renderer, scene: stage.scene, rally });
}

stage.renderer.setAnimationLoop(() => {
  timer.update();
  const frameDt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
  if (keys.consumeSwing()) pendingSwing = true;

  acc += frameDt;
  let steps = 0;
  while (acc >= DT && steps < MAX_STEPS) {
    const swing = pendingSwing;
    pendingSwing = false;
    stepRally(rally, { move: keys.move(), swing }, DT);
    acc -= DT;
    steps++;
  }
  if (steps === MAX_STEPS) acc = 0;

  // Render between the previous and current sim state.
  const alpha = acc / DT;
  const b = rally.ball;
  const pb = rally.prev;
  ballView.update(pb.p.x + (b.p.x - pb.p.x) * alpha, pb.p.y + (b.p.y - pb.p.y) * alpha, pb.p.z + (b.p.z - pb.p.z) * alpha);
  playerView.update(rally.playerZ, rally.swingT);

  const events: RallyEvent[] = drainEvents(rally);
  hud.onEvents(events);
  hud.update(rally);
  stage.renderer.render(stage.scene, stage.camera);
});
