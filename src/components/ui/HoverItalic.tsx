import { cn } from '@/lib/utils'

interface HoverItalicProps {
  /** The word or phrase to cross-fade from upright to italic. */
  text: string
  /** Wrapper classes — sizing, base colour, optional transforms. */
  className?: string
  /**
   * Lock both stacked faces to one line from `md` upward so a slightly wider
   * italic face can never wrap to a phantom second line and shift sibling cards.
   */
  singleLine?: boolean
}

/**
 * Smoothly cross-fades a serif label from upright to italic + ember when a
 * `group` ancestor is hovered.
 *
 * `font-style` / `font-family` are not transitionable, so swapping to the
 * italic face directly snaps instantly. Instead we stack both faces in a single
 * grid cell — the cell sizes to the wider italic copy so there's no layout
 * shift — and ease their opacities in opposite directions. Under reduced motion
 * the global transition reset turns this back into a clean instant swap.
 */
export function HoverItalic({ text, className, singleLine }: HoverItalicProps) {
  return (
    <span
      className={cn(
        singleLine ? 'inline-grid max-w-full md:grid md:grid-cols-1' : 'inline-grid',
        className,
      )}
    >
      <span
        className={cn(
          'col-start-1 row-start-1 font-display transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-0',
          singleLine && 'md:min-w-0 md:truncate md:pr-[0.08em]',
        )}
      >
        {text}
      </span>
      <span
        aria-hidden
        className={cn(
          'col-start-1 row-start-1 font-display-italic text-ember opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100',
          singleLine && 'md:min-w-0 md:truncate md:pr-[0.08em]',
        )}
      >
        {text}
      </span>
    </span>
  )
}
