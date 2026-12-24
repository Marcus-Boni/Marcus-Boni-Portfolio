import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'

import { Contact } from '@/components/sections/Contact'
import { profile, socials } from '@/data/profile'
import { translations } from '@/i18n/translations'

vi.mock('@/lib/firebase-config', () => ({ isFirebaseConfigured: true }))
vi.mock('@/content/SiteContentContext', () => ({ useSiteContent: () => ({ content: { profile, socials } }) }))
vi.mock('@/i18n/LanguageContext', async () => {
  const { translations } = await import('@/i18n/translations')
  return { useLanguage: () => ({ t: translations.pt, locale: 'pt' }) }
})

it('is a real form: native choices, named fields the browser can fill, a way out by mail', () => {
  const html = renderToStaticMarkup(createElement(Contact))
  const c = translations.pt.contact
  expect(html.match(/<fieldset>/g)).toHaveLength(2)
  expect(html.match(/<input type="radio"/g))
    .toHaveLength(Object.keys(c.what.options).length + Object.keys(c.when.options).length)
  for (const legend of [c.what.legend, c.when.legend]) expect(html).toContain(`>${legend}</legend>`)
  expect(html).toMatch(/<input type="email"[^>]*autoComplete="email"[^>]*required/i)
  expect(html).toMatch(/<input type="text"[^>]*autoComplete="name"[^>]*required/i)
  expect(html).toContain(`href="mailto:${profile.email}?subject=`)
  expect(html).toContain('type="submit"')
  // the title is read whole, not letter by letter
  expect(html).toContain(`<span class="sr-only">${c.title.something}</span>`)
  expect(html.match(/<h2\b/g)).toHaveLength(1)
})
