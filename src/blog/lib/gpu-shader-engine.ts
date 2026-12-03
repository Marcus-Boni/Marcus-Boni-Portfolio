/**
 * Real-time GPU shader engine for the interactive blog lab.
 *
 * Primary path: WebGPU via Vercel Labs `@vgpu/core` (`Device`, `Shader`,
 * `Buffer`, `bind`, `createBindGroupLayout`, `createPipelineLayout`,
 * `createBindGroup`) compiling WGSL on the client.
 *
 * Graceful fallback chain:
 *   1. WebGPU via `@vgpu/core` (WGSL)
 *   2. WebGL2 (GLSL 300 es — identical mathematical field & lighting)
 *   3. Canvas 2D procedural renderer (for restricted / software environments)
 *
 * Never hardcodes palette hexes: callers supply linear RGB triples sampled
 * from live Signal & Ink CSS tokens via `paintColor()`, so light/dark theme
 * switches update GPU uniforms immediately.
 */

export type ShaderPreset = 'fluid' | 'lens' | 'relief'
export type RenderBackend = 'webgpu-vgpu' | 'webgl2' | 'canvas2d'

export interface RgbTuple {
  r: number
  g: number
  b: number
}

export interface ShaderPalette {
  ink: RgbTuple
  inkSoft: RgbTuple
  bone: RgbTuple
  ember: RgbTuple
  isLight: boolean
}

export interface ShaderParams {
  preset: ShaderPreset
  time: number
  pointerX: number
  pointerY: number
  velocityX: number
  velocityY: number
  speed: number
  intensity: number
  density: number
  palette: ShaderPalette
}

export interface GpuEngineHandle {
  readonly backend: RenderBackend
  readonly adapterName: string | null
  resize(pixelWidth: number, pixelHeight: number): void
  render(params: ShaderParams): void
  dispose(): void
}

const PRESET_INDEX: Record<ShaderPreset, number> = {
  fluid: 0,
  lens: 1,
  relief: 2,
}

/**
 * WGSL source compiled through `@vgpu/core`'s `Device.createShader()` (backed
 * by `@vgpu/wgsl`). Also exposed verbatim in the lab's "Inspect WGSL" drawer so
 * readers can study the exact code running on their GPU.
 */
export const SIGNAL_INK_WGSL = /* wgsl */ `
struct Uniforms {
  resolution : vec2f,
  time       : f32,
  preset     : f32,
  pointer    : vec2f,
  velocity   : vec2f,
  params     : vec4f, // x: intensity, y: density, z: isLight, w: speed
  cInk       : vec4f,
  cSoft      : vec4f,
  cBone      : vec4f,
  cEmber     : vec4f,
};

@group(0) @binding(0) var<uniform> u : Uniforms;

struct VsOut {
  @builtin(position) pos : vec4f,
  @location(0) uv        : vec2f,
};

@vertex
fn vs_main(@builtin(vertex_index) vid : u32) -> VsOut {
  var p = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f( 3.0, -1.0),
    vec2f(-1.0,  3.0)
  );
  let xy = p[vid];
  var out : VsOut;
  out.pos = vec4f(xy, 0.0, 1.0);
  out.uv = xy * 0.5 + 0.5;
  return out;
}

fn hash21(p_in : vec2f) -> f32 {
  var p = fract(p_in * vec2f(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

fn vnoise(p : vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let s = f * f * (3.0 - 2.0 * f);
  let a = hash21(i);
  let b = hash21(i + vec2f(1.0, 0.0));
  let c = hash21(i + vec2f(0.0, 1.0));
  let d = hash21(i + vec2f(1.0, 1.0));
  return mix(mix(a, b, s.x), mix(c, d, s.x), s.y);
}

fn fbm(p_in : vec2f) -> f32 {
  var p = p_in;
  var value = 0.0;
  var amp = 0.52;
  let rot = mat2x2f(0.80, -0.60, 0.60, 0.80);
  for (var i = 0; i < 5; i = i + 1) {
    value += amp * vnoise(p);
    p = rot * p * 2.03 + vec2f(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

fn eval_fluid(p : vec2f, ptr : vec2f, t : f32, intensity : f32, density : f32) -> vec3f {
  let dp = p - ptr;
  let dist = length(dp);
  let swirl = exp(-dist * dist * 2.4) * intensity;
  let angle = swirl * 1.45;
  let cs = cos(angle);
  let sn = sin(angle);
  let warpedPtr = ptr + vec2f(dp.x * cs - dp.y * sn, dp.x * sn + dp.y * cs) - u.velocity * swirl * 0.35;

  let uv = warpedPtr * (1.35 * density);
  let q = vec2f(
    fbm(uv + vec2f(0.0, t * 0.18)),
    fbm(uv + vec2f(5.2, 1.3 - t * 0.14))
  );
  let r = vec2f(
    fbm(uv + 2.8 * q + vec2f(1.7 + t * 0.11, 9.2)),
    fbm(uv + 2.8 * q + vec2f(8.3, 2.8 - t * 0.12))
  );
  let f = fbm(uv + 2.4 * r);

  // Filament ridge extraction via curl tension
  let ridge = pow(clamp(1.0 - abs(f * 2.0 - 1.0), 0.0, 1.0), 3.0);
  let vein = smoothstep(0.38, 0.88, length(q) * 0.72 + ridge * 0.65);
  let emberMask = clamp(
    smoothstep(0.54, 0.94, f * 0.65 + vein * 0.65) * intensity + swirl * 0.55,
    0.0,
    1.0
  );

  // Subtle architectural iso-contours along the fluid field
  let iso = abs(fract(f * 9.0) - 0.5);
  let line = 1.0 - smoothstep(0.02, 0.065, iso);

  var col = mix(u.cInk.rgb, u.cSoft.rgb, smoothstep(0.15, 0.85, f));
  col = mix(col, u.cBone.rgb, line * (0.14 + swirl * 0.18));
  col = mix(col, u.cEmber.rgb, emberMask * 0.88);
  col = mix(col, u.cBone.rgb, pow(emberMask, 3.2) * (0.38 - u.params.z * 0.22));
  return col;
}

fn eval_lens(p : vec2f, ptr : vec2f, t : f32, intensity : f32, density : f32) -> vec3f {
  let d = p - ptr;
  let r = length(d);
  let rs = 0.20 + 0.04 * intensity;

  // Gravitational deflection of background coordinate space
  let safeR = max(r, 0.055);
  let bend = (rs * rs * (1.2 + 0.35 * intensity)) / (safeR * safeR + 0.014);
  let dir = d / safeR;
  let lensed = p - dir * bend * 0.42;

  // Crisp sub-pixel architectural lattice
  let gridScale = 5.4 * density;
  let g = abs(fract(lensed * gridScale - 0.5) - 0.5);
  let majorG = abs(fract(lensed * (gridScale * 0.25) - 0.5) - 0.5);
  let minorLine = 1.0 - smoothstep(0.012, 0.032, min(g.x, g.y));
  let majorLine = 1.0 - smoothstep(0.008, 0.022, min(majorG.x, majorG.y));

  // Subtle orbital field nodes in background space
  let cellId = floor(lensed * gridScale);
  let cellUv = fract(lensed * gridScale) - 0.5;
  let rnd = hash21(cellId);
  let node = smoothstep(0.075, 0.02, length(cellUv)) * step(0.84, rnd);

  // Relativistic Einstein ring + seamless 360-degree swirling Doppler accretion halo
  let ringDist = abs(r - rs * 1.18);
  let einstein = exp(-ringDist * ringDist * 210.0) * (0.85 + 0.4 * intensity);
  let theta = atan2(d.y, d.x);
  let swirlUv = vec2f(cos(theta + t * 0.55), sin(theta + t * 0.55)) * 1.85 + vec2f(r * 2.8 - t * 0.35, r * 1.4);
  let spin = fbm(swirlUv);
  let doppler = 0.62 + 0.48 * cos(theta - t * 0.75 + 0.6);
  let hr = (r - rs * 1.38) * 3.8;
  let halo = exp(-(hr * hr)) * (0.45 + 0.85 * spin) * doppler * intensity;

  // Event horizon core mask
  let horizon = smoothstep(rs * 0.72, rs * 0.95, r);

  var col = mix(u.cInk.rgb, u.cSoft.rgb, 0.25 * (1.0 - smoothstep(0.2, 1.4, r)));
  col = mix(col, u.cBone.rgb, minorLine * 0.14 + majorLine * 0.28 + node * 0.42);
  col = mix(col, u.cEmber.rgb, clamp(halo * 0.95, 0.0, 1.0));
  col = mix(col, u.cBone.rgb, clamp(einstein * (0.85 - u.params.z * 0.3), 0.0, 1.0));
  col = mix(col, u.cEmber.rgb, clamp(einstein * 0.55, 0.0, 1.0));
  col = mix(u.cInk.rgb, col, horizon);
  return col;
}

fn terrain_height(p : vec2f, t : f32, density : f32) -> f32 {
  let q = p * (1.28 * density);
  let base = fbm(q + vec2f(t * 0.06, -t * 0.05));
  let detail = fbm(q * 1.65 - vec2f(t * 0.04, t * 0.07)) * 0.24;
  let swell = sin(q.x * 1.7 + t * 0.4) * cos(q.y * 1.45 - t * 0.32) * 0.14;
  return base + detail + swell;
}

fn eval_relief(p : vec2f, ptr : vec2f, t : f32, intensity : f32, density : f32) -> vec3f {
  let eps = 0.016;
  let h  = terrain_height(p, t, density);
  let hx = terrain_height(p + vec2f(eps, 0.0), t, density);
  let hy = terrain_height(p + vec2f(0.0, eps), t, density);

  let n = normalize(vec3f((h - hx) * 6.5 * intensity, (h - hy) * 6.5 * intensity, 1.0));
  let lightPos = vec3f(ptr.x, ptr.y, 0.62);
  let surfPos = vec3f(p.x, p.y, h * 0.28);
  let lVec = lightPos - surfPos;
  let lDist = length(lVec);
  let lDir = lVec / max(lDist, 0.001);
  let vDir = vec3f(0.0, 0.0, 1.0);
  let halfVec = normalize(lDir + vDir);

  let atten = 1.0 / (1.0 + lDist * lDist * 1.75);
  let diff = max(dot(n, lDir), 0.0) * atten;
  let spec = pow(max(dot(n, halfVec), 0.0), 34.0) * atten * intensity;

  // Precision topographic contour lines (major every 4th level)
  let levels = h * 13.5;
  let minorIso = abs(fract(levels) - 0.5);
  let majorIso = abs(fract(levels * 0.25) - 0.5);
  let minorLine = 1.0 - smoothstep(0.02, 0.068, minorIso);
  let majorLine = 1.0 - smoothstep(0.016, 0.048, majorIso);

  var col = mix(u.cInk.rgb, u.cSoft.rgb, clamp(h * 0.85, 0.0, 1.0));
  col = mix(col, u.cBone.rgb, diff * 0.18 + minorLine * 0.16 + majorLine * 0.36);
  col = mix(col, u.cEmber.rgb, clamp(spec * 0.9 + majorLine * diff * 0.92 + minorLine * diff * 0.32, 0.0, 1.0));
  col = mix(col, u.cBone.rgb, clamp(spec * (0.42 - u.params.z * 0.26), 0.0, 0.45));
  return col;
}

@fragment
fn fs_main(in : VsOut) -> @location(0) vec4f {
  let aspect = u.resolution.x / max(u.resolution.y, 1.0);
  let p = vec2f((in.uv.x - 0.5) * 2.0 * aspect, (in.uv.y - 0.5) * 2.0);
  let ptr = vec2f((u.pointer.x - 0.5) * 2.0 * aspect, (0.5 - u.pointer.y) * 2.0);
  let t = u.time;
  let intensity = u.params.x;
  let density = u.params.y;

  var col : vec3f;
  if (u.preset < 0.5) {
    col = eval_fluid(p, ptr, t, intensity, density);
  } else if (u.preset < 1.5) {
    col = eval_lens(p, ptr, t, intensity, density);
  } else {
    col = eval_relief(p, ptr, t, intensity, density);
  }

  // Subtle radial editorial vignette grounded in ink token
  let vig = smoothstep(1.95, 0.35, length(vec2f(p.x / aspect, p.y)));
  col = mix(u.cInk.rgb, col, 0.42 + 0.58 * vig);

  return vec4f(col, 1.0);
}
`.trim()

const WEBGL2_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID & 1) << 2) - 1.0, float((gl_VertexID & 2) << 1) - 1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`

const WEBGL2_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform float uPreset;
uniform vec2 uPointer;
uniform vec2 uVelocity;
uniform vec4 uParams;
uniform vec4 uInk;
uniform vec4 uSoft;
uniform vec4 uBone;
uniform vec4 uEmber;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 s = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), s.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), s.x),
    s.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 5; i++) {
    value += amp * vnoise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

vec3 evalFluid(vec2 p, vec2 ptr, float t, float intensity, float density) {
  vec2 dp = p - ptr;
  float dist = length(dp);
  float swirl = exp(-dist * dist * 2.4) * intensity;
  float angle = swirl * 1.45;
  float cs = cos(angle);
  float sn = sin(angle);
  vec2 warpedPtr = ptr + vec2(dp.x * cs - dp.y * sn, dp.x * sn + dp.y * cs) - uVelocity * swirl * 0.35;

  vec2 uv = warpedPtr * (1.35 * density);
  vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.18)), fbm(uv + vec2(5.2, 1.3 - t * 0.14)));
  vec2 r = vec2(fbm(uv + 2.8 * q + vec2(1.7 + t * 0.11, 9.2)), fbm(uv + 2.8 * q + vec2(8.3, 2.8 - t * 0.12)));
  float f = fbm(uv + 2.4 * r);

  float ridge = pow(clamp(1.0 - abs(f * 2.0 - 1.0), 0.0, 1.0), 3.0);
  float vein = smoothstep(0.38, 0.88, length(q) * 0.72 + ridge * 0.65);
  float emberMask = clamp(smoothstep(0.54, 0.94, f * 0.65 + vein * 0.65) * intensity + swirl * 0.55, 0.0, 1.0);
  float iso = abs(fract(f * 9.0) - 0.5);
  float line = 1.0 - smoothstep(0.02, 0.065, iso);

  vec3 col = mix(uInk.rgb, uSoft.rgb, smoothstep(0.15, 0.85, f));
  col = mix(col, uBone.rgb, line * (0.14 + swirl * 0.18));
  col = mix(col, uEmber.rgb, emberMask * 0.88);
  col = mix(col, uBone.rgb, pow(emberMask, 3.2) * (0.38 - uParams.z * 0.22));
  return col;
}

vec3 evalLens(vec2 p, vec2 ptr, float t, float intensity, float density) {
  vec2 d = p - ptr;
  float r = length(d);
  float rs = 0.20 + 0.04 * intensity;
  float safeR = max(r, 0.055);
  float bend = (rs * rs * (1.2 + 0.35 * intensity)) / (safeR * safeR + 0.014);
  vec2 lensed = p - (d / safeR) * bend * 0.42;

  float gridScale = 5.4 * density;
  vec2 g = abs(fract(lensed * gridScale - 0.5) - 0.5);
  vec2 majorG = abs(fract(lensed * (gridScale * 0.25) - 0.5) - 0.5);
  float minorLine = 1.0 - smoothstep(0.012, 0.032, min(g.x, g.y));
  float majorLine = 1.0 - smoothstep(0.008, 0.022, min(majorG.x, majorG.y));

  vec2 cellId = floor(lensed * gridScale);
  vec2 cellUv = fract(lensed * gridScale) - 0.5;
  float node = smoothstep(0.075, 0.02, length(cellUv)) * step(0.84, hash21(cellId));

  float ringDist = abs(r - rs * 1.18);
  float einstein = exp(-ringDist * ringDist * 210.0) * (0.85 + 0.4 * intensity);
  float theta = atan(d.y, d.x);
  vec2 swirlUv = vec2(cos(theta + t * 0.55), sin(theta + t * 0.55)) * 1.85 + vec2(r * 2.8 - t * 0.35, r * 1.4);
  float spin = fbm(swirlUv);
  float doppler = 0.62 + 0.48 * cos(theta - t * 0.75 + 0.6);
  float hr = (r - rs * 1.38) * 3.8;
  float halo = exp(-(hr * hr)) * (0.45 + 0.85 * spin) * doppler * intensity;
  float horizon = smoothstep(rs * 0.72, rs * 0.95, r);

  vec3 col = mix(uInk.rgb, uSoft.rgb, 0.25 * (1.0 - smoothstep(0.2, 1.4, r)));
  col = mix(col, uBone.rgb, minorLine * 0.14 + majorLine * 0.28 + node * 0.42);
  col = mix(col, uEmber.rgb, clamp(halo * 0.95, 0.0, 1.0));
  col = mix(col, uBone.rgb, clamp(einstein * (0.85 - uParams.z * 0.3), 0.0, 1.0));
  col = mix(col, uEmber.rgb, clamp(einstein * 0.55, 0.0, 1.0));
  return mix(uInk.rgb, col, horizon);
}

float terrainHeight(vec2 p, float t, float density) {
  vec2 q = p * (1.28 * density);
  return fbm(q + vec2(t * 0.06, -t * 0.05))
    + fbm(q * 1.65 - vec2(t * 0.04, t * 0.07)) * 0.24
    + sin(q.x * 1.7 + t * 0.4) * cos(q.y * 1.45 - t * 0.32) * 0.14;
}

vec3 evalRelief(vec2 p, vec2 ptr, float t, float intensity, float density) {
  float eps = 0.016;
  float h = terrainHeight(p, t, density);
  float hx = terrainHeight(p + vec2(eps, 0.0), t, density);
  float hy = terrainHeight(p + vec2(0.0, eps), t, density);
  vec3 n = normalize(vec3((h - hx) * 6.5 * intensity, (h - hy) * 6.5 * intensity, 1.0));
  vec3 lVec = vec3(ptr.x, ptr.y, 0.62) - vec3(p.x, p.y, h * 0.28);
  float lDist = length(lVec);
  vec3 lDir = lVec / max(lDist, 0.001);
  vec3 vDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVec = normalize(lDir + vDir);
  float atten = 1.0 / (1.0 + lDist * lDist * 1.75);
  float diff = max(dot(n, lDir), 0.0) * atten;
  float spec = pow(max(dot(n, halfVec), 0.0), 34.0) * atten * intensity;

  float levels = h * 13.5;
  float minorLine = 1.0 - smoothstep(0.02, 0.068, abs(fract(levels) - 0.5));
  float majorLine = 1.0 - smoothstep(0.016, 0.048, abs(fract(levels * 0.25) - 0.5));

  vec3 col = mix(uInk.rgb, uSoft.rgb, clamp(h * 0.85, 0.0, 1.0));
  col = mix(col, uBone.rgb, diff * 0.18 + minorLine * 0.16 + majorLine * 0.36);
  col = mix(col, uEmber.rgb, clamp(spec * 0.9 + majorLine * diff * 0.92 + minorLine * diff * 0.32, 0.0, 1.0));
  col = mix(col, uBone.rgb, clamp(spec * (0.42 - uParams.z * 0.26), 0.0, 0.45));
  return col;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((vUv.x - 0.5) * 2.0 * aspect, (vUv.y - 0.5) * 2.0);
  vec2 ptr = vec2((uPointer.x - 0.5) * 2.0 * aspect, (0.5 - uPointer.y) * 2.0);
  vec3 col;
  if (uPreset < 0.5) col = evalFluid(p, ptr, uTime, uParams.x, uParams.y);
  else if (uPreset < 1.5) col = evalLens(p, ptr, uTime, uParams.x, uParams.y);
  else col = evalRelief(p, ptr, uTime, uParams.x, uParams.y);

  float vig = smoothstep(1.95, 0.35, length(vec2(p.x / aspect, p.y)));
  col = mix(uInk.rgb, col, 0.42 + 0.58 * vig);
  fragColor = vec4(col, 1.0);
}
`

function packUniforms(
  target: Float32Array,
  width: number,
  height: number,
  params: ShaderParams,
) {
  const { palette } = params
  target[0] = width
  target[1] = height
  target[2] = params.time
  target[3] = PRESET_INDEX[params.preset]

  target[4] = params.pointerX
  target[5] = params.pointerY
  target[6] = params.velocityX
  target[7] = params.velocityY

  target[8] = params.intensity
  target[9] = params.density
  target[10] = palette.isLight ? 1 : 0
  target[11] = params.speed

  target[12] = palette.ink.r
  target[13] = palette.ink.g
  target[14] = palette.ink.b
  target[15] = 1

  target[16] = palette.inkSoft.r
  target[17] = palette.inkSoft.g
  target[18] = palette.inkSoft.b
  target[19] = 1

  target[20] = palette.bone.r
  target[21] = palette.bone.g
  target[22] = palette.bone.b
  target[23] = 1

  target[24] = palette.ember.r
  target[25] = palette.ember.g
  target[26] = palette.ember.b
  target[27] = 1
}

async function createWebGpuVgpuEngine(
  canvas: HTMLCanvasElement,
): Promise<GpuEngineHandle | null> {
  if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
    return null
  }
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) return null

  const nativeDevice = await adapter.requestDevice()
  const vgpu = await import('@vgpu/core')
  const device = new vgpu.Device(nativeDevice, adapter.info ?? null)
  const format = navigator.gpu.getPreferredCanvasFormat()

  device.pushErrorScope('validation')
  const shader = device.createShader(SIGNAL_INK_WGSL)
  const uniformData = new Float32Array(28)
  const uniformBuffer = device.createBuffer({
    size: uniformData.byteLength,
    usage: ['uniform', 'copy_dst'],
    label: 'signal-ink-lab-uniforms',
  })

  const bindGroupLayout = vgpu.createBindGroupLayout(device, {
    label: 'signal-ink-lab-bgl',
    entries: [vgpu.bind.uniform(0, ['fragment'])],
  })
  const pipelineLayout = vgpu.createPipelineLayout(device, {
    label: 'signal-ink-lab-layout',
    bindGroups: [bindGroupLayout],
  })
  const bindGroup = vgpu.createBindGroup(device, {
    label: 'signal-ink-lab-bg',
    layout: bindGroupLayout,
    entries: [vgpu.bind.resource(0, uniformBuffer)],
  })

  const pipeline = device.gpu.createRenderPipeline({
    label: 'signal-ink-lab-pipeline',
    layout: pipelineLayout,
    vertex: {
      module: shader.gpu,
      entryPoint: 'vs_main',
    },
    fragment: {
      module: shader.gpu,
      entryPoint: 'fs_main',
      targets: [{ format }],
    },
    primitive: { topology: 'triangle-list' },
  })

  const validationError = await device.popErrorScope()
  if (validationError) {
    uniformBuffer.dispose()
    shader.dispose()
    device.dispose()
    return null
  }

  // Acquire the canvas WebGPU context only after shader & pipeline validation
  // passes, keeping the canvas free for a WebGL2 fallback if validation fails.
  const context = canvas.getContext('webgpu') as GPUCanvasContext | null
  if (!context) {
    uniformBuffer.dispose()
    shader.dispose()
    device.dispose()
    return null
  }
  context.configure({
    device: device.gpu,
    format,
    alphaMode: 'opaque',
  })

  let width = Math.max(1, canvas.width)
  let height = Math.max(1, canvas.height)
  let disposed = false

  const info = adapter.info
  const adapterName =
    [info?.vendor, info?.architecture].filter(Boolean).join(' · ') || null

  return {
    backend: 'webgpu-vgpu',
    adapterName,
    resize(pixelWidth: number, pixelHeight: number) {
      width = Math.max(1, Math.round(pixelWidth))
      height = Math.max(1, Math.round(pixelHeight))
      canvas.width = width
      canvas.height = height
    },
    render(params: ShaderParams) {
      if (disposed) return
      packUniforms(uniformData, width, height, params)
      uniformBuffer.write(uniformData)

      const encoder = device.gpu.createCommandEncoder()
      const texture = context.getCurrentTexture()
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: texture.createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: {
              r: params.palette.ink.r,
              g: params.palette.ink.g,
              b: params.palette.ink.b,
              a: 1,
            },
          },
        ],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bindGroup)
      pass.draw(3, 1, 0, 0)
      pass.end()
      device.queue.gpu.submit([encoder.finish()])
    },
    dispose() {
      if (disposed) return
      disposed = true
      try {
        context.unconfigure()
      } catch {
        /* ignore unconfigure errors on detached canvas */
      }
      uniformBuffer.dispose()
      shader.dispose()
      device.dispose()
    },
  }
}

function createWebGl2Engine(canvas: HTMLCanvasElement): GpuEngineHandle | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null

  const compileStage = (type: number, source: string) => {
    const sh = gl.createShader(type)
    if (!sh) return null
    gl.shaderSource(sh, source)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh)
      return null
    }
    return sh
  }

  const vs = compileStage(gl.VERTEX_SHADER, WEBGL2_VERT)
  const fs = compileStage(gl.FRAGMENT_SHADER, WEBGL2_FRAG)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }

  const program = gl.createProgram()
  if (!program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  const vao = gl.createVertexArray()
  const loc = {
    resolution: gl.getUniformLocation(program, 'uResolution'),
    time: gl.getUniformLocation(program, 'uTime'),
    preset: gl.getUniformLocation(program, 'uPreset'),
    pointer: gl.getUniformLocation(program, 'uPointer'),
    velocity: gl.getUniformLocation(program, 'uVelocity'),
    params: gl.getUniformLocation(program, 'uParams'),
    ink: gl.getUniformLocation(program, 'uInk'),
    soft: gl.getUniformLocation(program, 'uSoft'),
    bone: gl.getUniformLocation(program, 'uBone'),
    ember: gl.getUniformLocation(program, 'uEmber'),
  }

  let width = Math.max(1, canvas.width)
  let height = Math.max(1, canvas.height)
  let disposed = false

  return {
    backend: 'webgl2',
    adapterName: null,
    resize(pixelWidth: number, pixelHeight: number) {
      width = Math.max(1, Math.round(pixelWidth))
      height = Math.max(1, Math.round(pixelHeight))
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    },
    render(params: ShaderParams) {
      if (disposed) return
      const { palette } = params
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform2f(loc.resolution, width, height)
      gl.uniform1f(loc.time, params.time)
      gl.uniform1f(loc.preset, PRESET_INDEX[params.preset])
      gl.uniform2f(loc.pointer, params.pointerX, params.pointerY)
      gl.uniform2f(loc.velocity, params.velocityX, params.velocityY)
      gl.uniform4f(loc.params, params.intensity, params.density, palette.isLight ? 1 : 0, params.speed)
      gl.uniform4f(loc.ink, palette.ink.r, palette.ink.g, palette.ink.b, 1)
      gl.uniform4f(loc.soft, palette.inkSoft.r, palette.inkSoft.g, palette.inkSoft.b, 1)
      gl.uniform4f(loc.bone, palette.bone.r, palette.bone.g, palette.bone.b, 1)
      gl.uniform4f(loc.ember, palette.ember.r, palette.ember.g, palette.ember.b, 1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      if (disposed) return
      disposed = true
      if (vao) gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    },
  }
}

function rgbCss(c: RgbTuple, alpha = 1): string {
  const r = Math.round(c.r * 255)
  const g = Math.round(c.g * 255)
  const b = Math.round(c.b * 255)
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`
}

function createCanvas2dEngine(canvas: HTMLCanvasElement): GpuEngineHandle | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  let width = Math.max(1, canvas.width)
  let height = Math.max(1, canvas.height)

  return {
    backend: 'canvas2d',
    adapterName: null,
    resize(pixelWidth: number, pixelHeight: number) {
      width = Math.max(1, Math.round(pixelWidth))
      height = Math.max(1, Math.round(pixelHeight))
      canvas.width = width
      canvas.height = height
    },
    render(params: ShaderParams) {
      const { palette, time, pointerX, pointerY, intensity, density, preset } = params
      ctx.fillStyle = rgbCss(palette.ink)
      ctx.fillRect(0, 0, width, height)

      const cx = pointerX * width
      const cy = pointerY * height
      const minDim = Math.min(width, height)

      // Subtle architectural wave field in Canvas 2D when neither WebGPU nor WebGL2 is available
      const rows = Math.round(14 * density)
      const cols = Math.round(28 * density)
      ctx.lineWidth = Math.max(1, width / 640)

      for (let r = 0; r <= rows; r += 1) {
        ctx.beginPath()
        for (let c = 0; c <= cols; c += 1) {
          let x = (c / cols) * width
          let y = (r / rows) * height
          const dx = x - cx
          const dy = y - cy
          const dist = Math.hypot(dx, dy) + 1
          const pull = Math.exp(-(dist * dist) / (minDim * minDim * 0.16)) * intensity

          if (preset === 'lens') {
            const deflect = (minDim * 0.08 * intensity) / (dist / (minDim * 0.25) + 0.3)
            x -= (dx / dist) * deflect
            y -= (dy / dist) * deflect
          } else {
            const wave =
              Math.sin(c * 0.35 + time * 1.1 + r * 0.28) *
              Math.cos(r * 0.42 - time * 0.7) *
              minDim *
              0.035 *
              intensity
            y += wave + (dy / dist) * pull * minDim * 0.09
            x += (dx / dist) * pull * minDim * 0.05
          }

          if (c === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        const heat = Math.abs(Math.sin(r * 0.4 + time * 0.5))
        ctx.strokeStyle =
          heat > 0.72
            ? rgbCss(palette.ember, 0.55)
            : rgbCss(palette.bone, 0.16)
        ctx.stroke()
      }

      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, minDim * 0.34)
      glow.addColorStop(0, rgbCss(palette.ember, 0.42 * intensity))
      glow.addColorStop(0.55, rgbCss(palette.ember, 0.08))
      glow.addColorStop(1, rgbCss(palette.ink, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)
    },
    dispose() {
      /* nothing to dispose for 2D context */
    },
  }
}

export async function createGpuShaderEngine(
  canvas: HTMLCanvasElement,
): Promise<GpuEngineHandle | null> {
  try {
    const webgpu = await createWebGpuVgpuEngine(canvas)
    if (webgpu) return webgpu
  } catch {
    /* fall through to WebGL2 */
  }
  try {
    const webgl2 = createWebGl2Engine(canvas)
    if (webgl2) return webgl2
  } catch {
    /* fall through to Canvas 2D */
  }
  return createCanvas2dEngine(canvas)
}
