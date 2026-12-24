import { useLayoutEffect, useRef, type ReactNode } from 'react'

import { gsap } from '@/animations/gsap'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/i18n/LanguageContext'
import { cn } from '@/lib/utils'

interface EnvelopeProps {
  /** Height of the sheet that is folded, so nothing on the page moves. */
  height: number
  from: string
  to: string
  place: string
  /** The letter as it was sent. */
  children: ReactNode
}

/**
 * The sheet, folded in three and postmarked. Each third shows its own strip of
 * the same letter; the lower one folds up, the upper one down over it, and the
 * back of the upper one is where the address is written. Decorative: that the
 * letter left is said in words beside it.
 */
export function Envelope({ height, from, to, place, children }: EnvelopeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const { t, locale } = useLanguage()
  const third = height / 3

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      const fold = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      fold
        .to('[data-third="2"]', { rotationX: 180, duration: 0.6 }, 0.1)
        .to('[data-third="0"]', { rotationX: -180, duration: 0.65 }, 0.5)
        .to('[data-packet]', { rotation: -2.5, scale: 0.96, duration: 0.6, ease: 'power3.out' }, 1)
        .fromTo('[data-postmark]', { opacity: 0, scale: 1.9, rotation: 4 },
          { opacity: 1, scale: 1, rotation: -14, duration: 0.26, ease: 'power4.in' }, 1.3)
        // the packet takes the blow
        .to('[data-packet]', { y: 5, duration: 0.07, ease: 'power1.out' }, 1.55)
        .to('[data-packet]', { y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' }, 1.62)
      if (reduced) fold.progress(1)
    }, ref)
    return () => context.revert()
  }, [reduced])

  return (
    <div ref={ref} aria-hidden="true" className="perspective-[1600px]" style={{ height }}>
      <div data-packet className="relative size-full transform-3d">
        {[1, 2, 0].map((part) => (
          <div key={part} data-third={part}
            className={cn('absolute inset-x-0 transform-3d', part === 0 ? 'origin-bottom' : 'origin-top')}
            style={{ top: part * third, height: third, translate: `0 0 ${part === 1 ? 0 : part === 2 ? 1 : 2}px` }}>
            <div className="absolute inset-0 overflow-hidden bg-ink backface-hidden">
              <div className="absolute inset-x-0" style={{ top: -part * third, height }}>{children}</div>
            </div>
            <div className="absolute inset-0 rotate-x-180 overflow-hidden border border-line bg-ink-soft backface-hidden">
              {part === 0 && (
                <div className="flex size-full justify-between gap-4 p-5 sm:p-6">
                  <div className="flex min-w-0 flex-col justify-between">
                    <span className="truncate font-mono text-[10px] tracking-[0.12em] text-bone-dim">{from}</span>
                    <span>
                      <span className="block font-display text-2xl leading-tight text-bone italic">{to}</span>
                      <span className="mt-1 block font-mono text-[10px] tracking-[0.2em] text-bone-dim uppercase">{place}</span>
                    </span>
                  </div>
                  <div className="relative h-fit shrink-0">
                    <span className="grid h-16 w-13 place-items-center border-2 border-dashed border-ink-soft bg-ember font-display text-2xl text-ink italic outline-2 outline-ember">mb</span>
                    <span data-postmark
                      className="absolute top-5 right-7 grid size-24 -rotate-14 place-items-center rounded-full border-2 border-bone text-center font-mono text-[10px] leading-snug tracking-[0.12em] text-bone uppercase outline-1 -outline-offset-6 outline-bone">
                      <span>{t.contact.letter.sent}<br />{new Date().toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
