// Shared GLTF loader. Every model in public/models is compressed with meshopt (EXT_meshopt_compression) and
// quantized (KHR_mesh_quantization): three reads quantized files by itself, meshopt needs its decoder.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export function gltfLoader(): GLTFLoader {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

/**
 * Float copy of a geometry, with an optional matrix baked in on the CPU (instancing, centring, rescaling).
 * Quantized files keep positions in Uint16 and normals/UVs in Int8/Uint16, often interleaved: applying a matrix
 * to those integer arrays would wrap the values around, so every attribute becomes a plain Float32 array first
 * (normalized ones go back to 0..1).
 */
export function bakedGeometry(src: THREE.BufferGeometry, matrix?: THREE.Matrix4): THREE.BufferGeometry {
  const geo = src.clone();
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
    if ((a as unknown as THREE.BufferAttribute).isBufferAttribute === true && a.array instanceof Float32Array) continue;
    const inter = (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute === true;
    const arr = a.array as ArrayLike<number>;
    const k = !a.normalized ? 1 : arr instanceof Int8Array ? 1 / 127 : arr instanceof Uint8Array ? 1 / 255 : arr instanceof Int16Array ? 1 / 32767 : 1 / 65535;
    const size = a.itemSize;
    const out = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++) {
      const o = i * size;
      if (inter) {
        out[o] = a.getX(i) * k;
        if (size > 1) out[o + 1] = a.getY(i) * k;
        if (size > 2) out[o + 2] = a.getZ(i) * k;
        if (size > 3) out[o + 3] = a.getW(i) * k;
      } else {
        for (let j = 0; j < size; j++) out[o + j] = arr[o + j]! * k;
      }
    }
    geo.setAttribute(name, new THREE.BufferAttribute(out, size));
  }
  if (matrix) geo.applyMatrix4(matrix);
  return geo;
}
