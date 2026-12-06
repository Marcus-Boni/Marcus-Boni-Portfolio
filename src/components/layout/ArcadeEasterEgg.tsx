import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/i18n/LanguageContext'

const KONAMI = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
]
const WORD = ['l', 'u', 'm', 'e', 'n']
export const LUMEN_UNLOCK_EVENT = 'mb:lumen-unlock'

/**
 * Ultra-lightweight portfolio Easter Egg listener mounted on the home route.
 * Imports zero bytes from `src/arcade/` so the home's static bundle stays lean.
 *
 * Unlocks via:
 *  • Typing `lumen` anywhere outside form fields
 *  • Classic Konami code (`↑↑↓↓←→←→BA`)
 *  • Clicking the ember period `.` in the header `mb.` monogram 5 times
 */
export function ArcadeEasterEgg() {
  const { t } = useLanguage()
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    let konamiIdx = 0
    let wordIdx = 0

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUnlocked(false)
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }

      const key = event.key.toLowerCase()
      konamiIdx = key === KONAMI[konamiIdx] ? konamiIdx + 1 : key === KONAMI[0] ? 1 : 0
      wordIdx = key === WORD[wordIdx] ? wordIdx + 1 : key === WORD[0] ? 1 : 0

      if (konamiIdx === KONAMI.length || wordIdx === WORD.length) {
        konamiIdx = 0
        wordIdx = 0
        setUnlocked(true)
      }
    }

    const onCustomUnlock = () => setUnlocked(true)

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(LUMEN_UNLOCK_EVENT, onCustomUnlock)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener(LUMEN_UNLOCK_EVENT, onCustomUnlock)
    }
  }, [])

  if (!unlocked) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 w-[min(360px,calc(100vw-40px))] border border-ember/70 bg-ink-soft p-4 shadow-[0_18px_48px_-18px_var(--shade)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-ember uppercase">
            <span className="inline-block size-1.5 rounded-full bg-ember" aria-hidden />
            <span>{t.contact.easterEggTag}</span>
          </div>
          <p className="font-display text-2xl leading-tight text-bone">
            Lúmen<span className="text-ember">.</span>{' '}
            <span className="font-display-italic text-lg text-bone-dim">
              {t.contact.easterEggSubtitle}
            </span>
          </p>
          <p className="text-xs leading-relaxed text-bone-dim">{t.contact.easterEggBody}</p>
        </div>

        <button
          type="button"
          onClick={() => setUnlocked(false)}
          aria-label={t.header.close}
          className="flex size-8 shrink-0 items-center justify-center font-mono text-xs text-smoke transition-colors hover:text-bone"
        >
          ✕
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="font-mono text-[10px] tracking-[0.14em] text-smoke uppercase">
          /arcade
        </span>
        <Link
          to="/arcade"
          onClick={() => setUnlocked(false)}
          data-cursor="link"
          className="inline-flex min-h-9 items-center gap-2 bg-bone px-3 font-mono text-[11px] tracking-[0.08em] text-ink uppercase transition-colors hover:bg-ember hover:text-white"
        >
          {t.contact.easterEggCta} →
        </Link>
      </div>
    </aside>
  )
}
