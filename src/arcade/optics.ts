export type Cell = { row: number; col: number }
export type Direction = 'up' | 'right' | 'down' | 'left'
export type Orientation = '/' | '\\'
export type OpticKind = 'mirror' | 'splitter'
export type PortalId = 'α' | 'β'

export interface Optic {
  row: number
  col: number
  kind: OpticKind
  /** Bolted reference optics cannot be rotated by the player. */
  fixed?: boolean
}

export interface PortalPair {
  id: PortalId
  a: Cell
  b: Cell
}

export interface Level {
  id: string
  chapter: 1 | 2 | 3
  rows: number
  cols: number
  emitter: Cell & { direction: Direction }
  targets: Cell[]
  optics: Optic[]
  /** Initial orientations matching `optics` (length === optics.length). */
  initial: Orientation[]
  blockers: Cell[]
  portals: PortalPair[]
  par: number
}

export type SegmentEnd = 'target' | 'edge' | 'blocked' | 'loop' | 'portal' | 'split' | 'merged'

export interface BeamBranch {
  id: number
  depth: number
  path: Cell[]
  endsAt: SegmentEnd
}

export interface BeamTrace {
  branches: BeamBranch[]
  /** Flattened polylines for SVG / Canvas / print rendering. */
  paths: Cell[][]
  litTargets: Cell[]
  litOptics: number[]
  litPortals: number[]
  blockerHits: Cell[]
  reflections: number
  pathLength: number
  hasLoop: boolean
  outcome: 'target' | 'partial' | 'blocked' | 'edge' | 'loop'
}

const cell = (row: number, col: number): Cell => ({ row, col })
const mirror = (row: number, col: number, fixed = false): Optic =>
  fixed ? { row, col, kind: 'mirror', fixed: true } : { row, col, kind: 'mirror' }
const splitter = (row: number, col: number): Optic => ({ row, col, kind: 'splitter' })

export const levels: Level[] = [
  // ── Chapter I · Reflection ──────────────────────────────────────────────
  {
    id: 'first-deflection',
    chapter: 1,
    rows: 4,
    cols: 5,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [cell(0, 3)],
    optics: [mirror(2, 3)],
    initial: ['\\'],
    blockers: [],
    portals: [],
    par: 1,
  },
  {
    id: 'double-reflection',
    chapter: 1,
    rows: 5,
    cols: 5,
    emitter: { row: 0, col: 1, direction: 'down' },
    targets: [cell(1, 4)],
    optics: [mirror(3, 1), mirror(3, 4)],
    initial: ['/', '\\'],
    blockers: [cell(3, 0)],
    portals: [],
    par: 2,
  },
  {
    id: 'blind-spot',
    chapter: 1,
    rows: 5,
    cols: 5,
    emitter: { row: 4, col: 0, direction: 'right' },
    targets: [cell(0, 4)],
    optics: [mirror(1, 1), mirror(1, 3), mirror(3, 1), mirror(3, 4), mirror(4, 3)],
    initial: ['/', '/', '/', '/', '\\'],
    blockers: [cell(3, 0), cell(0, 1)],
    portals: [],
    par: 3,
  },

  // ── Chapter II · Bifurcation ────────────────────────────────────────────
  {
    id: 'beam-split',
    chapter: 2,
    rows: 5,
    cols: 6,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [cell(0, 2), cell(4, 1)],
    optics: [splitter(2, 2), mirror(2, 4), mirror(4, 4)],
    initial: ['\\', '/', '\\'],
    blockers: [cell(0, 4)],
    portals: [],
    par: 3,
  },
  {
    id: 'crosslight',
    chapter: 2,
    rows: 5,
    cols: 6,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [cell(4, 3), cell(3, 5)],
    optics: [splitter(2, 1), mirror(2, 5), mirror(0, 5), mirror(0, 3), mirror(3, 1)],
    initial: ['/', '\\', '\\', '\\', '\\'],
    blockers: [cell(0, 1), cell(4, 5)],
    portals: [],
    par: 3,
  },

  // ── Chapter III · Resonance ─────────────────────────────────────────────
  {
    id: 'fiber-bridge',
    chapter: 3,
    rows: 5,
    cols: 6,
    emitter: { row: 4, col: 0, direction: 'right' },
    targets: [cell(3, 3)],
    optics: [mirror(4, 1), mirror(0, 3), mirror(0, 5), mirror(3, 5)],
    initial: ['\\', '\\', '/', '/'],
    blockers: [cell(0, 2), cell(1, 2), cell(2, 2), cell(3, 2), cell(4, 2)],
    portals: [{ id: 'α', a: cell(1, 1), b: cell(1, 3) }],
    par: 3,
  },
  {
    id: 'twin-cavity',
    chapter: 3,
    rows: 5,
    cols: 6,
    emitter: { row: 0, col: 0, direction: 'down' },
    targets: [cell(1, 1), cell(4, 0)],
    optics: [
      mirror(2, 0),
      splitter(2, 2),
      mirror(3, 4),
      mirror(3, 1),
      mirror(2, 5, true),
      mirror(0, 5),
    ],
    initial: ['/', '/', '\\', '\\', '/', '/'],
    blockers: [cell(0, 2), cell(4, 4)],
    portals: [{ id: 'α', a: cell(4, 2), b: cell(0, 4) }],
    par: 4,
  },
  {
    id: 'final-resonance',
    chapter: 3,
    rows: 5,
    cols: 6,
    emitter: { row: 2, col: 0, direction: 'right' },
    targets: [cell(0, 5), cell(1, 0), cell(4, 0)],
    optics: [
      splitter(2, 1),
      mirror(0, 1),
      mirror(4, 5),
      splitter(2, 3),
      mirror(2, 4),
      mirror(1, 4),
      mirror(4, 3),
    ],
    initial: ['\\', '/', '\\', '/', '/', '/', '\\'],
    blockers: [cell(3, 1), cell(0, 3)],
    portals: [{ id: 'α', a: cell(0, 2), b: cell(4, 4) }],
    par: 5,
  },
]

const steps: Record<Direction, Cell> = {
  up: cell(-1, 0),
  right: cell(0, 1),
  down: cell(1, 0),
  left: cell(0, -1),
}

export const reflections: Record<Orientation, Record<Direction, Direction>> = {
  '/': { up: 'right', right: 'up', down: 'left', left: 'down' },
  '\\': { up: 'left', right: 'down', down: 'right', left: 'up' },
}

export const sameCell = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col

export function rotateMirror(
  orientations: readonly Orientation[],
  index: number,
  optics?: readonly Optic[],
): Orientation[] {
  if (optics?.[index]?.fixed) return [...orientations]
  return orientations.map((value, i) => (i === index ? (value === '/' ? '\\' : '/') : value))
}

interface QueuedRay {
  row: number
  col: number
  direction: Direction
  depth: number
  ancestors: Set<string>
}

export function traceBeam(level: Level, orientations: readonly Orientation[]): BeamTrace {
  const branches: BeamBranch[] = []
  const globalVisited = new Set<string>()
  const litTargetIndices = new Set<number>()
  const litOpticIndices = new Set<number>()
  const litPortalIndices = new Set<number>()
  const blockerHitKeys = new Set<string>()
  const blockerHits: Cell[] = []
  let reflectionsCount = 0
  let pathLength = 0
  let hasLoop = false

  const queue: QueuedRay[] = [
    {
      row: level.emitter.row,
      col: level.emitter.col,
      direction: level.emitter.direction,
      depth: 0,
      ancestors: new Set<string>(),
    },
  ]

  let nextBranchId = 0
  const maxBranches = Math.max(16, level.rows * level.cols * 4)

  while (queue.length > 0 && branches.length < maxBranches) {
    const start = queue.shift()!
    let { row, col, direction } = start
    const path: Cell[] = [cell(row, col)]
    const localVisited = new Set<string>(start.ancestors)
    let endsAt: SegmentEnd

    while (true) {
      const rayKey = `${row},${col},${direction}`
      if (localVisited.has(rayKey)) {
        hasLoop = true
        endsAt = 'loop'
        break
      }
      if (globalVisited.has(rayKey)) {
        endsAt = 'merged'
        break
      }
      localVisited.add(rayKey)
      globalVisited.add(rayKey)

      const step = steps[direction]
      row += step.row
      col += step.col

      if (row < 0 || row >= level.rows || col < 0 || col >= level.cols) {
        path.push(cell(row - step.row / 2, col - step.col / 2))
        pathLength += 0.5
        endsAt = 'edge'
        break
      }

      const next = cell(row, col)
      path.push(next)
      pathLength += 1

      // Photodiode receiver absorbs the signal and locks.
      const targetIndex = level.targets.findIndex((target) => sameCell(next, target))
      if (targetIndex !== -1) {
        litTargetIndices.add(targetIndex)
        endsAt = 'target'
        break
      }

      // Carbon baffle absorbs the ray and records impact for VFX.
      if (level.blockers.some((blocker) => sameCell(next, blocker))) {
        const hitKey = `${next.row},${next.col}`
        if (!blockerHitKeys.has(hitKey)) {
          blockerHitKeys.add(hitKey)
          blockerHits.push(next)
        }
        endsAt = 'blocked'
        break
      }

      // Fiber coupler teleports ray to twin port preserving direction.
      const portalIndex = level.portals.findIndex(
        (portal) => sameCell(next, portal.a) || sameCell(next, portal.b),
      )
      if (portalIndex !== -1) {
        const portal = level.portals[portalIndex]
        const exit = sameCell(next, portal.a) ? portal.b : portal.a
        litPortalIndices.add(portalIndex)
        endsAt = 'portal'
        queue.push({
          row: exit.row,
          col: exit.col,
          direction,
          depth: start.depth + 1,
          ancestors: new Set(localVisited),
        })
        break
      }

      // Mirror or semi-silvered Beam Splitter.
      const opticIndex = level.optics.findIndex((optic) => sameCell(next, optic))
      if (opticIndex !== -1) {
        const optic = level.optics[opticIndex]
        const orientation = orientations[opticIndex]
        litOpticIndices.add(opticIndex)
        reflectionsCount += 1

        if (optic.kind === 'mirror') {
          direction = reflections[orientation][direction]
        } else {
          // Beam splitter: transmit straight along current branch, reflect into spawned branch.
          const reflected = reflections[orientation][direction]
          queue.push({
            row: next.row,
            col: next.col,
            direction: reflected,
            depth: start.depth + 1,
            ancestors: new Set(localVisited),
          })
          // Current ray continues straight in `direction`.
        }
      }
    }

    if (path.length > 1) {
      branches.push({
        id: nextBranchId++,
        depth: start.depth,
        path,
        endsAt,
      })
    }
  }

  const litTargets = [...litTargetIndices].sort((a, b) => a - b).map((i) => level.targets[i])
  const allTargetsLit = level.targets.length > 0 && litTargets.length === level.targets.length

  let outcome: BeamTrace['outcome']
  if (allTargetsLit) {
    outcome = 'target'
  } else if (litTargets.length > 0) {
    outcome = 'partial'
  } else if (hasLoop) {
    outcome = 'loop'
  } else if (blockerHits.length > 0) {
    outcome = 'blocked'
  } else {
    outcome = 'edge'
  }

  return {
    branches,
    paths: branches.map((branch) => branch.path),
    litTargets,
    litOptics: [...litOpticIndices].sort((a, b) => a - b),
    litPortals: [...litPortalIndices].sort((a, b) => a - b),
    blockerHits,
    reflections: reflectionsCount,
    pathLength: Math.round(pathLength * 10) / 10,
    hasLoop,
    outcome,
  }
}
