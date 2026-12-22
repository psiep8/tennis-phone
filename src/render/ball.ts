// Ball mesh (felt look, slightly enlarged) and a blob shadow that is always visible.
import * as THREE from 'three';
import { BALL_RADIUS } from '../sim/ball.ts';
import { RENDER } from '../config.ts';

export type BallView = { update(x: number, y: number, z: number): void };

function feltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d7e53a';
  g.fillRect(0, 0, 128, 64);
  g.strokeStyle = '#f6f8ea';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, 18);
  g.quadraticCurveTo(32, 52, 64, 32);
  g.quadraticCurveTo(96, 12, 128, 46);
  g.stroke();
  g.beginPath();
  g.moveTo(0, 46);
  g.quadraticCurveTo(32, 12, 64, 32);
  g.quadraticCurveTo(96, 52, 128, 18);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createBallView(scene: THREE.Scene): BallView {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(RENDER.ballVisualRadius, 24, 16),
    new THREE.MeshStandardMaterial({ map: feltTexture(), roughness: 0.9, metalness: 0 }),
  );
  ball.castShadow = true;
  scene.add(ball);

  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.012;
  scene.add(blob);

  return {
    update(x, y, z) {
      ball.position.set(x, y, z);
      blob.position.set(x, 0.012, z);
      const h = Math.max(0, y - BALL_RADIUS);
      const k = 1 + h * 0.14;
      blob.scale.set(k, k, k);
      (blob.material as THREE.MeshBasicMaterial).opacity = 0.38 * Math.max(0.2, 1 - h / 8);
    },
  };
}
