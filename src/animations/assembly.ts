/**
 * Fig. 02: a real product, taken apart and put together again.
 *
 * The poster of a delivery is cut into a few hundred pieces along its own
 * layout, and five numbers say how much of the work is done: `plan`, `ai`,
 * `test`, `review` and `sign`. Every piece reads its place from those five and
 * its own seed, so there is no simulation to keep: the opening is the steps
 * coming on one after another, and switching one off is the same road back.
 *
 * Raw WebGL2, one instanced quad. This module is loaded with `import()` as the
 * section comes near and must not import `@/animations/gsap` (CLAUDE.md,
 * pitfall 1): the component owns the clock and tweens the numbers.
 */

export const STEPS = ['plan', 'ai', 'test', 'review', 'sign'] as const
export type Step = (typeof STEPS)[number]
/** How far each step has come, 0 to 1. */
export type Progress = Record<Step, number>

/** A piece, in fractions of the picture. */
export interface Tile { x: number; y: number; w: number; h: number }
export interface Box { x: number; y: number; width: number; height: number }

/**
 * Cuts a picture into `count` rectangles along its own layout: the rectangle
 * with the most detail is split again and again, where the two halves come out
 * flattest. Panels stay whole and lines of text come apart as lines.
 */
export function cutTiles(luma: ArrayLike<number>, width: number, height: number, count: number): Tile[] {
  // summed areas: the variance of any rectangle in four reads
  const row = width + 1
  const sum = new Float64Array(row * (height + 1))
  const square = new Float64Array(row * (height + 1))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = luma[y * width + x]
      const at = (y + 1) * row + x + 1
      sum[at] = value + sum[at - 1] + sum[at - row] - sum[at - row - 1]
      square[at] = value * value + square[at - 1] + square[at - row] - square[at - row - 1]
    }
  }
  const area = (table: Float64Array, x: number, y: number, w: number, h: number) =>
    table[(y + h) * row + x + w] - table[y * row + x + w] - table[(y + h) * row + x] + table[y * row + x]
  const detail = (x: number, y: number, w: number, h: number) =>
    area(square, x, y, w, h) - area(sum, x, y, w, h) ** 2 / (w * h)

  type Cell = [x: number, y: number, w: number, h: number, weight: number]
  // size counts a little, so a flat picture still comes apart evenly
  const cell = (x: number, y: number, w: number, h: number): Cell =>
    [x, y, w, h, w * h < 4 ? -1 : detail(x, y, w, h) + (w * h) ** 2 / (width * height)]

  const cells: Cell[] = [cell(0, 0, width, height)]
  while (cells.length < count) {
    let at = 0
    for (let i = 1; i < cells.length; i++) if (cells[i][4] > cells[at][4]) at = i
    const [x, y, w, h, weight] = cells[at]
    if (weight < 0) break
    let best: [Cell, Cell] | null = null
    let least = Infinity
    const tryCut = (a: [number, number, number, number], b: [number, number, number, number], skew: number) => {
      const cost = (detail(...a) + detail(...b) + 1e-3) * (1 + skew * skew)
      if (cost < least) { least = cost; best = [cell(...a), cell(...b)] }
    }
    // a piece may be a long line, never a splinter
    if (w >= 2 && w * 1.5 >= h) {
      for (let cut = Math.max(1, Math.floor(w * 0.2)); cut <= w - Math.max(1, Math.floor(w * 0.2)); cut++) {
        tryCut([x, y, cut, h], [x + cut, y, w - cut, h], (2 * cut) / w - 1)
      }
    }
    if (h >= 2 && h * 7 >= w) {
      for (let cut = Math.max(1, Math.floor(h * 0.2)); cut <= h - Math.max(1, Math.floor(h * 0.2)); cut++) {
        tryCut([x, y, w, cut], [x, y + cut, w, h - cut], (2 * cut) / h - 1)
      }
    }
    if (!best) { cells[at][4] = -1; continue }
    cells.splice(at, 1, ...(best as [Cell, Cell]))
  }
  return cells.map(([x, y, w, h]) => ({ x: x / width, y: y / height, w: w / width, h: h / height }))
}

/**
 * The wrong plan: every piece takes the place, and the size, of another of
 * about its own shape. What comes out fits perfectly and makes no sense.
 */
export function swapTiles(tiles: Tile[], roll: () => number): Tile[] {
  const shape = ({ w, h }: Tile) => Math.round(Math.log2(w / h) * 1.5)
  const alike = tiles.map((_, index) => index)
    .sort((a, b) => shape(tiles[a]) - shape(tiles[b]) || tiles[a].w * tiles[a].h - tiles[b].w * tiles[b].h)
  const swapped: Tile[] = []
  for (let from = 0; from < alike.length; from += 24) {
    const group = alike.slice(from, from + 24)
    const mixed = group.map((index) => ({ index, key: roll() })).sort((a, b) => a.key - b.key)
    group.forEach((index, i) => { swapped[index] = tiles[mixed[i].index] })
  }
  return swapped
}

const VERTEX = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 a_corner;
layout(location=1) in vec4 a_rect;
layout(location=2) in vec4 a_seed;
layout(location=3) in vec4 a_swap;
uniform vec2 u_view;
uniform vec4 u_frame;
uniform float u_time, u_plan, u_ai, u_test, u_review, u_sign, u_hand;
uniform vec3 u_pointer;
uniform vec2 u_tilt;
uniform vec4 u_quiet[2];
uniform int u_mode;
uniform float u_scan, u_down;
out vec2 v_uv, v_at, v_size;
out float v_fog, v_flaw, v_edge, v_sign, v_light, v_plan, v_near, v_raw;

const float PI = 3.14159265;
const float EYE = 1300.0;

float wave(float p, float at, float width) {
  return clamp((p * (1.0 + width) - at) / width, 0.0, 1.0);
}
float glide(float k) { return k * k * k * (k * (k * 6.0 - 15.0) + 10.0); }
vec3 turn(vec3 p, vec3 r) {
  vec3 s = sin(r), c = cos(r);
  p.yz = vec2(c.x * p.y - s.x * p.z, s.x * p.y + c.x * p.z);
  p.xz = vec2(c.y * p.x + s.y * p.z, -s.y * p.x + c.y * p.z);
  p.xy = vec2(c.z * p.x - s.z * p.y, s.z * p.x + c.z * p.y);
  return p;
}
void place(vec3 p) {
  p = turn(p, vec3(u_tilt, 0.0));
  float w = (EYE - min(p.z, EYE - 120.0)) / EYE;
  vec2 middle = u_frame.xy + u_frame.zw * 0.5;
  vec2 ndc = (middle + p.xy / w) / u_view * 2.0 - 1.0;
  gl_Position = vec4(ndc.x * w, -ndc.y * w, -p.z / 4000.0 * w, w);
}

void main() {
  v_at = a_corner; v_uv = a_rect.xy + a_corner * a_rect.zw; v_near = 0.0; v_raw = 0.0;
  v_fog = 0.0; v_flaw = 0.0; v_edge = 1.0; v_sign = 0.0; v_light = 1.0;
  vec2 middle = a_rect.xy + a_rect.zw * 0.5;
  v_plan = wave(u_plan, middle.x * 0.7 + a_seed.w * 0.3, 0.3);

  if (u_mode == 2) {
    // the line a check sweeps across the picture
    vec2 across = vec2((u_scan - 0.5) * u_frame.z + (a_corner.x - 0.5) * 2.0, (a_corner.y - 0.5) * (u_frame.w + 44.0));
    vec2 down = vec2((a_corner.x - 0.5) * (u_frame.z + 44.0), (u_scan - 0.5) * u_frame.w + (a_corner.y - 0.5) * 1.5);
    v_size = vec2(1.0);
    place(vec3(mix(across, down, u_down), 6.0));
    return;
  }

  vec2 size = a_rect.zw * u_frame.zw;
  v_size = size;
  vec2 local = (a_corner - 0.5) * size;

  if (u_mode == 1) {
    // the drawing: where each piece is meant to go
    place(vec3((middle - 0.5) * u_frame.zw + local, -4.0));
    return;
  }

  float width = u_frame.z;
  float planned = glide(wave(u_plan, a_seed.z * 0.6, 0.6));
  vec2 slot = mix(a_swap.xy, middle, planned);
  size = mix(a_swap.zw * u_frame.zw, size, planned);
  v_size = size;
  local = (a_corner - 0.5) * size;
  // by hand they come in a few at a time
  float e = glide(wave(u_ai, middle.x * 0.45 + a_seed.w * 0.3, mix(0.55, 0.02, u_hand)));
  float flaw = step(a_seed.x, 0.075) * (1.0 - glide(wave(u_test, middle.x, 0.14)));
  float skew = 1.0 - glide(wave(u_review, middle.y, 0.3));
  float signed_ = wave(u_sign, distance(middle * vec2(1.0, 0.6), vec2(1.0, 0.6)) * 0.85, 0.3);

  vec3 home = vec3((slot - 0.5) * u_frame.zw, 0.0);
  vec3 angle = vec3(0.0);
  home.xy += skew * (a_seed.yz - 0.5) * width * 0.011;
  home.z += skew * a_seed.w * 26.0;
  angle.z += skew * (a_seed.w - 0.5) * 0.11;
  home += flaw * vec3((a_seed.yz - 0.4) * width * 0.07, 40.0 + 90.0 * a_seed.w);
  angle += flaw * vec3(0.5, -0.4, 0.5) * (a_seed.zwy * 2.0 - 0.6);

  // loose: a slow ring around the frame, some of it close to the eye
  float turnAt = a_seed.x * 2.0 * PI + u_time * (0.05 + 0.06 * a_seed.y);
  float reach = 0.42 + 0.5 * a_seed.z;
  vec3 loose = vec3(cos(turnAt) * u_view.x * reach * 0.86,
    (a_seed.w - 0.5) * u_view.y * 1.15 + sin(turnAt * 2.0 + a_seed.y * 6.0) * 46.0,
    sin(turnAt) * 760.0 * reach - 160.0);
  vec3 spin = (a_seed.yzw - 0.5) * 5.0 + u_time * (a_seed.wyz - 0.5) * 0.7;

  float away = 1.0 - e;
  vec3 p = mix(home, loose, away);
  // they come in on a curve, over the frame and down
  float arc = sin(PI * e);
  p += arc * vec3((a_seed.y - 0.5) * 260.0, -90.0 * (a_seed.z - 0.2), 150.0 + 170.0 * a_seed.x);
  angle += away * spin;

  // under the pointer the surface comes apart a little
  vec2 off = u_frame.xy + u_frame.zw * 0.5 + p.xy - u_pointer.xy;
  float lift = u_pointer.z * exp(-dot(off, off) / (width * width * 0.014));
  p.z += lift * width * (0.05 + 0.1 * a_seed.w);
  p.xy += lift * off * 0.15;
  angle.xy += lift * vec2(-off.y, off.x) / width * 2.6;

  // signed: it is pressed flat once
  p.z -= 16.0 * sin(PI * signed_) * step(0.001, u_sign);

  vec3 normal = turn(vec3(0.0, 0.0, 1.0), angle);
  v_light = mix(1.0, 0.62 + 0.38 * abs(normal.z), max(away, max(flaw, lift)));
  // a hair over its edge, so neighbours at rest never show a seam
  local += (a_corner - 0.5) * 0.6 * e;
  p += turn(vec3(local, 0.0), angle);

  v_flaw = flaw * smoothstep(0.0, 0.2, u_ai);
  v_edge = clamp(max(away, max(skew * 0.8, max(flaw, lift * 0.9))) + (1.0 - signed_) * 0.16, 0.0, 1.0);
  v_sign = signed_;
  // off the frame a piece catches the light by the way it is turned
  v_raw = away * (0.12 + 0.75 * a_seed.y * a_seed.y) * (0.35 + 0.65 * max(0.0, normal.x * 0.5 + normal.y * -0.7 + 0.35));
  v_near = exp(-pow((middle.x - u_test * 1.14 + 0.07) * 45.0, 2.0)) * step(0.001, u_test) * step(u_test, 0.999) * e;

  float far = smoothstep(80.0, -900.0, p.z) * 0.9;
  vec2 seen = u_frame.xy + u_frame.zw * 0.5 + p.xy / ((EYE - min(p.z, 1100.0)) / EYE);
  // and it steps back behind the words
  float words = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 inside = smoothstep(vec2(-70.0), vec2(0.0), seen - u_quiet[i].xy)
      * smoothstep(vec2(-70.0), vec2(0.0), u_quiet[i].xy + u_quiet[i].zw - seen);
    words = max(words, inside.x * inside.y);
  }
  v_fog = clamp(max(far * max(away, arc), words * 0.95 * smoothstep(0.0, 0.15, away)), 0.0, 1.0);
  place(p);
}`

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
in vec2 v_uv, v_at, v_size;
in float v_fog, v_flaw, v_edge, v_sign, v_light, v_plan, v_near, v_raw;
uniform sampler2D u_still, u_film;
uniform float u_rolling, u_ghost, u_down;
uniform vec3 u_page, u_type, u_ember, u_low, u_high;
uniform int u_mode;
out vec4 color;

void main() {
  vec2 px = min(v_at, 1.0 - v_at) * v_size;
  vec2 grain = fwidth(v_at * v_size);
  vec2 hair = 1.0 - smoothstep(vec2(0.0), max(grain * 1.4, vec2(0.001)), px);
  float line = max(hair.x, hair.y);

  if (u_mode == 2) { color = vec4(mix(u_ember, u_type, u_down), 1.0) * u_ghost; return; }
  if (u_mode == 1) {
    float a = line * v_plan * 0.42;
    color = vec4(u_type, 1.0) * a;
    return;
  }

  vec3 picture = mix(texture(u_still, v_uv).rgb, texture(u_film, v_uv).rgb, u_rolling * smoothstep(0.35, 0.65, v_sign));
  float l = dot(picture, vec3(0.2126, 0.7152, 0.0722));
  // on paper a dark picture prints as graphite, or its pieces would not show
  float base = mix(0.055, 0.14, step(0.5, u_page.g));
  vec3 proof = mix(u_low, u_high, base + (0.955 - base) * l + v_raw * (1.0 - l));
  vec3 c = mix(proof, picture, v_sign);
  c = mix(c, mix(u_ember * 0.72, u_ember, l), v_flaw);
  if (!gl_FrontFacing) c = mix(u_page, u_type, 0.1);
  c = mix(c, mix(mix(u_high, u_low, step(0.5, l)), u_page, v_flaw * 0.7), line * v_edge * 0.5);
  c = mix(c, u_ember, v_near * 0.12);
  c = mix(u_page, c, v_light);
  color = vec4(mix(c, u_page, v_fog), 1.0);
}`

export interface Palette { page: string; type: string; ember: string }

const rgb = (color: string) => (color.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((part) => Number(part) / 255)
const light = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

/** Repeatable, so the same product always comes apart the same way. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** `null` where there is no WebGL2: the page keeps showing the still picture. */
export function createAssembly(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return null

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) {
      console.error(gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s)))
    }
    return null
  }
  gl.useProgram(program)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const uniforms = Object.fromEntries([
    'u_view', 'u_frame', 'u_time', 'u_plan', 'u_ai', 'u_test', 'u_review', 'u_sign', 'u_pointer', 'u_tilt',
    'u_quiet', 'u_mode', 'u_scan', 'u_still', 'u_film', 'u_rolling', 'u_ghost', 'u_page', 'u_type', 'u_ember',
    'u_low', 'u_high', 'u_hand', 'u_down',
  ].map((name) => [name, at(name)]))

  gl.bindVertexArray(gl.createVertexArray())
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const pieces = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, pieces)
  const STRIDE = 12
  for (const [index, size, offset] of [[1, 4, 0], [2, 4, 4], [3, 4, 8]]) {
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE * 4, offset * 4)
    gl.vertexAttribDivisor(index, 1)
  }

  const texture = (unit: number) => {
    const made = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, made)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 18, 16, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return made
  }
  const still = texture(0)
  const film = texture(1)
  gl.uniform1i(uniforms.u_still, 0)
  gl.uniform1i(uniforms.u_film, 1)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let count = 0

  return {
    /** Puts a new picture in the pieces. Throws if the image cannot be read. */
    load(image: HTMLImageElement, amount: number) {
      const width = 192
      const height = 108
      const small = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
      small.drawImage(image, 0, 0, width, height)
      const { data } = small.getImageData(0, 0, width, height)
      const luma = Float32Array.from({ length: width * height }, (_, i) =>
        (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255)
      const tiles = cutTiles(luma, width, height, amount)
      const roll = dice(tiles.length)
      const swapped = swapTiles(tiles, roll)
      const values = tiles.flatMap(({ x, y, w, h }, index) => {
        const other = swapped[index]
        return [x, y, w, h, roll(), roll(), roll(), roll(), other.x + other.w / 2, other.y + other.h / 2, other.w, other.h]
      })
      count = tiles.length
      gl.bindBuffer(gl.ARRAY_BUFFER, pieces)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, still)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    },

    /** Uploads the film's current frame. */
    roll(video: HTMLVideoElement) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, film)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
    },

    paint({ page, type, ember }: Palette) {
      const [a, b] = [rgb(page), rgb(type)]
      // an unsigned proof is dark where the picture is dark, in both schemes
      const [low, high] = light(a) < light(b) ? [a, b] : [b, a]
      gl.uniform3fv(uniforms.u_page, a)
      gl.uniform3fv(uniforms.u_type, b)
      gl.uniform3fv(uniforms.u_ember, rgb(ember))
      gl.uniform3fv(uniforms.u_low, low)
      gl.uniform3fv(uniforms.u_high, high)
    },

    /** Sizes in CSS pixels, measured from the canvas corner. */
    fit(width: number, height: number, frame: Box, quiet: [Box, Box]) {
      const density = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uniforms.u_view, width, height)
      gl.uniform4f(uniforms.u_frame, frame.x, frame.y, frame.width, frame.height)
      gl.uniform4fv(uniforms.u_quiet, quiet.flatMap((box) => [box.x, box.y, box.width, box.height]))
    },

    draw(done: Progress, time: number, look: { x: number; y: number; press: number; tiltX: number; tiltY: number; rolling: number; hand: number }) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      if (count === 0) return
      for (const step of STEPS) gl.uniform1f(uniforms[`u_${step}`], done[step])
      gl.uniform1f(uniforms.u_time, time)
      gl.uniform3f(uniforms.u_pointer, look.x, look.y, look.press)
      gl.uniform2f(uniforms.u_tilt, look.tiltX, look.tiltY)
      gl.uniform1f(uniforms.u_rolling, look.rolling)
      gl.uniform1f(uniforms.u_hand, look.hand)

      gl.enable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
      gl.uniform1i(uniforms.u_mode, 1)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)

      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
      gl.uniform1i(uniforms.u_mode, 0)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)

      gl.enable(gl.BLEND)
      gl.disable(gl.DEPTH_TEST)
      gl.uniform1i(uniforms.u_mode, 2)
      for (const step of ['test', 'review'] as const) {
        const p = done[step]
        if (p <= 0.001 || p >= 0.999 || done.ai < 0.9) continue
        gl.uniform1f(uniforms.u_scan, p)
        // a test runs across in ember, a review reads down in ink
        gl.uniform1f(uniforms.u_down, step === 'review' ? 1 : 0)
        gl.uniform1f(uniforms.u_ghost, Math.min(1, Math.sin(Math.PI * p) * 3) * (step === 'review' ? 0.6 : 1))
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1)
      }
    },

    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
