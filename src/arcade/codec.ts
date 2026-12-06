import { type Direction, type Level, type Optic, type Orientation, type PortalPair } from './optics'
import { solveLevel } from './solver'

/**
 * Compact URL codec for sharing custom optical circuits built in Bench Lab
 * (`/arcade?c=<token>`). Encodes rows, cols, emitter, targets, optics,
 * blockers, and portals as a compact URL-safe JSON/Base64URL payload with
 * strict structural validation on decode.
 */

interface CompactPayload {
  v: 1
  r: number
  c: number
  e: [number, number, 'u' | 'r' | 'd' | 'l']
  t: [number, number][]
  o: [number, number, 'm' | 's', '/' | '\\', 0 | 1][]
  b: [number, number][]
  p: ['α' | 'β', number, number, number, number][]
}

const dirToShort: Record<Direction, 'u' | 'r' | 'd' | 'l'> = {
  up: 'u',
  right: 'r',
  down: 'd',
  left: 'l',
}

const shortToDir: Record<'u' | 'r' | 'd' | 'l', Direction> = {
  u: 'up',
  r: 'right',
  d: 'down',
  l: 'left',
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeCircuit(level: Level): string {
  const payload: CompactPayload = {
    v: 1,
    r: level.rows,
    c: level.cols,
    e: [level.emitter.row, level.emitter.col, dirToShort[level.emitter.direction]],
    t: level.targets.map((target) => [target.row, target.col]),
    o: level.optics.map((optic, i) => [
      optic.row,
      optic.col,
      optic.kind === 'splitter' ? 's' : 'm',
      level.initial[i] ?? '/',
      optic.fixed ? 1 : 0,
    ]),
    b: level.blockers.map((blocker) => [blocker.row, blocker.col]),
    p: level.portals.map((portal) => [
      portal.id,
      portal.a.row,
      portal.a.col,
      portal.b.row,
      portal.b.col,
    ]),
  }
  return toBase64Url(JSON.stringify(payload))
}

export function decodeCircuit(token: string): Level | null {
  try {
    if (!token || token.length > 2048) return null
    const raw = JSON.parse(fromBase64Url(token)) as Partial<CompactPayload>
    if (raw.v !== 1) return null
    if (!Number.isInteger(raw.r) || !Number.isInteger(raw.c)) return null
    const rows = raw.r!
    const cols = raw.c!
    if (rows < 3 || rows > 6 || cols < 3 || cols > 7) return null

    const inBounds = (row: unknown, col: unknown): row is number =>
      Number.isInteger(row) &&
      Number.isInteger(col) &&
      (row as number) >= 0 &&
      (row as number) < rows &&
      (col as number) >= 0 &&
      (col as number) < cols

    if (!Array.isArray(raw.e) || raw.e.length !== 3) return null
    const [er, ec, ed] = raw.e
    if (!inBounds(er, ec) || !(ed in shortToDir)) return null

    const used = new Set<string>([`${er},${ec}`])
    const claim = (row: number, col: number): boolean => {
      const k = `${row},${col}`
      if (used.has(k)) return false
      used.add(k)
      return true
    }

    const targets: { row: number; col: number }[] = []
    if (!Array.isArray(raw.t) || raw.t.length === 0 || raw.t.length > 4) return null
    for (const pair of raw.t) {
      if (!Array.isArray(pair) || pair.length !== 2 || !inBounds(pair[0], pair[1])) return null
      if (!claim(pair[0], pair[1])) return null
      targets.push({ row: pair[0], col: pair[1] })
    }

    const optics: Optic[] = []
    const initial: Orientation[] = []
    if (!Array.isArray(raw.o) || raw.o.length > 14) return null
    for (const item of raw.o) {
      if (!Array.isArray(item) || item.length !== 5 || !inBounds(item[0], item[1])) return null
      if ((item[2] !== 'm' && item[2] !== 's') || (item[3] !== '/' && item[3] !== '\\')) return null
      if (!claim(item[0], item[1])) return null
      optics.push({
        row: item[0],
        col: item[1],
        kind: item[2] === 's' ? 'splitter' : 'mirror',
        ...(item[4] === 1 ? { fixed: true } : {}),
      })
      initial.push(item[3])
    }

    const blockers: { row: number; col: number }[] = []
    if (!Array.isArray(raw.b)) return null
    for (const pair of raw.b) {
      if (!Array.isArray(pair) || pair.length !== 2 || !inBounds(pair[0], pair[1])) return null
      if (!claim(pair[0], pair[1])) return null
      blockers.push({ row: pair[0], col: pair[1] })
    }

    const portals: PortalPair[] = []
    if (!Array.isArray(raw.p) || raw.p.length > 2) return null
    for (const item of raw.p) {
      if (
        !Array.isArray(item) ||
        item.length !== 5 ||
        (item[0] !== 'α' && item[0] !== 'β') ||
        !inBounds(item[1], item[2]) ||
        !inBounds(item[3], item[4])
      ) {
        return null
      }
      if (!claim(item[1], item[2]) || !claim(item[3], item[4])) return null
      portals.push({
        id: item[0],
        a: { row: item[1], col: item[2] },
        b: { row: item[3], col: item[4] },
      })
    }

    const base: Level = {
      id: 'custom-circuit',
      chapter: 3,
      rows,
      cols,
      emitter: { row: er, col: ec, direction: shortToDir[ed] },
      targets,
      optics,
      initial,
      blockers,
      portals,
      par: 0,
    }
    const solved = solveLevel(base, initial)
    return { ...base, par: solved.solvable ? solved.minTurns : 0 }
  } catch {
    return null
  }
}
