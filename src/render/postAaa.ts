// Two custom full-screen post passes of the AAA finish (MD permanent rule), used by post.ts on the high tier:
// - AoPass: contact ambient occlusion from the scene depth buffer only (reconstructed in view space, normals
//   from the screen derivatives). No second scene draw: the depth comes from the RenderPass target.
// - TaaPass: temporal antialiasing with sub-pixel camera jitter (aaa.ts), depth reprojection, neighbourhood
//   clamp against ghosting, plus a light camera motion blur along the reprojection velocity.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { AO, TAA } from './aaa.ts';

/** The AO pass hands the scene depth of this frame (and the colour with AO applied) to the TAA pass. */
export type AaaShared = { depth: THREE.DepthTexture | null };

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const AO_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform mat4 uInvProj;
uniform vec2 uProjScale;
uniform float uRadius;
uniform float uStrength;
uniform float uBias;
uniform float uFar;
uniform float uFadeFrom;
varying vec2 vUv;

vec3 viewPos(vec2 uv, out float d) {
  d = texture2D(tDepth, uv).x;
  vec4 c = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  vec4 p = uInvProj * c;
  return p.xyz / p.w;
}

void main() {
  vec4 base = texture2D(tColor, vUv);
  float d;
  vec3 p = viewPos(vUv, d);
  float dist = -p.z;
  if (d >= 0.99999 || dist > uFar) { gl_FragColor = base; return; }
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  if (dot(n, -p) < 0.0) n = -n;
  // Interleaved gradient noise: turns the kernel a little every pixel so 12 taps do not band.
  float rot = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float occ = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float fi = float(i) + 0.5;
    float r = uRadius * sqrt(fi / float(SAMPLES));
    float a = fi * 2.3999632 + rot;
    vec2 off = vec2(cos(a), sin(a)) * r;
    vec2 duv = 0.5 * vec2(off.x * uProjScale.x, off.y * uProjScale.y) / dist;
    vec2 suv = vUv + duv;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
    float sd;
    vec3 q = viewPos(suv, sd);
    if (sd >= 0.99999) continue;
    vec3 diff = q - p;
    float len = length(diff);
    if (len <= uBias || len > uRadius * 1.5) continue;
    occ += max(0.0, dot(n, diff / len) - 0.15) * (1.0 - smoothstep(uRadius * 0.7, uRadius * 1.5, len));
  }
  float ao = clamp(1.0 - uStrength * 1.7 * occ / float(SAMPLES), 0.0, 1.0);
  float fade = 1.0 - smoothstep(uFadeFrom, uFar, dist);
  gl_FragColor = vec4(base.rgb * mix(1.0, ao, fade), base.a);
}`;

const TAA_FRAG = /* glsl */ `
uniform sampler2D tCurrent;
uniform sampler2D tHistory;
uniform sampler2D tDepth;
uniform mat4 uInvViewProj;
uniform mat4 uPrevViewProj;
uniform vec2 uRes;
uniform float uReset;
uniform float uHistory;
uniform float uClamp;
uniform float uBlur;
uniform float uMaxBlur;
uniform float uMinPx;
varying vec2 vUv;

// Clamp the history to the 3x3 neighbourhood of the current frame: moving people and the ball leave no trail.
vec3 neighbourhood(vec3 h, vec2 uv) {
  vec2 px = 1.0 / uRes;
  vec3 lo = vec3(1.0e9);
  vec3 hi = vec3(-1.0e9);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 c = texture2D(tCurrent, uv + vec2(float(x), float(y)) * px).rgb;
      lo = min(lo, c);
      hi = max(hi, c);
    }
  }
  return clamp(h, lo - uClamp, hi + uClamp);
}

void main() {
  vec2 uv = vUv;
  float d = texture2D(tDepth, uv).x;
  vec4 wp = uInvViewProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  wp /= wp.w;
  vec4 pc = uPrevViewProj * wp;
  vec2 puv = pc.xy / pc.w * 0.5 + 0.5;
  vec2 vel = uv - puv; // screen movement of this point since the last frame (camera motion)
  float velPx = length(vel * uRes);
  bool fits = puv.x > 0.001 && puv.x < 0.999 && puv.y > 0.001 && puv.y < 0.999 && pc.w > 0.0;
  bool steady = uReset < 0.5 && fits && velPx < uMaxBlur * 3.0;
  vec3 cur = texture2D(tCurrent, uv).rgb;
  if (steady && velPx > uMinPx) {
    vec2 stepUv = vel * min(1.0, uMaxBlur / velPx) * uBlur;
    vec3 sum = cur;
    for (int i = 1; i <= 2; i++) {
      float k = float(i) * 0.5;
      sum += texture2D(tCurrent, uv - stepUv * k).rgb;
      sum += texture2D(tCurrent, uv + stepUv * k).rgb;
    }
    cur = sum / 5.0;
  }
  vec3 col = cur;
  if (steady) col = mix(cur, neighbourhood(texture2D(tHistory, puv).rgb, uv), uHistory);
  gl_FragColor = vec4(col, 1.0);
}`;

const COPY_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb, 1.0);
}`;

export class AoPass extends Pass {
  private readonly quad: FullScreenQuad;
  private readonly mat: THREE.ShaderMaterial;

  constructor(private readonly shared: AaaShared) {
    super();
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uInvProj: { value: new THREE.Matrix4() },
        uProjScale: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: AO.radius },
        uStrength: { value: AO.strength },
        uBias: { value: AO.bias },
        uFar: { value: AO.far },
        uFadeFrom: { value: AO.fadeFrom },
      },
      defines: { SAMPLES: AO.samples },
      vertexShader: VERT,
      fragmentShader: AO_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.mat);
  }

  /** Jittered inverse projection of this frame and the projection scale (P00, P11) for the radius in pixels. */
  setCamera(invProj: THREE.Matrix4, p00: number, p11: number): void {
    (this.mat.uniforms.uInvProj!.value as THREE.Matrix4).copy(invProj);
    (this.mat.uniforms.uProjScale!.value as THREE.Vector2).set(p00, p11);
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    this.shared.depth = readBuffer.depthTexture; // scene depth of this frame, passed on to the TAA pass
    this.mat.uniforms.tColor!.value = readBuffer.texture;
    this.mat.uniforms.tDepth!.value = readBuffer.depthTexture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose(): void {
    this.mat.dispose();
    this.quad.dispose();
  }
}

export class TaaPass extends Pass {
  private readonly quad: FullScreenQuad;
  private readonly blend: THREE.ShaderMaterial;
  private readonly copy: THREE.ShaderMaterial;
  // Two history buffers (ping-pong): one is read as last frame, the other is written, so no texture is read
  // while it is the render target (a feedback loop would make the draw black).
  private readonly history: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private hist = 0;

  constructor(private readonly shared: AaaShared) {
    super();
    const make = (): THREE.WebGLRenderTarget => {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
      rt.texture.minFilter = THREE.LinearFilter;
      rt.texture.magFilter = THREE.LinearFilter;
      rt.texture.wrapS = THREE.ClampToEdgeWrapping;
      rt.texture.wrapT = THREE.ClampToEdgeWrapping;
      rt.texture.generateMipmaps = false;
      return rt;
    };
    this.history = [make(), make()];
    this.blend = new THREE.ShaderMaterial({
      uniforms: {
        tCurrent: { value: null },
        tHistory: { value: null },
        tDepth: { value: null },
        uInvViewProj: { value: new THREE.Matrix4() },
        uPrevViewProj: { value: new THREE.Matrix4() },
        uRes: { value: new THREE.Vector2(1, 1) },
        uReset: { value: 1 },
        uHistory: { value: TAA.history },
        uClamp: { value: TAA.clamp },
        uBlur: { value: TAA.blurStrength },
        uMaxBlur: { value: TAA.maxBlurPx },
        uMinPx: { value: TAA.motionMinPx },
      },
      vertexShader: VERT,
      fragmentShader: TAA_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.copy = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: VERT,
      fragmentShader: COPY_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.copy);
  }

  /** Previous frame view-projection (jittered), inverse of the current one, and whether history restarts. */
  setFrame(prevViewProj: THREE.Matrix4, invViewProj: THREE.Matrix4, reset: boolean): void {
    const u = this.blend.uniforms;
    (u.uPrevViewProj!.value as THREE.Matrix4).copy(prevViewProj);
    (u.uInvViewProj!.value as THREE.Matrix4).copy(invViewProj);
    u.uReset!.value = reset ? 1 : 0;
  }

  setSize(width: number, height: number): void {
    this.history[0].setSize(width, height);
    this.history[1].setSize(width, height);
    (this.blend.uniforms.uRes!.value as THREE.Vector2).set(width, height);
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    const u = this.blend.uniforms;
    const prev = this.history[this.hist]!;
    const next = this.history[1 - this.hist]!;
    u.tCurrent!.value = readBuffer.texture;
    u.tHistory!.value = prev.texture;
    u.tDepth!.value = this.shared.depth;
    if (this.shared.depth) {
      // Blend current + reprojected history into the other history buffer, then hand it on to the chain.
      this.quad.material = this.blend;
      renderer.setRenderTarget(next);
      this.quad.render(renderer);
      this.hist = 1 - this.hist;
      this.copy.uniforms.tDiffuse!.value = next.texture;
    } else {
      this.copy.uniforms.tDiffuse!.value = readBuffer.texture;
    }
    this.quad.material = this.copy;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose(): void {
    this.blend.dispose();
    this.copy.dispose();
    this.quad.dispose();
    this.history[0].dispose();
    this.history[1].dispose();
  }
}
