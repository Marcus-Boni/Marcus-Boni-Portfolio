import { Link } from 'react-router-dom'

import { useSiteContent } from '@/content/SiteContentContext'
import { useMagnetic } from '@/hooks/useMagnetic'
import { useScramble } from '@/hooks/useScramble'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { useLanguage } from '@/i18n/LanguageContext'
import { trackEvent } from '@/lib/analytics'
import { triggerAgentDrawer } from '@/lib/agent-trigger'
import { Button } from '@/components/ui/button'
import { ContactForm } from '@/components/sections/ContactForm'
import { SectionHeading } from '@/components/ui/SectionHeading'

/**
 * Closing statement and contact. A giant serif invitation, one magnetic
 * call-to-action, and the social index as a footer colophon.
 */
export function Contact() {
  const { t } = useLanguage()
  const { content } = useSiteContent()
  const { profile, socials } = content
  const titleRef = useScrollReveal<HTMLHeadingElement>({
    mode: 'lines',
    stagger: 0.12,
  })
  const magneticRef = useMagnetic<HTMLDivElement>(0.25)
  const { ref: ctaRef, scramble: scrambleCta } = useScramble<HTMLSpanElement>(
    t.contact.cta,
  )

  return (
    <section
      id="contact"
      className="relative flex min-h-svh flex-col justify-between px-5 pt-28 md:px-8 md:pt-40 lg:pl-24"
      aria-label={t.sections.contact}
    >
      <div>
        <SectionHeading number="06" label={t.contact.label} />

        <h2
          ref={titleRef}
          data-reveal
          className="mt-14 font-display text-[clamp(3rem,9.5vw,9rem)] leading-[1.02]"
        >
          {t.contact.title}
        </h2>

        <div className="mt-16 flex flex-col items-start gap-10 md:flex-row md:items-center md:gap-16">
          <div
            ref={magneticRef}
            className="inline-block"
            onPointerEnter={() => scrambleCta()}
          >
            <Button asChild size="pill" variant="ember" data-cursor="link">
              <a href={`mailto:${profile.email}`}>
                <span ref={ctaRef}>{t.contact.cta}</span>
              </a>
            </Button>
          </div>
          <div className="max-w-sm space-y-3">
            <p className="text-sm leading-relaxed text-bone-dim">
              {t.contact.blurb}
            </p>
            <button
              type="button"
              onClick={() => triggerAgentDrawer()}
              data-cursor="link"
              className="font-mono text-[11px] tracking-[0.16em] text-ember uppercase underline decoration-ember/50 underline-offset-4 transition-colors hover:text-bone hover:decoration-bone"
            >
              {t.contact.askCta}
            </button>
          </div>
        </div>

        <div className="mt-16 md:mt-20">
          <ContactForm />
        </div>
      </div>

      <footer className="mt-28 border-t border-line py-8">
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
            <div className="flex items-center gap-4">
              <span className="font-display-italic text-2xl">
                mb<span className="text-ember">.</span>
              </span>
              <Link
                to="/arcade"
                data-cursor="link"
                className="group inline-flex min-h-11 items-center gap-2 font-mono text-[11px] text-bone-dim underline decoration-line underline-offset-4 transition-colors hover:text-ember hover:decoration-ember focus-visible:text-ember"
              >
                <span
                  aria-hidden
                  className="inline-flex size-3 items-center justify-center rounded-full border border-line transition-colors duration-300 group-hover:border-ember"
                >
                  <span className="size-1 rounded-full bg-ember transition-transform duration-300 group-hover:scale-125" />
                </span>
                {t.contact.arcadeLink}
                <span className="sr-only">{t.contact.arcadeHint}</span>
              </Link>
            </div>
            <span className="font-mono text-[10px] tracking-[0.2em] text-smoke uppercase">
              © {new Date().getFullYear()} {profile.name}
            </span>
          </div>
        </div>
      </footer>
    </section>
  )
}
