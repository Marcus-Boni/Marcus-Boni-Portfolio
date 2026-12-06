import { useEffect, useRef, useState } from 'react'

import { gsap } from '@/animations/gsap'
import { useHasFinePointer } from '@/hooks/useMediaQuery'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useScramble } from '@/hooks/useScramble'
import { useLanguage } from '@/i18n/LanguageContext'

import { type CursorTarget, type CursorVariant, isLabelVariant, resolveTarget } from './target'

/** The variant under the pointer, plus the last target that had something to say. */
type CursorState = { variant: CursorVariant; chip: CursorTarget | null }

const hasChip = ({ variant }: CursorTarget) => variant === 'link' || isLabelVariant(variant)

/**
 * DOM custom cursor in the shape of a collaborator's pointer: an ember arrow
 * pinned to the hotspot, trailed by a mono inspector chip that reads what is
 * under it (`→ #work`, `↗ github.com`, `<button>`, `> VER`). The chip text
 * decodes like the hero's source field; that is the cursor's one authored
 * moment. Reads `data-cursor="view|drag|play|link|hidden"` through event
 * delegation and steps aside for the native caret over editable fields.
 */
export function Cursor() {
  const finePointer = useHasFinePointer()
  const reduced = usePrefersReducedMotion()
  const { t } = useLanguage()
  const pointerRef = useRef<HTMLDivElement>(null)
  const chipRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<CursorState>({ variant: 'hidden', chip: null })

  const enabled = finePointer && !reduced

  useEffect(() => {
    if (!enabled) return
    const pointer = pointerRef.current
    const chip = chipRef.current
    const label = chip?.firstElementChild
    if (!pointer || !chip || !(label instanceof HTMLElement)) return
    document.documentElement.classList.add('cursor-takeover')

    gsap.set(pointer, { autoAlpha: 0, transformOrigin: '0% 0%' })
    gsap.set(chip, { autoAlpha: 0, scale: 0.6, transformOrigin: '0% 0%' })

    // the arrow stands in for the OS pointer, so it is set, never tweened; the chip trails
    const pointerX = gsap.quickSetter(pointer, 'x', 'px')
    const pointerY = gsap.quickSetter(pointer, 'y', 'px')
    const chipX = gsap.quickTo(chip, 'x', { duration: 0.45 })
    const chipY = gsap.quickTo(chip, 'y', { duration: 0.45 })

    const show = (target: CursorTarget) =>
      setState((prev) => {
        const chip = hasChip(target) ? target : prev.chip
        const same =
          target.variant === prev.variant &&
          chip?.tag === prev.chip?.tag &&
          chip?.variant === prev.chip?.variant
        return same ? prev : { variant: target.variant, chip }
      })

    // after a hide, a move inside the same element fires no `pointerover`, so the
    // next move reads the target itself
    let stale = true
    const hide = () => {
      stale = true
      setState((prev) => (prev.variant === 'hidden' ? prev : { ...prev, variant: 'hidden' }))
    }

    // touch laptops match `pointer: fine`; a finger hides the arrow, a pen keeps it
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return hide()
      if (stale) {
        stale = false
        // jump to the pointer instead of flying in from wherever it was hidden
        gsap.set(chip, { x: event.clientX, y: event.clientY })
        show(resolveTarget(event.target))
      }
      // near the right or bottom edge the chip swings to the other side of the arrow
      // (read before any write below, so this costs no forced layout)
      const flipX = event.clientX + label.offsetWidth + 40 > window.innerWidth
      const flipY = event.clientY + label.offsetHeight + 40 > window.innerHeight
      if (flipX !== (label.dataset.flipX === '')) label.toggleAttribute('data-flip-x', flipX)
      if (flipY !== (label.dataset.flipY === '')) label.toggleAttribute('data-flip-y', flipY)
      pointerX(event.clientX)
      pointerY(event.clientY)
      chipX(event.clientX)
      chipY(event.clientY)
    }
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') show(resolveTarget(event.target))
    }
    // relatedTarget is null when the pointer leaves the window
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) hide()
    }
    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') gsap.to(pointer, { scale: 0.82, duration: 0.15 })
    }
    const onUp = () => gsap.to(pointer, { scale: 1, duration: 0.5 })

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerout', onOut, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })

    return () => {
      document.documentElement.classList.remove('cursor-takeover')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerout', onOut)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [enabled])

  const { variant, chip } = state
  const label = chip && isLabelVariant(chip.variant) ? t.cursor[chip.variant] : null
  const chipText = label ? `> ${label}` : (chip?.tag ?? '')
  const pointerShown = variant !== 'hidden' && variant !== 'text'
  const chipShown = pointerShown && hasChip({ variant, tag: '' })

  const { ref: textRef, scramble } = useScramble(chipText, 1.5)

  useEffect(() => {
    if (!enabled) return
    gsap.to(pointerRef.current, {
      autoAlpha: pointerShown ? 1 : 0,
      duration: 0.2,
      overwrite: 'auto',
    })
    gsap.to(chipRef.current, {
      autoAlpha: chipShown ? 1 : 0,
      scale: chipShown ? 1 : 0.6,
      duration: chipShown ? 0.5 : 0.2,
      ...(chipShown ? {} : { ease: 'power2.in' }),
      overwrite: 'auto',
    })
  }, [pointerShown, chipShown, enabled])

  // each reading decodes in as the chip appears or its text changes
  useEffect(() => {
    if (chipShown) scramble()
  }, [chipText, chipShown, scramble])

  if (!enabled) return null

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]">
      <div ref={chipRef} className="absolute top-0 left-0">
        {/* offset lives on the child so GSAP owns the parent's transform */}
        <div className="mt-6 ml-4 flex items-center gap-1 rounded-md rounded-tl-none border data-flip-x:-translate-x-[calc(100%+1.5rem)] data-flip-x:rounded-tl-md data-flip-x:rounded-tr-none data-flip-y:-translate-y-[calc(100%+2rem)] border-ink bg-ember px-2 py-1 font-mono text-[11px] leading-none tracking-[0.08em] whitespace-nowrap text-ink">
          {/* useScramble writes this span's text itself */}
          <span ref={textRef} />
          {label && (
            <span className="h-3 w-[0.5em] animate-[caret_1s_steps(1)_infinite] bg-ink" />
          )}
        </div>
      </div>
      <div ref={pointerRef} className="absolute top-0 left-0">
        {/* the arrow's tip is at (3,2) in the viewBox: shift it onto the hotspot */}
        <svg
          viewBox="0 0 24 24"
          className="-mt-0.5 -ml-[3px] size-6 fill-ember stroke-ink"
          strokeWidth={1.5}
          strokeLinejoin="round"
        >
          <path d="M3 2v17.5l4.6-4.3 2.9 6.6 2.9-1.3-2.9-6.5h6.3z" />
        </svg>
      </div>
    </div>
  )
}
