import { Fragment, useMemo, useState, type KeyboardEvent } from 'react'
import { useLenis } from 'lenis/react'

import { useSiteContent } from '@/content/SiteContentContext'
import type { TechItem } from '@/data/profile'
import { useLanguage } from '@/i18n/LanguageContext'
import { perRow, provenPractices, stackThreads, type Shown } from '@/lib/stack-threads'
import { cn } from '@/lib/utils'
import { Loom } from '@/components/canvas/Loom'
import { SectionHeading } from '@/components/ui/SectionHeading'

type Category = TechItem['category']

const categories: Category[] = ['frontend', 'backend', 'data', 'ops']

/** Deliveries a tool shows at once: what one line of names holds. */
const AT_ONCE = 3

const ARROWS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** One tab stop per layer; the arrows walk the names inside it. */
function walk(event: KeyboardEvent<HTMLElement>) {
  const step = ARROWS[event.key]
  if (!step) return
  const names = Array.from(event.currentTarget.querySelectorAll('button'))
  const at = names.indexOf(document.activeElement as HTMLButtonElement)
  event.preventDefault()
  names[(at + step + names.length) % names.length]?.focus()
}

/**
 * What stays when the tools change, and the proof of it. Six practices, three
 * of engineering and three of building with AI, are on the page in full; the
 * one chosen weaves the few deliveries that show it (fig. 02): each thread
 * leaves a project, with what was done there under its name, and passes
 * through the tools it was built with. `Loom` draws the threads.
 *
 * A tool works the same way: press it and the threads are deliveries that used
 * it. One with no delivery on record is plain text.
 */
export function Stack() {
  const { t, locale } = useLanguage()
  const lenis = useLenis()
  const { content } = useSiteContent()

  const threads = useMemo(() => stackThreads(content, locale), [content, locale])
  const practices = useMemo(() => provenPractices(threads, locale), [threads, locale])
  const groups = categories.map((category) => ({
    category,
    technologies: content.techStack.filter((tech) => tech.category === category),
  })).filter((group) => group.technologies.length > 0)

  const [chosen, setChosen] = useState<string | null>(null)
  /** The tool being asked about, which outranks the practice. */
  const [asked, setAsked] = useState<string | null>(null)
  /** The delivery under the pointer. */
  const [followed, setFollowed] = useState<number | null>(null)
  /** The name each layer's tab stop is on. */
  const [stops, setStops] = useState<Partial<Record<Category, string>>>({})

  const practice = practices.find(({ id }) => id === chosen) ?? practices[0]
  const using = useMemo(
    () => (asked ? threads.filter(({ tools }) => tools.includes(asked)) : []), [threads, asked],
  )
  const shown = useMemo<Shown[]>(
    () => using.length > 0
      ? using.slice(0, AT_ONCE).map((thread) => ({ ...thread, note: thread.detail }))
      : practice?.shown ?? [],
    [using, practice],
  )
  const paths = useMemo(() => shown.map(({ tools }) => tools), [shown])
  const lit = new Set((followed === null ? shown : shown.slice(followed, followed + 1))
    .flatMap(({ tools }) => tools))
  const subject = using.length > 0 ? asked : practice?.title[locale]

  const ask = (next: { practice: string } | { tool: string | null }) => {
    setFollowed(null)
    if ('practice' in next) setChosen(next.practice)
    setAsked('tool' in next ? next.tool : null)
  }

  return (
    <section
      id="craft"
      className="px-5 py-24 md:px-8 lg:pt-12 lg:pb-14 lg:pl-24"
      aria-label={t.craft.label}
    >
      <SectionHeading number="05" label={t.craft.label} />

      <div className="mt-10 flex flex-col gap-6 lg:mt-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12 xl:pr-14">
        <h2 className="font-display text-[clamp(2.25rem,3.9vw,4.25rem)] leading-[1.06] max-lg:text-balance lg:whitespace-nowrap">
          {t.craft.statement}
        </h2>
        <div className="flex max-w-md flex-col gap-1 lg:max-w-80">
          <p className="text-sm leading-relaxed text-bone-dim">
            {t.craft.intro}
          </p>
          <a href="#work"
            onClick={(event) => {
              const target = document.getElementById('work')
              if (!target || !lenis) return
              // A pinned section's position changes during its horizontal
              // journey; its spacer retains the actual start of the section.
              event.preventDefault()
              event.stopPropagation()
              lenis.scrollTo(target.closest<HTMLElement>('.pin-spacer') ?? target,
                { duration: 1.6 })
            }}
            className="group/link inline-flex min-h-11 w-fit items-center gap-3 font-mono text-[11px] tracking-[0.18em] text-bone uppercase transition-colors hover:text-ember focus-visible:text-ember">
            <span className="h-px w-8 origin-left bg-current transition-transform duration-500 ease-out-expo group-hover/link:scale-x-150" />
            {t.craft.seeProjects}
          </a>
        </div>
      </div>

      <div className="mt-12 lg:mt-8 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-x-10 xl:grid-cols-[21rem_minmax(0,1fr)] xl:gap-x-16 xl:pr-14">
        <div className="flex flex-col gap-7">
          {(['engineering', 'ai'] as const).map((group) => {
            const own = practices.filter((entry) => entry.group === group)
            return own.length > 0 && (
              <div key={group} role="group" aria-labelledby={`practices-${group}`}>
                <h3 id={`practices-${group}`} className="font-mono text-[11px] tracking-[0.18em] text-ember uppercase">
                  {t.craft.groups[group]}
                </h3>
                <ul role="list" className="mt-3 grid grid-cols-3 border-t border-line lg:grid-cols-1">
                  {own.map(({ id, title, summary }) => {
                    const current = !asked && id === practice?.id
                    return (
                      <li key={id} className="lg:border-b lg:border-line">
                        <button type="button" aria-pressed={current}
                          onClick={() => ask({ practice: id })}
                          className={cn(
                            'group/practice relative flex min-h-12 w-full cursor-pointer flex-col justify-center py-3 text-left lg:py-2.5 lg:pl-5',
                            'before:absolute before:top-[-1px] before:left-0 before:h-0.5 before:w-full before:origin-left before:bg-ember before:transition-transform before:duration-300 before:ease-out-expo lg:before:top-0 lg:before:h-full lg:before:w-0.5 lg:before:origin-top',
                            current ? 'before:scale-100' : 'before:scale-x-0 lg:before:scale-x-100 lg:before:scale-y-0',
                          )}>
                          <span className={cn(
                            'text-base font-semibold transition-colors group-hover/practice:text-ember lg:text-lg',
                            current ? 'text-ember' : 'text-bone',
                          )}>{title[locale]}</span>
                          <span className="mt-1 text-sm leading-snug text-bone-dim max-lg:hidden">{summary[locale]}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>

        <div data-loom onKeyDown={(event) => { if (event.key === 'Escape') ask({ tool: null }) }}
          className="relative mt-9 lg:mt-0">
          <Loom threads={paths} followed={followed} />

          <div data-loom-quiet aria-live="polite" className="relative">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-sm text-bone-dim">{t.craft.proof}</span>
              <span className="font-display text-2xl leading-none text-ember italic lg:text-3xl">{subject}</span>
              {using.length > AT_ONCE && (
                <span className="text-sm text-bone-dim">{t.craft.more(using.length - AT_ONCE)}</span>
              )}
            </p>
            {!asked && (
              <p className="mt-2 text-sm leading-snug text-bone-dim lg:hidden">{practice?.summary[locale]}</p>
            )}
          </div>
          <ul role="list" className="relative mt-5 grid grid-cols-2 gap-x-6 gap-y-5 lg:min-h-20 lg:items-start lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
            {shown.map(({ id, name, note }, index) => (
              <li key={`${subject}-${id}`} data-head
                onPointerEnter={(event) => { if (event.pointerType === 'mouse') setFollowed(index) }}
                onPointerLeave={() => setFollowed(null)}
                className="pb-3 transition-opacity duration-300 starting:opacity-0">
                <p className="text-[0.9375rem] leading-snug font-semibold text-bone lg:text-base">{name}</p>
                <p className="mt-1 text-[0.8125rem] leading-snug text-bone-dim">{note}</p>
              </li>
            ))}
          </ul>

        {groups.map(({ category, technologies }, layer) => {
          const held = technologies.filter((tech) => threads.some(({ tools }) => tools.includes(tech.name)))
          const stop = stops[category] ?? held[0]?.name
          const across = perRow(technologies.length)
          return (
            <section key={category} aria-labelledby={`craft-${category}`} className="relative mt-12 lg:mt-8">
              <h3 id={`craft-${category}`} data-loom-quiet
                className="w-fit font-mono text-[11px] tracking-[0.18em] text-bone-dim uppercase">
                {t.craft.categories[category]}
              </h3>
              <div role="toolbar" aria-labelledby={`craft-${category}`} onKeyDown={walk}>
                <ul role="list"
                  className="mt-4 flex flex-wrap justify-around gap-x-5 gap-y-4 lg:mt-1.5 lg:gap-y-2.5">
                  {technologies.map((tech, index) => {
                    const row = Math.floor(index / across)
                    const ends = index % across === across - 1 && index < technologies.length - 1
                    return (
                      <Fragment key={tech.id ?? tech.name}>
                        <li
                          data-word={tech.name} data-layer={layer} data-tone={asked === tech.name ? 'asked' : lit.has(tech.name) ? undefined : 'far'}
                          className={cn(
                            'loom-word text-[1.0625rem] leading-7 font-medium whitespace-nowrap text-bone xl:text-lg xl:leading-7',
                            // rows lean opposite ways, like brickwork, so what
                            // hangs from one falls between the names of the next
                            row % 2 === 1 && index % across === 0 && 'lg:ml-[7%]',
                            row % 2 === 0 && ends && 'lg:mr-[7%]',
                          )}>
                          {held.includes(tech) ? (
                            <button type="button"
                              tabIndex={tech.name === stop ? 0 : -1}
                              aria-pressed={asked === tech.name}
                              aria-description={threads.filter(({ tools }) => tools.includes(tech.name))
                                .map(({ name }) => name).join(', ')}
                              onFocus={() => setStops((now) => ({ ...now, [category]: tech.name }))}
                              onClick={() => ask({ tool: asked === tech.name ? null : tech.name })}
                              className="cursor-pointer transition-colors hover:text-ember">{tech.name}</button>
                          ) : tech.name}
                        </li>
                        {ends && <li aria-hidden="true" className="basis-full max-lg:hidden" />}
                      </Fragment>
                    )
                  })}
                </ul>
              </div>
            </section>
          )
        })}
          <p data-loom-quiet className="mt-8 w-fit max-w-full text-[0.8125rem] leading-snug text-bone-dim">
            <span className="mr-3 font-mono text-[10px] tracking-[0.25em] text-ember uppercase">{t.craft.figcaption}</span>
            {t.craft.hint}
          </p>
        </div>
      </div>
    </section>
  )
}
