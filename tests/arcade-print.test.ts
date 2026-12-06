import { describe, expect, it } from 'vitest'
import { levels, traceBeam } from '@/arcade/optics'
import { buildSignalPrint } from '@/arcade/signalPrint'
import { solveLevel } from '@/arcade/solver'

const solutions = levels.map((level) => {
  const result = solveLevel(level, level.initial)
  if (!result.solvable || !result.solution) {
    throw new Error(`Level ${level.id} has no reachable solution`)
  }
  return result.solution
})

describe('earned arcade print', () => {
  it('engraves all 8 multi-branch paths and turn counts in both languages and paper editions', () => {
    const scores = levels.map((level, index) => level.par + (index % 2))
    const ptDark = buildSignalPrint('pt', scores, solutions, 'dark')
    const enLight = buildSignalPrint('en', scores, solutions, 'light')

    expect(ptDark).toContain('Atlas de luz')
    expect(enLight).toContain('Atlas of light')
    expect(ptDark).toContain('color-scheme:dark')
    expect(enLight).toContain('color-scheme:light')
    expect(ptDark).toContain('#splitter-mount')
    expect(ptDark).toContain('#portal')

    for (const [i, level] of levels.entries()) {
      const trace = traceBeam(level, solutions[i])
      for (const branch of trace.paths) {
        const points = branch.map(({ row, col }) => `${col},${row}`).join(' ')
        expect(ptDark).toContain(`<polyline points="${points}"`)
      }
      expect(enLight).toContain(`>${scores[i]} ${scores[i] === 1 ? 'turn' : 'turns'}<`)
    }
    expect(enLight).toContain(`in ${scores.reduce((sum, score) => sum + score, 0)} turns`)
  })

  it('requires a complete set of solved levels', () => {
    const scores = levels.map((level) => level.par)
    expect(() => buildSignalPrint('pt', scores.slice(1), solutions)).toThrow()
    expect(() => buildSignalPrint('pt', scores, [levels[0].initial, ...solutions.slice(1)])).toThrow()
    expect(() => buildSignalPrint('pt', scores, [[], ...solutions.slice(1)])).toThrow()
  })
})
