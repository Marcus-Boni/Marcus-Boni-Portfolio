import { useEffect, useRef } from 'react'

import { boardHeight, boardWidth, cellX, cellY } from './geometry'
import type { BeamTrace, Level } from './optics'

interface PhotonicLayerProps {
  level: Level
  trace: BeamTrace
  solved: boolean
  /** Increments on each interaction to trigger a fresh propagation wave & sparks. */
  pulseKey: number
}

interface Point2D {
  x: number
  y: number
}

interface PolylineMetric {
  pts: Point2D[]
  cumLen: number[]
  totalLen: number
  depth: number
  endsAt: string
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  hue: 'ember' | 'hot' | 'cyan'
}

function measurePolyline(pts: Point2D[], depth: number, endsAt: string): PolylineMetric {
  const cumLen = [0]
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x
    const dy = pts[i].y - pts[i - 1].y
    total += Math.hypot(dx, dy)
    cumLen.push(total)
  }
  return { pts, cumLen, totalLen: total, depth, endsAt }
}

function samplePolyline(metric: PolylineMetric, distance: number): { x: number; y: number; angle: number } | null {
  if (metric.totalLen <= 0 || distance < 0 || distance > metric.totalLen) return null
  const { pts, cumLen } = metric
  for (let i = 1; i < cumLen.length; i++) {
    if (distance <= cumLen[i]) {
      const segLen = cumLen[i] - cumLen[i - 1]
      const t = segLen > 0 ? (distance - cumLen[i - 1]) / segLen : 0
      const a = pts[i - 1]
      const b = pts[i]
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      }
    }
  }
  const last = pts[pts.length - 1]
  const prev = pts[pts.length - 2] ?? last
  return { x: last.x, y: last.y, angle: Math.atan2(last.y - prev.y, last.x - prev.x) }
}

/**
 * Synchronized Canvas 2D optical physics overlay registered to the SVG bench.
 * Paints traveling photon wave-packets, dichroic refraction caustics, carbon
 * baffle impact sparks, and receiver resonance waves at 60fps — pausing offscreen
 * and rendering a crisp static state when `prefers-reduced-motion` is enabled.
 */
export function PhotonicLayer({ level, trace, solved, pulseKey }: PhotonicLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef({
    level,
    trace,
    solved,
    pulseAge: 0,
    solveAge: solved ? 0 : 99,
    sparks: [] as Spark[],
    lastPulseKey: -1,
    wasSolved: solved,
  })

  // Synchronize latest props into the animation state without tearing down the loop.
  useEffect(() => {
    const s = stateRef.current
    s.level = level
    s.trace = trace
    if (solved && !s.wasSolved) {
      s.solveAge = 0
      // Burst luminous sparks from every locked receiver upon completion.
      for (const target of trace.litTargets) {
        const tx = cellX(target.col)
        const ty = cellY(target.row)
        for (let k = 0; k < 14; k++) {
          const angle = (k / 14) * Math.PI * 2 + Math.random() * 0.25
          const speed = 28 + Math.random() * 64
          s.sparks.push({
            x: tx,
            y: ty,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.48 + Math.random() * 0.34,
            size: 1.4 + Math.random() * 1.4,
            hue: k % 3 === 0 ? 'hot' : 'ember',
          })
        }
      }
    } else if (!solved) {
      s.solveAge = 99
    }
    s.wasSolved = solved
    s.solved = solved

    if (pulseKey !== s.lastPulseKey) {
      s.lastPulseKey = pulseKey
      s.pulseAge = 0
      // Emit subtle thermal sparks at carbon baffle hits and refraction glints at splitters.
      for (const hit of trace.blockerHits) {
        const hx = cellX(hit.col)
        const hy = cellY(hit.row)
        for (let k = 0; k < 7; k++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 18 + Math.random() * 44
          s.sparks.push({
            x: hx,
            y: hy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.22,
            size: 1.0 + Math.random() * 1.1,
            hue: 'ember',
          })
        }
      }
      for (const idx of trace.litOptics) {
        const optic = level.optics[idx]
        if (!optic || optic.kind !== 'splitter') continue
        const ox = cellX(optic.col)
        const oy = cellY(optic.row)
        for (let k = 0; k < 4; k++) {
          const angle = Math.random() * Math.PI * 2
          const speed = 16 + Math.random() * 28
          s.sparks.push({
            x: ox,
            y: oy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.24 + Math.random() * 0.16,
            size: 1.0 + Math.random() * 0.8,
            hue: 'cyan',
          })
        }
      }
      // Cap total active sparks for deterministic frame budgets.
      if (s.sparks.length > 72) s.sparks.splice(0, s.sparks.length - 72)
    }
  }, [level, trace, solved, pulseKey])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let inView = true
    let visible = !document.hidden
    let rafId = 0
    let lastTime = performance.now()
    let clock = 0

    const syncResolution = () => {
      const { level: lv } = stateRef.current
      const w = boardWidth(lv.cols)
      const h = boardHeight(lv.rows)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.round(w * dpr)
      const targetH = Math.round(h * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      return { w, h }
    }

    const drawFrame = (dt: number) => {
      const s = stateRef.current
      const { w, h } = syncResolution()
      const metrics = s.trace.branches.map((branch) =>
        measurePolyline(
          branch.path.map((pt) => ({ x: cellX(pt.col), y: cellY(pt.row) })),
          branch.depth,
          branch.endsAt,
        ),
      )

      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'

      // 1. Subtle specular bloom on actively struck beam splitters and portals.
      for (const idx of s.trace.litOptics) {
        const optic = s.level.optics[idx]
        if (!optic) continue
        const ox = cellX(optic.col)
        const oy = cellY(optic.row)
        const breathe = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(clock * 4.5 + idx)
        if (optic.kind === 'splitter') {
          const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, 18 * breathe)
          grad.addColorStop(0, 'rgba(218, 252, 255, 0.72)')
          grad.addColorStop(0.32, 'rgba(130, 212, 224, 0.28)')
          grad.addColorStop(0.65, 'rgba(255, 118, 52, 0.14)')
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = grad
          ctx.fillRect(ox - 20, oy - 20, 40, 40)
        }
      }

      // 2. Fiber coupler luminous ring pulse when actively transmitting.
      for (const pIdx of s.trace.litPortals) {
        const portal = s.level.portals[pIdx]
        if (!portal) continue
        for (const end of [portal.a, portal.b]) {
          const px = cellX(end.col)
          const py = cellY(end.row)
          const pulse = reducedMotion ? 0.5 : (clock * 1.4 + pIdx * 0.4) % 1
          const r = 10 + pulse * 13
          ctx.strokeStyle = `rgba(255, 134, 66, ${(1 - pulse) * 0.55})`
          ctx.lineWidth = 1.3
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.stroke()

          const core = ctx.createRadialGradient(px, py, 0, px, py, 12)
          core.addColorStop(0, 'rgba(255, 232, 182, 0.6)')
          core.addColorStop(0.45, 'rgba(255, 108, 46, 0.24)')
          core.addColorStop(1, 'rgba(0, 0, 0, 0)')
          ctx.fillStyle = core
          ctx.fillRect(px - 14, py - 14, 28, 28)
        }
      }

      // 3. Carbon baffle thermal impact glow where stray beams get absorbed.
      for (const hit of s.trace.blockerHits) {
        const hx = cellX(hit.col)
        const hy = cellY(hit.row)
        const flicker = reducedMotion ? 0.85 : 0.78 + 0.22 * Math.sin(clock * 11 + hit.col * 2)
        const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, 15)
        grad.addColorStop(0, `rgba(255, 152, 74, ${0.52 * flicker})`)
        grad.addColorStop(0.5, `rgba(255, 77, 23, ${0.22 * flicker})`)
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(hx - 16, hy - 16, 32, 32)
      }

      // 4. Traveling photonic wave-packets along every active branch.
      if (!reducedMotion) {
        const speed = 260 // viewBox units per second
        const spacing = 165
        for (const metric of metrics) {
          if (metric.totalLen < 4) continue
          const count = Math.max(1, Math.ceil(metric.totalLen / spacing))
          const phaseOffset = (clock * speed - metric.depth * 36) % spacing
          for (let i = 0; i < count; i++) {
            const dist = (phaseOffset + i * spacing + spacing) % Math.max(spacing, metric.totalLen + 40)
            const sample = samplePolyline(metric, dist)
            if (!sample) continue

            const tailLen = 20
            const grad = ctx.createLinearGradient(
              sample.x - Math.cos(sample.angle) * tailLen,
              sample.y - Math.sin(sample.angle) * tailLen,
              sample.x + Math.cos(sample.angle) * 4,
              sample.y + Math.sin(sample.angle) * 4,
            )
            grad.addColorStop(0, 'rgba(255, 112, 47, 0)')
            grad.addColorStop(0.6, 'rgba(255, 198, 122, 0.55)')
            grad.addColorStop(1, 'rgba(255, 250, 224, 0.96)')

            ctx.strokeStyle = grad
            ctx.lineWidth = s.solved ? 2.6 : 2.0
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.moveTo(
              sample.x - Math.cos(sample.angle) * tailLen * 0.7,
              sample.y - Math.sin(sample.angle) * tailLen * 0.7,
            )
            ctx.lineTo(sample.x, sample.y)
            ctx.stroke()

            const head = ctx.createRadialGradient(sample.x, sample.y, 0, sample.x, sample.y, 6)
            head.addColorStop(0, 'rgba(255, 252, 232, 0.92)')
            head.addColorStop(0.45, 'rgba(255, 128, 58, 0.34)')
            head.addColorStop(1, 'rgba(0, 0, 0, 0)')
            ctx.fillStyle = head
            ctx.fillRect(sample.x - 7, sample.y - 7, 14, 14)
          }

          // Fresh rotation propagation wavefront (sweeps across the newly formed path).
          if (s.pulseAge < 0.45) {
            const waveDist = s.pulseAge * 920 - metric.depth * 40
            const sample = samplePolyline(metric, waveDist)
            if (sample) {
              const alpha = Math.max(0, 1 - s.pulseAge / 0.45)
              const flare = ctx.createRadialGradient(sample.x, sample.y, 0, sample.x, sample.y, 14)
              flare.addColorStop(0, `rgba(255, 250, 225, ${0.9 * alpha})`)
              flare.addColorStop(0.5, `rgba(255, 120, 48, ${0.42 * alpha})`)
              flare.addColorStop(1, 'rgba(0, 0, 0, 0)')
              ctx.fillStyle = flare
              ctx.fillRect(sample.x - 16, sample.y - 16, 32, 32)
            }
          }
        }
      }

      // 5. Locked receiver harmonic halos & solve diffraction burst.
      for (const target of s.trace.litTargets) {
        const tx = cellX(target.col)
        const ty = cellY(target.row)
        const calm = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(clock * 3.8)
        const halo = ctx.createRadialGradient(tx, ty, 0, tx, ty, (s.solved ? 26 : 19) * calm)
        halo.addColorStop(0, 'rgba(255, 244, 206, 0.72)')
        halo.addColorStop(0.35, 'rgba(255, 118, 48, 0.34)')
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = halo
        ctx.fillRect(tx - 30, ty - 30, 60, 60)

        if (!reducedMotion && s.solveAge < 0.85) {
          const p = s.solveAge / 0.85
          const ease = 1 - (1 - p) ** 3
          const ringR = 12 + ease * 42
          ctx.strokeStyle = `rgba(255, 214, 150, ${(1 - p) * 0.85})`
          ctx.lineWidth = 2.0 * (1 - p) + 0.4
          ctx.beginPath()
          ctx.arc(tx, ty, ringR, 0, Math.PI * 2)
          ctx.stroke()

          if (p > 0.14) {
            const p2 = (p - 0.14) / 0.86
            const ease2 = 1 - (1 - p2) ** 3
            ctx.strokeStyle = `rgba(255, 92, 34, ${(1 - p2) * 0.55})`
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.arc(tx, ty, 10 + ease2 * 56, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }

      // 6. Update & draw transient micro-sparks.
      if (!reducedMotion && s.sparks.length > 0) {
        for (let i = s.sparks.length - 1; i >= 0; i--) {
          const sp = s.sparks[i]
          sp.life += dt
          if (sp.life >= sp.maxLife) {
            s.sparks.splice(i, 1)
            continue
          }
          const drag = Math.exp(-3.8 * dt)
          sp.vx *= drag
          sp.vy *= drag
          sp.x += sp.vx * dt
          sp.y += sp.vy * dt
          const alpha = 1 - sp.life / sp.maxLife
          ctx.fillStyle =
            sp.hue === 'hot'
              ? `rgba(255, 246, 208, ${alpha})`
              : sp.hue === 'cyan'
                ? `rgba(176, 238, 246, ${alpha * 0.9})`
                : `rgba(255, 118, 48, ${alpha * 0.95})`
          ctx.beginPath()
          ctx.arc(sp.x, sp.y, sp.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.restore()
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      clock += dt
      stateRef.current.pulseAge += dt
      stateRef.current.solveAge += dt
      drawFrame(dt)
      if (!reducedMotion && inView && visible) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const start = () => {
      cancelAnimationFrame(rafId)
      lastTime = performance.now()
      if (reducedMotion) {
        drawFrame(0)
        return
      }
      if (inView && visible) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
        if (inView && visible) start()
        else cancelAnimationFrame(rafId)
      },
      { threshold: 0.05 },
    )
    observer.observe(canvas)

    const onVisibility = () => {
      visible = !document.hidden
      if (inView && visible) start()
      else cancelAnimationFrame(rafId)
    }
    document.addEventListener('visibilitychange', onVisibility)

    start()

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [level.cols, level.rows, trace, solved])

  return <canvas ref={canvasRef} className="bb-photonic" aria-hidden="true" />
}
