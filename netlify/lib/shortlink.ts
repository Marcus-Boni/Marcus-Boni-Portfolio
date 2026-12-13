import { lookupShortLink, type EdgeShortLink, type ShortLinkLookup } from './firestore.ts'
import {
  buildShortLinkDestination,
  extractShortLinkSlug,
} from './shortlink-rules.ts'

/**
 * First-party short-link redirector (`/r/:slug`).
 *
 * Resolves `short_links/{slug}` in Firestore via REST and answers `302 Found`
 * pointing strictly to an allowlisted internal portfolio route with its UTM
 * attribution parameters attached. Any invalid slug, missing document,
 * disallowed target, or transient Firestore outage falls back safely to `/`.
 */

export interface ShortLinkHandlerOptions {
  lookup?: (slug: string) => Promise<ShortLinkLookup>
}

function redirectHeaders(location: string): Record<string, string> {
  return {
    Location: location,
    'Cache-Control': 'no-store',
    'Netlify-CDN-Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  }
}

function safeRedirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: redirectHeaders(location),
  })
}

export async function handleShortLink(
  request: Request,
  options: ShortLinkHandlerOptions = {},
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, {
      status: 405,
      headers: {
        Allow: 'GET, HEAD',
        'Cache-Control': 'no-store',
        'Netlify-CDN-Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  const url = new URL(request.url)
  const fallback = new URL('/', url.origin).toString()
  const slug = extractShortLinkSlug(url.pathname)
  if (!slug) {
    return safeRedirect(fallback)
  }

  const lookup = options.lookup ?? lookupShortLink
  let result: ShortLinkLookup
  try {
    result = await lookup(slug)
  } catch {
    return safeRedirect(fallback)
  }

  if (result.state !== 'found') {
    return safeRedirect(fallback)
  }

  const location = buildShortLinkDestination(result.link, url.origin)
  return safeRedirect(location)
}

export type { EdgeShortLink, ShortLinkLookup }
