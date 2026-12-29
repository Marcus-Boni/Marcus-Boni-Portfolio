import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { Work } from '@/components/sections/Work'
import { mergeContent } from '@/content/service'
import { projects as defaultProjects } from '@/data/profile'

const state = vi.hoisted(() => ({ reduced: false }))
vi.mock('@/hooks/usePrefersReducedMotion', () => ({
  usePrefersReducedMotion: () => state.reduced,
}))
vi.mock('@/hooks/useScrollReveal', () => ({ useGsapScope: () => ({ current: null }) }))
vi.mock('@/lib/analytics', () => ({ trackEvent: () => {} }))
vi.mock('@/i18n/LanguageContext', async () => {
  const { translations } = await import('@/i18n/translations')
  return { useLanguage: () => ({ locale: 'pt', t: translations.pt }) }
})
vi.mock('@/content/SiteContentContext', () => ({
  useSiteContent: () => ({
    content: {
      projects: defaultProjects,
      profile: { github: 'https://github.com/Marcus-Boni', repoCount: 75 },
    },
  }),
}))

describe('Work curated demos & home visibility', () => {
  it('renders only projects without home: false and exposes both Watch Demo and GitHub controls', () => {
    state.reduced = false
    const html = renderToStaticMarkup(createElement(Work))

    const shown = defaultProjects.filter((p) => p.home !== false)
    const hidden = defaultProjects.filter((p) => p.home === false)

    expect(shown).toHaveLength(7)
    expect(hidden).toHaveLength(3)

    for (const project of shown) {
      expect(html).toContain(project.title)
      expect(html).toContain(`href="${project.url}"`)
      if (project.liveUrl) {
        expect(html).toContain(`href="${project.liveUrl}"`)
      }
      expect(project.demo).toBeDefined()
      expect(html).toContain(`src="${project.demo!.poster}"`)
    }

    for (const project of hidden) {
      expect(html).not.toContain(project.title)
      expect(html).not.toContain(`href="${project.url}"`)
    }

    expect(html).toContain('Assistir demo')
    expect(html).toContain('Site')
    expect(html).toContain('GitHub')
  })

  it('keeps background video unmounted under reduced motion (static poster only)', () => {
    state.reduced = true
    const html = renderToStaticMarkup(createElement(Work))
    expect(html).toContain('isper-poster.webp')
    expect(html).not.toContain('<video')
  })
})

describe('mergeContent legacy Firestore hydration', () => {
  it('inherits default home, liveUrl and demo fields without introducing undefined keys', () => {
    const legacyStored = defaultProjects.map((project) => {
      const copy = { ...project }
      delete copy.home
      delete copy.demo
      delete copy.liveUrl
      return copy
    })
    const merged = mergeContent({ projects: legacyStored })

    const isper = merged.projects.find((p) => p.title === 'ISPer')
    const copilot = merged.projects.find((p) => p.title === 'Meeting Copilot')
    const sitio = merged.projects.find((p) => p.title === 'Sítio Recanto dos Amigos')
    const faxina = merged.projects.find((p) => p.title === 'Faxina')

    expect(isper?.demo?.video).toBe('/demos/isper-film.mp4')
    expect(copilot?.home).toBe(false)
    expect(sitio?.demo?.video).toBe('/demos/sitio-recanto-film.mp4')
    expect(sitio?.liveUrl).toBe('https://sitiorecantodosamigos.com.br')
    expect(faxina?.demo?.video).toBe('/demos/faxina-film.mp4')
    expect(faxina?.liveUrl).toBe('https://marcus-boni.github.io/faxina-site/')

    // Firestore setDoc rejects undefined properties; verify none are present.
    for (const project of merged.projects) {
      for (const value of Object.values(project)) {
        expect(value).not.toBeUndefined()
      }
    }
  })

  it('respects explicit admin overrides saved in Firestore', () => {
    const overridden = defaultProjects.map((p) =>
      p.title === 'Meeting Copilot' ? { ...p, home: true } : p,
    )
    const merged = mergeContent({ projects: overridden })
    const copilot = merged.projects.find((p) => p.title === 'Meeting Copilot')
    expect(copilot?.home).toBe(true)
  })
})
