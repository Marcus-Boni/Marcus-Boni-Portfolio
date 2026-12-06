import { describe, expect, it } from 'vitest'

import { encodeCircuit, decodeCircuit } from '../src/arcade/codec'
import { generateDailyLevel, buildDailyShareCard } from '../src/arcade/daily'
import { levels, rotateMirror, traceBeam, type Level, type Orientation } from '../src/arcade/optics'
import { getOptimalHint, solveLevel } from '../src/arcade/solver'

describe('optics campaign (8 handcrafted circuits across 3 chapters)', () => {
  it.each(levels.map((level, i) => ({ level, number: i + 1 })))(
    'stage $number ($level.id) has valid coordinates, reachable targets, and exact mathematical par',
    ({ level, number }) => {
      const portalCells = level.portals.flatMap((portal) => [portal.a, portal.b])
      const pieces = [
        level.emitter,
        ...level.targets,
        ...level.optics,
        ...level.blockers,
        ...portalCells,
      ]
      expect(level.cols).toBeLessThanOrEqual(6)
      expect(level.rows).toBeLessThanOrEqual(5)
      expect(level.targets.length).toBeGreaterThanOrEqual(1)
      expect(new Set(pieces.map(({ row, col }) => row * level.cols + col)).size).toBe(pieces.length)

      for (const { row, col } of pieces) {
        expect(row).toBeGreaterThanOrEqual(0)
        expect(row).toBeLessThan(level.rows)
        expect(col).toBeGreaterThanOrEqual(0)
        expect(col).toBeLessThan(level.cols)
      }

      expect(level.initial).toHaveLength(level.optics.length)
      expect(traceBeam(level, level.initial).outcome).not.toBe('target')

      // Ensure naive full inversion doesn't trivially solve stages 3+.
      if (number >= 3 && number !== 4) {
        const inverted = level.initial.map((value, idx): Orientation =>
          level.optics[idx].fixed ? value : value === '/' ? '\\' : '/',
        )
        expect(traceBeam(level, inverted).outcome).not.toBe('target')
      }

      const solved = solveLevel(level, level.initial)
      expect(solved.solvable).toBe(true)
      expect(solved.minTurns).toBe(level.par)
      expect(solved.solution).not.toBeNull()

      const winTrace = traceBeam(level, solved.solution!)
      expect(winTrace.outcome).toBe('target')
      expect(winTrace.litTargets).toHaveLength(level.targets.length)
      // Every optic on the bench participates in the winning circuit.
      expect(winTrace.litOptics).toHaveLength(level.optics.length)
      // Every fiber coupler on the bench carries live light in the winning circuit.
      expect(winTrace.litPortals).toHaveLength(level.portals.length)

      // Optimal hint always strictly reduces the shortest distance by 1.
      const hint = getOptimalHint(level, level.initial)
      expect(hint).not.toBeNull()
      const afterHint = rotateMirror(level.initial, hint!, level.optics)
      expect(solveLevel(level, afterHint).minTurns).toBe(level.par - 1)
    },
  )

  it('traces mirror turns, respects fixed optics, and detects closed reflection cavities', () => {
    const first = levels[0]
    expect(traceBeam(first, first.initial).paths[0].at(-1)).toEqual({ row: 3.5, col: 3 })
    const rotated = rotateMirror(first.initial, 0, first.optics)
    expect(traceBeam(first, rotated).outcome).toBe('target')
    expect(rotateMirror(rotated, 0, first.optics)).toEqual(first.initial)
    expect(traceBeam(levels[1], levels[1].initial).outcome).toBe('blocked')

    // Fixed mirror cannot be rotated.
    const twin = levels[6]
    const fixedIdx = twin.optics.findIndex((o) => o.fixed)
    expect(fixedIdx).toBeGreaterThanOrEqual(0)
    expect(rotateMirror(twin.initial, fixedIdx, twin.optics)).toEqual(twin.initial)

    // Closed cavity terminates cleanly with outcome 'loop'.
    const circuit: Level = {
      id: 'loop-test',
      chapter: 1,
      rows: 3,
      cols: 3,
      emitter: { row: 1, col: 0, direction: 'up' },
      targets: [{ row: 1, col: 1 }],
      optics: [
        { row: 0, col: 0, kind: 'mirror' },
        { row: 0, col: 2, kind: 'mirror' },
        { row: 2, col: 2, kind: 'mirror' },
        { row: 2, col: 0, kind: 'mirror' },
      ],
      initial: ['/', '\\', '/', '\\'],
      blockers: [],
      portals: [],
      par: 0,
    }
    const trace = traceBeam(circuit, circuit.initial)
    expect(trace.outcome).toBe('loop')
    expect(trace.hasLoop).toBe(true)
    expect(trace.paths[0]).toHaveLength(9)
  })
})

describe('deterministic daily signal generator', () => {
  it('generates reproducible, guaranteed-solvable daily circuits with valid par', () => {
    const d1 = generateDailyLevel('2026-11-30')
    const d1Again = generateDailyLevel('2026-11-30')
    const d2 = generateDailyLevel('2026-12-01')

    expect(d1).toEqual(d1Again)
    expect(d1.id).toBe('daily-2026-11-30')
    expect(d2.id).toBe('daily-2026-12-01')

    for (const key of ['2026-11-30', '2026-12-01', '2026-12-15', '2027-01-01']) {
      const daily = generateDailyLevel(key)
      expect(traceBeam(daily, daily.initial).outcome).not.toBe('target')
      const solved = solveLevel(daily, daily.initial)
      expect(solved.solvable).toBe(true)
      expect(solved.minTurns).toBe(daily.par)
      expect(daily.par).toBeGreaterThanOrEqual(3)
      expect(daily.par).toBeLessThanOrEqual(5)
    }

    const card = buildDailyShareCard('pt', '2026-11-30', 4, 4, 6, false)
    expect(card).toContain('2026-11-30')
    expect(card).toContain('TRAJETO ÓTIMO')
  })
})

describe('custom circuit URL codec', () => {
  it('round-trips arbitrary circuits cleanly and rejects tampered tokens', () => {
    const sample = levels[7]
    const token = encodeCircuit(sample)
    const decoded = decodeCircuit(token)
    expect(decoded).not.toBeNull()
    expect(decoded!.rows).toBe(sample.rows)
    expect(decoded!.cols).toBe(sample.cols)
    expect(decoded!.emitter).toEqual(sample.emitter)
    expect(decoded!.targets).toEqual(sample.targets)
    expect(decoded!.optics).toEqual(sample.optics)
    expect(decoded!.portals).toEqual(sample.portals)
    expect(decoded!.par).toBe(sample.par)

    expect(decodeCircuit('')).toBeNull()
    expect(decodeCircuit('not-valid-base64!!!')).toBeNull()
  })
})
