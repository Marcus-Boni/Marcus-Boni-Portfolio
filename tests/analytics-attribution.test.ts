import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  _resetAnalyticsStateForTests,
  captureAttributionAndCleanUrl,
} from '@/lib/analytics'
import {
  CHANNEL_LABEL,
  isBotUserAgent,
  isLocalOrPreviewHost,
  parseUtmParams,
  resolveAttribution,
  stripAttributionParams,
} from '@/lib/analytics-attribution'
import { eventsToCsv, summarize, type AnalyticsEvent } from '@/admin/services/analytics'

function makeEvent(overrides: Partial<AnalyticsEvent> = {}): AnalyticsEvent {
  return {
    id: Math.random().toString(36).slice(2),
    type: 'pageview',
    path: '/',
    visitorId: 'visitor-ext-1',
    sessionId: 'session-ext-1',
    isNewVisitor: true,
    device: 'desktop',
    browser: 'Chrome',
    os: 'Windows',
    referrerHost: 'Direct',
    source: 'Direto',
    channel: 'direct',
    landingPath: '/',
    country: 'Brazil',
    language: 'pt-BR',
    createdAt: new Date('2026-11-27T15:00:00.000Z'),
    ...overrides,
  }
}

describe('analytics attribution & noise guards', () => {
  it('classifies search engines, social apps, AI assistants, developer communities, and external sites', () => {
    expect(resolveAttribution({ referrer: 'https://www.google.com.br/search?q=marcus+boni' })).toMatchObject({
      source: 'Google',
      channel: 'organic',
    })
    expect(resolveAttribution({ referrer: 'android-app://com.linkedin.android/' })).toMatchObject({
      source: 'LinkedIn',
      channel: 'social',
    })
    expect(resolveAttribution({ referrerHost: 'lnkd.in' })).toMatchObject({
      source: 'LinkedIn',
      channel: 'social',
    })
    expect(resolveAttribution({ referrerHost: 'l.instagram.com' })).toMatchObject({
      source: 'Instagram',
      channel: 'social',
    })
    expect(resolveAttribution({ referrerHost: 't.co' })).toMatchObject({
      source: 'X / Twitter',
      channel: 'social',
    })
    expect(resolveAttribution({ referrer: 'https://chatgpt.com/' })).toMatchObject({
      source: 'ChatGPT',
      channel: 'ai',
    })
    expect(resolveAttribution({ referrer: 'https://www.perplexity.ai/search/123' })).toMatchObject({
      source: 'Perplexity',
      channel: 'ai',
    })
    expect(resolveAttribution({ referrer: 'https://github.com/Marcus-Boni/ISPer' })).toMatchObject({
      source: 'GitHub',
      channel: 'community',
    })
    expect(resolveAttribution({ referrer: 'https://www.tabnews.com.br/post' })).toMatchObject({
      source: 'TabNews',
      channel: 'community',
    })
    expect(resolveAttribution({ referrer: 'https://optsolv.com.br/time' })).toMatchObject({
      source: 'optsolv.com.br',
      channel: 'referral',
    })
  })

  it('never classifies self-referrals, Internal, or localhost as external sources', () => {
    for (const referrerHost of ['Internal', 'marcusboni.com.br', 'www.marcusboni.com.br', 'localhost:5173', 'Direct', '']) {
      expect(resolveAttribution({ referrerHost })).toMatchObject({
        source: 'Direto',
        channel: 'direct',
      })
    }
  })

  it('prioritizes explicit UTM and ?ref= parameters when apps strip document.referrer', () => {
    expect(parseUtmParams('?utm_source=cv&utm_medium=pdf&utm_campaign=2026')).toMatchObject({
      utmSource: 'cv',
      utmMedium: 'pdf',
      utmCampaign: '2026',
    })
    expect(
      resolveAttribution({
        referrer: '',
        search: '?utm_source=whatsapp&utm_medium=dm&utm_campaign=vaga',
      }),
    ).toMatchObject({
      source: 'WhatsApp',
      channel: 'social',
      utmSource: 'whatsapp',
      utmMedium: 'dm',
      utmCampaign: 'vaga',
    })
    expect(
      resolveAttribution({
        referrer: '',
        search: '?ref=cv',
      }),
    ).toMatchObject({
      source: 'Currículo PDF',
      channel: 'campaign',
      utmSource: 'cv',
    })
  })

  it('detects localhost, private LANs, and Netlify/Firebase preview hosts vs production domain', () => {
    expect(isLocalOrPreviewHost('localhost')).toBe(true)
    expect(isLocalOrPreviewHost('127.0.0.1')).toBe(true)
    expect(isLocalOrPreviewHost('192.168.1.42')).toBe(true)
    expect(isLocalOrPreviewHost('deploy-preview-12--marcus-boni.netlify.app')).toBe(true)
    expect(isLocalOrPreviewHost('marcusboni.com.br')).toBe(false)
    expect(isLocalOrPreviewHost('www.marcusboni.com.br')).toBe(false)
  })

  it('filters crawlers, scrapers, and webdriver sessions while allowing real browsers', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(isBotUserAgent('Mozilla/5.0 HeadlessChrome/130.0.0.0')).toBe(true)
    expect(isBotUserAgent('LinkedInBot/1.0')).toBe(true)
    expect(isBotUserAgent('Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36', true)).toBe(true)
    expect(
      isBotUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      ),
    ).toBe(false)
  })
})

describe('analytics summary — owner filtering & session-level attribution', () => {
  const now = new Date('2026-11-27T18:00:00.000Z')

  it('excludes owner devices, /admin routes, and localhost noise when excludeOwner is enabled', () => {
    const events: AnalyticsEvent[] = [
      // Owner's repeated visits
      makeEvent({ visitorId: 'owner-laptop', sessionId: 'owner-s1', path: '/', createdAt: new Date('2026-11-27T14:00:00.000Z') }),
      makeEvent({ visitorId: 'owner-laptop', sessionId: 'owner-s1', path: '/blog', createdAt: new Date('2026-11-27T14:01:00.000Z') }),
      // Accidental /admin event
      makeEvent({ visitorId: 'other', sessionId: 'admin-s', path: '/admin/blog', createdAt: new Date('2026-11-27T14:05:00.000Z') }),
      // Dev preview referrer
      makeEvent({ visitorId: 'dev', sessionId: 'dev-s', referrerHost: 'localhost:5173', createdAt: new Date('2026-11-27T14:10:00.000Z') }),
      // Genuine external LinkedIn visitor reading 3 pages
      makeEvent({
        visitorId: 'recruiter-1',
        sessionId: 'rec-s1',
        path: '/',
        landingPath: '/',
        source: 'LinkedIn',
        channel: 'social',
        referrerHost: 'lnkd.in',
        createdAt: new Date('2026-11-27T15:00:00.000Z'),
      }),
      makeEvent({
        visitorId: 'recruiter-1',
        sessionId: 'rec-s1',
        path: '/blog/wifi-ia',
        source: 'Direto',
        channel: 'direct',
        referrerHost: 'Internal',
        createdAt: new Date('2026-11-27T15:01:00.000Z'),
      }),
      makeEvent({
        type: 'post_view',
        visitorId: 'recruiter-1',
        sessionId: 'rec-s1',
        path: '/blog/wifi-ia',
        slug: 'wifi-ia',
        lang: 'pt',
        createdAt: new Date('2026-11-27T15:01:02.000Z'),
      }),
      makeEvent({
        type: 'post_read',
        visitorId: 'recruiter-1',
        sessionId: 'rec-s1',
        path: '/blog/wifi-ia',
        slug: 'wifi-ia',
        createdAt: new Date('2026-11-27T15:03:00.000Z'),
      }),
      makeEvent({
        type: 'cv_download',
        visitorId: 'recruiter-1',
        sessionId: 'rec-s1',
        path: '/',
        createdAt: new Date('2026-11-27T15:04:00.000Z'),
      }),
    ]

    const clean = summarize(events, '7d', {
      now,
      excludeOwner: true,
      excludedVisitorIds: new Set(['owner-laptop']),
    })

    expect(clean.filteredEvents).toBe(4)
    expect(clean.filteredSessions).toBe(3)
    expect(clean.visitors.current).toBe(1)
    expect(clean.sessions.current).toBe(1)
    expect(clean.pageviews.current).toBe(2)
    expect(clean.engagementRate.current).toBe(100)
    expect(clean.bounceRate.current).toBe(0)
    // Attributed ONCE per session to LinkedIn / Redes sociais — zero Internal pollution!
    expect(clean.byChannel).toEqual([{ name: CHANNEL_LABEL.social, count: 1, previous: 0 }])
    expect(clean.bySource).toEqual([{ name: 'LinkedIn', count: 1, previous: 0 }])
    expect(clean.byLandingPath).toEqual([{ name: '/', count: 1, previous: 0 }])
    // Journey summary captures full path & actions
    expect(clean.recentSessions).toHaveLength(1)
    expect(clean.recentSessions[0]).toMatchObject({
      source: 'LinkedIn',
      channel: 'social',
      landingPath: '/',
      pages: ['/', '/blog/wifi-ia'],
      durationSeconds: 240,
      engaged: true,
    })
    expect(clean.recentSessions[0].actions).toEqual(expect.arrayContaining(['Leu artigo', 'Baixou CV']))
    // Blog performance splits PT vs EN
    expect(clean.posts[0]).toMatchObject({
      slug: 'wifi-ia',
      views: 1,
      viewsPt: 1,
      viewsEn: 0,
      reads: 1,
      readRate: 100,
    })

    // Disabling excludeOwner exposes everything for inspection
    const unfiltered = summarize(events, '7d', {
      now,
      excludeOwner: false,
      excludedVisitorIds: new Set(['owner-laptop']),
    })
    expect(unfiltered.filteredEvents).toBe(0)
    expect(unfiltered.sessions.current).toBe(4)
    expect(unfiltered.recentSessions.some((s) => s.visitorId === 'owner-laptop' && s.isOwner)).toBe(true)
  })

  it('aggregates coarse edge geo (country, region, city) per session and includes it in CSV export', () => {
    const events: AnalyticsEvent[] = [
      makeEvent({
        visitorId: 'v-es',
        sessionId: 's-es',
        country: 'Brazil',
        countryCode: 'BR',
        region: 'Espírito Santo',
        regionCode: 'ES',
        city: 'Vitória',
        createdAt: new Date('2026-11-27T15:00:00.000Z'),
      }),
      makeEvent({
        visitorId: 'v-es',
        sessionId: 's-es',
        path: '/blog',
        country: 'Brazil',
        countryCode: 'BR',
        region: 'Espírito Santo',
        regionCode: 'ES',
        city: 'Vitória',
        createdAt: new Date('2026-11-27T15:01:00.000Z'),
      }),
      makeEvent({
        visitorId: 'v-pt',
        sessionId: 's-pt',
        country: 'Portugal',
        countryCode: 'PT',
        region: 'Lisbon',
        city: 'Lisbon',
        createdAt: new Date('2026-11-27T16:00:00.000Z'),
      }),
    ]

    const result = summarize(events, '7d', { now, excludeOwner: true })
    expect(result.byRegion).toEqual([
      { name: 'Espírito Santo, BR', count: 1, previous: 0 },
      { name: 'Lisbon, PT', count: 1, previous: 0 },
    ])
    expect(result.byCity).toEqual([
      { name: 'Lisbon, PT', count: 1, previous: 0 },
      { name: 'Vitória, ES', count: 1, previous: 0 },
    ])
    expect(result.recentSessions.find((s) => s.sessionId === 's-es')?.locationLabel).toBe(
      'Vitória, ES',
    )
    expect(result.recentSessions.find((s) => s.sessionId === 's-pt')?.locationLabel).toBe(
      'Lisbon, Portugal',
    )

    const csv = eventsToCsv(events)
    expect(csv.split('\n')[0]).toContain(',country,countryCode,region,city,language')
    expect(csv).toContain('Vitória')
    expect(csv).toContain('Espírito Santo')
  })
})

describe('UTM & ref automatic URL cleanup', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    _resetAnalyticsStateForTests()
  })

  it('strips only utm_* and ref params while preserving unrelated query params', () => {
    expect(
      stripAttributionParams(
        '?utm_source=linkedin&utm_medium=profile&utm_campaign=portfolio&utm_term=rust&utm_content=cta&ref=bio',
      ),
    ).toEqual({ nextSearch: '', changed: true })

    expect(
      stripAttributionParams('?demo=1&utm_source=github&track_dev=1&ref=readme&tag=ai'),
    ).toEqual({ nextSearch: '?demo=1&track_dev=1&tag=ai', changed: true })

    expect(stripAttributionParams('?demo=1&track_dev=1')).toEqual({
      nextSearch: '?demo=1&track_dev=1',
      changed: false,
    })

    expect(stripAttributionParams('')).toEqual({ nextSearch: '', changed: false })
  })

  it('captures attribution into mb-session-attribution before cleaning the address bar', () => {
    const storage = new Map<string, string>()
    const sessionStorageMock = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
      removeItem: (key: string) => {
        storage.delete(key)
      },
    }
    const routerState = { idx: 0, key: 'landing' }
    const replaceState = vi.fn()

    vi.stubGlobal('window', { history: { state: routerState, replaceState } })
    vi.stubGlobal('history', { state: routerState, replaceState })
    vi.stubGlobal('location', {
      pathname: '/blog',
      search: '?demo=1&utm_source=linkedin&utm_medium=profile&utm_campaign=portfolio&utm_term=ts&utm_content=hero&ref=cv&track_dev=1',
      hash: '#recent',
      host: 'marcusboni.com.br',
      hostname: 'marcusboni.com.br',
    })
    vi.stubGlobal('document', { referrer: '' })
    vi.stubGlobal('sessionStorage', sessionStorageMock)

    const captured = captureAttributionAndCleanUrl()

    expect(captured).toMatchObject({
      source: 'LinkedIn',
      channel: 'social',
      utmSource: 'linkedin',
      utmMedium: 'profile',
      utmCampaign: 'portfolio',
      utmTerm: 'ts',
      utmContent: 'hero',
      ref: 'cv',
      landingPath: '/blog',
    })

    // Persisted in sessionStorage before cleaning the URL
    const persisted = JSON.parse(storage.get('mb-session-attribution') ?? '{}')
    expect(persisted).toMatchObject({
      source: 'LinkedIn',
      utmSource: 'linkedin',
      utmMedium: 'profile',
      utmCampaign: 'portfolio',
      utmTerm: 'ts',
      utmContent: 'hero',
      ref: 'cv',
    })

    // Preserves history.state, pathname, non-attribution params (?demo=1, ?track_dev=1) and #hash
    expect(replaceState).toHaveBeenCalledTimes(1)
    expect(replaceState).toHaveBeenCalledWith(routerState, '', '/blog?demo=1&track_dev=1#recent')
  })

  it('does not touch history.replaceState when no attribution params are present or on /admin', () => {
    const storage = new Map<string, string>()
    const sessionStorageMock = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
      removeItem: (key: string) => {
        storage.delete(key)
      },
    }
    const replaceState = vi.fn()

    vi.stubGlobal('window', { history: { state: null, replaceState } })
    vi.stubGlobal('history', { state: null, replaceState })
    vi.stubGlobal('document', { referrer: '' })
    vi.stubGlobal('sessionStorage', sessionStorageMock)

    // Clean URL with only ?demo=1
    vi.stubGlobal('location', {
      pathname: '/blog',
      search: '?demo=1',
      hash: '',
      host: 'marcusboni.com.br',
      hostname: 'marcusboni.com.br',
    })
    captureAttributionAndCleanUrl()
    expect(replaceState).not.toHaveBeenCalled()

    // Admin route is ignored completely
    vi.stubGlobal('location', {
      pathname: '/admin/analytics',
      search: '?utm_source=test',
      hash: '',
      host: 'marcusboni.com.br',
      hostname: 'marcusboni.com.br',
    })
    expect(captureAttributionAndCleanUrl()).toBeNull()
    expect(replaceState).not.toHaveBeenCalled()
  })
})
