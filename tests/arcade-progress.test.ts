import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { rotateMirror, levels } from '../src/arcade/optics'
import { readDailyRecord, readRecords, saveDailyRecord, saveRecord } from '../src/arcade/progress'

const solved = { moves: 1, mirrors: rotateMirror(levels[0].initial, 0, levels[0].optics), optimal: true }
let store: Record<string, string>

beforeEach(() => {
  store = {}
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, value: string) => {
      store[k] = value
    },
  })
})
afterEach(() => vi.unstubAllGlobals())

it('keeps the fastest valid solution across replays and tabs', () => {
  saveRecord([], 0, solved)
  const staleTab = saveRecord([], 0, { ...solved, moves: 3 })
  expect(staleTab).toEqual([solved])
  expect(readRecords()).toEqual([solved])
})

it('retains only the valid completed prefix when stored data is damaged', () => {
  store['mb-lumen.records.v2'] = JSON.stringify([solved, { moves: 2, mirrors: levels[1].initial }])
  expect(readRecords()).toEqual([solved])
  store['mb-lumen.records.v2'] = JSON.stringify([{ ...solved, mirrors: ['x'] }])
  expect(readRecords()).toEqual([])
  store['mb-lumen.records.v2'] = 'invalid json'
  expect(readRecords()).toEqual([])
})

it('can complete a stage in memory when storage writes fail', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {
      throw new Error('Quota exceeded')
    },
  })
  expect(saveRecord([], 0, solved)).toEqual([solved])
})

it('tracks daily signal streaks across consecutive days and preserves best score', () => {
  const day1 = saveDailyRecord('2026-11-29', 4, 4, false)
  expect(day1.streak).toBe(1)
  const day2 = saveDailyRecord('2026-11-30', 5, 3, false)
  expect(day2.streak).toBe(2)
  const day2Retry = saveDailyRecord('2026-11-30', 3, 3, false)
  expect(day2Retry.streak).toBe(2)
  expect(day2Retry.moves).toBe(3)
  expect(readDailyRecord()).toEqual(day2Retry)
})
