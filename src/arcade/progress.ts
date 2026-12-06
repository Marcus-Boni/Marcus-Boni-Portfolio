import { levels, traceBeam, type Orientation } from './optics'

export type RecordEntry = { moves: number; mirrors: Orientation[]; optimal?: boolean }
export interface DailyRecord {
  dateKey: string
  moves: number
  par: number
  usedHint: boolean
  streak: number
}

const KEY = 'mb-lumen.records.v2'
const LEGACY_KEY = 'mb-lumen.records.v1'
const DAILY_KEY = 'mb-lumen.daily.v1'

function isValidEntry(stage: number, entry: unknown): entry is RecordEntry {
  const level = levels[stage]
  if (!level || !entry || typeof entry !== 'object') return false
  const rec = entry as Partial<RecordEntry>
  if (!Number.isSafeInteger(rec.moves) || (rec.moves as number) < level.par) return false
  if (!Array.isArray(rec.mirrors) || rec.mirrors.length !== level.optics.length) return false
  if (!rec.mirrors.every((m: unknown) => m === '/' || m === '\\')) return false
  // Respect bolted reference optics so tampered saves cannot rotate fixed hardware.
  for (let i = 0; i < level.optics.length; i++) {
    if (level.optics[i].fixed && rec.mirrors[i] !== level.initial[i]) return false
  }
  return traceBeam(level, rec.mirrors).outcome === 'target'
}

function parseList(raw: string | null): RecordEntry[] {
  if (!raw) return []
  const stored: unknown = JSON.parse(raw)
  if (!Array.isArray(stored)) return []
  const records: RecordEntry[] = []
  for (let i = 0; i < levels.length; i++) {
    const entry = stored[i]
    if (!isValidEntry(i, entry)) break
    records.push({
      moves: entry.moves,
      mirrors: entry.mirrors,
      optimal: entry.moves === levels[i].par,
    })
  }
  return records
}

export function readRecords(): RecordEntry[] {
  try {
    const v2 = parseList(localStorage.getItem(KEY))
    if (v2.length > 0) return v2
    // Migrate compatible prefix (stages 1–3) cleanly from v1 saves.
    return parseList(localStorage.getItem(LEGACY_KEY))
  } catch {
    return []
  }
}

export function saveRecord(previous: RecordEntry[], stage: number, entry: RecordEntry): RecordEntry[] {
  const saved = readRecords()
  const records = [...previous]
  for (const [index, score] of saved.entries()) {
    if (!records[index] || score.moves < records[index].moves) records[index] = score
  }
  const normalized: RecordEntry = {
    moves: entry.moves,
    mirrors: entry.mirrors,
    optimal: entry.moves === levels[stage]?.par,
  }
  if (!records[stage] || normalized.moves < records[stage].moves) {
    records[stage] = normalized
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(records))
  } catch {
    /* Keep the record in memory when storage is unavailable. */
  }
  return records
}

export function readDailyRecord(): DailyRecord | null {
  try {
    const raw = localStorage.getItem(DAILY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<DailyRecord>
    if (
      typeof parsed.dateKey === 'string' &&
      Number.isSafeInteger(parsed.moves) &&
      Number.isSafeInteger(parsed.par) &&
      Number.isSafeInteger(parsed.streak)
    ) {
      return {
        dateKey: parsed.dateKey,
        moves: parsed.moves as number,
        par: parsed.par as number,
        usedHint: Boolean(parsed.usedHint),
        streak: parsed.streak as number,
      }
    }
    return null
  } catch {
    return null
  }
}

function isPreviousDay(prevKey: string, nextKey: string): boolean {
  const prev = new Date(`${prevKey}T12:00:00Z`)
  const next = new Date(`${nextKey}T12:00:00Z`)
  if (Number.isNaN(prev.getTime()) || Number.isNaN(next.getTime())) return false
  const diffDays = Math.round((next.getTime() - prev.getTime()) / 86_400_000)
  return diffDays === 1
}

export function saveDailyRecord(
  dateKey: string,
  moves: number,
  par: number,
  usedHint: boolean,
): DailyRecord {
  const existing = readDailyRecord()
  let streak = 1
  let bestMoves = moves
  let bestHint = usedHint

  if (existing) {
    if (existing.dateKey === dateKey) {
      streak = existing.streak
      if (existing.moves < moves) {
        bestMoves = existing.moves
        bestHint = existing.usedHint
      }
    } else if (isPreviousDay(existing.dateKey, dateKey)) {
      streak = existing.streak + 1
    }
  }

  const record: DailyRecord = {
    dateKey,
    moves: bestMoves,
    par,
    usedHint: bestHint,
    streak,
  }
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify(record))
  } catch {
    /* ignore storage failures */
  }
  return record
}
