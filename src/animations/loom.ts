/**
 * Loom.
 *
 * A practice is shown by the few deliveries that prove it. Each is one thread:
 * it leaves the delivery's name, passes through the tools it was built with,
 * layer by layer, and ends at the last of them. The names are page text; this
 * only draws the thread between them.
 *
 * Between two knots a thread is a string held at both ends, so it moves the
 * way one does: as a sum of standing waves, each decaying at its own rate. The
 * waves are solved exactly rather than integrated, which keeps a slow frame
 * from blowing the string up.
 */
import { paintColor } from '@/lib/theme'
import { clamp, lerp } from '@/lib/utils'

/** Standing waves per string: the fundamental and two harmonics. */
const MODES = 3
/** How fast each of them dies, per second. */
const DECAY = [2.6, 4.4, 7]
/** CSS pixels between the points a string is drawn through. */
const STEP = 7
/** Air a thread leaves around a name it is only passing. */
const CLEAR = 9
/** Seconds a thread takes to be woven, and between one and the next. */
const FALL_S = 1.1
const STAGGER_S = 0.13
/** Pixels of light behind the head of a thread. */
const TRAIL = 120
/** Pixels a second a signal travels down a finished thread, and its rest. */
const SIGNAL_SPEED = 420
const SIGNAL_EVERY = 2.8
/** Opacity of a woven thread, and of the others while one is followed. */
const REST = 0.62
const DIMMED = 0.16
/** On a narrow page the names stand too close for lines between them: once
    woven, the threads step back and the lit names carry it. */
const NARROW = 480
const REST_NARROW = 0.2
/** Seconds the last cloth takes to leave. */
const LEAVE_S = 0.22

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface LoomWord extends Box {
  name: string
  layer: number
}

export interface LoomLayout {
  /** Every name on the page, layer by layer. */
  words: LoomWord[]
  /** Other text the threads pass behind. */
  quiet: Box[]
  /** The delivery each thread leaves from. */
  heads: Box[]
  /** How far to the sides a thread may go around a name. */
  left: number
  right: number
}

interface Span {
  /** Index of the name this string is tied to at its lower end. */
  word: number
  y0: number
  y1: number
  /** The string at rest: x at each point down it. */
  rest: Float32Array
  /** Angular frequency of the fundamental. */
  omega: number
  /** Furthest it may swing, so a short string never whips. */
  limit: number
  /** Displacement and velocity (over frequency) of each wave, in pixels. */
  a: Float32Array
  w: Float32Array
  alive: boolean
}

interface Thread {
  spans: Span[]
  /** Seconds since it left its delivery, negative while it waits its turn. */
  age: number
  /** Where it starts, where it ends, and how far down it has been woven. */
  top: number
  foot: number
  head: number
  /** 0..1, how much of the ember it carries. */
  heat: number
  /** Height of the signal running down it, `null` when there is none. */
  signal: number | null
}

const smooth = (t: number) => t * t * (3 - 2 * t)

/** sin(kπs) at every point of a string of `n` points, shared by all of them. */
const shapes = new Map<number, Float32Array[]>()
function shapeOf(n: number) {
  let shape = shapes.get(n)
  if (!shape) {
    shape = Array.from({ length: MODES }, (_, k) =>
      Float32Array.from({ length: n }, (_, i) => Math.sin(((k + 1) * Math.PI * i) / (n - 1))))
    shapes.set(n, shape)
  }
  return shape
}

/**
 * Pairs the stops of one layer with those of the next so that each has at
 * least one string and none cross: two into one merge, one into two part.
 */
export function pair<T>(from: T[], to: T[]): [T, T][] {
  const strands = Math.max(from.length, to.length)
  return Array.from({ length: strands }, (_, i) => [
    from[Math.floor((i * from.length) / strands)],
    to[Math.floor((i * to.length) / strands)],
  ])
}

/** One standing wave, `dt` seconds later. */
export function ring(a: number, w: number, omega: number, decay: number, dt: number) {
  const fade = Math.exp(-decay * dt)
  const cos = Math.cos(omega * dt)
  const sin = Math.sin(omega * dt)
  return [fade * (a * cos + w * sin), fade * (w * cos - a * sin)] as const
}

/** A line of text across the figure: what a thread has to get past. */
interface Row {
  /** Which layer it belongs to, counted from the top. */
  layer: number
  top: number
  bottom: number
  boxes: Box[]
}

/** Text the threads hang through, line by line from the top. */
function rowsOf({ words, heads, quiet, left }: LoomLayout): Row[] {
  const rows: Row[] = []
  const boxes = [
    ...words,
    // a title set beside the threads is not in their way
    ...[...heads, ...quiet].filter((box) => box.x + box.width > left).map((box) => ({ ...box, layer: -1 })),
  ].sort((a, b) => a.y - b.y)
  for (const box of boxes) {
    const row = rows.at(-1)
    if (row && box.y < row.bottom - 4) {
      row.boxes.push(box)
      row.bottom = Math.max(row.bottom, box.y + box.height)
      row.layer = Math.max(row.layer, box.layer)
    } else {
      rows.push({ layer: box.layer, top: box.y, bottom: box.y + box.height, boxes: [box] })
    }
  }
  // a title above its names counts as theirs
  for (let i = rows.length - 2; i >= 0; i--) {
    if (rows[i].layer < 0) rows[i].layer = rows[i + 1].layer
  }
  return rows
}

/**
 * Where threads pass a row of text they are not tied to: each through the gap
 * nearest to where it was heading, side by side and in order. A thread must
 * never run into a name it did not use, or the figure would be claiming it.
 */
export function lanes(wanted: number[], boxes: Box[], left: number, right: number): number[] {
  const gaps: [number, number][] = []
  let edge = left
  for (const box of [...boxes].sort((a, b) => a.x - b.x)) {
    if (box.x - CLEAR > edge) gaps.push([edge, box.x - CLEAR])
    edge = Math.max(edge, box.x + box.width + CLEAR)
  }
  if (edge < right) gaps.push([edge, right])
  if (gaps.length === 0) return wanted

  const away = ([from, to]: [number, number], x: number) => Math.max(from - x, x - to, 0)
  const queues = gaps.map(() => [] as number[])
  wanted.forEach((x, i) => {
    let best = 0
    gaps.forEach((gap, g) => { if (away(gap, x) < away(gaps[best], x)) best = g })
    queues[best].push(i)
  })
  const out = [...wanted]
  queues.forEach((queue, g) => {
    const [from, to] = gaps[g]
    queue.sort((a, b) => wanted[a] - wanted[b])
    const apart = Math.min(4.5, (to - from) / Math.max(1, queue.length - 1))
    queue.forEach((i, n) => {
      out[i] = Math.max(clamp(wanted[i], from, to), n ? out[queue[n - 1]] + apart : from)
    })
    let limit = to
    for (const i of queue.reverse()) {
      out[i] = Math.min(out[i], limit)
      limit = out[i] - apart
    }
  })
  return out
}

/** Lays every thread through its tools. Pure geometry: nothing here paints. */
export function layThreads(layout: LoomLayout, threads: string[][]): Span[][] {
  const { words, heads, left, right } = layout
  const rows = rowsOf(layout)
  const layers = [...new Set(words.map((word) => word.layer))].sort((a, b) => a - b)

  /** Where a thread is held: a tool, or the delivery it leaves (`word` -1). */
  type Stop = { word: number; row: number; layer: number; x: number; top: number; bottom: number }
  const pieces: { thread: number; from: Stop; to: Stop; lanes: Map<number, number> }[] = []
  let last: Stop[][] = heads.map(({ x, y, height }) => [{
    word: -1, layer: -1, x: x + 4, top: y, bottom: y + height,
    row: rows.findIndex((row) => y >= row.top && y < row.bottom),
  }])

  layers.forEach((layer, order) => {
    const stops = threads.map((tools) =>
      words.flatMap((word, index) =>
        word.layer === layer && tools.includes(word.name) ? [index] : [])
        .sort((a, b) => words[a].x - words[b].x))
    // Threads through one name sit side by side across it, like a reed, in the
    // order they arrive.
    const places = new Map<string, number>()
    for (const [index, word] of words.entries()) {
      if (word.layer !== layer) continue
      const through = stops.flatMap((list, thread) => (list.includes(index) ? [thread] : []))
        .sort((a, b) => last[a][0].x - last[b][0].x)
      const gap = Math.min(6, (word.width * 0.9) / Math.max(1, through.length - 1))
      through.forEach((thread, i) => places.set(`${thread}:${index}`,
        word.x + word.width / 2 + (i - (through.length - 1) / 2) * gap))
    }
    last = stops.map((list, thread) => {
      if (list.length === 0) return last[thread]
      const next = list.map((index) => ({
        word: index,
        row: rows.findIndex((row) => row.boxes.includes(words[index])),
        layer: order,
        x: places.get(`${thread}:${index}`) ?? 0,
        top: words[index].y,
        bottom: words[index].y + words[index].height,
      }))
      for (const [from, to] of pair(last[thread], next)) {
        pieces.push({ thread, from, to, lanes: new Map() })
      }
      return next
    })
  })
  // A thread drifts sideways between layers and hangs straight beside the
  // names, so what leaves one row falls through the gaps of the next.
  rows.forEach((row, index) => {
    const order = layers.indexOf(row.layer)
    const passing = pieces.filter(({ from, to }) => from.row < index && index < to.row)
    const spots = lanes(
      passing.map(({ from, to }) =>
        lerp(from.x, to.x, (order - from.layer) / Math.max(1, to.layer - from.layer))),
      row.boxes, left, right,
    )
    passing.forEach((piece, i) => piece.lanes.set(index, spots[i]))
  })

  const spans: Span[][] = threads.map(() => [])
  for (const { thread, from, to, lanes: passes } of pieces) {
    const [y0, y1] = [from.bottom, to.top]
    const length = y1 - y0
    if (length < 2) continue
    const knots = [
      [y0, from.x],
      ...[...passes].flatMap(([row, x]) => [[rows[row].top, x], [rows[row].bottom, x]]),
      [y1, to.x],
    ]
    const drift = knots.reduce((sum, [, x], i) => sum + (i ? Math.abs(x - knots[i - 1][1]) : 0), 0)
    const n = Math.max(3, Math.round(Math.hypot(length, drift) / STEP) + 1)
    let k = 0
    const rest = Float32Array.from({ length: n }, (_, i) => {
      const y = y0 + (i * length) / (n - 1)
      while (k < knots.length - 2 && y > knots[k + 1][0]) k++
      const [[ya, xa], [yb, xb]] = [knots[k], knots[k + 1]]
      return lerp(xa, xb, smooth(clamp((y - ya) / Math.max(1, yb - ya), 0, 1)))
    })
    spans[thread].push({
      word: to.word, y0, y1, rest,
      omega: Math.PI * 2 * clamp(560 / length, 2.6, 7),
      limit: Math.min(15, length * 0.12),
      a: new Float32Array(MODES), w: new Float32Array(MODES), alive: false,
    })
  }
  return spans
}

export function createLoom(
  canvas: HTMLCanvasElement,
  /** A thread was just tied to a name. */
  onTie: (word: number) => void,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  let [width, height, density] = [0, 0, 1]
  let [bone, ember, emberOut] = ['', '', '']
  let clear: Box[] = []
  let threads: Thread[] = []
  /** The cloth being replaced, and how much of it is left. */
  let leaving: Thread[] = []
  let ebb = 0
  /** The thread being followed, and 0..1 how far the others have stepped back. */
  let followed: number | null = null
  let hush = 0
  let rest = REST
  let sinceSignal = 0
  let turn = 0

  /** Pulls a string sideways by `push` pixels at `at` (0..1 down it). */
  const pull = (span: Span, at: number, push: number) => {
    for (let k = 0; k < MODES; k++) {
      const next = span.w[k] + (push * Math.sin((k + 1) * Math.PI * at)) / (k + 1)
      span.w[k] = clamp(next, -span.limit / (k + 1), span.limit / (k + 1))
    }
    span.alive = true
  }

  const swing = (span: Span) => {
    let sum = 0
    for (let k = 0; k < MODES; k++) sum += Math.hypot(span.a[k], span.w[k])
    return sum
  }

  /** Runs the string through the current path, from `top` down to `bottom`. */
  const trace = (span: Span, top: number, bottom: number) => {
    const n = span.rest.length
    const gap = (span.y1 - span.y0) / (n - 1)
    const shape = shapeOf(n)
    const x = (i: number) => {
      let sum = span.rest[i]
      if (span.alive) for (let k = 0; k < MODES; k++) sum += span.a[k] * shape[k][i]
      return sum
    }
    const at = (y: number) => {
      const i = clamp((y - span.y0) / gap, 0, n - 1)
      const floor = Math.min(n - 2, Math.floor(i))
      return lerp(x(floor), x(floor + 1), i - floor)
    }
    const from = Math.max(top, span.y0)
    const to = Math.min(bottom, span.y1)
    if (to <= from) return
    ctx.moveTo(at(from), from)
    for (let i = Math.floor((from - span.y0) / gap) + 1; i < n && span.y0 + i * gap < to; i++) {
      ctx.lineTo(x(i), span.y0 + i * gap)
    }
    ctx.lineTo(at(to), to)
  }

  const stroke = (spans: Span[], top: number, bottom: number, color: string | CanvasGradient, line: number, alpha: number) => {
    if (alpha < 0.01) return
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.strokeStyle = color
    ctx.lineWidth = line
    ctx.beginPath()
    for (const span of spans) trace(span, top, bottom)
    ctx.stroke()
  }

  /** The lit end of a thread: a core, and what it spills around it. */
  const light = ({ spans }: Thread, y: number) => {
    const glow = ctx.createLinearGradient(0, y - TRAIL, 0, y)
    glow.addColorStop(0, emberOut)
    glow.addColorStop(1, ember)
    stroke(spans, y - TRAIL, y, glow, 6, 0.2)
    stroke(spans, y - TRAIL, y, glow, 1.75, 1)
  }

  const paint = () => {
    ctx.setTransform(density, 0, 0, density, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.lineJoin = 'round'
    for (const thread of leaving) stroke(thread.spans, thread.top, thread.head, bone, 1.25, rest * ebb)
    for (const [i, thread] of threads.entries()) {
      if (thread.age < 0) continue
      const { spans, top, head, heat } = thread
      const alpha = i === followed ? 1 : lerp(rest, DIMMED, hush)
      stroke(spans, top, head, bone, 1.25, alpha * (1 - heat))
      stroke(spans, top, head, ember, 5, heat * 0.12)
      stroke(spans, top, head, ember, 1.5, heat)
      if (head < thread.foot) light(thread, head)
      if (thread.signal !== null) light(thread, thread.signal)
      // the knot under the delivery's name
      ctx.globalAlpha = 1
      ctx.fillStyle = ember
      ctx.fillRect(spans[0].rest[0] - 2.5, top - 2.5, 5, 5)
    }
    // The names stay clear: threads stop short of them the way a contour line
    // breaks for its label.
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = 1
    for (const box of clear) ctx.fillRect(box.x - 6, box.y, box.width + 12, box.height)
    ctx.globalCompositeOperation = 'source-over'
  }

  /** Sounds whatever strings end between two heights the light just passed. */
  const passed = (thread: Thread, from: number, to: number, push: number, tied: boolean) => {
    for (const [i, span] of thread.spans.entries()) {
      if (span.y1 <= from || span.y1 > to) continue
      pull(span, 0.62, i % 2 ? push : -push)
      if (tied) onTie(span.word)
    }
  }

  return {
    /** Sets the cloth on the page: woven from the top, or `settled` at once. */
    lay(layout: LoomLayout, tools: string[][], settled: boolean) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      rest = width < NARROW ? REST_NARROW : REST
      // hairlines gain nothing past 2x, and a phone's canvas is tall
      density = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * density)
      canvas.height = Math.round(height * density)
      bone = paintColor(canvas, '--color-bone')
      ember = paintColor(canvas, '--color-ember')
      emberOut = ember.replace('rgb(', 'rgba(').replace(')', ', 0)')

      leaving = settled ? [] : threads.filter((thread) => thread.age >= 0)
      ebb = 1
      clear = [...layout.words, ...layout.quiet]
      followed = null
      sinceSignal = 0
      threads = layThreads(layout, tools).flatMap((spans, i) => {
        if (spans.length === 0) return []
        const top = Math.min(...spans.map(({ y0 }) => y0))
        const foot = Math.max(...spans.map(({ y1 }) => y1))
        if (!settled) {
          // it leaves the name loose, and settles as it is tied
          spans.forEach((span, n) => {
            for (let k = 0; k < MODES; k++) {
              span.a[k] = (Math.sin((i + 1) * 12.9 + n * 78.2 + k * 37.7) * span.limit) / (k + 1)
            }
            span.alive = true
          })
        }
        return [{
          spans, top, foot, head: settled ? foot : top, heat: settled ? 0 : 1, signal: null,
          age: settled ? FALL_S : -LEAVE_S / 2 - i * STAGGER_S,
        }]
      })
      paint()
    },
    /** Follows one thread, or none. `snap` skips the fade. */
    follow(index: number | null, snap = false) {
      followed = index
      if (snap) {
        hush = index === null ? 0 : 1
        threads.forEach((thread, i) => { thread.heat = i === index ? 1 : 0 })
        paint()
      }
    },
    /** The pointer went from `x0` to `x1` at height `y`: whatever it crossed sounds. */
    strum(x0: number, x1: number, y: number) {
      const push = clamp((x1 - x0) * 0.9, -14, 14)
      if (Math.abs(push) < 0.5) return
      for (const thread of threads) {
        for (const span of thread.spans) {
          if (y <= span.y0 || y >= span.y1 || y > thread.head) continue
          const s = (y - span.y0) / (span.y1 - span.y0)
          const x = span.rest[Math.round(s * (span.rest.length - 1))]
          if ((x - x0) * (x - x1) <= 0) pull(span, s, push)
        }
      }
    },
    /** Moves everything `dt` seconds on and paints it. */
    advance(dt: number) {
      ebb = Math.max(0, ebb - dt / LEAVE_S)
      if (ebb === 0) leaving = []
      let weaving = false
      for (const [i, thread] of threads.entries()) {
        if (thread.head < thread.foot) {
          weaving = true
          thread.age += dt
          if (thread.age < 0) continue
          const t = clamp(thread.age / FALL_S, 0, 1)
          // lets go slowly, then runs
          const head = t >= 1 ? thread.foot : lerp(thread.top, thread.foot, t * (0.4 + 0.6 * t))
          passed(thread, thread.head, head, 11, true)
          thread.head = head
        }
        const target = i === followed || thread.head < thread.foot ? 1 : 0
        thread.heat = lerp(thread.heat, target, 1 - Math.exp(-dt * (target ? 14 : 2.4)))
        if (thread.signal !== null) {
          const next = thread.signal + SIGNAL_SPEED * dt
          passed(thread, thread.signal, next, 3.5, false)
          thread.signal = next > thread.foot + TRAIL ? null : next
        }
        for (const span of thread.spans) {
          if (!span.alive) continue
          for (let k = 0; k < MODES; k++) {
            ;[span.a[k], span.w[k]] = ring(span.a[k], span.w[k], span.omega * (k + 1), DECAY[k], dt)
          }
          if (swing(span) < 0.05) {
            span.a.fill(0)
            span.w.fill(0)
            span.alive = false
          }
        }
      }
      hush = lerp(hush, followed === null ? 0 : 1, 1 - Math.exp(-dt * 9))

      // now and then one thread is read from its delivery down to its last tool
      sinceSignal = weaving ? 0 : sinceSignal + dt
      if (sinceSignal > SIGNAL_EVERY) {
        sinceSignal = 0
        const next = threads[followed ?? turn++ % threads.length]
        if (next) next.signal = next.top
      }
      paint()
    },
  }
}
