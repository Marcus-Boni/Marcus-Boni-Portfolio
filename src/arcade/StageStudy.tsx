import { traceBeam, type Level, type Orientation } from './optics'

/** Contact-print miniature of a stage's actual multi-branch optical path. */
export function StageStudy({
  level,
  mirrors,
  lit,
}: {
  level: Level
  mirrors: readonly Orientation[]
  lit: boolean
}) {
  const { paths } = traceBeam(level, mirrors)
  const spacing = 5
  const vbW = (level.cols - 1) * spacing + 8
  const vbH = (level.rows - 1) * spacing + 8

  return (
    <svg className="lm-study" viewBox={`-4 -4 ${vbW} ${vbH}`} fill="none" aria-hidden="true">
      {lit &&
        paths.map((branch, idx) => {
          const pts = branch.map(({ row, col }) => `${col * spacing},${row * spacing}`).join(' ')
          return <polyline key={idx} points={pts} className="lm-study-ray" strokeWidth="1.05" />
        })}
      {level.optics.map((optic, i) => {
        const cx = optic.col * spacing
        const cy = optic.row * spacing
        const dy = mirrors[i] === '/' ? -1.4 : 1.4
        return (
          <g key={i}>
            {optic.kind === 'splitter' && (
              <rect
                x={cx - 1.6}
                y={cy - 1.6}
                width="3.2"
                height="3.2"
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="0.65"
              />
            )}
            <path
              d={`M${cx - 1.4} ${cy - dy}l2.8 ${dy * 2}`}
              stroke="currentColor"
              strokeWidth="1.35"
            />
          </g>
        )
      })}
      {level.portals.map((portal) => (
        <g key={portal.id} stroke="currentColor" strokeOpacity="0.6" strokeWidth="0.75">
          <circle cx={portal.a.col * spacing} cy={portal.a.row * spacing} r="1.4" />
          <circle cx={portal.b.col * spacing} cy={portal.b.row * spacing} r="1.4" />
        </g>
      ))}
      <circle
        cx={level.emitter.col * spacing}
        cy={level.emitter.row * spacing}
        r="1.25"
        fill="currentColor"
      />
      {level.targets.map((target, idx) => (
        <circle
          key={idx}
          cx={target.col * spacing}
          cy={target.row * spacing}
          r="1.65"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      ))}
    </svg>
  )
}
