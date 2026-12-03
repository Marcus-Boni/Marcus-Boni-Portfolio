import gsap from 'gsap'
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { BodyContext } from '@/blog/lib/body-context'

import './motion-choreography.css'

type MotionMode = 'crafted' | 'slop' | 'reduced'
type FilterKey = 'all' | 'active' | 'done'

const MODES: readonly MotionMode[] = ['crafted', 'slop', 'reduced']
const FILTERS: readonly FilterKey[] = ['all', 'active', 'done']

interface TrackSpec {
  id: string
  start: number
  end: number
  msLabel: string
}

const MODE_SPECS: Record<
  MotionMode,
  {
    durationMs: number
    easeFormula: string
    compositorOk: boolean
    curvePath: string
    evalCurve: (t: number) => number
    tracks: readonly TrackSpec[]
  }
> = {
  crafted: {
    durationMs: 460,
    easeFormula: 'expo.out · (0.16, 1, 0.3, 1)',
    compositorOk: true,
    curvePath: 'M 8 92 C 26 20, 44 10, 192 8',
    evalCurve: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    tracks: [
      { id: 'tabs', start: 0.0, end: 0.44, msLabel: '0–200ms' },
      { id: 'item1', start: 0.08, end: 0.66, msLabel: '35–305ms' },
      { id: 'item2', start: 0.17, end: 0.78, msLabel: '80–360ms' },
      { id: 'item3', start: 0.26, end: 0.90, msLabel: '120–415ms' },
      { id: 'settle', start: 0.35, end: 1.0, msLabel: '160–460ms' },
    ],
  },
  slop: {
    durationMs: 1450,
    easeFormula: 'elastic / bounce · lento demais',
    compositorOk: false,
    curvePath: 'M 8 92 L 106 36 C 128 2, 146 28, 162 12 C 174 4, 184 14, 192 8',
    evalCurve: (t) => {
      if (t < 0.55) return (t / 0.55) * 0.72
      const u = (t - 0.55) / 0.45
      return Math.min(1.06, 0.72 + u * 0.28 + Math.sin(u * Math.PI * 2.5) * 0.08 * (1 - u))
    },
    tracks: [
      { id: 'tabs', start: 0.0, end: 0.45, msLabel: '0–650ms' },
      { id: 'item1', start: 0.14, end: 0.62, msLabel: '200–900ms' },
      { id: 'item2', start: 0.28, end: 0.76, msLabel: '405–1100ms' },
      { id: 'item3', start: 0.42, end: 0.90, msLabel: '610–1305ms' },
      { id: 'settle', start: 0.55, end: 1.0, msLabel: '795–1450ms' },
    ],
  },
  reduced: {
    durationMs: 140,
    easeFormula: 'opacity fade · zero deslocamento',
    compositorOk: true,
    curvePath: 'M 8 92 L 32 8 L 192 8',
    evalCurve: (t) => Math.min(1, t * 5),
    tracks: [
      { id: 'tabs', start: 0.0, end: 1.0, msLabel: '0–140ms' },
      { id: 'item1', start: 0.0, end: 1.0, msLabel: '0–140ms' },
      { id: 'item2', start: 0.0, end: 1.0, msLabel: '0–140ms' },
      { id: 'item3', start: 0.0, end: 1.0, msLabel: '0–140ms' },
      { id: 'settle', start: 0.0, end: 1.0, msLabel: '0–140ms' },
    ],
  },
}

const MOTION_PROMPT = {
  pt: `Implemente a camada de movimento desta interface com rigor de produção:
- Use GSAP (dentro de gsap.context() com ctx.revert() na desmontagem) ou Motion apenas onde o movimento explica entrada, estado ou posição.
- Defina a curva padrão como expo.out (cubic-bezier(0.16, 1, 0.3, 1)), duração de 180–320 ms para interações e stagger curto de 35–50 ms.
- Anime apenas propriedades de compositor (transform, opacity, clip-path). Nunca anime height, top ou margin.
- Respeite prefers-reduced-motion com cross-fade curto (≤ 150 ms) e zero deslocamento espacial.
- Pause qualquer loop fora da viewport (IntersectionObserver) e em abas ocultas.`,
  en: `Implement this interface's motion layer to production standards:
- Use GSAP (scoped in gsap.context() with ctx.revert() on unmount) or Motion only where animation explains entrance, state or spatial origin.
- Default to expo.out (cubic-bezier(0.16, 1, 0.3, 1)), 180–320 ms for UI transitions and tight 35–50 ms staggers.
- Animate compositor-only properties (transform, opacity, clip-path). Never animate height, top or margin.
- Honor prefers-reduced-motion with a calm short opacity fade (≤ 150 ms) and zero spatial travel.
- Pause any loop off-screen (IntersectionObserver) and when the tab is hidden.`,
} as const

const COPY = {
  pt: {
    title: 'Laboratório de movimento: curva, ritmo e resposta',
    modes: {
      crafted: 'Produção (expo.out)',
      slop: 'Genérico (lento + bounce)',
      reduced: 'Movimento reduzido',
    },
    replay: 'Repetir',
    slowMo: '0.25× lento',
    copyPrompt: 'Copiar prompt',
    copied: 'Copiado',
    raceTitle: 'Deslocamento no tempo — compare a chegada do elemento',
    filters: {
      all: 'Todos',
      active: 'Em foco',
      done: 'Prontos',
    },
    curveTitle: 'Curva de aceleração',
    tracksTitle: 'Escalonamento (stagger)',
    trackNames: {
      tabs: 'Indicador',
      item1: 'Cartão 01',
      item2: 'Cartão 02',
      item3: 'Cartão 03',
      settle: 'Assentamento',
    },
    audit: {
      pipeline: 'Propriedades animadas',
      pipelineOk: 'Somente compositor (transform, opacity)',
      pipelineWarn: 'Deslocamento exagerado + overshoot elástico',
      curve: 'Curva e tempo',
      verdict: 'Sensação no uso diário',
      verdicts: {
        crafted: 'Rápida, firme e confortável mesmo no 20º clique.',
        slop: 'Arrastada e elástica — parece bonita 1 vez e cansa na 3ª.',
        reduced: 'Instantânea, sem viagem na tela e 100% legível.',
      },
    },
    items: [
      {
        id: 'entrance',
        filter: 'active' as FilterKey,
        title: '1. Entrada de lista (stagger)',
        sub: 'Deslocamento curto de 14 px · escalonamento de 45 ms',
        tag: 'transform + opacity',
        detail:
          'No modo Produção, os itens chegam quase juntos e assentam sem quicar. No modo Genérico, o atraso longo segura a leitura e o bounce faz a lista parecer instável.',
      },
      {
        id: 'indicator',
        filter: 'all' as FilterKey,
        title: '2. Troca de filtro acima (indicador deslizante)',
        sub: 'Clique em "Todos", "Em foco" ou "Prontos" para testar ao vivo',
        tag: 'translateX',
        detail:
          'O indicador acompanha a mesma curva do modo selecionado: seco e preciso no perfil de produção, elástico no genérico e instantâneo em movimento reduzido.',
      },
      {
        id: 'state',
        filter: 'done' as FilterKey,
        title: '3. Resposta de estado ao clicar',
        sub: 'Feedback imediato sem bloquear o próximo clique',
        tag: '≤ 240 ms',
        detail:
          'Transições de UI precisam ser interrupíveis. Se a pessoa clica em outro item antes do anterior terminar, a animação responde na hora sem fila acumulada.',
      },
    ],
    hint: 'Troque entre Produção, Genérico e Movimento reduzido, clique nos filtros do painel e ative 0.25× para enxergar exatamente por que uma UI parece profissional e outra parece genérica.',
  },
  en: {
    title: 'Motion lab: easing, pacing and response',
    modes: {
      crafted: 'Production (expo.out)',
      slop: 'Generic (slow + bounce)',
      reduced: 'Reduced motion',
    },
    replay: 'Replay',
    slowMo: '0.25× slow',
    copyPrompt: 'Copy prompt',
    copied: 'Copied',
    raceTitle: 'Motion travel over time — compare how the element settles',
    filters: {
      all: 'All',
      active: 'Active',
      done: 'Ready',
    },
    curveTitle: 'Easing curve',
    tracksTitle: 'Stagger timeline',
    trackNames: {
      tabs: 'Indicator',
      item1: 'Card 01',
      item2: 'Card 02',
      item3: 'Card 03',
      settle: 'Settle',
    },
    audit: {
      pipeline: 'Animated properties',
      pipelineOk: 'Compositor only (transform, opacity)',
      pipelineWarn: 'Oversized travel + elastic overshoot',
      curve: 'Curve & timing',
      verdict: 'Daily-use feel',
      verdicts: {
        crafted: 'Decisive, crisp and comfortable even on the 20th click.',
        slop: 'Sluggish and bouncy — amusing once, tiring by the third open.',
        reduced: 'Immediate, zero spatial travel and fully legible.',
      },
    },
    items: [
      {
        id: 'entrance',
        filter: 'active' as FilterKey,
        title: '1. List entrance (stagger)',
        sub: 'Short 14 px travel · tight 45 ms stagger',
        tag: 'transform + opacity',
        detail:
          'In Production mode, rows arrive together and settle firmly. In Generic mode, long delays hold up reading while overshoot makes the layout feel loose.',
      },
      {
        id: 'indicator',
        filter: 'all' as FilterKey,
        title: '2. Filter switch above (sliding indicator)',
        sub: 'Click "All", "Active" or "Ready" to feel the difference live',
        tag: 'translateX',
        detail:
          'The sliding pill obeys the active mode: crisp expo.out in Production, bouncy overshoot in Generic, and instant snap under Reduced motion.',
      },
      {
        id: 'state',
        filter: 'done' as FilterKey,
        title: '3. State response on click',
        sub: 'Immediate feedback without blocking the next click',
        tag: '≤ 240 ms',
        detail:
          'Interactive UI motion must stay interruptible. Clicking another row mid-transition redirects cleanly instead of queuing animations.',
      },
    ],
    hint: 'Switch between Production, Generic and Reduced motion, click the panel filter tabs and toggle 0.25× slow motion to see why one UI feels engineered and the other feels generic.',
  },
} as const

export function MotionChoreography({ children }: { children?: ReactNode }) {
  const { lang, margin } = useContext(BodyContext)
  const t = COPY[lang]
  const titleId = useId()
  const captionId = useId()

  const [mode, setMode] = useState<MotionMode>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'reduced'
      : 'crafted',
  )
  const [slowMo, setSlowMo] = useState(false)
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [openRow, setOpenRow] = useState<string>('entrance')
  const [progress, setProgress] = useState(1)
  const [runCount, setRunCount] = useState(0)
  const [copied, setCopied] = useState(false)

  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const racePuckRef = useRef<HTMLDivElement>(null)
  const raceTrailRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const playedOnRevealRef = useRef(false)

  const playSequence = useCallback(
    (activeMode: MotionMode, isSlow: boolean) => {
      const stage = stageRef.current
      const root = rootRef.current
      if (!stage || !root) return
      tlRef.current?.kill()

      const ctx = gsap.context(() => {
        const rows = stage.querySelectorAll<HTMLElement>('[data-m-item]')
        const puck = racePuckRef.current
        const trail = raceTrailRef.current
        const laneWidth = puck?.parentElement
          ? Math.max(0, puck.parentElement.clientWidth - 36)
          : 220

        const tl = gsap.timeline({
          onUpdate: () => setProgress(tl.progress()),
          onComplete: () => setProgress(1),
        })

        if (activeMode === 'crafted') {
          tl.fromTo(
            puck,
            { x: 0 },
            { x: laneWidth, duration: 0.44, ease: 'expo.out' },
            0,
          )
            .fromTo(
              trail,
              { scaleX: 0 },
              { scaleX: 1, duration: 0.44, ease: 'expo.out' },
              0,
            )
            .fromTo(
              rows,
              { opacity: 0, y: 14, scale: 0.988 },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.28,
                stagger: 0.045,
                ease: 'expo.out',
                clearProps: 'transform',
              },
              0.03,
            )
        } else if (activeMode === 'slop') {
          tl.fromTo(
            puck,
            { x: 0 },
            { x: laneWidth, duration: 1.38, ease: 'elastic.out(1, 0.35)' },
            0,
          )
            .fromTo(
              trail,
              { scaleX: 0 },
              { scaleX: 1, duration: 1.38, ease: 'none' },
              0,
            )
            .fromTo(
              rows,
              { opacity: 0, y: 38, scale: 0.88 },
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.72,
                stagger: 0.21,
                ease: 'elastic.out(1, 0.42)',
                clearProps: 'transform',
              },
              0.15,
            )
        } else {
          tl.set(puck, { x: laneWidth })
            .set(trail, { scaleX: 1 })
            .fromTo(
              rows,
              { opacity: 0, y: 0, scale: 1 },
              { opacity: 1, duration: 0.14, ease: 'power1.out' },
              0,
            )
        }

        tl.timeScale(isSlow ? 0.25 : 1)
        tlRef.current = tl
      }, root)

      return () => ctx.revert()
    },
    [],
  )

  // Replay once automatically when the bench first scrolls into view
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !playedOnRevealRef.current) {
          playedOnRevealRef.current = true
          setRunCount((c) => c + 1)
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const cleanup = playSequence(mode, slowMo)
    return () => {
      cleanup?.()
      tlRef.current?.kill()
      tlRef.current = null
    }
  }, [mode, slowMo, runCount, playSequence])

  // Animate the sliding filter indicator with the active mode's easing contract
  useEffect(() => {
    const pill = pillRef.current
    if (!pill) return
    const idx = FILTERS.indexOf(activeFilter)
    const pct = idx * 100
    if (mode === 'reduced') {
      gsap.set(pill, { xPercent: pct })
    } else if (mode === 'crafted') {
      gsap.to(pill, {
        xPercent: pct,
        duration: slowMo ? 0.9 : 0.26,
        ease: 'expo.out',
        overwrite: true,
      })
    } else {
      gsap.to(pill, {
        xPercent: pct,
        duration: slowMo ? 2.6 : 0.85,
        ease: 'elastic.out(1, 0.38)',
        overwrite: true,
      })
    }
  }, [activeFilter, mode, slowMo])

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(MOTION_PROMPT[lang])
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const spec = MODE_SPECS[mode]
  const dotX = 8 + progress * 184
  const dotY = Math.max(4, Math.min(96, 92 - spec.evalCurve(progress) * 84))
  const elapsedMs = Math.round(progress * spec.durationMs)

  return (
    <figure
      ref={rootRef}
      className="motion-bench"
      data-wide={margin ? 'true' : 'false'}
      aria-labelledby={titleId}
      aria-describedby={children ? captionId : undefined}
    >
      <div className="motion-bench__frame">
        <div className="motion-bench__header">
          <span id={titleId} className="motion-bench__title">
            {t.title}
          </span>
          <div className="motion-bench__toolbar">
            <div role="tablist" aria-label={t.title} className="motion-bench__toolbar">
              {MODES.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mode === id}
                  className="motion-bench__tab"
                  onClick={() => setMode(id)}
                >
                  {t.modes[id]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="motion-bench__btn"
              aria-pressed={slowMo}
              onClick={() => setSlowMo((s) => !s)}
            >
              {t.slowMo}
            </button>
            <button
              type="button"
              className="motion-bench__btn"
              data-primary="true"
              onClick={() => setRunCount((c) => c + 1)}
            >
              ↻ {t.replay}
            </button>
            <button type="button" className="motion-bench__btn" onClick={copyPrompt}>
              {copied ? t.copied : t.copyPrompt}
            </button>
          </div>
        </div>

        <div className="motion-bench__race">
          <div className="motion-bench__race-head">
            <span>{t.raceTitle}</span>
            <span>
              {elapsedMs} / {spec.durationMs} ms
            </span>
          </div>
          <div className="motion-bench__race-lane" aria-hidden="true">
            <div className="motion-bench__race-grid">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div ref={raceTrailRef} className="motion-bench__race-trail" />
            <div ref={racePuckRef} className="motion-bench__race-puck" />
          </div>
        </div>

        <div className="motion-bench__body">
          <div ref={stageRef} className="motion-bench__stage">
            <div className="motion-bench__stage-bar">
              <div className="motion-bench__filters" role="group" aria-label="Filter">
                <span ref={pillRef} className="motion-bench__filter-pill" aria-hidden="true" />
                {FILTERS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={activeFilter === key}
                    className="motion-bench__filter-btn"
                    onClick={() => setActiveFilter(key)}
                  >
                    {t.filters[key]}
                  </button>
                ))}
              </div>
              <span className="motion-bench__stage-badge">{spec.durationMs} ms</span>
            </div>

            <div className="motion-bench__items">
              {t.items.map((item) => {
                const isOpen = openRow === item.id
                const highlighted = activeFilter === 'all' || activeFilter === item.filter
                return (
                  <div
                    key={item.id}
                    data-m-item
                    data-active={isOpen}
                    style={{ opacity: highlighted ? 1 : 0.48 }}
                    className="motion-bench__item"
                  >
                    <button
                      type="button"
                      className="motion-bench__item-btn"
                      aria-expanded={isOpen}
                      onClick={() => setOpenRow(isOpen ? '' : item.id)}
                    >
                      <span className="motion-bench__item-main">
                        <span className="motion-bench__item-title">{item.title}</span>
                        <span className="motion-bench__item-sub">{item.sub}</span>
                      </span>
                      <span className="motion-bench__item-tag">{item.tag}</span>
                    </button>
                    {isOpen && <div className="motion-bench__item-detail">{item.detail}</div>}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="motion-bench__inspector">
            <div className="motion-bench__curve-box">
              <div className="motion-bench__curve-head">
                <span>{t.curveTitle}</span>
                <span>{spec.durationMs} ms</span>
              </div>
              <svg
                viewBox="0 0 200 100"
                className="motion-bench__curve-svg"
                aria-hidden="true"
              >
                <line
                  x1="8"
                  y1="92"
                  x2="192"
                  y2="92"
                  stroke="var(--color-line)"
                  strokeWidth="1"
                />
                <line
                  x1="8"
                  y1="8"
                  x2="8"
                  y2="92"
                  stroke="var(--color-line)"
                  strokeWidth="1"
                />
                <line
                  x1="8"
                  y1="92"
                  x2="192"
                  y2="8"
                  stroke="var(--color-line)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <path
                  d={spec.curvePath}
                  fill="none"
                  stroke="var(--color-ember)"
                  strokeWidth="2"
                />
                <circle
                  cx={dotX}
                  cy={dotY}
                  r="4"
                  fill="var(--color-bone)"
                  stroke="var(--color-ember)"
                  strokeWidth="2"
                />
              </svg>
            </div>

            <div className="motion-bench__tracks">
              <span className="motion-bench__audit-label">{t.tracksTitle}</span>
              {spec.tracks.map((track) => {
                const name = t.trackNames[track.id as keyof typeof t.trackNames]
                return (
                  <div key={track.id} className="motion-bench__track-row">
                    <span>{name}</span>
                    <span className="motion-bench__track-lane">
                      <span
                        className="motion-bench__track-bar"
                        style={{
                          left: `${track.start * 100}%`,
                          width: `${(track.end - track.start) * 100}%`,
                        }}
                      />
                      <span
                        className="motion-bench__track-playhead"
                        style={{ left: `${progress * 100}%` }}
                      />
                    </span>
                    <span>{track.msLabel}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="motion-bench__audit">
          <div className="motion-bench__audit-cell">
            <span className="motion-bench__audit-label">{t.audit.pipeline}</span>
            <span
              className="motion-bench__audit-value"
              data-status={spec.compositorOk ? 'ok' : 'warn'}
            >
              {spec.compositorOk ? t.audit.pipelineOk : t.audit.pipelineWarn}
            </span>
          </div>
          <div className="motion-bench__audit-cell">
            <span className="motion-bench__audit-label">{t.audit.curve}</span>
            <span className="motion-bench__audit-value">{spec.easeFormula}</span>
          </div>
          <div className="motion-bench__audit-cell">
            <span className="motion-bench__audit-label">{t.audit.verdict}</span>
            <span className="motion-bench__audit-value">{t.audit.verdicts[mode]}</span>
          </div>
        </div>
      </div>

      <figcaption id={captionId} className="motion-bench__caption">
        {children}
        <span className="motion-bench__caption-hint">{t.hint}</span>
      </figcaption>
    </figure>
  )
}
