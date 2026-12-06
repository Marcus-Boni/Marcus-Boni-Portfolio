import { traceBeam, type Level, type Orientation } from './optics'

export interface SolveResult {
  solvable: boolean
  minTurns: number
  /** Orientations achieving `minTurns`, or null if unsolvable (or > maxRotatable). */
  solution: Orientation[] | null
  /** Indices of optics in `level.optics` that differ from `from`. */
  changedIndices: number[]
  /** Number of distinct winning configurations explored within the budget. */
  solutionCount?: number
}

const MAX_ROTATABLE = 14

function applyFlipMask(
  base: readonly Orientation[],
  rotatable: readonly number[],
  mask: number,
): Orientation[] {
  const next = [...base]
  for (let bit = 0; bit < rotatable.length; bit++) {
    if (mask & (1 << bit)) {
      const idx = rotatable[bit]
      next[idx] = next[idx] === '/' ? '\\' : '/'
    }
  }
  return next
}

/**
 * Exact minimum-turn solver using Gosper's hack to enumerate flip masks in
 * strictly increasing Hamming weight (0, 1, 2, …). Because mirror rotations
 * are commuting involutions, the first winning mask encountered is guaranteed
 * to be a true shortest path from `from`.
 */
export function solveLevel(
  level: Level,
  from: readonly Orientation[] = level.initial,
  options?: { maxDepth?: number },
): SolveResult {
  if (level.targets.length === 0) {
    return { solvable: false, minTurns: Infinity, solution: null, changedIndices: [] }
  }

  const rotatable: number[] = []
  for (let i = 0; i < level.optics.length; i++) {
    if (!level.optics[i].fixed) rotatable.push(i)
  }

  if (traceBeam(level, from).outcome === 'target') {
    return { solvable: true, minTurns: 0, solution: [...from], changedIndices: [] }
  }

  const n = rotatable.length
  if (n === 0 || n > MAX_ROTATABLE) {
    return { solvable: false, minTurns: Infinity, solution: null, changedIndices: [] }
  }

  const limit = 1 << n
  const maxK = Math.min(n, options?.maxDepth ?? n)

  for (let k = 1; k <= maxK; k++) {
    let mask = (1 << k) - 1
    while (mask < limit) {
      const candidate = applyFlipMask(from, rotatable, mask)
      if (traceBeam(level, candidate).outcome === 'target') {
        const changedIndices: number[] = []
        for (let bit = 0; bit < n; bit++) {
          if (mask & (1 << bit)) changedIndices.push(rotatable[bit])
        }
        return {
          solvable: true,
          minTurns: k,
          solution: candidate,
          changedIndices,
        }
      }
      // Gosper's hack: next integer with the same popcount k.
      const c = mask & -mask
      const r = mask + c
      mask = (((r ^ mask) >>> 2) / c) | r
    }
  }

  return { solvable: false, minTurns: Infinity, solution: null, changedIndices: [] }
}

/**
 * Returns the single best optic index to rotate next from the current board
 * state so the player stays on a mathematically optimal path. Prefers an optic
 * that is already struck by the active beam for immediate visual clarity.
 */
export function getOptimalHint(
  level: Level,
  current: readonly Orientation[],
): number | null {
  const result = solveLevel(level, current)
  if (!result.solvable || result.changedIndices.length === 0) return null

  const lit = new Set(traceBeam(level, current).litOptics)
  const litMatch = result.changedIndices.find((idx) => lit.has(idx))
  return litMatch ?? result.changedIndices[0]
}
