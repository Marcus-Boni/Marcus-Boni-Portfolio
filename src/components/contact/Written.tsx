import { useLayoutEffect, useRef } from 'react'

import { gsap } from '@/animations/gsap'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * Text that writes itself when it changes: `roll` turns display letters over
 * like a split-flap, `ink` lets a sentence soak into the page word by word.
 * What it says on arrival is simply there. The pieces are for the eye only;
 * a screen reader gets the sentence whole.
 */
export function Written({ text, mode }: { text: string; mode: 'roll' | 'ink' }) {
  const ref = useRef<HTMLSpanElement>(null)
  const before = useRef(text)
  const reduced = usePrefersReducedMotion()

  useLayoutEffect(() => {
    if (before.current === text) return
    before.current = text
    if (reduced || !ref.current) return
    const pieces = ref.current.querySelectorAll('[data-piece]')
    const tween = mode === 'roll'
      ? gsap.from(pieces, { yPercent: 115, rotation: 6, duration: 0.7, stagger: 0.018 })
      : gsap.from(pieces, { opacity: 0, y: 5, duration: 0.45, stagger: 0.035, ease: 'power2.out' })
    // a second choice before the first has landed: finish it, never stack
    return () => { tween.progress(1).kill() }
  }, [text, mode, reduced])

  return (
    <span ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <span key={`${text}-${w}`}>
            {w > 0 && ' '}
            <span data-piece={mode === 'ink' ? '' : undefined} className="inline-block whitespace-nowrap">
              {mode === 'ink' ? word : Array.from(word, (letter, i) => (
                <span key={i} data-piece="" className="inline-block">{letter}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}
