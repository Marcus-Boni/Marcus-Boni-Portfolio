/**
 * Privacy-preserving approximate geolocation endpoint (`/agent/v1/geo`).
 *
 * Reads only coarse geographic fields from Netlify's edge `context.geo`
 * (country, subdivision/state, and city). Never returns or logs the visitor's
 * IP address, postal code, or latitude/longitude coordinates.
 *
 * Called at most once per real browser session (cached in `sessionStorage`,
 * lazy-loaded inside `src/lib/analytics-write.ts` so the home page keeps its
 * exact 4 static chunks).
 */

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\x00-\x1f\x7f]/g

export interface NetlifyGeoInput {
  city?: string
  country?: {
    code?: string
    name?: string
  }
  subdivision?: {
    code?: string
    name?: string
  }
}

export interface EdgeGeoPayload {
  country?: string
  countryCode?: string
  region?: string
  regionCode?: string
  city?: string
}

function cleanField(raw: string | undefined, maxLen: number): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.replace(CONTROL_CHARS_RE, '').trim()
  if (!trimmed) return undefined
  return trimmed.slice(0, maxLen)
}

/** Extracts only coarse location labels — never IP, postal code, or coordinates. */
export function extractEdgeGeo(geo?: NetlifyGeoInput): EdgeGeoPayload {
  if (!geo) return {}
  const country = cleanField(geo.country?.name, 80)
  const countryCode = cleanField(geo.country?.code, 8)?.toUpperCase()
  const region = cleanField(geo.subdivision?.name, 80)
  const regionCode = cleanField(geo.subdivision?.code, 16)
  const city = cleanField(geo.city, 80)

  return {
    ...(country ? { country } : {}),
    ...(countryCode ? { countryCode } : {}),
    ...(region ? { region } : {}),
    ...(regionCode ? { regionCode } : {}),
    ...(city ? { city } : {}),
  }
}

const TRUSTED_ORIGINS = new Set([
  'https://marcusboni.com.br',
  'https://www.marcusboni.com.br',
])

function isTrustedOrigin(origin: string, requestUrl: URL): boolean {
  if (origin === requestUrl.origin) return true
  if (TRUSTED_ORIGINS.has(origin)) return true
  try {
    const parsed = new URL(origin)
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.netlify.app')
    )
  } catch {
    return false
  }
}

export function handleEdgeGeo(request: Request, geo?: NetlifyGeoInput): Response {
  const baseHeaders: Record<string, string> = {
    'Cache-Control': 'private, no-store',
    'Netlify-CDN-Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, {
      status: 405,
      headers: {
        ...baseHeaders,
        Allow: 'GET, HEAD',
      },
    })
  }

  const requestUrl = new URL(request.url)
  const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase()
  if (secFetchSite === 'cross-site') {
    return new Response(JSON.stringify({ error: 'forbidden' }), {
      status: 403,
      headers: {
        ...baseHeaders,
        'Content-Type': 'application/json; charset=utf-8',
      },
    })
  }

  const origin = request.headers.get('origin')?.trim()
  if (origin && !isTrustedOrigin(origin, requestUrl)) {
    return new Response(JSON.stringify({ error: 'forbidden' }), {
      status: 403,
      headers: {
        ...baseHeaders,
        'Content-Type': 'application/json; charset=utf-8',
      },
    })
  }

  const payload = extractEdgeGeo(geo)
  const body = request.method === 'HEAD' ? null : JSON.stringify(payload)
  return new Response(body, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Type': 'application/json; charset=utf-8',
    },
  })
}
