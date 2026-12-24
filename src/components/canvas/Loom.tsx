import { useEffect, useLayoutEffect, useRef } from 'react'

import { gsap } from '@/animations/gsap'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { isLocaleTransitioning } from '@/lib/locale-transition'
import { useTheme } from '@/lib/theme'

type Engine = NonNullable<ReturnType<typeof import('@/animations/loom')['createLoom']>>

interface LoomProps {
  /** The tools each delivery on show passes through, in the order they stand. */
  threads: string[][]
  /** The delivery being followed, or `null`. */
  followed: number | null
}

/**
 * The threads of the loom, behind the names they pass through (see
 * `animations/loom`). It fills the nearest `[data-loom]` and reads the page:
 * `[data-head]` is a delivery, `[data-word]` a tool and `[data-loom-quiet]`
 * other text to pass behind.
 *
 * A new set of `threads` is woven from the top; a resize or a change of theme
 * sets the same one again as it stands. After that the threads are strings,
 * and the pointer plays them. The clock is GSAP's ticker, only while the
 * figure is on screen. Under `prefers-reduced-motion` the cloth paints once.
 *
 * The component ships with the page and the engine arrives as the section
 * comes near, for the same reason as `CodeField` (CLAUDE.md, pitfall 1).
 */
export function Loom({ threads, followed }: LoomProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<Engine | null>(null)
  const layRef = useRef<((settled: boolean) => void) | null>(null)
  const threadsRef = useRef(threads)
  const reduced = usePrefersReducedMotion()
  const theme = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    const figure = canvas?.closest<HTMLElement>('[data-loom]')
    if (!canvas || !figure) return

    let names: HTMLElement[] = []
    let visible = false
    let running = false
    let disposed = false

    // the name takes the pull of the thread
    const onTie = (word: number) => names[word]?.animate(
      [
        { color: 'var(--color-ember)', transform: 'translateY(3px)' },
        { transform: 'translateY(-1px)', offset: 0.35 },
        { transform: 'none' },
      ],
      { duration: 620, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )

    // lagSmoothing is off (SmoothScroll), so a tab coming back reports one long frame
    const tick = (_time: number, delta: number) =>
      engineRef.current?.advance(Math.min(delta, 50) / 1000)
    const sync = () => {
      const run = visible && !reduced && engineRef.current !== null
      if (run === running) return
      running = run
      if (run) gsap.ticker.add(tick)
      else gsap.ticker.remove(tick)
    }

    const lay = (settled: boolean) => {
      const frame = canvas.getBoundingClientRect()
      const box = (el: Element) => {
        const rect = el.getBoundingClientRect()
        return { x: rect.left - frame.left, y: rect.top - frame.top, width: rect.width, height: rect.height }
      }
      const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, figure)
      names = all('[data-word]')
      engineRef.current?.lay({
        words: names.map((el) => ({
          ...box(el), name: el.dataset.word ?? '', layer: Number(el.dataset.layer),
        })),
        heads: all('[data-head]').map(box),
        quiet: all('[data-loom-quiet]').map(box),
        left: 0,
        right: frame.width,
      }, threadsRef.current, settled || reduced)
    }
    layRef.current = lay

    // Near enough to be next: the engine is not worth a visitor's first load.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      void Promise.all([import('@/animations/loom'), document.fonts.ready]).then(([loaded]) => {
        if (disposed) return
        engineRef.current = loaded.createLoom(canvas, onTie)
        // a language switch is mid view-transition: it should find the cloth done
        lay(isLocaleTransitioning())
        sync()
      })
    }, { rootMargin: '900px 0px' })
    near.observe(figure)

    // the weaving waits until there is enough of the figure to see it
    const shown = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }, { rootMargin: '0px 0px -30% 0px' })
    shown.observe(canvas)

    let size = ''
    const relay = gsap.delayedCall(0.15, () => lay(true)).pause()
    const resize = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`
      if (size && size !== next) relay.restart(true)
      size = next
    })
    resize.observe(canvas)

    let last: number | null = null
    const onMove = (event: PointerEvent) => {
      const frame = canvas.getBoundingClientRect()
      const x = event.clientX - frame.left
      if (last !== null) engineRef.current?.strum(last, x, event.clientY - frame.top)
      last = x
    }
    const onLeave = () => { last = null }
    if (!reduced) {
      figure.addEventListener('pointermove', onMove, { passive: true })
      figure.addEventListener('pointerleave', onLeave)
    }

    return () => {
      disposed = true
      engineRef.current = null
      layRef.current = null
      gsap.ticker.remove(tick)
      relay.kill()
      near.disconnect()
      shown.disconnect()
      resize.disconnect()
      figure.removeEventListener('pointermove', onMove)
      figure.removeEventListener('pointerleave', onLeave)
    }
  }, [reduced])

  // the deliveries are on the page by now, so the threads can start from them
  useLayoutEffect(() => {
    threadsRef.current = threads
    layRef.current?.(false)
  }, [threads])

  // the palette is read when the cloth is laid
  useLayoutEffect(() => {
    layRef.current?.(true)
  }, [theme])

  useLayoutEffect(() => {
    engineRef.current?.follow(followed, reduced)
  }, [followed, reduced])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
}
