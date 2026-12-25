import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Stack } from '@/components/sections/Stack'
import { projects, techStack, type Project, type TechItem } from '@/data/profile'
import { translations } from '@/i18n/translations'

const state = vi.hoisted(() => ({ techStack: [] as TechItem[], projects: [] as Project[] }))
vi.mock('@/content/SiteContentContext', () => ({
  useSiteContent: () => ({ content: state }),
}))
vi.mock('@/i18n/LanguageContext', async () => {
  const { translations } = await import('@/i18n/translations')
  return { useLanguage: () => ({ t: translations.pt, locale: 'pt' }) }
})

const render = () => renderToStaticMarkup(createElement(Stack))

describe('technology overview', () => {
  beforeEach(() => { Object.assign(state, { techStack, projects }) })

  it('shows the entire stack once without requiring visitors to open panels', () => {
    const html = render()
    for (const tech of techStack) {
      expect(html.match(new RegExp(`>${tech.name.replace(/[.#+]/g, '\\$&')}</li>`, 'g'))).toHaveLength(1)
    }
    expect(html.match(/<h3\b/g)).toHaveLength(4)
    expect(html).not.toMatch(/\shidden(?:=|\s|>)/)
  })

  it('opens finished: five steps on, a product chosen and its own tools lit', () => {
    const html = render()
    expect(html.match(/role="switch" aria-checked="true"/g)).toHaveLength(5)
    // the two words of a switch are its accessible name, so a space must part them
    expect(html.replace(/<[^>]+>/g, '')).toContain(translations.pt.craft.steps.plan.join(' '))
    expect(html).toMatch(/aria-pressed="true"[^>]*>OptTime</)
    expect(html).toContain('alt="OptTime"')
    expect(html).toMatch(/data-used="true"[^>]*>PostgreSQL</)
    expect(html).not.toMatch(/data-used="true"[^>]*>Rust</)
  })

  it('offers only products it has a film of', () => {
    const html = render()
    for (const { title, demo } of projects) {
      expect(html.includes(`>${title}</button>`)).toBe(Boolean(demo))
    }
    state.projects = projects.filter(({ demo }) => !demo)
    const bare = render()
    expect(bare).not.toContain('role="switch"')
    expect(bare).toContain('>React</li>')
  })

  it('stays short: the point is made by the figure, not by reading', () => {
    const words = render()
      .replace(/<ul role="list" class="mt-2.*?<\/ul>/gs, ' ')
      .replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').trim().split(/\s+/)
    expect(words.length).toBeLessThan(50)
  })

  it('says in both languages what each step holds up', () => {
    for (const { craft } of [translations.pt, translations.en]) {
      expect(Object.keys(craft.without)).toEqual(Object.keys(craft.steps))
    }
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
