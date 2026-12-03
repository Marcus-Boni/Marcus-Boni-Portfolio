import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'

import { BodyContext } from '@/blog/lib/body-context'
import type {
  GpuEngineHandle,
  RenderBackend,
  RgbTuple,
  ShaderPalette,
  ShaderPreset,
} from '@/blog/lib/gpu-shader-engine'
import { paintColor, useTheme } from '@/lib/theme'

import './gpu-shader-lab.css'

const PRESETS: readonly ShaderPreset[] = ['fluid', 'lens', 'relief']
const DPR_CAPS = [1, 1.5, 2] as const

const GPU_PROMPT = {
  pt: `Construa uma superfície interativa de GPU/3D neste projeto seguindo práticas de produção:
- Use WebGPU com @vgpu/core (WGSL) ou Three.js / React Three Fiber carregado sob demanda via import() apenas quando o bloco entrar próximo da viewport (IntersectionObserver).
- Nunca trave o bundle inicial nem quebre navegadores sem WebGPU: valide o pipeline antes de pegar o contexto do canvas e entregue fallback automático para WebGL2 (GLSL) ou Canvas 2D.
- Leia cores direto dos tokens CSS do tema (sem hex fixo no shader) e atualize os uniforms ao alternar claro/escuro.
- Aplique teto de DPR (1× mobile, até 1.5× desktop), pause requestAnimationFrame fora da tela e em abas ocultas, e renderize um quadro estático limpo em prefers-reduced-motion.
- Exponha controle por teclado e faça dispose() completo de buffers, shaders e contextos ao desmontar.`,
  en: `Build an interactive GPU/3D surface in this project to production standards:
- Use WebGPU with @vgpu/core (WGSL) or Three.js / React Three Fiber loaded on demand via import() only as the section nears the viewport (IntersectionObserver).
- Never bloat the initial bundle or break browsers without WebGPU: validate the pipeline before acquiring the canvas context and fall back automatically to WebGL2 (GLSL) or Canvas 2D.
- Sample colors from live CSS theme tokens (no hardcoded hexes in shaders) and update uniforms on dark/light switches.
- Cap DPR (1× mobile, up to 1.5× desktop), pause requestAnimationFrame off-screen and in background tabs, and render one crisp static frame under prefers-reduced-motion.
- Support keyboard interaction and dispose() all buffers, shaders and contexts cleanly on unmount.`,
} as const

const COPY = {
  pt: {
    title: 'Laboratório GPU em tempo real',
    presets: {
      fluid: 'Campo de fluxo',
      lens: 'Lente gravitacional',
      relief: 'Topografia 3D',
    },
    presetNotes: {
      fluid: 'FBM com distorção de domínio e esteira de velocidade ao arrastar.',
      lens: 'Refração de malha, anel de Einstein e halo Doppler centrados no ponteiro.',
      relief: 'Relevo normal-mapped com iso-contornos e luz 3D seguindo o ponteiro.',
    },
    speed: 'Velocidade',
    intensity: 'Energia',
    density: 'Escala',
    dpr: 'Teto de DPR',
    pause: 'Pausar',
    play: 'Retomar',
    inspect: 'Ver WGSL',
    hideWgsl: 'Ocultar WGSL',
    copyPrompt: 'Copiar prompt GPU',
    copiedPrompt: 'Prompt copiado',
    copy: 'Copiar WGSL',
    copied: 'Copiado',
    metrics: {
      engine: 'Motor ativo',
      fps: 'Taxa de quadros',
      frameMs: 'Frame p95 (meta ≤ 16,7 ms)',
      buffer: 'Framebuffer real',
    },
    engines: {
      loading: 'Inicializando GPU…',
      'webgpu-vgpu': 'WebGPU · @vgpu/core',
      webgl2: 'WebGL2 · fallback GLSL',
      canvas2d: 'Canvas 2D · fallback',
    },
    states: {
      live: 'Em vista',
      paused: 'Pausado',
      reduced: 'Movimento reduzido (quadro estático)',
    },
    canvasLabel:
      'Cena interativa de shader GPU. Mova ou arraste para deformar o campo; use as setas do teclado para mover o ponto focal e Espaço para pausar.',
    hint: 'Mova ou arraste na cena, use as setas no teclado (Espaço pausa) e teste o teto de DPR. O laço para automaticamente fora da tela e ao trocar de aba.',
  },
  en: {
    title: 'Real-time GPU shader lab',
    presets: {
      fluid: 'Flow field',
      lens: 'Gravitational lens',
      relief: '3D topography',
    },
    presetNotes: {
      fluid: 'Domain-warped FBM with velocity-reactive pointer wake.',
      lens: 'Deflected lattice, Einstein ring and Doppler halo anchored to the pointer.',
      relief: 'Normal-mapped relief with iso-contours and a 3D light tracking the pointer.',
    },
    speed: 'Speed',
    intensity: 'Energy',
    density: 'Scale',
    dpr: 'DPR cap',
    pause: 'Pause',
    play: 'Resume',
    inspect: 'Inspect WGSL',
    hideWgsl: 'Hide WGSL',
    copyPrompt: 'Copy GPU prompt',
    copiedPrompt: 'Prompt copied',
    copy: 'Copy WGSL',
    copied: 'Copied',
    metrics: {
      engine: 'Active engine',
      fps: 'Frame rate',
      frameMs: 'Frame p95 (budget ≤ 16.7 ms)',
      buffer: 'Actual framebuffer',
    },
    engines: {
      loading: 'Initializing GPU…',
      'webgpu-vgpu': 'WebGPU · @vgpu/core',
      webgl2: 'WebGL2 · GLSL fallback',
      canvas2d: 'Canvas 2D · fallback',
    },
    states: {
      live: 'On screen',
      paused: 'Paused',
      reduced: 'Reduced motion (static frame)',
    },
    canvasLabel:
      'Interactive GPU shader stage. Move or drag to warp the field; use keyboard arrows to steer the focal point and Space to pause.',
    hint: 'Move or drag across the canvas, steer with arrow keys (Space pauses), and toggle the DPR cap. The loop pauses automatically off-screen and in background tabs.',
  },
} as const

function parseRgb(raw: string, fallback: RgbTuple): RgbTuple {
  const m = raw.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
  if (m) {
    return {
      r: Number(m[1]) / 255,
      g: Number(m[2]) / 255,
      b: Number(m[3]) / 255,
    }
  }
  const srgb = raw.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i)
  if (srgb) {
    return {
      r: Number(srgb[1]),
      g: Number(srgb[2]),
      b: Number(srgb[3]),
    }
  }
  return fallback
}

function readPalette(host: HTMLElement, isLight: boolean): ShaderPalette {
  return {
    ink: parseRgb(paintColor(host, '--color-ink'), { r: 0.05, g: 0.05, b: 0.04 }),
    inkSoft: parseRgb(paintColor(host, '--color-ink-soft'), { r: 0.09, g: 0.08, b: 0.07 }),
    bone: parseRgb(paintColor(host, '--color-bone'), { r: 0.93, g: 0.91, b: 0.87 }),
    ember: parseRgb(paintColor(host, '--color-ember'), { r: 1, g: 0.3, b: 0.09 }),
    isLight,
  }
}

function computeP95(samples: readonly number[]): number {
  if (samples.length === 0) return 0
  const sorted = [...samples].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
  return sorted[idx]
}

export function GpuShaderLab({
  preset: initialPreset,
  children,
}: {
  preset?: string
  children?: ReactNode
}) {
  const { lang, margin } = useContext(BodyContext)
  const theme = useTheme()
  const t = COPY[lang]
  const titleId = useId()
  const captionId = useId()
  const defaultPreset: ShaderPreset =
    initialPreset === 'lens' || initialPreset === 'relief' ? initialPreset : 'fluid'

  const [preset, setPreset] = useState<ShaderPreset>(defaultPreset)
  const [speed, setSpeed] = useState(0.85)
  const [intensity, setIntensity] = useState(1.0)
  const [density, setDensity] = useState(1.0)
  const [dprCap, setDprCap] = useState<(typeof DPR_CAPS)[number]>(1.5)
  const [paused, setPaused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showWgsl, setShowWgsl] = useState(false)
  const [wgslSource, setWgslSource] = useState('')
  const [copied, setCopied] = useState(false)
  const [copiedPrompt, setCopiedPrompt] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [backend, setBackend] = useState<RenderBackend | 'loading'>('loading')
  const [telemetry, setTelemetry] = useState({
    fps: 0,
    p95: 0,
    width: 0,
    height: 0,
    effectiveDpr: 1,
  })

  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GpuEngineHandle | null>(null)
  const paletteRef = useRef<ShaderPalette | null>(null)
  const themeRef = useRef(theme)
  const syncLoopRef = useRef<(() => void) | null>(null)

  const stateRef = useRef({
    preset: defaultPreset,
    speed: 0.85,
    intensity: 1.0,
    density: 1.0,
    dprCap: 1.5,
    paused: false,
    reducedMotion: false,
    visible: false,
    time: 4.2,
    pointerX: 0.56,
    pointerY: 0.44,
    targetX: 0.56,
    targetY: 0.44,
    velocityX: 0,
    velocityY: 0,
    cssWidth: 640,
    cssHeight: 360,
    raf: 0,
    lastTs: 0,
    frameSamples: [] as number[],
    lastTelemetryUpdate: 0,
  })

  const renderSingleFrame = useCallback(() => {
    const engine = engineRef.current
    const host = rootRef.current
    if (!engine || !host) return
    paletteRef.current ??= readPalette(host, themeRef.current === 'light')
    const s = stateRef.current
    engine.render({
      preset: s.preset,
      time: s.time,
      pointerX: s.pointerX,
      pointerY: s.pointerY,
      velocityX: s.velocityX,
      velocityY: s.velocityY,
      speed: s.speed,
      intensity: s.intensity,
      density: s.density,
      palette: paletteRef.current,
    })
  }, [])

  useEffect(() => {
    stateRef.current.preset = preset
    stateRef.current.speed = speed
    stateRef.current.intensity = intensity
    stateRef.current.density = density
    stateRef.current.paused = paused
    if (stateRef.current.paused || stateRef.current.reducedMotion) {
      renderSingleFrame()
    }
  }, [preset, speed, intensity, density, paused, renderSingleFrame])

  useEffect(() => {
    stateRef.current.dprCap = dprCap
    const engine = engineRef.current
    const s = stateRef.current
    if (!engine) return
    const effective = Math.min(window.devicePixelRatio || 1, dprCap)
    const pw = Math.max(1, Math.round(s.cssWidth * effective))
    const ph = Math.max(1, Math.round(s.cssHeight * effective))
    engine.resize(pw, ph)
    setTelemetry((prev) => ({ ...prev, width: pw, height: ph, effectiveDpr: effective }))
    renderSingleFrame()
  }, [dprCap, renderSingleFrame])

  useEffect(() => {
    themeRef.current = theme
    if (!rootRef.current) return
    paletteRef.current = readPalette(rootRef.current, theme === 'light')
    renderSingleFrame()
  }, [theme, renderSingleFrame])

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const sim = stateRef.current
    if (!root || !canvas) return

    const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncReduced = () => {
      stateRef.current.reducedMotion = rmQuery.matches
      setReducedMotion(rmQuery.matches)
    }
    syncReduced()
    rmQuery.addEventListener('change', syncReduced)

    let cancelled = false
    let initialized = false
    let onScreen = false

    const applySize = () => {
      const s = stateRef.current
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      s.cssWidth = rect.width
      s.cssHeight = rect.height
      const effective = Math.min(window.devicePixelRatio || 1, s.dprCap)
      const pw = Math.max(1, Math.round(rect.width * effective))
      const ph = Math.max(1, Math.round(rect.height * effective))
      engineRef.current?.resize(pw, ph)
      setTelemetry((prev) => ({
        ...prev,
        width: pw,
        height: ph,
        effectiveDpr: effective,
      }))
    }

    const tick = (now: number) => {
      const s = stateRef.current
      s.raf = 0
      const engine = engineRef.current
      if (!engine || !s.visible || s.paused || s.reducedMotion) {
        s.lastTs = 0
        return
      }

      const rawDtMs = s.lastTs ? now - s.lastTs : 16.67
      const dt = Math.min(rawDtMs / 1000, 0.05)
      s.lastTs = now
      s.time += dt * s.speed

      // Smooth critically-damped pointer easing + velocity decay
      const ease = 1 - Math.exp(-dt * 12)
      const prevX = s.pointerX
      const prevY = s.pointerY
      s.pointerX += (s.targetX - s.pointerX) * ease
      s.pointerY += (s.targetY - s.pointerY) * ease
      const vx = (s.pointerX - prevX) / Math.max(dt, 0.008)
      const vy = (s.pointerY - prevY) / Math.max(dt, 0.008)
      s.velocityX = s.velocityX * 0.85 + vx * 0.15
      s.velocityY = s.velocityY * 0.85 + vy * 0.15

      paletteRef.current ??= readPalette(root, themeRef.current === 'light')
      engine.render({
        preset: s.preset,
        time: s.time,
        pointerX: s.pointerX,
        pointerY: s.pointerY,
        velocityX: s.velocityX,
        velocityY: s.velocityY,
        speed: s.speed,
        intensity: s.intensity,
        density: s.density,
        palette: paletteRef.current,
      })

      if (rawDtMs > 0 && rawDtMs < 250) {
        s.frameSamples.push(rawDtMs)
        if (s.frameSamples.length > 48) s.frameSamples.shift()
      }
      if (now - s.lastTelemetryUpdate > 320 && s.frameSamples.length >= 4) {
        s.lastTelemetryUpdate = now
        const avg =
          s.frameSamples.reduce((acc, v) => acc + v, 0) / s.frameSamples.length
        const p95 = computeP95(s.frameSamples)
        setTelemetry((prev) => ({
          ...prev,
          fps: Math.min(240, Math.round(1000 / Math.max(avg, 1))),
          p95: Math.round(p95 * 10) / 10,
        }))
      }

      s.raf = window.requestAnimationFrame(tick)
    }

    const syncLoop = () => {
      const s = stateRef.current
      s.visible = onScreen && !document.hidden
      if (s.visible && engineRef.current) {
        if (s.reducedMotion || s.paused) {
          renderSingleFrame()
        } else if (!s.raf) {
          s.lastTs = 0
          s.raf = window.requestAnimationFrame(tick)
        }
      } else if (s.raf) {
        window.cancelAnimationFrame(s.raf)
        s.raf = 0
        s.lastTs = 0
      }
    }

    const ensureEngine = async () => {
      if (initialized || cancelled) return
      initialized = true
      const { createGpuShaderEngine, SIGNAL_INK_WGSL } = await import(
        '@/blog/lib/gpu-shader-engine'
      )
      if (cancelled) return
      setWgslSource(SIGNAL_INK_WGSL)
      const engine = await createGpuShaderEngine(canvas)
      if (cancelled) {
        engine?.dispose()
        return
      }
      engineRef.current = engine
      setBackend(engine ? engine.backend : 'canvas2d')
      paletteRef.current = readPalette(root, themeRef.current === 'light')
      applySize()
      renderSingleFrame()
      syncLoop()
    }

    syncLoopRef.current = syncLoop

    const resizeObserver = new ResizeObserver(() => {
      applySize()
      if (stateRef.current.paused || stateRef.current.reducedMotion) {
        renderSingleFrame()
      }
    })
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        if (onScreen && !initialized) void ensureEngine()
        syncLoop()
      },
      { rootMargin: '220px 0px' },
    )
    intersection.observe(root)

    document.addEventListener('visibilitychange', syncLoop)

    return () => {
      cancelled = true
      rmQuery.removeEventListener('change', syncReduced)
      resizeObserver.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', syncLoop)
      if (sim.raf) {
        window.cancelAnimationFrame(sim.raf)
        sim.raf = 0
      }
      syncLoopRef.current = null
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [renderSingleFrame])

  useEffect(() => {
    syncLoopRef.current?.()
  }, [paused, reducedMotion])

  const updatePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    const s = stateRef.current
    s.targetX = nx
    s.targetY = ny
    if (s.reducedMotion || s.paused) {
      s.pointerX = nx
      s.pointerY = ny
      renderSingleFrame()
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    updatePointer(e.clientX, e.clientY)
  }

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    updatePointer(e.clientX, e.clientY)
  }

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    setDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const onCanvasKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const step = 0.05
    const s = stateRef.current
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      s.targetX = Math.min(0.95, s.targetX + step)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      s.targetX = Math.max(0.05, s.targetX - step)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      s.targetY = Math.max(0.05, s.targetY - step)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      s.targetY = Math.min(0.95, s.targetY + step)
    } else if (e.key === ' ') {
      e.preventDefault()
      setPaused((prev) => !prev)
      return
    } else if (e.key.toLowerCase() === 'r') {
      e.preventDefault()
      s.targetX = 0.56
      s.targetY = 0.44
    } else {
      return
    }
    if (s.reducedMotion || s.paused) {
      s.pointerX = s.targetX
      s.pointerY = s.targetY
      renderSingleFrame()
    }
  }

  const copyWgsl = async () => {
    if (!wgslSource) return
    try {
      await navigator.clipboard.writeText(wgslSource)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const copyGpuPrompt = async () => {
    try {
      await navigator.clipboard.writeText(GPU_PROMPT[lang])
      setCopiedPrompt(true)
      window.setTimeout(() => setCopiedPrompt(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const isLoopHalted = paused || reducedMotion
  const statusLabel = reducedMotion
    ? t.states.reduced
    : paused
      ? t.states.paused
      : t.states.live

  return (
    <figure
      ref={rootRef}
      className="gpu-lab"
      data-wide={margin ? 'true' : 'false'}
      aria-labelledby={titleId}
      aria-describedby={children ? captionId : undefined}
    >
      <div className="gpu-lab__frame">
        <div className="gpu-lab__header">
          <span id={titleId} className="gpu-lab__title">
            {t.title}
          </span>
          <div className="gpu-lab__presets" role="tablist" aria-label={t.title}>
            {PRESETS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={preset === id}
                className="gpu-lab__tab"
                onClick={() => setPreset(id)}
              >
                {t.presets[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="gpu-lab__stage">
          <canvas
            ref={canvasRef}
            className="gpu-lab__canvas"
            data-dragging={dragging}
            tabIndex={0}
            role="application"
            aria-label={t.canvasLabel}
            onPointerMove={onPointerMove}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onCanvasKeyDown}
          />

          <div className="gpu-lab__hud" aria-hidden="true">
            <span className="gpu-lab__pill">
              <span className="gpu-lab__dot" data-paused={isLoopHalted} />
              <span>{t.engines[backend]}</span>
            </span>
            <span className="gpu-lab__pill">{statusLabel}</span>
          </div>

          <div className="gpu-lab__coords" aria-hidden="true">
            <span className="gpu-lab__pill">{t.presetNotes[preset]}</span>
          </div>
        </div>

        <div className="gpu-lab__telemetry" aria-live="off">
          <div className="gpu-lab__metric">
            <span className="gpu-lab__metric-label">{t.metrics.engine}</span>
            <span className="gpu-lab__metric-value" data-accent={backend === 'webgpu-vgpu'}>
              {t.engines[backend]}
            </span>
          </div>
          <div className="gpu-lab__metric">
            <span className="gpu-lab__metric-label">{t.metrics.fps}</span>
            <span className="gpu-lab__metric-value">
              {isLoopHalted ? '—' : telemetry.fps > 0 ? `${telemetry.fps} FPS` : '…'}
            </span>
          </div>
          <div className="gpu-lab__metric">
            <span className="gpu-lab__metric-label">{t.metrics.frameMs}</span>
            <span className="gpu-lab__metric-value">
              {isLoopHalted ? '—' : telemetry.p95 > 0 ? `${telemetry.p95.toFixed(1)} ms` : '…'}
            </span>
          </div>
          <div className="gpu-lab__metric">
            <span className="gpu-lab__metric-label">{t.metrics.buffer}</span>
            <span className="gpu-lab__metric-value">
              {telemetry.width > 0
                ? `${telemetry.width}×${telemetry.height} @ ${telemetry.effectiveDpr.toFixed(1)}×`
                : '—'}
            </span>
          </div>
        </div>

        <div className="gpu-lab__controls">
          <div className="gpu-lab__sliders">
            <label className="gpu-lab__slider">
              <span className="gpu-lab__slider-head">
                <span>{t.speed}</span>
                <span>{speed.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0.15}
                max={2.0}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(e.currentTarget.valueAsNumber)}
              />
            </label>
            <label className="gpu-lab__slider">
              <span className="gpu-lab__slider-head">
                <span>{t.intensity}</span>
                <span>{Math.round(intensity * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.35}
                max={1.5}
                step={0.05}
                value={intensity}
                onChange={(e) => setIntensity(e.currentTarget.valueAsNumber)}
              />
            </label>
            <label className="gpu-lab__slider">
              <span className="gpu-lab__slider-head">
                <span>{t.density}</span>
                <span>{density.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.05}
                value={density}
                onChange={(e) => setDensity(e.currentTarget.valueAsNumber)}
              />
            </label>
          </div>

          <div className="gpu-lab__actions">
            <div className="gpu-lab__dpr-group" role="group" aria-label={t.dpr}>
              {DPR_CAPS.map((cap) => (
                <button
                  key={cap}
                  type="button"
                  aria-pressed={dprCap === cap}
                  className="gpu-lab__dpr-btn"
                  onClick={() => setDprCap(cap)}
                >
                  {cap}×
                </button>
              ))}
            </div>
            {!reducedMotion && (
              <button
                type="button"
                className="gpu-lab__btn"
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? t.play : t.pause}
              </button>
            )}
            <button
              type="button"
              className="gpu-lab__btn"
              aria-expanded={showWgsl}
              onClick={() => setShowWgsl((v) => !v)}
            >
              {showWgsl ? t.hideWgsl : t.inspect}
            </button>
            <button type="button" className="gpu-lab__btn" onClick={copyGpuPrompt}>
              {copiedPrompt ? t.copiedPrompt : t.copyPrompt}
            </button>
          </div>
        </div>

        {showWgsl && (
          <div className="gpu-lab__inspector">
            <div className="gpu-lab__inspector-bar">
              <span>signal-ink-field.wgsl · @vgpu/core</span>
              <button type="button" className="gpu-lab__btn" onClick={copyWgsl}>
                {copied ? t.copied : t.copy}
              </button>
            </div>
            <pre tabIndex={0}>
              <code>{wgslSource || '// Loading WGSL source…'}</code>
            </pre>
          </div>
        )}
      </div>

      <figcaption id={captionId} className="gpu-lab__caption">
        {children}
        <span className="gpu-lab__caption-hint">{t.hint}</span>
      </figcaption>
    </figure>
  )
}
