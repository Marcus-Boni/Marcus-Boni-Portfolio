import { describe, expect, it } from 'vitest'

import { translations } from '@/i18n/translations'
import { blankLetter, completeEmail, letterText, mailto, signatureFrom, timings, topics } from '@/lib/letter'

describe('the signature an address gives', () => {
  it.each([
    ['ana.lima@gmail.com', 'Ana Lima'],
    ['joao_souza92@empresa.com.br', 'Joao Souza'],
    ['ana+site@gmail.com', 'Ana'],
    ['contato@acme.com.br', 'Acme'],
    ['contato@gmail.com', ''],
    ['', ''],
  ])('%s signs "%s"', (email, name) => expect(signatureFrom(email)).toBe(name))
})

describe('completing an address', () => {
  it('offers providers that fit what was typed, and nothing once it is whole', () => {
    expect(completeEmail('ana')).toEqual(['ana@gmail.com', 'ana@outlook.com', 'ana@hotmail.com'])
    expect(completeEmail('ana@h')).toEqual(['ana@hotmail.com'])
    expect(completeEmail('ana@gmail.com')).toEqual([])
    expect(completeEmail('ana@empresa.com')).toEqual([])
    expect(completeEmail('a')).toEqual([])
  })
})

describe.each(['pt', 'en'] as const)('the letter in %s', (locale) => {
  const t = translations[locale].contact

  it('is empty until something is chosen, spoken or written', () => {
    expect(letterText(blankLetter, t)).toBe('')
    expect(letterText({ ...blankLetter, note: '  ' }, t)).toBe('')
    expect(letterText({ ...blankLetter, note: 'x' }, t)).toBe('x')
  })

  it('reads well with every pair of choices, inside what the inbox accepts', () => {
    for (const topic of topics) for (const timing of timings) {
      const text = letterText({ ...blankLetter, topic, timing, note: 'n'.repeat(4000) }, t)
      expect(text).toMatch(/^[^\n]+\. [^\n]+\.\n\nn+$/)
      expect(text.length).toBeLessThanOrEqual(5000)
    }
  })

  it('leaves from the reader\'s own mail with the text escaped', () => {
    const url = new URL(mailto('m@x.dev', { ...blankLetter, topic: 'ai', note: 'a & b?' }, t))
    expect(url.pathname).toBe('m@x.dev')
    expect(url.searchParams.get('subject')).toBe(t.what.options.ai.chip)
    expect(url.searchParams.get('body')).toContain('a & b?')
  })
})
