import { useLayoutEffect, useRef, useState } from 'react'

import { gsap } from '@/animations/gsap'
import { LetterSheet } from '@/components/contact/LetterSheet'
import { Written } from '@/components/contact/Written'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteContent } from '@/content/SiteContentContext'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/i18n/LanguageContext'
import { triggerAgentDrawer } from '@/lib/agent-trigger'
import { trackEvent } from '@/lib/analytics'
import { blankLetter, timings, topics, type Letter } from '@/lib/letter'
import { isLocaleTransitioning } from '@/lib/locale-transition'

/** The draft outlives the section: a language switch builds the page again. */
let kept = blankLetter

/** One question answered with a tap. Native radios, so arrows and forms work. */
function Choice<T extends string>({ name, legend, options, value, onPick }: {
  name: string
  legend: string
  options: { id: T; label: string }[]
  value: T | null
  onPick: (id: T) => void
}) {
  return (
    <fieldset>
      <legend className="text-sm text-bone-dim">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {options.map(({ id, label }) => (
          <label key={id}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-smoke px-5 text-[0.9375rem] text-bone transition-[background-color,border-color,color,scale] duration-200 select-none hover:border-ember active:scale-[0.97] has-checked:border-ember has-checked:bg-ember has-checked:font-medium has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ember">
            <input type="radio" name={name} value={id} checked={value === id}
              onChange={() => onPick(id)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * The closing invitation, and a contact form nobody has to fill in. Tapping a
 * subject rewrites the title and writes the letter beside it (`LetterSheet`);
 * the whole exchange can be two taps and an address the browser already knows.
 */
export function Contact() {
  const { t } = useLanguage()
  const c = t.contact
  const { content } = useSiteContent()
  const { profile, socials } = content
  const reduced = usePrefersReducedMotion()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const choicesRef = useRef<HTMLDivElement>(null)
  const [letter, setLetter] = useState<Letter>(kept)
  const change = (next: Partial<Letter>) => setLetter((now) => (kept = { ...now, ...next }))

  // the three lines rise into place, once
  useLayoutEffect(() => {
    if (reduced || isLocaleTransitioning()) return
    const context = gsap.context(() => {
      gsap.from('[data-line]', {
        yPercent: 120, duration: 1.1, stagger: 0.12,
        scrollTrigger: { trigger: titleRef.current, start: 'top 85%', once: true },
      })
    }, titleRef)
    return () => context.revert()
  }, [reduced])

  // masked with room for the tail of a g, which display leading cuts off
  const line = 'block overflow-hidden pt-[0.06em] pb-[0.2em] -mb-[0.2em]'

  return (
    <section
      id="contact"
      className="relative flex min-h-svh flex-col justify-between px-5 pt-24 md:px-8 lg:pt-12 lg:pl-24"
      aria-label={t.sections.contact}
    >
      <div>
        <SectionHeading number="06" label={c.label} />

        <div className="mt-10 grid gap-x-16 gap-y-14 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:grid-cols-[minmax(0,1fr)_31rem] xl:gap-x-24 xl:pr-14">
          <div>
            <h2 ref={titleRef} className="font-display text-[clamp(2.625rem,6.1vw,6.5rem)] leading-[1.02]">
              <span className={line}><span data-line className="block">{c.title.opening}</span></span>{' '}
              <span className={line}>
                <span data-line className="block whitespace-nowrap text-ember italic">
                  <Written mode="roll" text={letter.topic ? c.what.options[letter.topic].title : c.title.something} />
                </span>
              </span>{' '}
              <span className={line}><span data-line className="block">{c.title.lasting}.</span></span>
            </h2>
            <p className="mt-6 max-w-md text-base leading-relaxed text-bone-dim">{c.blurb}</p>

            <div ref={choicesRef} className="mt-9 flex max-w-xl flex-col gap-8">
              <Choice name="topic" legend={c.what.legend} value={letter.topic}
                options={topics.map((id) => ({ id, label: c.what.options[id].chip }))}
                onPick={(topic) => change({ topic })} />
              <Choice name="timing" legend={c.when.legend} value={letter.timing}
                options={timings.map((id) => ({ id, label: c.when.options[id].chip }))}
                onPick={(timing) => change({ timing })} />
            </div>
            <button type="button" onClick={() => triggerAgentDrawer()}
              className="mt-7 min-h-11 cursor-pointer text-left text-sm text-bone-dim underline underline-offset-4 transition-colors hover:text-ember">
              {c.askCta}
            </button>
          </div>

          <LetterSheet letter={letter} onChange={change}
            onMissing={() => choicesRef.current?.querySelector('input')?.focus()} />
        </div>
      </div>

      <footer className="mt-20 border-t border-line py-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <ul className="flex flex-col gap-6 sm:flex-row sm:gap-x-10 sm:gap-y-3" role="list">
            {socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="link"
                  onClick={() =>
                    trackEvent('outbound_click', { label: social.label })
                  }
                  className="group flex flex-col gap-1"
                >
                  <span className="font-mono text-[10px] tracking-[0.25em] text-smoke uppercase">
                    {social.label}
                  </span>
                  <span className="relative w-fit text-sm text-bone transition-colors duration-300 group-hover:text-ember">
                    {social.handle}
                    <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-ember transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100" />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-start gap-1 text-left md:items-end md:text-right">
            <span className="font-display-italic text-2xl">
              mb<span className="text-ember">.</span>
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] text-smoke uppercase">
              © {new Date().getFullYear()} {profile.name}
            </span>
          </div>
        </div>
      </footer>
    </section>
  )
}
