import { useMemo, useState } from 'react'

import type { Step } from '@/animations/assembly'
import { useSiteContent } from '@/content/SiteContentContext'
import type { TechItem } from '@/data/profile'
import { useLanguage } from '@/i18n/LanguageContext'
import { toolsIn } from '@/lib/stack-tools'
import { cn } from '@/lib/utils'
import type { DemoProject } from '@/lib/work-layout'
import { Assembly } from '@/components/canvas/Assembly'
import { SectionHeading } from '@/components/ui/SectionHeading'

const categories: TechItem['category'][] = ['frontend', 'backend', 'data', 'ops']
const steps: Step[] = ['plan', 'ai', 'test', 'review', 'sign']

/**
 * How the work is done, shown instead of told (fig. 02). A published product
 * arrives in pieces and five steps put it together: a person decides, AI
 * writes, tests prove, AI reviews, a person signs. Each step is a switch, and
 * switching one off shows what it was holding up. `Assembly` draws it.
 *
 * The products are the ones with a film in the CMS, and the tools under them
 * are every published one, with those the product on screen names in full ink.
 */
export function Stack() {
  const { t } = useLanguage()
  const { content: { projects, techStack } } = useSiteContent()

  const products = useMemo(() => projects
    .filter((entry): entry is DemoProject => Boolean(entry.demo))
    .map((entry) => ({
      entry, tools: new Set(toolsIn(entry.stack, Object.values(entry.description).join(' '), techStack)),
    })), [projects, techStack])
  const [chosen, setChosen] = useState<string | null>(null)
  const [off, setOff] = useState<Step | null>(null)
  /** Steps the opening has reached; all five when it is not playing. */
  const [reached, setReached] = useState(steps.length)

  // it opens on the product that names the most tools
  const product = products.find(({ entry }) => entry.title === chosen)
    ?? products.reduce<(typeof products)[number] | undefined>(
      (most, next) => (most && most.tools.size >= next.tools.size ? most : next), undefined)
  const groups = categories.map((category) => ({
    category,
    technologies: techStack.filter((tech) => tech.category === category),
  })).filter((group) => group.technologies.length > 0)

  /** Set by the opening, until the reader has used a switch: one of them is touched as a hint. */
  const [nudges, setNudges] = useState(false)

  const onReach = (count: number) => {
    setReached(count)
    if (count === 0) setNudges(true)
  }

  return (
    <section
      id="craft"
      className="relative overflow-x-clip px-5 py-24 md:px-8 lg:pt-12 lg:pb-14 lg:pl-24"
      aria-label={t.craft.label}
    >
      <SectionHeading number="05" label={t.craft.label} />

      {product && (
        <div data-assembly className="relative mt-10 lg:mt-8 lg:grid lg:[@media(height<760px)]:mt-4 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-x-14 xl:grid-cols-[23rem_minmax(0,1fr)] xl:gap-x-20 xl:pr-14">
          <div data-assembly-canvas aria-hidden="true"
            className="assembly-canvas pointer-events-none absolute -inset-x-5 -inset-y-14 md:-inset-x-8 lg:-left-24" />

          <h2 data-assembly-quiet className="relative font-display text-[clamp(3rem,5.4vw,5.5rem)] leading-[0.98] lg:self-end">
            {t.craft.statement}
          </h2>

          <div className="relative mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:self-end">
            <Assembly project={product.entry} off={off} onReach={onReach} />
          </div>

          <div data-assembly-quiet className="relative mt-6 lg:col-start-1 lg:row-span-2 lg:row-start-2 lg:mt-7 lg:self-start">
            <ul data-assembly-steps role="list" className="border-t border-line">
              {steps.map((step, index) => {
                // off by the reader, not reached by the opening yet, or a signature over a fault
                const on = off !== step && index < reached && !(step === 'sign' && off)
                const [who, does] = t.craft.steps[step]
                return (
                  <li key={step} className="border-b border-line">
                    <button type="button" role="switch" aria-checked={on}
                      onClick={() => { setOff(on ? step : null); setNudges(false) }}
                      className={cn(
                        'group/step flex min-h-12 w-full cursor-pointer items-center justify-between text-left text-xl transition-[color,opacity] duration-300 hover:text-ember',
                        off === step ? 'text-ember' : 'text-bone',
                        !on && off !== step && 'opacity-(--dim) hover:opacity-100',
                      )}>
                      <span>
                        <em className="mr-[0.05em] font-display text-[1.4em] leading-none">{who}</em>
                        {' '}{does}
                      </span>
                      <span aria-hidden="true" className={cn(
                        'h-4 w-8 border border-current p-0.5 *:block *:size-2.5 *:border *:border-current *:transition-[translate,background-color] *:duration-300 *:ease-out-expo',
                        on && '*:translate-x-4 *:bg-current',
                        nudges && step === 'test' && reached === steps.length && 'motion-safe:*:animate-switch-nudge',
                      )}><span /></span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p aria-live="polite" className={cn(
              'mt-4 min-h-6 text-sm transition-opacity duration-300',
              off ? 'text-ember' : 'text-bone-dim', !off && reached < steps.length && 'opacity-0',
            )}>
              {off ? t.craft.without[off] : t.craft.hint}
            </p>
          </div>

          <div data-assembly-quiet role="group" aria-label={t.craft.products}
            className="relative mt-6 flex flex-wrap gap-x-6 lg:col-start-2 lg:row-start-3 lg:mt-3 lg:self-start">
            {products.map(({ entry: { title } }) => (
              <button key={title} type="button" aria-pressed={title === product.entry.title}
                onClick={() => { setChosen(title); setOff(null) }}
                className={cn(
                  'min-h-11 cursor-pointer text-sm transition-colors hover:text-ember',
                  title === product.entry.title ? 'text-bone underline decoration-ember underline-offset-8' : 'text-bone-dim',
                )}>{title}</button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:mt-8 lg:[@media(height<760px)]:mt-4 lg:grid-cols-4 xl:pr-14">
        {groups.map(({ category, technologies }) => (
          <section key={category} aria-labelledby={`craft-${category}`} className="border-t border-line pt-3">
            <h3 id={`craft-${category}`} className="font-mono text-[11px] tracking-[0.18em] text-bone-dim uppercase">
              {t.craft.categories[category]}
            </h3>
            <ul role="list" className="mt-2 flex flex-wrap gap-x-3.5">
              {technologies.map(({ id, name }) => (
                <li key={id ?? name} data-used={product?.tools.has(name) || undefined}
                  className="text-[0.9375rem] leading-6 font-medium whitespace-nowrap text-bone-dim transition-[color,opacity] duration-500 not-data-used:opacity-(--dim) data-used:text-bone">{name}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
