/**
 * Lazy, session-scoped approximate geolocation reader (`/agent/v1/geo`).
 *
 * Imported ONLY from `src/lib/analytics-write.ts` (behind a dynamic `import()`),
 * so it adds zero bytes to the home page's 4 static chunks and never fires for
 * bots, local previews, `/admin`, or the site owner.
 *
 * Calls `/agent/v1/geo` at most once per browser tab session, caches the coarse
 * `{ country, countryCode, region, regionCode, city }` payload in
 * `sessionStorage`, and falls back silently to timezone-based country on any
 * error or timeout.
 */

export interface SessionEdgeGeo {
  country?: string
  countryCode?: string
  region?: string
  regionCode?: string
  city?: string
}

const GEO_SESSION_KEY = 'mb-session-geo'
const GEO_ENDPOINT = '/agent/v1/geo'
const GEO_TIMEOUT_MS = 500

let inFlight: Promise<SessionEdgeGeo | null> | null = null

function cleanField(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, maxLen) : undefined
}

function sanitizeGeo(raw: unknown): SessionEdgeGeo {
  if (!raw || typeof raw !== 'object') return {}
  const data = raw as Record<string, unknown>
  const country = cleanField(data.country, 80)
  const countryCode = cleanField(data.countryCode, 8)?.toUpperCase()
  const region = cleanField(data.region, 80)
  const regionCode = cleanField(data.regionCode, 16)
  const city = cleanField(data.city, 80)
  return {
    ...(country ? { country } : {}),
    ...(countryCode ? { countryCode } : {}),
    ...(region ? { region } : {}),
    ...(regionCode ? { regionCode } : {}),
    ...(city ? { city } : {}),
  }
}

function readCachedGeo(): { hit: boolean; value: SessionEdgeGeo | null } {
  try {
    const raw = sessionStorage.getItem(GEO_SESSION_KEY)
    if (raw === null) return { hit: false, value: null }
    const parsed = sanitizeGeo(JSON.parse(raw))
    return {
      hit: true,
      value: Object.keys(parsed).length > 0 ? parsed : null,
    }
  } catch {
    return { hit: false, value: null }
  }
}

function writeCachedGeo(geo: SessionEdgeGeo): void {
  try {
    sessionStorage.setItem(GEO_SESSION_KEY, JSON.stringify(geo))
  } catch {
    /* ignore storage errors in restricted browsing modes */
  }
}

/** Test-only reset for in-flight deduplication between Vitest cases. */
export function _resetEdgeGeoCacheForTests(): void {
  inFlight = null
}

/**
 * Fetches coarse edge geolocation at most once per session.
 * Returns `null` when unavailable so callers keep their timezone fallback.
 */
export async function resolveSessionEdgeGeo(options: {
  fetchImpl?: typeof fetch
  timeoutMs?: number
} = {}): Promise<SessionEdgeGeo | null> {
  if (typeof window === 'undefined') return null

  const cached = readCachedGeo()
  if (cached.hit) return cached.value

  if (inFlight) return inFlight

  const fetchFn = options.fetchImpl ?? globalThis.fetch
  if (typeof fetchFn !== 'function') return null

  const timeoutMs = options.timeoutMs ?? GEO_TIMEOUT_MS
  const task = (async (): Promise<SessionEdgeGeo | null> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : undefined
    try {
      const response = await fetchFn(GEO_ENDPOINT, {
        method: 'GET',
        credentials: 'omit',
        headers: { accept: 'application/json' },
        ...(controller ? { signal: controller.signal } : {}),
      })
      if (!response.ok) {
        writeCachedGeo({})
        return null
      }
      const parsed = sanitizeGeo(await response.json())
      writeCachedGeo(parsed)
      return Object.keys(parsed).length > 0 ? parsed : null
    } catch {
      writeCachedGeo({})
      return null
    } finally {
      if (timer !== undefined) window.clearTimeout(timer)
      inFlight = null
    }
  })()

  inFlight = task
  return task
}
