import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Stack } from '@/components/sections/Stack'
import { practices } from '@/data/practices'
import {
  experience, projects, techStack,
  type Experience, type Project, type TechItem,
} from '@/data/profile'

const state = vi.hoisted(() => ({
  techStack: [] as TechItem[],
  projects: [] as Project[],
  experience: { projects: [] } as unknown as Experience,
}))
vi.mock('lenis/react', () => ({ useLenis: () => null }))
vi.mock('@/content/SiteContentContext', () => ({
  useSiteContent: () => ({ content: state }),
}))
vi.mock('@/i18n/LanguageContext', async () => {
  const { translations } = await import('@/i18n/translations')
  return { useLanguage: () => ({ t: translations.pt, locale: 'pt' }) }
})

const render = () => renderToStaticMarkup(createElement(Stack))

describe('technology overview', () => {
  beforeEach(() => { Object.assign(state, { techStack, projects, experience }) })

  it('shows the entire stack once without requiring visitors to open panels', () => {
    const html = render()
    for (const tech of techStack) {
      // a name with deliveries behind it is a button, one with none plain text
      expect(html.match(new RegExp(`>${tech.name.replace(/[.#+]/g, '\\$&')}(</button>)?</li>`, 'g')))
        .toHaveLength(1)
    }
    // four layers of tools, two groups of practices
    expect(html.match(/<h3\b/g)).toHaveLength(6)
    expect(html).not.toMatch(/\shidden(?:=|\s|>)/)
    expect(html).toContain('href="#work"')
  })

  it('says every practice in full, and opens on the first with its proof', () => {
    const html = render()
    for (const { title, summary } of practices) {
      expect(html).toContain(`>${title.pt}</span>`)
      expect(html).toContain(summary.pt)
    }
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1)
    for (const { note } of practices[0].proof) expect(html).toContain(note.pt)
  })

  it('claims no practice the published content no longer proves', () => {
    state.projects = []
    state.experience = { ...experience, projects: experience.projects.filter(({ id }) => id === 'plano-de-corte') }
    const html = render()
    expect(html).toContain('id="practices-engineering"')
    expect(html).not.toContain('id="practices-ai"')
    expect(html).not.toContain(practices[0].summary.pt)
  })

  it('makes a control only of a name it can answer for', () => {
    const html = render()
    expect(html).toContain('>Fastify</button></li>')
    expect(html).toMatch(/aria-description="[^"]*Opt News[^"]*"[^>]*>Fastify</)
    expect(html).toContain('>Docker</li>')
    expect(html).not.toContain('Fastify</li>')
    // one tab stop per layer; the arrows walk the rest
    expect(html.match(/<button[^>]*tabindex="0"/gi)).toHaveLength(4)
  })

  it('groups new CMS technologies by their category and omits empty categories', () => {
    state.techStack = [
      { id: 'custom', name: 'Go', category: 'backend' },
      { id: 'db', name: 'Redis', category: 'data' },
    ]
    const html = render()
    expect(html).toContain('id="craft-backend"')
    expect(html).toContain('id="craft-data"')
    expect(html).not.toContain('id="craft-frontend"')
    expect(html).not.toContain('id="craft-ops"')
    expect(html).toContain('>Go</li>')
    expect(html).toContain('>Redis</li>')
    expect(html).not.toContain('>React</li>')
  })
})
