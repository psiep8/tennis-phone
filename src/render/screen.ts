// Big video screen of the "Grande catino": a dark frame on the top of the far end stand with a lit
// canvas (generic words, no real brands). `x, y, z` is the bottom centre of the frame; yaw turns it to the court.
import * as THREE from 'three';

const W = 12.4;
const H = 6.4;

function drawScreen(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const g = cv.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#0d2246');
  grd.addColorStop(1, '#081428');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = '#f2c130';
  g.lineWidth = 10;
  g.strokeRect(14, 14, 996, 484);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f2c130';
  g.font = 'bold 64px Arial, Helvetica, sans-serif';
  g.fillText('GRANDE CATINO', 512, 96);
  g.fillStyle = '#ffffff';
  g.font = 'bold 150px Arial, Helvetica, sans-serif';
  g.fillText('TENNIS PHONE', 512, 230, 920);
  // Fake score row: two big digits with a dash.
  g.font = 'bold 96px Arial, Helvetica, sans-serif';
  g.fillStyle = '#dff0ff';
  g.fillText('0  -  0', 512, 370);
  g.fillStyle = '#7fb4e8';
  g.font = 'bold 34px Arial, Helvetica, sans-serif';
  g.fillText('PRIMO SET  ·  FAIR PLAY', 512, 456);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function addBigScreen(court: THREE.Group, x: number, y: number, z: number, yaw: number): void {
  const group = new THREE.Group();
  group.name = 'bigScreen';
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: 0.6, metalness: 0.4 }),
  );
  frame.position.set(0, H / 2, 0);
  group.add(frame);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.5, H - 0.5),
    new THREE.MeshBasicMaterial({ map: drawScreen() }),
  );
  face.position.set(0, H / 2, 0.26);
  group.add(face);
  // Two support posts going a little into the back wall.
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.7, metalness: 0.3 });
  for (const px of [-4.3, 4.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.4, 0.36), postMat);
    post.position.set(px, -0.7, -0.1);
    group.add(post);
  }
  group.rotation.y = yaw;
  group.position.set(x, y, z);
  court.add(group);
}
