import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useLanguage } from '@/i18n/LanguageContext'
import { AtlasDialog } from './AtlasDialog'
import { BeamBoard } from './BeamBoard'
import { decodeCircuit, encodeCircuit } from './codec'
import { buildDailyShareCard, generateDailyLevel, todayDateKey } from './daily'
import { OpticalPlate } from './OpticalPlate'
import {
  levels,
  rotateMirror,
  sameCell,
  traceBeam,
  type Cell,
  type Direction,
  type Level,
  type Orientation,
} from './optics'
import {
  readDailyRecord,
  readRecords,
  saveDailyRecord,
  saveRecord,
  type DailyRecord,
} from './progress'
import { getOptimalHint, solveLevel } from './solver'
import { StageStudy } from './StageStudy'
import { useOpticalSound } from './useOpticalSound'
import './arcade.css'

type Mode = 'campaign' | 'daily' | 'lab'
type LabTool = 'mirror' | 'fixed' | 'splitter' | 'portal' | 'blocker' | 'target' | 'emitter' | 'erase'

const labels = {
  pt: {
    home: 'Portfólio',
    type: 'Bancada de óptica',
    modes: { campaign: 'Campanha', daily: 'Sinal do dia', lab: 'Bancada livre' },
    intros: {
      campaign: 'Alinhe espelhos, divisores e acopladores de fibra para conduzir a luz até todos os receptores.',
      daily: 'Um circuito único gerado por semente determinística para hoje — verificado por busca ótima.',
      lab: 'Monte seu próprio circuito óptico, confira a solubilidade em tempo real e compartilhe por link.',
    },
    chapters: { 1: 'I · Reflexão', 2: 'II · Bifurcação', 3: 'III · Ressonância' },
    levels: 'Circuitos',
    names: [
      'Primeiro desvio',
      'Dupla reflexão',
      'Ponto cego',
      'Bifurcação',
      'Luz cruzada',
      'Ponte óptica',
      'Câmara dupla',
      'Atlas final',
    ],
    moves: 'Giros',
    best: 'Recorde',
    par: 'Mínimo',
    bounces: 'Reflexões',
    reset: 'Reiniciar',
    undo: 'Desfazer',
    hint: 'Dica',
    next: 'Próximo circuito',
    openAtlas: 'Abrir Atlas',
    source: 'Emissor',
    mirror: 'Espelho',
    fixedMirror: 'Espelho fixo',
    splitter: 'Divisor 50/50',
    portal: 'Fibra α',
    target: 'Receptor',
    blocker: 'Bloqueio',
    live: 'Em ajuste',
    partial: 'Sinal parcial',
    loop: 'Ressonância em ciclo',
    success: 'Sinal recebido',
    done: 'Atlas completo',
    sound: 'Som',
    guide: 'Como jogar · Atalhos',
    help: 'Clique ou toque em espelhos e divisores para girar em 90°. Divisores dividem o feixe em dois; fibras α transportam a luz preservando a direção. Atalhos: Z desfazer, H dica ótima, R reiniciar, M som.',
    note: 'Seus melhores resultados e sequência diária ficam salvos neste navegador.',
    unlocked: 'disponível',
    locked: 'bloqueada',
    prize: 'Atlas de luz',
    reward: 'Todos os oito percursos de luz viraram uma gravura vetorial pronta para visualizar e baixar em SVG ou PNG.',
    atlasProgress: (done: number, total: number) =>
      `${done} de ${total} circuitos gravados. Complete todos para liberar o Atlas de luz.`,
    block: 'Feixe bloqueado',
    optimal: 'Trajeto ótimo',
    again: 'Rejogar campanha',
    phase: 'Circuito',
    dailyTitle: 'Sinal do dia',
    streak: 'Sequência',
    copyDaily: 'Copiar resultado',
    copied: 'Copiado ✓',
    labTitle: 'Bancada livre',
    labEdit: 'Editar',
    labPlay: 'Testar',
    labClear: 'Limpar',
    labShare: 'Copiar link',
    labShared: 'Link copiado ✓',
    labSolvable: (par: number) => `Solucionável · mínimo ${String(par).padStart(2, '0')}`,
    labAlreadySolved: 'Já resolvido — gire um espelho',
    labUnsolvable: 'Sem solução encontrada',
    tools: {
      mirror: 'Espelho',
      fixed: 'Fixo',
      splitter: 'Divisor',
      portal: 'Fibra',
      blocker: 'Bloqueio',
      target: 'Receptor',
      emitter: 'Emissor',
      erase: 'Apagar',
    },
    receivers: 'Receptores',
  },
  en: {
    home: 'Portfolio',
    type: 'Interactive optical bench',
    modes: { campaign: 'Campaign', daily: 'Daily signal', lab: 'Bench lab' },
    intros: {
      campaign: 'Align mirrors, beam splitters, and fiber couplers to guide coherent light into every receiver.',
      daily: 'A single deterministic puzzle seeded for today — verified by an exact shortest-path solver.',
      lab: 'Design your own optical circuit, check real-time solvability, and share a playable link.',
    },
    chapters: { 1: 'I · Reflection', 2: 'II · Bifurcation', 3: 'III · Resonance' },
    levels: 'Circuits',
    names: [
      'First deflection',
      'Double reflection',
      'Blind spot',
      'Beam split',
      'Crosslight',
      'Fiber bridge',
      'Twin cavity',
      'Final resonance',
    ],
    moves: 'Turns',
    best: 'Best',
    par: 'Minimum',
    bounces: 'Bounces',
    reset: 'Reset',
    undo: 'Undo',
    hint: 'Hint',
    next: 'Next circuit',
    openAtlas: 'Open Atlas',
    source: 'Emitter',
    mirror: 'Mirror',
    fixedMirror: 'Fixed mirror',
    splitter: '50/50 Splitter',
    portal: 'Fiber α',
    target: 'Receiver',
    blocker: 'Baffle',
    live: 'Tuning',
    partial: 'Partial lock',
    loop: 'Cavity loop',
    success: 'Signal received',
    done: 'Atlas complete',
    sound: 'Sound',
    guide: 'How to play · Shortcuts',
    help: 'Click or tap mirrors and splitters to rotate 90°. Splitters divide one ray into two; α fiber couplers relay light preserving direction. Shortcuts: Z undo, H optimal hint, R reset, M sound.',
    note: 'Your best records and daily streak are saved locally in this browser.',
    unlocked: 'available',
    locked: 'locked',
    prize: 'Atlas of light',
    reward: 'All eight light trajectories are now a generative optical print ready to inspect and export as SVG or PNG.',
    atlasProgress: (done: number, total: number) =>
      `${done} of ${total} circuits recorded. Complete all eight to unlock the Atlas of light.`,
    block: 'Beam blocked',
    optimal: 'Optimal path',
    again: 'Replay campaign',
    phase: 'Circuit',
    dailyTitle: 'Daily signal',
    streak: 'Streak',
    copyDaily: 'Copy result',
    copied: 'Copied ✓',
    labTitle: 'Bench lab',
    labEdit: 'Edit',
    labPlay: 'Test',
    labClear: 'Clear',
    labShare: 'Copy link',
    labShared: 'Link copied ✓',
    labSolvable: (par: number) => `Solvable · minimum ${String(par).padStart(2, '0')}`,
    labAlreadySolved: 'Already solved — rotate a mirror',
    labUnsolvable: 'No solution found',
    tools: {
      mirror: 'Mirror',
      fixed: 'Fixed',
      splitter: 'Splitter',
      portal: 'Fiber',
      blocker: 'Baffle',
      target: 'Receiver',
      emitter: 'Emitter',
      erase: 'Erase',
    },
    receivers: 'Receivers',
  },
}

const two = (n: number) => String(n).padStart(2, '0')
const NEXT_DIR: Record<Direction, Direction> = { right: 'down', down: 'left', left: 'up', up: 'right' }

function defaultLabLevel(): Level {
  return {
    id: 'custom-circuit',
    chapter: 3,
    rows: 5,
    cols: 6,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [
      { row: 0, col: 4 },
      { row: 4, col: 4 },
    ],
    optics: [
      { row: 2, col: 2, kind: 'splitter' },
      { row: 0, col: 2, kind: 'mirror' },
      { row: 2, col: 4, kind: 'mirror' },
    ],
    initial: ['\\', '\\', '/'],
    blockers: [{ row: 4, col: 2 }],
    portals: [],
    par: 3,
  }
}

function emptyLabLevel(): Level {
  return {
    id: 'custom-circuit',
    chapter: 3,
    rows: 5,
    cols: 6,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [{ row: 2, col: 5 }],
    optics: [],
    initial: [],
    blockers: [],
    portals: [],
    par: 0,
  }
}

function Glyph({
  name,
}: {
  name: 'back' | 'next' | 'reset' | 'sound' | 'mute' | 'download' | 'check' | 'undo' | 'hint' | 'share' | 'atlas'
}) {
  const paths = {
    back: 'M20 12H4m6-6-6 6 6 6',
    next: 'M4 12h16m-6-6 6 6-6 6',
    reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    check: 'm5 12 4 4L19 6',
    download: 'M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3',
    sound: 'M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5',
    undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
    hint: 'M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M3 12h2m14 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    share: 'M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8.6 10.7l6.8-3.4m-6.8 6 6.8 3.4',
    atlas: 'M3 5h18v14H3zM9 5v14M15 5v14M3 12h18',
  }
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export default function ArcadePage() {
  const { locale } = useLanguage()
  const t = labels[locale]

  // Check if a shared Bench Lab circuit token is present in `?c=...`
  const sharedFromUrl = useMemo(() => {
    if (typeof window === 'undefined') return null
    const token = new URLSearchParams(window.location.search).get('c')
    return token ? decodeCircuit(token) : null
  }, [])

  const [mode, setMode] = useState<Mode>(() => (sharedFromUrl ? 'lab' : 'campaign'))
  const [records, setRecords] = useState(readRecords)
  const [stage, setStage] = useState(() =>
    records.length >= levels.length ? 0 : records.length,
  )

  const dateKey = useMemo(() => todayDateKey(), [])
  const dailyLevel = useMemo(() => generateDailyLevel(dateKey), [dateKey])
  const [dailyRecord, setDailyRecord] = useState<DailyRecord | null>(readDailyRecord)

  const [labLevel, setLabLevel] = useState<Level>(() => sharedFromUrl ?? defaultLabLevel())
  const [labEditMode, setLabEditMode] = useState<boolean>(() => !sharedFromUrl)
  const [labTool, setLabTool] = useState<LabTool>('mirror')
  const [pendingPortalA, setPendingPortalA] = useState<Cell | null>(null)

  const activeLevel: Level =
    mode === 'campaign' ? levels[stage] : mode === 'daily' ? dailyLevel : labLevel

  const [mirrors, setMirrors] = useState<Orientation[]>(() => activeLevel.initial)
  const [history, setHistory] = useState<Orientation[][]>([])
  const [moves, setMoves] = useState(0)
  const [pulseKey, setPulseKey] = useState(0)
  const [hintIndex, setHintIndex] = useState<number | null>(null)
  const [usedHint, setUsedHint] = useState(false)
  const [atlasOpen, setAtlasOpen] = useState(false)
  const [copiedBanner, setCopiedBanner] = useState(false)

  const heading = useRef<HTMLHeadingElement>(null)
  const sound = useOpticalSound()

  const trace = useMemo(() => traceBeam(activeLevel, mirrors), [activeLevel, mirrors])
  const solved = trace.outcome === 'target' && !(mode === 'lab' && labEditMode)
  const last = stage === levels.length - 1
  const fullAtlas = records.length === levels.length

  const labSolver = useMemo(() => {
    if (mode !== 'lab') return null
    return solveLevel(labLevel, labLevel.initial)
  }, [mode, labLevel])

  useEffect(() => {
    document.title = `Lúmen — ${t.type} · Marcus Boni`
  }, [t.type])

  const loadBoard = useCallback((nextLevel: Level, focusHeading = false) => {
    setMirrors(nextLevel.initial)
    setHistory([])
    setMoves(0)
    setHintIndex(null)
    setUsedHint(false)
    setPulseKey((k) => k + 1)
    if (focusHeading) heading.current?.focus({ preventScroll: true })
  }, [])

  const startCampaignStage = useCallback(
    (index: number) => {
      setMode('campaign')
      setStage(index)
      loadBoard(levels[index], true)
    },
    [loadBoard],
  )

  const switchMode = useCallback(
    (nextMode: Mode) => {
      if (nextMode === mode) return
      setMode(nextMode)
      setPendingPortalA(null)
      if (nextMode === 'campaign') {
        loadBoard(levels[stage], false)
      } else if (nextMode === 'daily') {
        loadBoard(dailyLevel, false)
      } else {
        loadBoard(labLevel, false)
      }
    },
    [mode, stage, dailyLevel, labLevel, loadBoard],
  )

  const turn = useCallback(
    (index: number) => {
      if (solved || (mode === 'lab' && labEditMode)) return
      const optic = activeLevel.optics[index]
      if (!optic || optic.fixed) return

      const next = rotateMirror(mirrors, index, activeLevel.optics)
      const nextTrace = traceBeam(activeLevel, next)
      const won = nextTrace.outcome === 'target'
      const nextMoves = moves + 1

      setHistory((prev) => [...prev, mirrors])
      setMirrors(next)
      setMoves(nextMoves)
      setHintIndex(null)
      setPulseKey((k) => k + 1)

      if (won) {
        const optimal = activeLevel.par > 0 && nextMoves === activeLevel.par
        sound.trigger({ kind: 'solved', stage: mode === 'campaign' ? stage : 4, optimal })
        if (mode === 'campaign') {
          setRecords((prev) => saveRecord(prev, stage, { moves: nextMoves, mirrors: next }))
        } else if (mode === 'daily') {
          setDailyRecord(saveDailyRecord(dateKey, nextMoves, dailyLevel.par, usedHint))
        }
      } else {
        sound.trigger({
          kind: 'rotate',
          optic: optic.kind,
          stage: mode === 'campaign' ? stage : 3,
          blocked: nextTrace.outcome === 'blocked',
          litCount: nextTrace.litTargets.length,
          portalHit: nextTrace.litPortals.length > 0,
        })
      }
    },
    [
      solved,
      mode,
      labEditMode,
      activeLevel,
      mirrors,
      moves,
      sound,
      stage,
      dateKey,
      dailyLevel.par,
      usedHint,
    ],
  )

  const handleUndo = useCallback(() => {
    if (history.length === 0 || solved) return
    const previous = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setMirrors(previous)
    setMoves((m) => Math.max(0, m - 1))
    setHintIndex(null)
    setPulseKey((k) => k + 1)
    sound.trigger({ kind: 'undo' })
  }, [history, solved, sound])

  const handleReset = useCallback(() => {
    loadBoard(activeLevel, false)
    sound.trigger({ kind: 'undo' })
  }, [activeLevel, loadBoard, sound])

  const handleHint = useCallback(() => {
    if (solved || (mode === 'lab' && labEditMode)) return
    const best = getOptimalHint(activeLevel, mirrors)
    if (best !== null) {
      setHintIndex(best)
      setUsedHint(true)
      sound.trigger({ kind: 'hint' })
    }
  }, [solved, mode, labEditMode, activeLevel, mirrors, sound])

  // Keyboard shortcuts for snappy desktop play (Z undo, H hint, R reset, M sound).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (atlasOpen) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      const key = event.key.toLowerCase()
      if ((event.metaKey || event.ctrlKey) && key === 'z') {
        event.preventDefault()
        handleUndo()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (key === 'z') {
        handleUndo()
      } else if (key === 'r' && moves > 0) {
        handleReset()
      } else if (key === 'h') {
        handleHint()
      } else if (key === 'm') {
        sound.toggle()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [atlasOpen, handleUndo, handleReset, handleHint, moves, sound])

  // Bench Lab cell editor handler.
  function handleLabCellEdit(cell: Cell) {
    sound.trigger({ kind: 'tool' })
    setLabLevel((prev) => {
      const next: Level = {
        ...prev,
        targets: [...prev.targets],
        optics: [...prev.optics],
        initial: [...prev.initial],
        blockers: [...prev.blockers],
        portals: [...prev.portals],
      }

      const removeCell = (c: Cell) => {
        next.targets = next.targets.filter((x) => !sameCell(x, c))
        next.blockers = next.blockers.filter((x) => !sameCell(x, c))
        const oIdx = next.optics.findIndex((x) => sameCell(x, c))
        if (oIdx !== -1) {
          next.optics.splice(oIdx, 1)
          next.initial.splice(oIdx, 1)
        }
        next.portals = next.portals.filter((p) => !sameCell(p.a, c) && !sameCell(p.b, c))
      }

      if (labTool === 'emitter') {
        if (sameCell(next.emitter, cell)) {
          next.emitter = { ...next.emitter, direction: NEXT_DIR[next.emitter.direction] }
        } else {
          removeCell(cell)
          next.emitter = { row: cell.row, col: cell.col, direction: next.emitter.direction }
        }
      } else if (sameCell(next.emitter, cell)) {
        // Never erase the emitter itself; rotate it instead if clicked with another tool? No-op cleanly.
        return prev
      } else if (labTool === 'erase') {
        removeCell(cell)
      } else if (labTool === 'mirror' || labTool === 'fixed' || labTool === 'splitter') {
        const wantKind = labTool === 'splitter' ? 'splitter' : 'mirror'
        const wantFixed = labTool === 'fixed'
        const existingIdx = next.optics.findIndex((o) => sameCell(o, cell))
        if (
          existingIdx !== -1 &&
          next.optics[existingIdx].kind === wantKind &&
          Boolean(next.optics[existingIdx].fixed) === wantFixed
        ) {
          next.initial[existingIdx] = next.initial[existingIdx] === '/' ? '\\' : '/'
        } else {
          removeCell(cell)
          if (next.optics.length < 12) {
            next.optics.push({
              row: cell.row,
              col: cell.col,
              kind: wantKind,
              ...(wantFixed ? { fixed: true } : {}),
            })
            next.initial.push('/')
          }
        }
      } else if (labTool === 'blocker') {
        const exists = next.blockers.some((b) => sameCell(b, cell))
        removeCell(cell)
        if (!exists) next.blockers.push(cell)
      } else if (labTool === 'target') {
        const exists = next.targets.some((tg) => sameCell(tg, cell))
        removeCell(cell)
        if (!exists && next.targets.length < 3) next.targets.push(cell)
      } else if (labTool === 'portal') {
        removeCell(cell)
        if (!pendingPortalA || sameCell(pendingPortalA, cell)) {
          setPendingPortalA(cell)
          next.portals = []
        } else {
          next.portals = [{ id: 'α', a: pendingPortalA, b: cell }]
          setPendingPortalA(null)
        }
      }

      const solvedMeta = solveLevel(next, next.initial)
      const finalized: Level = { ...next, par: solvedMeta.solvable ? solvedMeta.minTurns : 0 }
      setMirrors(finalized.initial)
      setMoves(0)
      setHistory([])
      setPulseKey((k) => k + 1)
      return finalized
    })
  }

  async function handleCopyDaily() {
    const card = buildDailyShareCard(
      locale,
      dateKey,
      moves || dailyRecord?.moves || dailyLevel.par,
      dailyLevel.par,
      trace.reflections,
      usedHint,
    )
    try {
      await navigator.clipboard.writeText(card)
      setCopiedBanner(true)
      window.setTimeout(() => setCopiedBanner(false), 2200)
    } catch {
      /* Clipboard unavailable */
    }
  }

  async function handleShareLab() {
    const token = encodeCircuit(labLevel)
    const shareUrl = `${window.location.origin}/arcade?c=${token}`
    try {
      window.history.replaceState(null, '', `/arcade?c=${token}`)
      await navigator.clipboard.writeText(shareUrl)
      setCopiedBanner(true)
      window.setTimeout(() => setCopiedBanner(false), 2200)
    } catch {
      /* ignore */
    }
  }

  const stageTitle =
    mode === 'campaign'
      ? t.names[stage]
      : mode === 'daily'
        ? `${t.dailyTitle} · ${dateKey.slice(5)}`
        : t.labTitle
  const stageOrdinal = mode === 'campaign' ? two(stage + 1) : mode === 'daily' ? 'D' : '∞'

  const statusText = solved
    ? mode === 'campaign' && last
      ? t.done
      : t.success
    : trace.outcome === 'partial'
      ? t.partial
      : trace.outcome === 'loop'
        ? t.loop
        : trace.outcome === 'blocked'
          ? t.block
          : t.live

  const isOptimal = solved && activeLevel.par > 0 && moves === activeLevel.par && !usedHint
  const opticalMm = Math.round(trace.pathLength * 25)
  const hasSplitter = activeLevel.optics.some((o) => o.kind === 'splitter')
  const hasFixed = activeLevel.optics.some((o) => o.fixed)
  const hasPortal = activeLevel.portals.length > 0

  const bestForActive =
    mode === 'campaign'
      ? records[stage]?.moves
      : mode === 'daily' && dailyRecord?.dateKey === dateKey
        ? dailyRecord.moves
        : undefined

  return (
    <div className="lumen">
      <header className="lm-mast">
        <Link className="lm-home" to="/#contact">
          <span className="lm-monogram">
            mb<span>.</span>
          </span>
          <i />
          <Glyph name="back" />
          {t.home}
        </Link>

        <nav className="lm-mode-bar" aria-label="Lúmen">
          {(['campaign', 'daily', 'lab'] as const).map((item) => (
            <button
              key={item}
              type="button"
              className="lm-mode-tab"
              aria-current={mode === item ? 'page' : undefined}
              onClick={() => switchMode(item)}
            >
              {t.modes[item]}
              {item === 'daily' && dailyRecord?.dateKey === dateKey && (
                <span className="lm-mode-dot" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>

        <div className="lm-prefs">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </header>

      <main className="lm-layout">
        <div className="lm-intro">
          <div className="lm-title">
            <h1>
              Lúmen<span>.</span>
            </h1>
            <p>{t.type}</p>
          </div>
          <p className="lm-lede">{t.intros[mode]}</p>

          <div className="lm-engraving">
            <OpticalPlate
              stage={mode === 'campaign' ? stage : mode === 'daily' ? 4 : 6}
              reflections={trace.reflections}
              solved={solved}
              blocked={trace.outcome === 'blocked'}
              partial={trace.outcome === 'partial'}
            />
          </div>

          {mode === 'campaign' && (
            <>
              <nav className="lm-stages" aria-label={t.levels}>
                <div className="lm-stage-label">
                  <span>{t.chapters[levels[stage].chapter]}</span>
                  <span>
                    {two(records.length)} / {two(levels.length)}
                  </span>
                </div>
                <div className="lm-stage-tabs">
                  {levels.map((lv, i) => {
                    const rec = records[i]
                    const isActive = i === stage
                    const locked = i > records.length
                    return (
                      <button
                        key={lv.id}
                        type="button"
                        aria-current={isActive ? 'step' : undefined}
                        disabled={locked}
                        aria-label={`${t.phase} ${i + 1} · ${t.names[i]} · ${rec ? t.success : locked ? t.locked : t.unlocked}`}
                        onClick={() => {
                          if (i !== stage || solved) startCampaignStage(i)
                        }}
                      >
                        <span className="lm-stage-head">
                          <span>{two(i + 1)}</span>
                          {rec && (
                            <span className="lm-stage-mark" title={rec.optimal ? t.optimal : t.success}>
                              {rec.optimal ? '◆' : <Glyph name="check" />}
                            </span>
                          )}
                        </span>
                        <StageStudy
                          level={lv}
                          mirrors={rec ? rec.mirrors : isActive ? mirrors : lv.initial}
                          lit={Boolean(rec) || isActive}
                        />
                      </button>
                    )
                  })}
                </div>
              </nav>

              {fullAtlas ? (
                <section className="lm-prize">
                  <h2>{t.prize}</h2>
                  <p>{t.reward}</p>
                  <div className="lm-prize-actions">
                    <button type="button" onClick={() => setAtlasOpen(true)}>
                      <Glyph name="atlas" />
                      {t.openAtlas}
                    </button>
                    {last && solved && (
                      <button
                        type="button"
                        className="lm-prize-secondary"
                        onClick={() => startCampaignStage(0)}
                      >
                        <Glyph name="reset" />
                        {t.again}
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <p className="lm-atlas-note">{t.atlasProgress(records.length, levels.length)}</p>
              )}
            </>
          )}

          {mode === 'daily' && (
            <section className="lm-panel">
              <div className="lm-stage-label">
                <span>Nº {dateKey}</span>
                <span>
                  {t.streak}: {two(dailyRecord?.streak ?? 0)}
                </span>
              </div>
              <dl className="lm-daily-meta">
                <div>
                  <dt>{t.par}</dt>
                  <dd>{two(dailyLevel.par)}</dd>
                </div>
                <div>
                  <dt>{t.best}</dt>
                  <dd>
                    {dailyRecord?.dateKey === dateKey ? two(dailyRecord.moves) : '—'}
                  </dd>
                </div>
                <div>
                  <dt>{t.receivers}</dt>
                  <dd>{two(dailyLevel.targets.length)}</dd>
                </div>
              </dl>
              {(solved || dailyRecord?.dateKey === dateKey) && (
                <button
                  type="button"
                  className="lm-panel-cta"
                  onClick={() => void handleCopyDaily()}
                >
                  <Glyph name="share" />
                  {copiedBanner ? t.copied : t.copyDaily}
                </button>
              )}
            </section>
          )}

          {mode === 'lab' && (
            <section className="lm-panel">
              <div className="lm-stage-label">
                <span>{labEditMode ? t.labEdit : t.labPlay}</span>
                <span className={labSolver?.solvable ? 'lm-solver-ok' : 'lm-solver-warn'}>
                  {labSolver?.solvable
                    ? labSolver.minTurns === 0
                      ? t.labAlreadySolved
                      : t.labSolvable(labSolver.minTurns)
                    : t.labUnsolvable}
                </span>
              </div>

              {labEditMode && (
                <div className="lm-tools" role="radiogroup" aria-label={t.labTitle}>
                  {(
                    [
                      'mirror',
                      'fixed',
                      'splitter',
                      'portal',
                      'blocker',
                      'target',
                      'emitter',
                      'erase',
                    ] as const
                  ).map((tool) => (
                    <button
                      key={tool}
                      type="button"
                      role="radio"
                      aria-checked={labTool === tool}
                      className="lm-tool"
                      onClick={() => {
                        setLabTool(tool)
                        setPendingPortalA(null)
                      }}
                    >
                      {t.tools[tool]}
                      {tool === 'portal' && <span className="lm-greek"> α</span>}
                    </button>
                  ))}
                </div>
              )}

              <div className="lm-lab-actions">
                <button
                  type="button"
                  className="lm-panel-cta"
                  onClick={() => {
                    const nextEdit = !labEditMode
                    setLabEditMode(nextEdit)
                    setPendingPortalA(null)
                    loadBoard(labLevel, false)
                  }}
                >
                  {labEditMode ? t.labPlay : t.labEdit}
                </button>
                <button
                  type="button"
                  className="lm-panel-ghost"
                  onClick={() => void handleShareLab()}
                >
                  <Glyph name="share" />
                  {copiedBanner ? t.labShared : t.labShare}
                </button>
                {labEditMode && (
                  <button
                    type="button"
                    className="lm-panel-ghost"
                    onClick={() => {
                      const empty = emptyLabLevel()
                      setLabLevel(empty)
                      setPendingPortalA(null)
                      loadBoard(empty, false)
                    }}
                  >
                    {t.labClear}
                  </button>
                )}
              </div>
            </section>
          )}
        </div>

        <section className="lm-instrument" aria-labelledby="lumen-stage">
          <header className="lm-instrument-head">
            <h2 id="lumen-stage" ref={heading} tabIndex={-1}>
              <span>{stageOrdinal}</span>
              {stageTitle}
            </h2>

            <div className="lm-head-controls">
              {activeLevel.targets.length > 1 && (
                <span
                  className="lm-lock-pill"
                  data-locked={trace.litTargets.length === activeLevel.targets.length}
                >
                  <i />
                  {trace.litTargets.length}/{activeLevel.targets.length}
                </span>
              )}
              <button
                type="button"
                className="lm-sound"
                aria-pressed={sound.enabled}
                aria-label={t.sound}
                onClick={sound.toggle}
              >
                <Glyph name={sound.enabled ? 'sound' : 'mute'} />
                <span>{t.sound}</span>
              </button>
            </div>
          </header>

          <BeamBoard
            level={activeLevel}
            orientations={mirrors}
            trace={trace}
            solved={solved}
            locale={locale}
            pulseKey={pulseKey}
            hintIndex={hintIndex}
            editMode={mode === 'lab' && labEditMode}
            onRotate={turn}
            onCellEdit={handleLabCellEdit}
          />

          <div className="lm-transport">
            <dl className="lm-readouts">
              <div>
                <dt>{t.moves}</dt>
                <dd>{two(moves)}</dd>
              </div>
              <div>
                <dt>{t.par}</dt>
                <dd>{activeLevel.par > 0 ? two(activeLevel.par) : '—'}</dd>
              </div>
              <div>
                <dt>{t.best}</dt>
                <dd>{bestForActive !== undefined ? two(bestForActive) : '—'}</dd>
              </div>
              <div className="lm-readout-bounces">
                <dt>{t.bounces}</dt>
                <dd>{two(trace.reflections)}</dd>
              </div>
            </dl>

            <div className="lm-actions">
              {!solved && !(mode === 'lab' && labEditMode) && (
                <>
                  <button
                    className="lm-tool-btn"
                    type="button"
                    disabled={history.length === 0}
                    title={`${t.undo} (Z)`}
                    onClick={handleUndo}
                  >
                    <Glyph name="undo" />
                    <span>{t.undo}</span>
                  </button>
                  <button
                    className="lm-tool-btn"
                    type="button"
                    title={`${t.hint} (H)`}
                    onClick={handleHint}
                  >
                    <Glyph name="hint" />
                    <span>{t.hint}</span>
                  </button>
                  <button
                    className="lm-reset"
                    type="button"
                    disabled={moves === 0}
                    title={`${t.reset} (R)`}
                    onClick={handleReset}
                  >
                    <Glyph name="reset" />
                    <span>{t.reset}</span>
                  </button>
                </>
              )}

              {solved && mode === 'campaign' && (
                <button
                  className="lm-next"
                  type="button"
                  onClick={last ? () => setAtlasOpen(true) : () => startCampaignStage(stage + 1)}
                >
                  {last ? t.openAtlas : t.next}
                  <Glyph name={last ? 'atlas' : 'next'} />
                </button>
              )}

              {solved && mode === 'daily' && (
                <button
                  className="lm-next"
                  type="button"
                  onClick={() => void handleCopyDaily()}
                >
                  {copiedBanner ? t.copied : t.copyDaily}
                  <Glyph name="share" />
                </button>
              )}

              {solved && mode === 'lab' && (
                <button
                  className="lm-next"
                  type="button"
                  onClick={() => {
                    setLabEditMode(true)
                    loadBoard(labLevel, false)
                  }}
                >
                  {t.labEdit}
                  <Glyph name="reset" />
                </button>
              )}
            </div>
          </div>

          <div className="lm-strip" role="status" aria-live="polite" aria-atomic="true">
            <span className="lm-state" data-solved={solved} data-partial={trace.outcome === 'partial'}>
              <i />
              {statusText}
              {isOptimal && <em className="lm-optimal-tag">◆ {t.optimal}</em>}
            </span>
            <span className="lm-telemetry">
              {opticalMm} mm · {activeLevel.cols} × {activeLevel.rows}
            </span>
          </div>
        </section>

        <div className="lm-support">
          <div className="lm-legend">
            <span>
              <i className="lm-source-mark" />
              {t.source}
            </span>
            <span>
              <i className="lm-mirror-mark" />
              {t.mirror}
            </span>
            {hasFixed && (
              <span>
                <i className="lm-fixed-mark" />
                {t.fixedMirror}
              </span>
            )}
            {hasSplitter && (
              <span>
                <i className="lm-splitter-mark" />
                {t.splitter}
              </span>
            )}
            {hasPortal && (
              <span>
                <i className="lm-portal-mark">α</i>
                {t.portal}
              </span>
            )}
            <span>
              <i className="lm-target-mark" />
              {t.target}
            </span>
            {activeLevel.blockers.length > 0 && (
              <span>
                <i className="lm-block-mark" />
                {t.blocker}
              </span>
            )}
          </div>

          <details className="lm-help">
            <summary>{t.guide}</summary>
            <p>
              {t.help} {t.note}
            </p>
          </details>
        </div>
      </main>

      {atlasOpen && fullAtlas && (
        <AtlasDialog locale={locale} records={records} onDismiss={() => setAtlasOpen(false)} />
      )}
    </div>
  )
}
