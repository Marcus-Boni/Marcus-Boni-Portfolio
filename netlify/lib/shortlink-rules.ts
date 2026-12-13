/**
 * Pure validation and URL-building rules for first-party short links (`/r/:slug`).
 *
 * Shared between the Netlify Edge redirector (`netlify/lib/shortlink.ts`) and
 * the browser/admin layer (`src/lib/shortlinks.ts`) so slug syntax and the
 * anti-open-redirect target allowlist have a single source of truth.
 *
 * Zero Deno globals, zero DOM globals, zero I/O.
 */

export const SITE_ORIGIN = 'https://marcusboni.com.br'

/** Strict slug grammar: 2–32 lowercase ASCII letters, digits, or hyphens. */
export const SHORT_LINK_SLUG_REGEX = /^[a-z0-9-]{2,32}$/

/** Single-segment blog post slug allowed under `/blog/:slug` and `/en/blog/:slug`. */
export const SHORT_LINK_BLOG_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,119}$/

/** Exact static/app portfolio routes permitted as short-link destinations. */
export const ALLOWED_SHORT_LINK_STATIC_TARGETS = [
  '/',
  '/blog',
  '/en/blog',
  '/ask',
  '/en/ask',
  '/about',
  '/contact',
  '/kit/front-end',
  '/en/kit/front-end',
] as const

const ALLOWED_STATIC_TARGET_SET: ReadonlySet<string> = new Set(
  ALLOWED_SHORT_LINK_STATIC_TARGETS,
)

// eslint-disable-next-line no-control-regex
const CONTROL_OR_WHITESPACE_RE = /[\s\x00-\x1f\x7f]/
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\x00-\x1f\x7f]/g

export interface ShortLinkTarget {
  targetPath: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
}

/** Strict validation for short-link slugs (`2–32` chars `[a-z0-9-]`). */
export function isValidShortLinkSlug(slug: string): boolean {
  return typeof slug === 'string' && SHORT_LINK_SLUG_REGEX.test(slug)
}

/**
 * Strict allowlist check preventing open redirects, protocol-relative URLs,
 * path traversal, backslashes, query/fragment injection, and non-public routes.
 */
export function isAllowedShortLinkTarget(targetPath: string): boolean {
  if (typeof targetPath !== 'string' || targetPath.length === 0 || targetPath.length > 160) {
    return false
  }
  if (!targetPath.startsWith('/') || targetPath.startsWith('//')) return false
  if (
    targetPath.includes('\\') ||
    targetPath.includes('?') ||
    targetPath.includes('#') ||
    targetPath.includes('%') ||
    targetPath.includes('..') ||
    CONTROL_OR_WHITESPACE_RE.test(targetPath)
  ) {
    return false
  }

  let matched = ALLOWED_STATIC_TARGET_SET.has(targetPath)
  if (!matched) {
    if (targetPath.startsWith('/blog/')) {
      const slug = targetPath.slice('/blog/'.length)
      matched = !slug.includes('/') && SHORT_LINK_BLOG_SLUG_REGEX.test(slug)
    } else if (targetPath.startsWith('/en/blog/')) {
      const slug = targetPath.slice('/en/blog/'.length)
      matched = !slug.includes('/') && SHORT_LINK_BLOG_SLUG_REGEX.test(slug)
    }
  }
  if (!matched) return false

  // Defense in depth: prove WHATWG URL resolution stays on the exact same
  // origin, pathname, and has no injected query or hash.
  try {
    const parsed = new URL(targetPath, SITE_ORIGIN)
    return (
      parsed.origin === SITE_ORIGIN &&
      parsed.pathname === targetPath &&
      parsed.search === '' &&
      parsed.hash === ''
    )
  } catch {
    return false
  }
}

/** Trims, strips control chars, and caps a UTM parameter value to 80 chars. */
export function sanitizeUtmValue(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').trim()
  if (!cleaned) return undefined
  return cleaned.slice(0, 80)
}

/**
 * Extracts and strictly validates the `:slug` segment from `/r/:slug`.
 * Allows one optional trailing slash (`/r/linkedin/`), rejects nested paths
 * (`/r/a/b`), encoded segments (`/r/%2e%2e`), uppercase, or out-of-range lengths.
 */
export function extractShortLinkSlug(pathname: string): string | null {
  if (!pathname.startsWith('/r/')) return null
  const withoutPrefix = pathname.slice('/r/'.length)
  const slug =
    withoutPrefix.endsWith('/') && withoutPrefix.length > 1
      ? withoutPrefix.slice(0, -1)
      : withoutPrefix
  if (!slug || slug.includes('/')) return null
  return isValidShortLinkSlug(slug) ? slug : null
}

/**
 * Builds the safe internal destination URL for a short link.
 * Any disallowed target or mismatched origin falls back to `${origin}/`.
 */
export function buildShortLinkDestination(
  link: ShortLinkTarget,
  origin: string = SITE_ORIGIN,
): string {
  const safeBase = new URL('/', origin)
  if (!isAllowedShortLinkTarget(link.targetPath)) {
    return safeBase.toString()
  }

  const destination = new URL(link.targetPath, safeBase.origin)
  if (destination.origin !== safeBase.origin) {
    return safeBase.toString()
  }

  const source = sanitizeUtmValue(link.utmSource)
  const medium = sanitizeUtmValue(link.utmMedium)
  const campaign = sanitizeUtmValue(link.utmCampaign)

  if (source) destination.searchParams.set('utm_source', source)
  if (medium) destination.searchParams.set('utm_medium', medium)
  if (campaign) destination.searchParams.set('utm_campaign', campaign)

  return destination.toString()
}
