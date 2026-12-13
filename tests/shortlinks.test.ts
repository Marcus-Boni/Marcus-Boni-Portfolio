import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { translations } from '@/i18n/translations'
import {
  _resetEdgeGeoCacheForTests,
  resolveSessionEdgeGeo,
} from '@/lib/analytics-geo'
import {
  SHORT_LINK_PRESETS,
  buildShortUrl,
  normalizeShortLinkSlug,
  validateShortLinkDraft,
} from '@/lib/shortlinks'

import { lookupShortLink } from '../netlify/lib/firestore.ts'
import { extractEdgeGeo, handleEdgeGeo } from '../netlify/lib/geo.ts'
import { handleShortLink } from '../netlify/lib/shortlink.ts'
import {
  buildShortLinkDestination,
  extractShortLinkSlug,
  isAllowedShortLinkTarget,
  isValidShortLinkSlug,
} from '../netlify/lib/shortlink-rules.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative: string) => readFileSync(path.join(root, relative), 'utf8')

describe('short-link slug & target validation (anti-open-redirect)', () => {
  it.each(['cv', 'ig', 'wpp', 'linkedin', 'github', 'vaga-rust-2026', 'a'.repeat(32)])(
    'accepts valid slug %s',
    (slug) => {
      expect(isValidShortLinkSlug(slug)).toBe(true)
      expect(extractShortLinkSlug(`/r/${slug}`)).toBe(slug)
      expect(extractShortLinkSlug(`/r/${slug}/`)).toBe(slug)
    },
  )

  it.each([
    '',
    'a',
    'a'.repeat(33),
    'LinkedIn',
    'bad_slug',
    'has space',
    'dot.slug',
    '../admin',
    'a/b',
    '%2e%2e',
    'slug?x=1',
    'slug#frag',
  ])('rejects invalid slug %j', (slug) => {
    expect(isValidShortLinkSlug(slug)).toBe(false)
    expect(extractShortLinkSlug(`/r/${slug}`)).toBeNull()
  })

  it.each([
    '/',
    '/blog',
    '/blog/wifi-ia',
    '/blog/a',
    '/en/blog',
    '/en/blog/rust-tauri-2026',
    '/ask',
    '/en/ask',
    '/about',
    '/contact',
    '/kit/front-end',
    '/en/kit/front-end',
  ])('allows internal portfolio route %s', (target) => {
    expect(isAllowedShortLinkTarget(target)).toBe(true)
  })

  it.each([
    '',
    'https://evil.example',
    'http://marcusboni.com.br/',
    '//evil.example',
    '//evil.example/blog',
    '/\\evil.example',
    'javascript:alert(1)',
    'data:text/html,<h1>x</h1>',
    '/admin',
    '/admin/analytics',
    '/r/linkedin',
    '/api/v1/profile',
    '/privacy',
    '/developers',
    '/unknown',
    '/blog/',
    '/blog/a/b',
    '/en/blog/a/b',
    '/blog/../admin',
    '/blog/post?evil=1',
    '/blog/post#hash',
    '/blog/%2e%2e',
    '/blog/UPPERCASE',
    '/\r\nSet-Cookie: a=b',
  ])('blocks disallowed or open-redirect target %j', (target) => {
    expect(isAllowedShortLinkTarget(target)).toBe(false)
    expect(
      buildShortLinkDestination(
        { targetPath: target, utmSource: 'linkedin', utmMedium: 'profile' },
        'https://marcusboni.com.br',
      ),
    ).toBe('https://marcusboni.com.br/')
  })

  it('normalizes user input into safe slugs and validates every portfolio preset', () => {
    expect(normalizeShortLinkSlug('  Currículo PDF 2026! ')).toBe('curriculo-pdf-2026')
    expect(normalizeShortLinkSlug('LinkedIn___Perfil')).toBe('linkedin-perfil')

    for (const preset of SHORT_LINK_PRESETS) {
      expect(validateShortLinkDraft(preset)).toEqual({})
      expect(buildShortUrl(preset.slug)).toBe(`https://marcusboni.com.br/r/${preset.slug}`)
      expect(translations.pt.shortLinks.presets[preset.id]).toBeTruthy()
      expect(translations.en.shortLinks.presets[preset.id]).toBeTruthy()
    }
  })
})

describe('shortlink edge handler (/r/:slug)', () => {
  it('redirects an existing short link with 302, UTM params, no-store and noindex', async () => {
    const response = await handleShortLink(
      new Request('https://marcusboni.com.br/r/linkedin'),
      {
        lookup: async (slug) => ({
          state: 'found',
          link: {
            slug,
            targetPath: '/blog/wifi-ia',
            utmSource: 'linkedin',
            utmMedium: 'profile',
            utmCampaign: 'portfolio',
          },
        }),
      },
    )

    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe(
      'https://marcusboni.com.br/blog/wifi-ia?utm_source=linkedin&utm_medium=profile&utm_campaign=portfolio',
    )
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('netlify-cdn-cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('supports HEAD and rejects non-GET/HEAD methods with 405', async () => {
    const headRes = await handleShortLink(
      new Request('https://marcusboni.com.br/r/cv', { method: 'HEAD' }),
      {
        lookup: async () => ({
          state: 'found',
          link: {
            slug: 'cv',
            targetPath: '/',
            utmSource: 'cv',
            utmMedium: 'pdf',
            utmCampaign: 'curriculo',
          },
        }),
      },
    )
    expect(headRes.status).toBe(302)
    expect(await headRes.text()).toBe('')

    const postRes = await handleShortLink(
      new Request('https://marcusboni.com.br/r/cv', { method: 'POST' }),
    )
    expect(postRes.status).toBe(405)
    expect(postRes.headers.get('allow')).toBe('GET, HEAD')
    expect(postRes.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  })

  it('falls back safely to / on missing slug, invalid slug, or transient Firestore failure', async () => {
    const lookupSpy = vi.fn()

    // Invalid slug never even hits Firestore
    const badSlug = await handleShortLink(
      new Request('https://marcusboni.com.br/r/INVALID_SLUG'),
      { lookup: lookupSpy },
    )
    expect(badSlug.status).toBe(302)
    expect(badSlug.headers.get('location')).toBe('https://marcusboni.com.br/')
    expect(lookupSpy).not.toHaveBeenCalled()

    // Bare /r falls back to /
    const bare = await handleShortLink(new Request('https://marcusboni.com.br/r'), {
      lookup: lookupSpy,
    })
    expect(bare.status).toBe(302)
    expect(bare.headers.get('location')).toBe('https://marcusboni.com.br/')

    // Missing document
    const missing = await handleShortLink(
      new Request('https://marcusboni.com.br/r/ghost'),
      { lookup: async () => ({ state: 'missing' }) },
    )
    expect(missing.status).toBe(302)
    expect(missing.headers.get('location')).toBe('https://marcusboni.com.br/')
    expect(missing.headers.get('cache-control')).toBe('no-store')
    expect(missing.headers.get('x-robots-tag')).toBe('noindex, nofollow')

    // Transient Firestore error
    const unavailable = await handleShortLink(
      new Request('https://marcusboni.com.br/r/linkedin'),
      { lookup: async () => ({ state: 'unavailable' }) },
    )
    expect(unavailable.status).toBe(302)
    expect(unavailable.headers.get('location')).toBe('https://marcusboni.com.br/')

    // Thrown lookup error
    const crashed = await handleShortLink(
      new Request('https://marcusboni.com.br/r/linkedin'),
      {
        lookup: async () => {
          throw new Error('network down')
        },
      },
    )
    expect(crashed.status).toBe(302)
    expect(crashed.headers.get('location')).toBe('https://marcusboni.com.br/')
  })

  it('blocks open redirect even if a stored Firestore document has a malicious targetPath', async () => {
    const res = await handleShortLink(
      new Request('https://marcusboni.com.br/r/compromised'),
      {
        lookup: async () => ({
          state: 'found',
          link: {
            slug: 'compromised',
            targetPath: 'https://evil.example/phish',
            utmSource: 'evil',
            utmMedium: 'phish',
          },
        }),
      },
    )
    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('https://marcusboni.com.br/')
  })

  it('decodes Firestore REST short_links documents and classifies 404/503 cleanly', async () => {
    const found = await lookupShortLink('cv', {
      projectId: 'demo-project',
      fetchImpl: (async () =>
        Response.json({
          name: 'projects/demo-project/databases/(default)/documents/short_links/cv',
          fields: {
            targetPath: { stringValue: '/' },
            utmSource: { stringValue: 'cv' },
            utmMedium: { stringValue: 'pdf' },
            utmCampaign: { stringValue: 'curriculo' },
          },
        })) as unknown as typeof fetch,
    })
    expect(found).toEqual({
      state: 'found',
      link: {
        slug: 'cv',
        targetPath: '/',
        utmSource: 'cv',
        utmMedium: 'pdf',
        utmCampaign: 'curriculo',
      },
    })

    const missing = await lookupShortLink('missing', {
      projectId: 'demo-project',
      fetchImpl: (async () => new Response('{}', { status: 404 })) as unknown as typeof fetch,
    })
    expect(missing).toEqual({ state: 'missing' })

    const outage = await lookupShortLink('cv', {
      projectId: 'demo-project',
      fetchImpl: (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch,
    })
    expect(outage).toEqual({ state: 'unavailable' })
  })
})

describe('edge geolocation endpoint (/agent/v1/geo) & session cache', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    _resetEdgeGeoCacheForTests()
  })

  it('returns only coarse country/region/city without IP, postalCode or coordinates', async () => {
    const extracted = extractEdgeGeo({
      country: { name: 'Brazil', code: 'br' },
      subdivision: { name: 'Espírito Santo', code: 'ES' },
      city: 'Vitória',
    })
    expect(extracted).toEqual({
      country: 'Brazil',
      countryCode: 'BR',
      region: 'Espírito Santo',
      regionCode: 'ES',
      city: 'Vitória',
    })

    const res = handleEdgeGeo(
      new Request('https://marcusboni.com.br/agent/v1/geo', {
        headers: { 'sec-fetch-site': 'same-origin' },
      }),
      {
        country: { name: 'Brazil', code: 'BR' },
        subdivision: { name: 'Espírito Santo', code: 'ES' },
        city: 'Vitória',
        // Extra fields must never be exposed even if present at runtime
        ...({ postalCode: '29000-000', latitude: -20.3, longitude: -40.3, ip: '203.0.113.1' } as object),
      },
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    const json = (await res.json()) as Record<string, unknown>
    expect(json).toEqual({
      country: 'Brazil',
      countryCode: 'BR',
      region: 'Espírito Santo',
      regionCode: 'ES',
      city: 'Vitória',
    })
    expect(json).not.toHaveProperty('ip')
    expect(json).not.toHaveProperty('postalCode')
    expect(json).not.toHaveProperty('latitude')
    expect(json).not.toHaveProperty('longitude')
  })

  it('rejects cross-site requests and non-GET/HEAD methods', () => {
    const crossSite = handleEdgeGeo(
      new Request('https://marcusboni.com.br/agent/v1/geo', {
        headers: { 'sec-fetch-site': 'cross-site' },
      }),
    )
    expect(crossSite.status).toBe(403)

    const evilOrigin = handleEdgeGeo(
      new Request('https://marcusboni.com.br/agent/v1/geo', {
        headers: { origin: 'https://evil.example' },
      }),
    )
    expect(evilOrigin.status).toBe(403)

    const post = handleEdgeGeo(
      new Request('https://marcusboni.com.br/agent/v1/geo', { method: 'POST' }),
    )
    expect(post.status).toBe(405)
  })

  it('fetches /agent/v1/geo at most once per session and deduplicates concurrent calls', async () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('window', {
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    })
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v)
      },
    })

    const fetchMock = vi.fn(async () =>
      Response.json({
        country: 'Brazil',
        countryCode: 'BR',
        region: 'Espírito Santo',
        regionCode: 'ES',
        city: 'Vitória',
      }),
    ) as unknown as typeof fetch

    const [first, second] = await Promise.all([
      resolveSessionEdgeGeo({ fetchImpl: fetchMock }),
      resolveSessionEdgeGeo({ fetchImpl: fetchMock }),
    ])
    const third = await resolveSessionEdgeGeo({ fetchImpl: fetchMock })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(first).toEqual({
      country: 'Brazil',
      countryCode: 'BR',
      region: 'Espírito Santo',
      regionCode: 'ES',
      city: 'Vitória',
    })
    expect(second).toEqual(first)
    expect(third).toEqual(first)
  })

  it('falls back silently to null on network failure and caches negative result for the session', async () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('window', {
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    })
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v)
      },
    })

    const failingFetch = vi.fn(async () => {
      throw new Error('offline')
    }) as unknown as typeof fetch

    expect(await resolveSessionEdgeGeo({ fetchImpl: failingFetch })).toBeNull()
    expect(await resolveSessionEdgeGeo({ fetchImpl: failingFetch })).toBeNull()
    expect(failingFetch).toHaveBeenCalledTimes(1)
  })
})

describe('short-links & geo deployment contracts', () => {
  it('excludes /r/ from robots.txt, _headers, and agents.ts negotiation', () => {
    expect(read('public/robots.txt')).toContain('Disallow: /r/')

    const headers = read('public/_headers')
    expect(headers).toMatch(/\/r\r?\n\s+X-Robots-Tag: noindex, nofollow\r?\n\s+Cache-Control: no-store/)
    expect(headers).toMatch(/\/r\/\*\r?\n\s+X-Robots-Tag: noindex, nofollow\r?\n\s+Cache-Control: no-store/)

    const agents = read('netlify/edge-functions/agents.ts')
    expect(agents).toContain("'/r'")
    expect(agents).toContain("'/r/*'")
  })

  it('wires shortlink and agent-geo edge functions in netlify.toml', () => {
    const toml = read('netlify.toml')
    expect(toml).toMatch(/function\s*=\s*"shortlink"[\s\S]*path\s*=\s*"\/r\/\*"/)
    expect(toml).toMatch(/function\s*=\s*"agent-geo"[\s\S]*path\s*=\s*"\/agent\/v1\/geo"/)
  })
})
