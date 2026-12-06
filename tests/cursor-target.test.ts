import { describe, expect, it } from 'vitest'

import { describeTarget, parseVariant } from '@/components/cursor/target'

const ORIGIN = 'https://marcusboni.com.br/'

describe('cursor inspector line', () => {
  it('names the destination of internal links', () => {
    expect(describeTarget('a', '#work', ORIGIN)).toBe('→ #work')
    expect(describeTarget('a', '/blog/entry?lang=en', ORIGIN)).toBe('→ /blog/entry?lang=en')
    expect(describeTarget('a', '/#contact', 'https://marcusboni.com.br/blog')).toBe('→ /#contact')
  })

  it('names the host of external links without www', () => {
    expect(describeTarget('a', 'https://www.github.com/Marcus-Boni', ORIGIN)).toBe('↗ github.com')
  })

  it('keeps other schemes and clips long paths', () => {
    expect(describeTarget('a', 'mailto:hi@example.com', ORIGIN)).toBe('→ mailto:hi@example.com')
    const long = describeTarget('a', `/blog/${'x'.repeat(60)}`, ORIGIN)
    expect(long).toHaveLength(30)
    expect(long.endsWith('…')).toBe(true)
  })

  it('falls back to the tag for everything that is not a link', () => {
    expect(describeTarget('button', null, ORIGIN)).toBe('<button>')
    expect(describeTarget('a', null, ORIGIN)).toBe('<a>')
  })
})

describe('data-cursor variants', () => {
  it('accepts only the known variants', () => {
    expect(parseVariant('play')).toBe('play')
    expect(parseVariant('spin')).toBeNull()
    expect(parseVariant(undefined)).toBeNull()
  })
})
