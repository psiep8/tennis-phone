// Ball mesh: imported high-detail tennis ball (CC0, see assets/CREDITS.md) plus a blob shadow that is always visible.
// Falls back to the procedural felt ball if the model file cannot be loaded. The radius is passed in by main.ts
// (G4, "Palla: reale | grande": real ball 6.7 cm diameter, default readable ball 12 cm, see config.ts).
import * as THREE from 'three';
import { gltfLoader } from './gltf.ts';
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

function proceduralBall(radius: number): THREE.Mesh {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 16),
    new THREE.MeshStandardMaterial({ map: feltTexture(), roughness: 0.9, metalness: 0 }),
  );
  ball.castShadow = true;
  return ball;
}

/** Loads the GLB ball, centres it on its own box and scales it to the visual radius. */
async function modelBall(url: string, radius: number): Promise<THREE.Group> {
  const gltf = await gltfLoader().loadAsync(url);
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (m.isMesh) m.castShadow = true;
  });
  o.position.copy(center).multiplyScalar(-1);
  const holder = new THREE.Group();
  holder.scale.setScalar((radius * 2) / Math.max(size.x, size.y, size.z));
  holder.add(o);
  return holder;
}

export async function createBallView(scene: THREE.Scene, url?: string, radius: number = RENDER.ballVisualRadius): Promise<BallView> {
  let mesh: THREE.Object3D | null = null;
  if (url) {
    try {
      mesh = await modelBall(url, radius);
    } catch {
      mesh = null;
    }
  }
  const ball = mesh ?? proceduralBall(radius);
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
