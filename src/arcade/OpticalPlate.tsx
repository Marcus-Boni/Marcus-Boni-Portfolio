import { useEffect, useRef } from 'react'
import { paintColor, useTheme, type Theme } from '@/lib/theme'

type Point = readonly [number, number]
type Stop = readonly [number, string]
type Paint = string | CanvasGradient

const WIDTH = 420
const HEIGHT = 184

function polygon(points: readonly Point[]) {
  const path = new Path2D()
  path.moveTo(...points[0])
  for (const point of points.slice(1)) path.lineTo(...point)
  return path
}

function atHeight(a: Point, b: Point, y: number): Point {
  return [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]
}

interface PlateState {
  stage: number
  reflections: number
  solved: boolean
  blocked: boolean
  partial: boolean
  theme: Theme
  bgColor: string
}

/**
 * Theme-aware living optical prism engraving.
 * - Dark scheme: smoked studio crystal floating seamlessly on `--color-ink`,
 *   dispersing an ember laser into a warm-to-cool spectral fan.
 * - Light scheme: archival optical plate on warm bone paper (`--color-ink`),
 *   smoked graphite facets with vermilion refraction wedges.
 * Reacts smoothly via damped interpolation to stage, reflection count, solve
 * state, and subtle pointer parallax — pausing automatically once settled.
 */
function paintPlate(
  ctx: CanvasRenderingContext2D,
  state: PlateState,
  spreadFactor: number,
  tiltX: number,
  tiltY: number,
) {
  const dark = state.theme === 'dark'

  function ramp(from: Point, to: Point, stops: readonly Stop[]) {
    const gradient = ctx.createLinearGradient(...from, ...to)
    for (const [position, color] of stops) gradient.addColorStop(position, color)
    return gradient
  }

  function face(points: readonly Point[], paint: Paint) {
    const path = polygon(points)
    path.closePath()
    ctx.fillStyle = paint
    ctx.fill(path)
  }

  function stroke(points: readonly Point[], paint: Paint, weight: number) {
    ctx.strokeStyle = paint
    ctx.lineWidth = weight
    ctx.stroke(polygon(points))
  }

  function glow(center: Point, rx: number, ry: number, color: string) {
    ctx.save()
    ctx.translate(...center)
    ctx.scale(rx, ry)
    const field = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    field.addColorStop(0, color)
    field.addColorStop(1, 'transparent')
    ctx.fillStyle = field
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }

  ctx.setTransform(ctx.canvas.width / WIDTH, 0, 0, ctx.canvas.height / HEIGHT, 0, 0)
  ctx.lineJoin = 'round'

  // Seamless page-ground fill from live CSS token so no rectangular seam ever appears.
  ctx.fillStyle = state.bgColor
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  if (dark) {
    glow([212 + tiltX * 6, 88 + tiltY * 4], 180, 96, 'rgba(39, 48, 56, 0.58)')
    glow([224 + tiltX * 4, 148], 150, 22, 'rgba(82, 54, 44, 0.65)')
    glow([187, 152], 98, 8, 'rgba(1, 3, 7, 0.9)')
  } else {
    glow([214 + tiltX * 6, 92 + tiltY * 4], 168, 84, 'rgba(180, 172, 158, 0.34)')
    glow([232 + tiltX * 4, 148], 136, 18, 'rgba(194, 48, 5, 0.12)')
    glow([188, 152], 96, 8, 'rgba(20, 18, 15, 0.16)')
  }

  const px = tiltX * 3.5
  const py = tiltY * 2.2
  const tip: Point = [172 + px, 32 + py]
  const left: Point = [111 + px * 0.4, 143 + py * 0.3]
  const right: Point = [246 + px * 0.5, 152 + py * 0.3]
  const rearTip: Point = [210 + px * 1.15, 20 + py * 1.1]
  const rearRight: Point = [283 + px * 0.7, 136 + py * 0.4]

  const stageShift = (state.stage % 8) * 1.8 + Math.min(state.reflections, 6) * 0.6
  const entry = atHeight(tip, left, Math.max(58, Math.min(110, 92 - stageShift)))
  const exit = atHeight(rearTip, rearRight, entry[1] - 5)
  const crossing = atHeight(tip, right, entry[1] + 3)
  const source: Point = [-4, entry[1] + 17]

  const spectrum = dark
    ? ['#ff6c42', '#ff9a54', '#ffe4ac', '#c4ddd1', '#83c3d4', '#929bd5']
    : ['#c23005', '#d9531e', '#d6893a', '#6b8f82', '#4c7a8c', '#5b6394']

  // Ground reflection under the glass base.
  if (dark) {
    face(
      [left, right, [226, 172], [127, 156]],
      ramp(left, [180, 174], [
        [0, '#91c6c446'],
        [0.33, '#5779822c'],
        [1, '#090b0d00'],
      ]),
    )
    glow([221, 153], 82, 3.3, '#aad9d438')
    glow([302, 148], 96, 12, '#db754326')
  } else {
    face(
      [left, right, [226, 170], [127, 156]],
      ramp(left, [180, 172], [
        [0, 'rgba(34, 42, 46, 0.22)'],
        [0.4, 'rgba(34, 42, 46, 0.08)'],
        [1, 'rgba(34, 42, 46, 0)'],
      ]),
    )
  }

  const front = [tip, left, right]
  const side = [tip, rearTip, rearRight, right]

  if (dark) {
    face(
      side,
      ramp(tip, rearRight, [
        [0, '#aac2be'],
        [0.06, '#536c73'],
        [0.19, '#1b2c35'],
        [0.31, '#405158'],
        [0.46, '#1b252b'],
        [0.71, '#566662'],
        [0.82, '#283636'],
        [1, '#87988e'],
      ]),
    )
    face(
      front,
      ramp(tip, [162, 149], [
        [0, '#a3b8b1'],
        [0.17, '#384e58'],
        [0.37, '#13202a'],
        [0.53, '#283e48'],
        [0.69, '#718582'],
        [0.71, '#465856'],
        [0.83, '#233338'],
        [0.94, '#485e61'],
        [1, '#97a8a3'],
      ]),
    )
  } else {
    // Archival smoked crystal on warm paper.
    face(
      side,
      ramp(tip, rearRight, [
        [0, '#d8dfd8'],
        [0.14, '#8d9b99'],
        [0.38, '#536163'],
        [0.62, '#7c8a86'],
        [0.84, '#465355'],
        [1, '#b8c2bb'],
      ]),
    )
    face(
      front,
      ramp(tip, [162, 149], [
        [0, '#e5e9e2'],
        [0.2, '#b6c1bd'],
        [0.45, '#738285'],
        [0.68, '#a8b4ae'],
        [0.84, '#5e6e72'],
        [1, '#cfd6ce'],
      ]),
    )
  }

  // Reflected studio strip light across front glass face.
  ctx.save()
  ctx.clip(polygon(front))
  const reflection = new Path2D()
  reflection.moveTo(105, 104 + py)
  reflection.bezierCurveTo(143, 91 + py, 189, 111 + py, 243, 83 + py)
  reflection.lineTo(246, 101 + py)
  reflection.bezierCurveTo(199, 114 + py, 144, 96 + py, 105, 119 + py)
  reflection.closePath()
  ctx.fillStyle = dark
    ? ramp([136, 97], [220, 101], [
        [0, '#b2cfc357'],
        [0.4, '#cadad513'],
        [1, '#d8ecea72'],
      ])
    : ramp([136, 97], [220, 101], [
        [0, 'rgba(255, 252, 244, 0.56)'],
        [0.45, 'rgba(255, 252, 244, 0.14)'],
        [1, 'rgba(255, 252, 244, 0.65)'],
      ])
  ctx.fill(reflection)
  face(
    [
      [122, 140],
      [165, 89],
      [240, 143],
    ],
    ramp([172, 101], [182, 146], [
      [0, dark ? '#dbe4d132' : 'rgba(255,255,255,0.22)'],
      [0.5, dark ? '#617e7a10' : 'rgba(60,72,74,0.08)'],
      [1, dark ? '#19292788' : 'rgba(28,36,38,0.24)'],
    ]),
  )
  stroke(
    [
      [105, 135],
      [169, 127],
      [253, 148],
    ],
    dark ? '#b3d1cb39' : 'rgba(255,255,255,0.42)',
    1.3,
  )
  ctx.restore()

  // Chamfered glass bevels catching opposite edges of studio light.
  face(
    [tip, left, [left[0] + 6, left[1] - 3], [tip[0] + 1, tip[1] + 7]],
    ramp(tip, left, dark
      ? [
          [0, '#e5efdd'],
          [0.35, '#86a6ae'],
          [0.74, '#324750'],
          [1, '#d0dcd1'],
        ]
      : [
          [0, '#ffffff'],
          [0.35, '#c7d2d0'],
          [0.74, '#6e7f83'],
          [1, '#e8ede5'],
        ]),
  )
  face(
    [tip, right, [right[0] - 4, right[1] - 8], [tip[0] + 2, tip[1] + 8]],
    ramp(tip, right, dark
      ? [
          [0, '#d7ddd5'],
          [0.29, '#394d57'],
          [0.68, '#b4c8bd'],
          [1, '#eff0d6'],
        ]
      : [
          [0, '#f7f8f2'],
          [0.32, '#869496'],
          [0.72, '#d5ded7'],
          [1, '#f4f1e6'],
        ]),
  )
  stroke([left, tip, rearTip, rearRight], dark ? '#dbe5d2ad' : 'rgba(42, 48, 46, 0.5)', 0.8)
  stroke([tip, right, rearRight], dark ? '#eef3d4c2' : 'rgba(42, 48, 46, 0.42)', 0.85)
  stroke([left, right], dark ? '#96b2b3' : 'rgba(42, 48, 46, 0.48)', 0.75)

  // Continuous spectral dispersion fan responsive to circuit state.
  const spread = 14 + spreadFactor * 34
  const intensity = state.blocked ? 0.45 : state.solved ? 1 : state.partial ? 0.82 : 0.72
  const top = exit[1] + 22 - spread * 0.14

  ctx.save()
  ctx.globalCompositeOperation = dark ? 'screen' : 'multiply'
  ctx.globalAlpha = intensity

  for (const [i, color] of spectrum.entries()) {
    const y = top + (i * spread) / (spectrum.length - 1)
    const end: Point = [WIDTH + 1, y]
    const beamWidth = spread / (spectrum.length - 1)
    const fade = ramp(exit, end, dark
      ? [
          [0, '#ffe6bc9e'],
          [0.17, color + 'b8'],
          [0.75, color + '87'],
          [1, color + '14'],
        ]
      : [
          [0, color + '8c'],
          [0.24, color + '66'],
          [0.78, color + '32'],
          [1, color + '00'],
        ])
    face([exit, [WIDTH + 1, y - beamWidth * 0.65], [WIDTH + 1, y + beamWidth * 0.65]], fade)
    stroke(
      [exit, end],
      ramp(exit, end, dark
        ? [
            [0, '#ffedbc'],
            [0.27, color + 'b8'],
            [1, color + '1c'],
          ]
        : [
            [0, color + 'b0'],
            [0.35, color + '72'],
            [1, color + '00'],
          ]),
      dark ? 0.75 : 0.9,
    )
  }

  const ray = [source, entry, crossing, exit]
  if (dark) {
    stroke(ray, '#e5551417', 12)
    stroke(ray, '#ff843e47', 4)
    stroke(
      ray,
      ramp(source, exit, [
        [0, '#ffb16130'],
        [0.25, '#ffbd7e'],
        [0.72, '#fff2c2'],
        [1, '#fff9ca'],
      ]),
      1.35,
    )
    glow(entry, 8, 6, '#ff9258a0')
    glow(exit, 17, 9, '#ffc685b0')
    glow(exit, 4, 3, '#fff6ca')
  } else {
    stroke(ray, 'rgba(194, 48, 5, 0.12)', 9)
    stroke(ray, 'rgba(194, 48, 5, 0.34)', 3.2)
    stroke(
      ray,
      ramp(source, exit, [
        [0, 'rgba(194, 48, 5, 0.35)'],
        [0.3, '#c23005'],
        [0.85, '#992504'],
        [1, '#c23005'],
      ]),
      1.5,
    )
    glow(entry, 7, 5, 'rgba(194, 48, 5, 0.38)')
    glow(exit, 13, 7, 'rgba(194, 48, 5, 0.42)')
  }
  ctx.restore()
}

export function OpticalPlate({
  stage,
  reflections = 1,
  solved,
  blocked = false,
  partial = false,
}: {
  stage: number
  reflections?: number
  solved: boolean
  blocked?: boolean
  partial?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  const animRef = useRef({
    spread: solved ? 1 : blocked ? 0.15 : partial ? 0.65 : 0.38,
    targetSpread: solved ? 1 : blocked ? 0.15 : partial ? 0.65 : 0.38,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    rafId: 0,
  })

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const bgColor = paintColor(canvas, '--color-ink') || (theme === 'dark' ? '#0d0c0a' : '#f1ede5')
    const state: PlateState = { stage, reflections, solved, blocked, partial, theme, bgColor }

    const anim = animRef.current
    anim.targetSpread = solved ? 1 : blocked ? 0.12 : partial ? 0.68 : 0.38

    const renderOnce = () => {
      paintPlate(ctx, state, anim.spread, anim.tiltX, anim.tiltY)
    }

    if (reducedMotion) {
      anim.spread = anim.targetSpread
      anim.tiltX = 0
      anim.tiltY = 0
      renderOnce()
      return
    }

    let running = true
    const step = () => {
      if (!running) return
      const ds = anim.targetSpread - anim.spread
      const dx = anim.targetTiltX - anim.tiltX
      const dy = anim.targetTiltY - anim.tiltY
      anim.spread += ds * 0.14
      anim.tiltX += dx * 0.12
      anim.tiltY += dy * 0.12
      renderOnce()

      if (Math.abs(ds) > 0.002 || Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
        anim.rafId = requestAnimationFrame(step)
      } else {
        anim.spread = anim.targetSpread
        anim.tiltX = anim.targetTiltX
        anim.tiltY = anim.targetTiltY
        renderOnce()
        anim.rafId = 0
      }
    }

    const wake = () => {
      if (!anim.rafId && running) {
        anim.rafId = requestAnimationFrame(step)
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const rect = canvas.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const nx = Math.max(-1, Math.min(1, (event.clientX - cx) / 360))
      const ny = Math.max(-1, Math.min(1, (event.clientY - cy) / 240))
      anim.targetTiltX = nx
      anim.targetTiltY = ny
      wake()
    }

    const onPointerLeave = () => {
      anim.targetTiltX = 0
      anim.targetTiltY = 0
      wake()
    }

    wake()
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)

    return () => {
      running = false
      cancelAnimationFrame(anim.rafId)
      anim.rafId = 0
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [stage, reflections, solved, blocked, partial, theme])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="lm-prism block h-auto w-full"
      width={WIDTH * 2}
      height={HEIGHT * 2}
    />
  )
}
