import { useEffect } from 'react'

import { Cursor } from '@/components/cursor/Cursor'
import { restoreSiteHead } from '@/blog/lib/seo'
import { AgentLauncher } from '@/components/layout/AgentLauncher'
import { CodeTooth } from '@/components/layout/CodeTooth'
import { Header } from '@/components/layout/Header'
import { SectionRail } from '@/components/layout/SectionRail'
import { SmoothScroll } from '@/components/layout/SmoothScroll'
import { About } from '@/components/sections/About'
import { Contact } from '@/components/sections/Contact'
import { Experience } from '@/components/sections/Experience'
import { Hero } from '@/components/sections/Hero'
import { Stack } from '@/components/sections/Stack'
import { Work } from '@/components/sections/Work'
import { Marquee } from '@/components/ui/Marquee'
import { sectionIds } from '@/data/profile'
import { useLanguage } from '@/i18n/LanguageContext'
import { captureAttributionAndCleanUrl, trackEvent } from '@/lib/analytics'
import { onFirstInteraction } from '@/lib/defer'

const techMarquee = [
  'TypeScript',
  'React',
  'Next.js',
  'Rust',
  'MCP',
  'Node.js',
  'Python',
  'C#',
  'PostgreSQL',
  'Docker',
  'Azure',
]

/** Fire one pageview, then a one-time `section_view` as each section appears. */
function usePageTracking() {
  useEffect(() => {
    // Capture UTM / `ref` attribution and clean the address bar immediately on
    // landing — without loading Firebase or waiting for the first interaction.
    captureAttributionAndCleanUrl()

    // Deferred so the Firestore SDK never loads during the load window; the
    // hide flush still records visitors who bounce without interacting.
    const cancelPageview = onFirstInteraction(() => trackEvent('pageview'), {
      flushOnHide: true,
    })

    const seen = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id
          if (entry.isIntersecting && !seen.has(id)) {
            seen.add(id)
            trackEvent('section_view', { section: id })
          }
        }
      },
      { threshold: 0.4 },
    )

    sectionIds.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => {
      cancelPageview()
      observer.disconnect()
    }
  }, [])
}

export default function App() {
  usePageTracking()
  const { locale, t } = useLanguage()

  useEffect(() => {
    restoreSiteHead(locale)
  }, [locale])

  return (
    <SmoothScroll>
      <Cursor />
      <Header />
      <SectionRail />
      <AgentLauncher />

      {/* under the content: `main` is isolated so it paints over this layer */}
      <CodeTooth />

      {/* keyed by locale: text reveals re-split and ScrollTriggers rebuild */}
      <main key={locale} data-locale-surface className="isolate">
        <Hero />
        <Marquee items={techMarquee} className="mt-px" repeat={2} />
        <About />
        <Work />
        <Experience />
        <Marquee items={t.marquee} reverse repeat={4} />
        <Stack />
        <Contact />
      </main>
    </SmoothScroll>
  )
}
