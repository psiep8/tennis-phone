// Placeholder player figure with a racket that sweeps across on a swing.
import * as THREE from 'three';
import { PLAYER } from '../config.ts';

export type PlayerView = { update(playerZ: number, swingT: number): void };

export type PlayerViewOptions = {
  x: number; // baseline position along the court
  facing?: 1 | -1; // 1 = racket toward +x (near player), -1 = toward -x (far player)
  shirt?: number;
  racket?: number;
};

export function createPlayerView(scene: THREE.Scene, opts: PlayerViewOptions): PlayerView {
  const root = new THREE.Group();
  root.position.set(opts.x, 0, 0);
  root.rotation.y = opts.facing === -1 ? Math.PI : 0;

  const shirt = new THREE.MeshStandardMaterial({ color: opts.shirt ?? 0xf3f7fb, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f2d45, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xdfa983, roughness: 0.75 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.7, 12), dark);
  legs.position.y = 0.35;
  legs.castShadow = true;
  root.add(legs);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 12), shirt);
  torso.position.y = 1.05;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), skin);
  head.position.y = 1.6;
  head.castShadow = true;
  root.add(head);

  // Racket pivot sits at the right hand; the racket points forward (+x).
  const pivot = new THREE.Group();
  pivot.position.set(0.12, 1.0, 0.34);
  pivot.rotation.y = -0.45;
  root.add(pivot);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.7 }),
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.x = 0.13;
  pivot.add(handle);

  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.016, 8, 24),
    new THREE.MeshStandardMaterial({ color: opts.racket ?? 0x1b6fd1, roughness: 0.45 }),
  );
  frame.rotation.y = Math.PI / 2;
  frame.position.x = 0.47;
  frame.castShadow = true;
  pivot.add(frame);

  const strings = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  strings.rotation.y = Math.PI / 2;
  strings.position.x = 0.47;
  pivot.add(strings);

  scene.add(root);
  const sweep = PLAYER.swing.contactEnd + 0.06;

  return {
    update(playerZ, swingT) {
      root.position.z = playerZ;
      if (swingT < 0) {
        pivot.rotation.y = -0.45;
        pivot.position.y = 1.0;
        return;
      }
      const p = Math.min(swingT / sweep, 1);
      const eased = p * p * (3 - 2 * p);
      pivot.rotation.y = -1.05 + 2.1 * eased;
      pivot.position.y = 1.0 + 0.14 * Math.sin(Math.PI * Math.min(p * 1.15, 1));
    },
  };
}
