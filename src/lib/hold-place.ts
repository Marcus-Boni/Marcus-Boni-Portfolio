import { ScrollTrigger } from '@/animations/gsap'

/**
 * Remembers where the reader is while the page is rebuilt under them, and
 * returns the call that puts them back.
 *
 * A change of language remounts every section. The pinned gallery loses its
 * travel for a moment, the page gets shorter than the scroll position, and the
 * browser drops the reader screens above the paragraph they were on. The place
 * is held by section, not by pixel: the two languages set to different heights.
 */
export function holdPlace(): () => void {
  // a pinned section stays at the top while it travels; its spacer moves
  const top = (section: HTMLElement) =>
    (section.closest('.pin-spacer') ?? section).getBoundingClientRect().top

  const held = [...document.querySelectorAll<HTMLElement>('main > section[id], main > .pin-spacer > section[id]')]
    .findLast((section) => top(section) <= window.innerHeight / 2)
  if (!held) return () => {}
  const { id } = held
  const was = top(held)

  return () => {
    const section = document.getElementById(id)
    if (!section) return
    // triggers measure a tick after they are made: have the pin's travel now
    ScrollTrigger.refresh()
    window.scrollBy({ top: top(section) - was, behavior: 'instant' })
  }
}
