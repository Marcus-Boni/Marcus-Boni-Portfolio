/**
 * What the cursor reads off the element under it. The pure parts (variant
 * parsing, the inspector line) take plain values so they run in Node tests;
 * `resolveTarget` is the thin DOM walk over them.
 */

export const CURSOR_VARIANTS = ['default', 'link', 'view', 'drag', 'play', 'text', 'hidden'] as const
export type CursorVariant = (typeof CURSOR_VARIANTS)[number]

/** Variants whose chip is a translated verb (`> VER`), not an inspector line. */
export type LabelVariant = 'view' | 'drag' | 'play'

export type CursorTarget = { variant: CursorVariant; tag: string }

const INTERACTIVE = 'a[href], button, [role="button"], label, summary, select, input'
const EDITABLE =
  'input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color]), textarea, [contenteditable=""], [contenteditable="true"]'
const MAX_PATH = 28

export function parseVariant(value: string | undefined): CursorVariant | null {
  return CURSOR_VARIANTS.find((variant) => variant === value) ?? null
}

export function isLabelVariant(variant: CursorVariant): variant is LabelVariant {
  return variant === 'view' || variant === 'drag' || variant === 'play'
}

/**
 * The inspector line for an interactive element: where a link goes
 * (`→ /blog/slug`, `↗ github.com`, `→ mailto:…`) or, for anything else, its tag.
 */
export function describeTarget(tag: string, href: string | null, page: string): string {
  if (tag !== 'a' || !href) return `<${tag}>`
  let url: URL
  try {
    url = new URL(href, page)
  } catch {
    return '<a>'
  }
  if (url.protocol === 'http:' || url.protocol === 'https:') {
    const here = new URL(page)
    if (url.origin !== here.origin) return `↗ ${url.hostname.replace(/^www\./, '')}`
    if (url.pathname === here.pathname && url.hash) return `→ ${clip(url.hash)}`
    return `→ ${clip(url.pathname + url.search + url.hash)}`
  }
  return `→ ${clip(href)}`
}

function clip(text: string): string {
  return text.length > MAX_PATH ? `${text.slice(0, MAX_PATH - 1)}…` : text
}

export function resolveTarget(target: EventTarget | null): CursorTarget {
  if (!(target instanceof Element)) return { variant: 'default', tag: '' }
  // an embed draws its own cursor and sends us no moves, so ours would freeze at its edge
  if (target.closest('iframe')) return { variant: 'hidden', tag: '' }
  if (target.closest(EDITABLE)) return { variant: 'text', tag: '' }

  const tagged = target.closest<HTMLElement>('[data-cursor]')
  const variant = parseVariant(tagged?.dataset.cursor)
  if (variant && variant !== 'link') return { variant, tag: '' }

  const element = target.closest(INTERACTIVE) ?? (variant === 'link' ? tagged : null)
  if (!element) return { variant: 'default', tag: '' }
  return {
    variant: 'link',
    tag: describeTarget(
      element.tagName.toLowerCase(),
      element.getAttribute('href'),
      location.href,
    ),
  }
}
