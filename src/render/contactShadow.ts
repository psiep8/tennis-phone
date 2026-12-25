// Soft contact shadows under the two players (G6): a small radial-gradient disc that grounds feet on
// every quality tier, including the low tier where the shadow map is off. The sun's real shadow still
// lands on top of it on medium/high; the disc is light enough not to double it.
import * as THREE from 'three';

export type ContactShadows = {
  update(px: number, pz: number, ax: number, az: number): void;
  group: THREE.Group;
};

function discTexture(): THREE.CanvasTexture {
  const S = 128;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.5);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Radius of the shadow disc at the feet (m): wide enough for the stance and the racket shadow blend. */
const RADIUS = 0.72;

export function createContactShadows(scene: THREE.Scene): ContactShadows {
  const group = new THREE.Group();
  group.name = 'contact-shadows';
  const mat = new THREE.MeshBasicMaterial({ map: discTexture(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const geo = new THREE.PlaneGeometry(RADIUS * 2, RADIUS * 2);
  const make = (name: string): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.014;
    m.renderOrder = 1;
    group.add(m);
    return m;
  };
  const p0 = make('contact-player');
  const p1 = make('contact-ai');
  scene.add(group);
  return {
    group,
    update(px, pz, ax, az) {
      p0.position.set(px, 0.014, pz);
      p1.position.set(ax, 0.014, az);
    },
  };
}

export type BlobSpot = { x: number; z: number; sx: number; sz: number };

/**
 * Soft contact shadows under every courtside prop (benches, boards, planters, cameras, ball kids, judges, bags):
 * one InstancedMesh with the same radial gradient, one draw call for the whole venue. Keeps every prop grounded
 * on the low tier too (no shadow map there) and adds a soft ambient pool under it on the other tiers.
 */
export function addContactShadows(parent: THREE.Group, spots: BlobSpot[]): void {
  if (spots.length === 0) return;
  const geo = new THREE.PlaneGeometry(2, 2); // unit blob: radii sx, sz in metres
  const mat = new THREE.MeshBasicMaterial({ map: discTexture(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const im = new THREE.InstancedMesh(geo, mat, spots.length);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  spots.forEach((s, i) => im.setMatrixAt(i, M.compose(P.set(s.x, 0.012, s.z), Q, S.set(s.sx, s.sz, 1))));
  im.instanceMatrix.needsUpdate = true;
  im.renderOrder = 1;
  im.name = 'prop-contact-shadows';
  im.frustumCulled = false;
  parent.add(im);
}
