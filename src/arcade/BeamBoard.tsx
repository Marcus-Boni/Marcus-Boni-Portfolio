import { useId } from 'react'

import {
  boardHeight,
  boardWidth,
  cellCoord,
  cellPlacement,
  cellX,
  cellY,
  columnLetter,
  INSET_X,
  INSET_Y,
  STEP_X,
  STEP_Y,
} from './geometry'
import { sameCell, type BeamTrace, type Cell, type Direction, type Level, type Orientation } from './optics'
import { PhotonicLayer } from './PhotonicLayer'
import './beam-board.css'

interface BeamBoardProps {
  level: Level
  orientations: readonly Orientation[]
  trace: BeamTrace
  solved: boolean
  locale: 'pt' | 'en'
  pulseKey: number
  hintIndex?: number | null
  editMode?: boolean
  onRotate: (index: number) => void
  onCellEdit?: (cell: Cell) => void
}

const directions = {
  pt: { right: 'direita', left: 'esquerda', up: 'cima', down: 'baixo' },
  en: { right: 'right', left: 'left', up: 'up', down: 'down' },
}
const angles: Record<Direction, number> = { right: 0, down: 90, left: 180, up: -90 }

function Emitter({ direction, id }: { direction: Direction; id: string }) {
  return (
    <g transform={`rotate(${angles[direction]})`}>
      <path className="bb-foot" d="M-26 -14h24l5 4h12v22H4l-6 4h-24z" />
      <path fill={`url(#${id}-barrel)`} className="bb-outline" d="M-24 -12h21l6 4h12v16H3l-6 4h-21z" />
      <path className="bb-fins" d="M-20 -10V9m4 -19V9m4 -19V9m4 -19V9" />
      <path className="bb-machining" d="M-21 -10v19m4 -19v19m4 -19v19m4 -19v19M3 -5h8" />
      <path className="bb-emitter-tip" d="M13 -8h5v16h-5z" />
      <path className="bb-emitter-light" d="M17 -5v10" />
    </g>
  )
}

function Receiver({ lit, solved, id }: { lit: boolean; solved: boolean; id: string }) {
  return (
    <g className={`bb-receiver${lit ? ' bb-received' : ''}${solved ? ' bb-complete' : ''}`}>
      <path className="bb-foot" d="M-15 -19h30l5 5v30l-5 5h-30l-5-5v-30z" />
      <path fill={`url(#${id}-alloy)`} className="bb-outline" d="M-14 -19h28l5 5v28l-5 5h-28l-5-5v-28z" />
      <circle className="bb-aperture" r="15" />
      <circle fill={`url(#${id}-lens)`} r="12" />
      <circle className="bb-receiver-ring" r="9.5" />
      <g className="bb-iris">
        <path className="bb-reticle" d="M-13 0h7m12 0h7M0 -13v7m0 12v7" />
      </g>
      <circle className="bb-receiver-center" r={lit ? '4' : '3'} />
    </g>
  )
}

function MirrorMount({
  orientation,
  lit,
  fixed,
  hinted,
  id,
}: {
  orientation: Orientation
  lit: boolean
  fixed?: boolean
  hinted?: boolean
  id: string
}) {
  return (
    <g className={fixed ? 'bb-mirror-fixed' : undefined}>
      <circle cy="2" r="24" className="bb-foot" />
      <circle r="23" fill={`url(#${id}-alloy)`} className="bb-outline" />
      {fixed ? (
        <g className="bb-bolts">
          <circle cx="-13" cy="-13" r="2.1" />
          <circle cx="13" cy="-13" r="2.1" />
          <circle cx="13" cy="13" r="2.1" />
          <circle cx="-13" cy="13" r="2.1" />
        </g>
      ) : (
        <circle r="19.9" className="bb-knurl" />
      )}
      <circle r="16.5" fill={`url(#${id}-lens)`} className="bb-outline" />
      <path className="bb-lens-glint" d="M-13 -6a15 15 0 0 1 12-9" />
      <g className="bb-rotor" style={{ transform: `rotate(${orientation === '/' ? -45 : 45}deg)` }}>
        <path fill={`url(#${id}-glass)`} className="bb-glass" d="M-20 -3h40l-1 6h-39z" />
        <path className="bb-mirror-face" d="M-19 -2.5h38" />
        <path className="bb-clips" d="M-22 -4h3v8h-3zm41 0h3v8h-3z" />
      </g>
      {lit && (
        <g>
          <circle fill={`url(#${id}-flare)`} r="11" />
          <circle className="bb-strike" r="2" />
        </g>
      )}
      {hinted && <circle r="27" className="bb-hint-ring" />}
    </g>
  )
}

function SplitterMount({
  orientation,
  lit,
  hinted,
  id,
}: {
  orientation: Orientation
  lit: boolean
  hinted?: boolean
  id: string
}) {
  return (
    <g className="bb-splitter">
      <polygon
        points="-12,-23 12,-23 23,-12 23,12 12,23 -12,23 -23,12 -23,-12"
        transform="translate(0 2)"
        className="bb-foot"
      />
      <polygon
        points="-11,-22 11,-22 22,-11 22,11 11,22 -11,22 -22,11 -22,-11"
        fill={`url(#${id}-brass)`}
        className="bb-outline"
      />
      <circle r="17.5" fill={`url(#${id}-lens)`} className="bb-outline" />
      {/* Dual-axis optical transmission crosshair */}
      <path className="bb-split-axis" d="M-15 0h30M0 -15v30" />
      <g className="bb-rotor" style={{ transform: `rotate(${orientation === '/' ? -45 : 45}deg)` }}>
        {/* Semi-silvered dichroic glass plate */}
        <path fill={`url(#${id}-dichroic)`} className="bb-dichroic" d="M-19 -2.2h38v4.4h-38z" />
        <path className="bb-dichroic-edge" d="M-18 0h36" />
        <path className="bb-brass-clips" d="M-21 -3.5h3.5v7h-3.5zm38.5 0h3.5v7h-3.5z" />
      </g>
      {lit && (
        <g>
          <circle fill={`url(#${id}-cyan-flare)`} r="12.5" />
          <circle className="bb-strike" r="2.2" />
        </g>
      )}
      {hinted && <circle r="27" className="bb-hint-ring" />}
    </g>
  )
}

function FiberPort({ label, lit, id }: { label: string; lit: boolean; id: string }) {
  return (
    <g className={lit ? 'bb-portal bb-portal-lit' : 'bb-portal'}>
      <circle cy="1.8" r="18.5" className="bb-foot" />
      <circle r="17.5" fill={`url(#${id}-alloy)`} className="bb-outline" />
      <circle r="13.2" className="bb-portal-well" />
      <circle r="9.4" className="bb-portal-ring" />
      <path className="bb-portal-ticks" d="M0 -16v3m0 26v3M-16 0h3m26 0h3" />
      <text className="bb-portal-glyph" y="3.6">
        {label}
      </text>
    </g>
  )
}

export function BeamBoard({
  level,
  orientations,
  trace,
  solved,
  locale,
  pulseKey,
  hintIndex = null,
  editMode = false,
  onRotate,
  onCellEdit,
}: BeamBoardProps) {
  const id = useId()
  const width = boardWidth(level.cols)
  const height = boardHeight(level.rows)
  const cols = Array.from({ length: level.cols }, (_, col) => col)
  const rows = Array.from({ length: level.rows }, (_, row) => row)
  const pt = locale === 'pt'
  const direction = directions[locale][level.emitter.direction]
  const obstacles = level.blockers.map(cellCoord).join(', ')
  const targetsText = level.targets.map(cellCoord).join(', ')
  const litOpticSet = new Set(trace.litOptics)
  const litPortalSet = new Set(trace.litPortals)
  const routeSummary = trace.paths
    .map((branch) =>
      branch
        .filter(({ col, row }) => Number.isInteger(col) && Number.isInteger(row))
        .map(cellCoord)
        .join(' → '),
    )
    .join('; ')

  const description = pt
    ? `Emissor em ${cellCoord(level.emitter)}, apontado para ${direction}. Receptores em ${targetsText}.`
    : `Emitter at ${cellCoord(level.emitter)}, pointing ${direction}. Receivers at ${targetsText}.`

  const polylines = trace.paths.map((branch) =>
    branch.map(({ col, row }) => `${cellX(col)},${cellY(row)}`).join(' '),
  )
  const pulseKeySig = `${pulseKey}:${polylines.join('|')}`

  return (
    <div
      className={`beam-board${editMode ? ' bb-editing' : ''}${trace.hasLoop ? ' bb-looping' : ''}`}
      role="group"
      aria-label={pt ? 'Bancada óptica' : 'Optical bench'}
      aria-describedby={`${id}-description`}
    >
      <p id={`${id}-description`} className="sr-only">
        {description} {obstacles && `${pt ? 'Bloqueios' : 'Obstacles'}: ${obstacles}.`}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {pt ? 'Percurso do feixe' : 'Beam path'}: {routeSummary}.
      </p>

      <svg className="bb-map" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-alloy`} x2=".8" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#d1d1c9" />
            <stop offset=".21" stopColor="#a1a6a4" />
            <stop offset=".46" stopColor="#3c4245" />
            <stop offset=".72" stopColor="#191f22" />
            <stop offset="1" stopColor="#6d716f" />
          </linearGradient>
          <linearGradient id={`${id}-brass`} x2=".85" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#dfd3b8" />
            <stop offset=".24" stopColor="#a9997c" />
            <stop offset=".52" stopColor="#463f35" />
            <stop offset=".78" stopColor="#201d19" />
            <stop offset="1" stopColor="#857862" />
          </linearGradient>
          <linearGradient id={`${id}-barrel`} x2="0" y2="1">
            <stop stopColor="#363c40" />
            <stop offset=".18" stopColor="#c0bfaf" />
            <stop offset=".45" stopColor="#777a75" />
            <stop offset=".67" stopColor="#303637" />
            <stop offset="1" stopColor="#14181a" />
          </linearGradient>
          <radialGradient id={`${id}-lens`} cx=".3" cy=".18" r=".9">
            <stop stopColor="#869497" />
            <stop offset=".22" stopColor="#45565a" />
            <stop offset=".57" stopColor="#1b262c" />
            <stop offset=".84" stopColor="#090d10" />
            <stop offset="1" stopColor="#394548" />
          </radialGradient>
          <linearGradient id={`${id}-glass`} x2="1" y2=".2">
            <stop stopColor="#6b8f99" />
            <stop offset=".2" stopColor="#d7e2dd" />
            <stop offset=".43" stopColor="#8fa9aa" />
            <stop offset=".72" stopColor="#c7d8d5" />
            <stop offset="1" stopColor="#647f86" />
          </linearGradient>
          <linearGradient id={`${id}-dichroic`} x2="1" y2="0">
            <stop stopColor="#78d4df" stopOpacity=".85" />
            <stop offset=".28" stopColor="#e8fffb" stopOpacity=".95" />
            <stop offset=".55" stopColor="#5ec5d2" stopOpacity=".72" />
            <stop offset=".8" stopColor="#ffd7a8" stopOpacity=".85" />
            <stop offset="1" stopColor="#6ec8d4" stopOpacity=".8" />
          </linearGradient>
          <radialGradient id={`${id}-flare`}>
            <stop stopColor="#fff4bf" />
            <stop offset=".18" stopColor="#ff9d4e" stopOpacity=".95" />
            <stop offset=".46" stopColor="#ff5e22" stopOpacity=".44" />
            <stop offset="1" stopColor="#ff5520" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-cyan-flare`}>
            <stop stopColor="#ffffff" />
            <stop offset=".22" stopColor="#b2f0f7" stopOpacity=".92" />
            <stop offset=".52" stopColor="#ff8b4a" stopOpacity=".42" />
            <stop offset="1" stopColor="#ff5520" stopOpacity="0" />
          </radialGradient>
          <pattern
            id={`${id}-lattice`}
            x={INSET_X}
            y={INSET_Y}
            width={STEP_X}
            height={STEP_Y}
            patternUnits="userSpaceOnUse"
          >
            <path className="bb-grid" d={`M${STEP_X} 0H0V${STEP_Y}`} />
            <path className="bb-register" d="M0 4V0h4" />
            <circle className="bb-hole" cx={STEP_X / 2} cy={STEP_Y / 2} r="1.8" />
            <path className="bb-pin" d="M20 17h2m40 0h2M20 51h2m40 0h2" />
            <path className="bb-ruler" d="M21 0v2m21-2v4m21-4v2M0 17h2m-2 17h4m-4 17h2" />
          </pattern>
          <pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse">
            <path className="bb-machining" d="M-1 1l2 -2m-1 6l5 -5m-1 6l2 -2" />
          </pattern>
        </defs>

        <rect
          x={INSET_X}
          y={INSET_Y}
          width={STEP_X * level.cols}
          height={STEP_Y * level.rows}
          fill={`url(#${id}-lattice)`}
          className="bb-grid-edge"
        />

        {cols.map((col) => (
          <text key={col} x={cellX(col)} y={INSET_Y - 8}>
            {columnLetter(col)}
          </text>
        ))}
        {rows.map((row) => (
          <text key={row} x={INSET_X / 2} y={cellY(row) + 3}>
            {row + 1}
          </text>
        ))}
        {[INSET_X, width - INSET_X].flatMap((cx) =>
          [INSET_Y, height - INSET_Y].map((cy) => (
            <path key={`${cx},${cy}`} className="bb-fiducial" d={`M${cx - 4} ${cy}h8m-4 -4v8`} />
          )),
        )}

        {/* Delicate dashed fiber conduit hint linking coupled optical ports */}
        {level.portals.map((portal, pIdx) => {
          const lit = litPortalSet.has(pIdx)
          return (
            <line
              key={portal.id}
              x1={cellX(portal.a.col)}
              y1={cellY(portal.a.row)}
              x2={cellX(portal.b.col)}
              y2={cellY(portal.b.row)}
              className={lit ? 'bb-conduit bb-conduit-lit' : 'bb-conduit'}
            />
          )
        })}

        {/* Multi-branch coherent laser beam */}
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          {polylines.map((points, i) => (
            <g key={i}>
              <polyline className="bb-beam-halo" points={points} />
              <polyline className="bb-beam-aura" points={points} />
              <polyline className="bb-beam-line" points={points} />
              <polyline className="bb-beam-core" points={points} />
              <polyline key={`${pulseKeySig}-${i}`} className="bb-pulse" pathLength="1" points={points} />
            </g>
          ))}
        </g>

        {/* Emitter */}
        <g transform={cellPlacement(level.emitter)}>
          <Emitter direction={level.emitter.direction} id={id} />
        </g>

        {/* Photodiode Receivers */}
        {level.targets.map((target) => {
          const lit = trace.litTargets.some((t) => sameCell(t, target))
          return (
            <g key={cellCoord(target)} transform={cellPlacement(target)}>
              <Receiver lit={lit} solved={solved} id={id} />
            </g>
          )
        })}

        {/* Fiber Couplers */}
        {level.portals.map((portal, pIdx) => {
          const lit = litPortalSet.has(pIdx)
          return (
            <g key={portal.id}>
              <g transform={cellPlacement(portal.a)}>
                <FiberPort label={portal.id} lit={lit} id={id} />
              </g>
              <g transform={cellPlacement(portal.b)}>
                <FiberPort label={portal.id} lit={lit} id={id} />
              </g>
            </g>
          )
        })}

        {/* Mirrors & Beam Splitters */}
        {level.optics.map((optic, index) => (
          <g key={cellCoord(optic)} transform={cellPlacement(optic)}>
            {optic.kind === 'splitter' ? (
              <SplitterMount
                orientation={orientations[index]}
                lit={litOpticSet.has(index)}
                hinted={hintIndex === index}
                id={id}
              />
            ) : (
              <MirrorMount
                orientation={orientations[index]}
                lit={litOpticSet.has(index)}
                fixed={optic.fixed}
                hinted={hintIndex === index}
                id={id}
              />
            )}
          </g>
        ))}

        {/* Carbon Baffles */}
        {level.blockers.map((cell) => {
          const hit = trace.blockerHits.some((b) => sameCell(b, cell))
          return (
            <g
              key={cellCoord(cell)}
              transform={cellPlacement(cell)}
              className={hit ? 'bb-blocker bb-blocker-hit' : 'bb-blocker'}
            >
              <rect fill={`url(#${id}-alloy)`} className="bb-outline" x="-15" y="-15" width="30" height="30" rx="2" />
              <rect className="bb-aperture" x="-12" y="-12" width="24" height="24" />
              <rect x="-11" y="-11" width="22" height="22" fill={`url(#${id}-hatch)`} />
            </g>
          )
        })}
      </svg>

      {/* Synchronized Canvas 2D Photonic & Caustic Physics Overlay */}
      <PhotonicLayer level={level} trace={trace} solved={solved} pulseKey={pulseKey} />

      {/* Interactive Controls: Either Bench Lab Cell Editor OR Playable Optic Mounts */}
      {editMode && onCellEdit
        ? rows.flatMap((row) =>
            cols.map((col) => {
              const cell = { row, col }
              const coord = cellCoord(cell)
              return (
                <button
                  key={`edit-${coord}`}
                  type="button"
                  className="bb-cell-edit"
                  aria-label={pt ? `Editar célula ${coord}` : `Edit cell ${coord}`}
                  onClick={() => onCellEdit(cell)}
                  style={{
                    left: `${(100 * (cellX(col) - STEP_X / 2)) / width}%`,
                    top: `${(100 * (cellY(row) - STEP_Y / 2)) / height}%`,
                    width: `${(100 * STEP_X) / width}%`,
                    height: `${(100 * STEP_Y) / height}%`,
                  }}
                />
              )
            }),
          )
        : level.optics.map((optic, index) => {
            if (optic.fixed) return null
            const kindLabel =
              optic.kind === 'splitter'
                ? pt
                  ? 'Girar divisor de feixe'
                  : 'Rotate beam splitter'
                : pt
                  ? 'Girar espelho'
                  : 'Rotate mirror'
            const orientation =
              orientations[index] === '/'
                ? pt
                  ? 'diagonal ascendente'
                  : 'rising diagonal'
                : pt
                  ? 'diagonal descendente'
                  : 'falling diagonal'
            return (
              <button
                key={cellCoord(optic)}
                type="button"
                className={`bb-turn${hintIndex === index ? ' bb-turn-hinted' : ''}`}
                aria-label={`${kindLabel} ${cellCoord(optic)}, ${orientation}`}
                aria-disabled={solved}
                onClick={() => {
                  if (!solved) onRotate(index)
                }}
                style={{
                  left: `${(100 * (cellX(optic.col) - STEP_X / 2)) / width}%`,
                  top: `${(100 * (cellY(optic.row) - STEP_Y / 2)) / height}%`,
                  width: `${(100 * STEP_X) / width}%`,
                  height: `${(100 * STEP_Y) / height}%`,
                }}
              >
                <svg viewBox={`0 0 ${STEP_X} ${STEP_Y}`} aria-hidden="true">
                  <path
                    className="bb-turn-cue"
                    transform={`translate(${STEP_X / 2} ${STEP_Y / 2})`}
                    d="M-19 -19a27 27 0 0 1 39 1l-1-6m1 6-6-1M19 19a27 27 0 0 1 -39-1l1 6m-1-6 6 1"
                  />
                </svg>
              </button>
            )
          })}
    </div>
  )
}
