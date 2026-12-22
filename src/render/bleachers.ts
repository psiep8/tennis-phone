// Arena bleachers from "Tennis Arena" (Sketchfab, CC BY 4.0, see assets/CREDITS.md): one ring of stands placed
// around the whole outdoor complex so every court (show court and covered court) is surrounded on all sides.
// Measured on the model: outer 104.8 x 63.7 m, inner opening 78 x 38.4 m, height 8 m.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Ring tuning: inner opening must stay clear of the umpire camera (-24, 7.5), the side stands, the towers and the covered court (ends at x = 65). */
const RING = {
  sx: 1.218, // inner opening becomes ~95 m along x
  sy: 0.8, // ring height 6.4 m
  sz: 0.885, // inner opening becomes ~34 m along z
  cx: 20.5, // centre of the ring along x
};

export async function dressBleachers(court: THREE.Group, base: string, ground = 0x23443a): Promise<void> {
  const gltf = await new GLTFLoader().loadAsync(`${base}models/arena/arena-stands.glb`).catch(() => null);
  if (!gltf) return;
  // The original ground plane is smaller than the ring: add a wider lawn underneath (same colour per surface) so the ring never floats.
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(280, 170),
    new THREE.MeshStandardMaterial({ color: ground, roughness: 1 }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(RING.cx, -0.06, 0);
  lawn.receiveShadow = true;
  court.add(lawn);
  const o = gltf.scene;
  o.updateMatrixWorld(true);
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = false;
    m.receiveShadow = true;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.isMeshStandardMaterial) {
      mat.roughness = 1;
      mat.metalness = 0;
    }
  });
  const holder = new THREE.Group();
  holder.name = 'arenaBleachers';
  holder.add(o);
  holder.scale.set(RING.sx, RING.sy, RING.sz);
  holder.position.set(RING.cx, 0.02, 0);
  court.add(holder);
}
