import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { LUMEN_UNLOCK_EVENT } from '@/components/layout/ArcadeEasterEgg'

import { useSiteContent } from '@/content/SiteContentContext'
import { sectionIds } from '@/data/profile'
import { useMagnetic } from '@/hooks/useMagnetic'
import { useScrollHeader } from '@/hooks/useScrollHeader'
import { useLanguage } from '@/i18n/LanguageContext'
import { triggerAgentDrawer } from '@/lib/agent-trigger'
import { HoverItalic } from '@/components/ui/HoverItalic'
import { LanguageToggle } from '@/components/ui/LanguageToggle'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cn } from '@/lib/utils'

function LiveClock() {
  const [time, setTime] = useState(() => formatTime())

  function formatTime() {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date())
  }

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {time}
    </span>
  )
}

const overlayVariants = {
  closed: { clipPath: 'inset(0% 0% 100% 0%)' },
  open: { clipPath: 'inset(0% 0% 0% 0%)' },
}

export function Header() {
  const [open, setOpen] = useState(false)
  const lenis = useLenis()
  const { t, locale } = useLanguage()
  const blogTo = locale === 'en' ? '/en/blog' : '/blog'
  const askTo = locale === 'en' ? '/en/ask' : '/ask'
  const { content } = useSiteContent()
  const { profile, socials } = content
  const { scrolled, hidden } = useScrollHeader(open)
  const menuButtonRef = useMagnetic<HTMLButtonElement>(0.3)
  const logoTapsRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 })

  const handleLogoTap = (event: React.MouseEvent<HTMLButtonElement>) => {
    const now = event.timeStamp
    const prev = logoTapsRef.current
    const count = now - prev.lastAt < 1800 ? prev.count + 1 : 1
    logoTapsRef.current = { count, lastAt: now }
    if (count >= 5) {
      logoTapsRef.current = { count: 0, lastAt: 0 }
      window.dispatchEvent(new CustomEvent(LUMEN_UNLOCK_EVENT))
      return
    }
    goTo('hero')
  }

  useEffect(() => {
    if (open) lenis?.stop()
    else lenis?.start()
  }, [open, lenis])

  const goTo = (id: string) => {
    setOpen(false)
    // wait a beat for the overlay to start closing before scrolling
    window.setTimeout(() => {
      const target = document.getElementById(id)
      if (!target) return
      if (lenis) lenis.scrollTo(target, { duration: 1.6 })
      else target.scrollIntoView({ behavior: 'smooth' })
    }, 350)
  }

  return (
    <>
      <motion.header
        initial={false}
        animate={{ y: hidden ? '-115%' : '0%' }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="vt-header fixed inset-x-0 top-0 z-50"
      >
        {/* glass layer — fades in once scrolled past the fold */}
        <div
          aria-hidden
          className={cn(
            'absolute inset-0 -z-10 border-b backdrop-blur-xl transition-opacity duration-500',
            'border-line/60 bg-ink/55 shadow-[0_12px_44px_-22px_var(--shade)]',
            scrolled && !open ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div className="flex items-center justify-between px-5 py-4 md:px-8">
          <button
            onClick={handleLogoTap}
            className="font-display-italic text-2xl leading-none text-bone"
            aria-label={t.header.backHome}
          >
            mb<span className="text-ember">.</span>
          </button>

          <div className="hidden items-center gap-8 font-mono text-[11px] tracking-[0.18em] text-bone md:flex">
            <span>{profile.locationShort}</span>
            <LiveClock />
          </div>

          <div className="flex items-center gap-5 md:gap-7">
            <button
              type="button"
              onClick={() => triggerAgentDrawer()}
              aria-label={t.header.openAsk}
              data-cursor="link"
              className="hidden items-center gap-2 border border-line px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-bone-dim uppercase transition-colors hover:border-ember hover:text-ember sm:inline-flex"
            >
              <span>{t.header.ask}</span>
              <kbd className="font-mono text-[9px] text-smoke">⌘K</kbd>
            </button>
            <Link
              to={blogTo}
              className="hidden font-mono text-[11px] tracking-[0.18em] text-bone-dim uppercase transition-colors hover:text-ember sm:block"
            >
              {t.blog.nav}
            </Link>
            <LanguageToggle />
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? t.header.closeMenu : t.header.openMenu}
              className="group flex h-11 items-center gap-3 font-mono text-[11px] tracking-[0.22em] text-bone"
            >
              <span>{open ? t.header.close : t.header.menu}</span>
              <span className="relative block h-[10px] w-7">
                <span
                  className={cn(
                    'absolute left-0 top-0 h-px w-full bg-bone transition-transform duration-300',
                    open && 'translate-y-[4.5px] rotate-45',
                  )}
                />
                <span
                  className={cn(
                    'absolute bottom-0 left-0 h-px w-full bg-bone transition-transform duration-300',
                    open && '-translate-y-[4.5px] -rotate-45',
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.nav
            key="menu"
            initial="closed"
            animate="open"
            exit="closed"
            variants={overlayVariants}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-ink-soft px-5 pb-10 pt-28 md:px-8 lg-short:pt-20 lg-short:pb-6"
          >
            <ul className="flex flex-col gap-1 lg-short:gap-0">
              {sectionIds.map((id, index) => (
                <motion.li
                  key={id}
                  initial={{ y: 80, opacity: 0 }}
                  animate={{
                    y: 0,
                    opacity: 1,
                    transition: {
                      delay: 0.25 + index * 0.07,
                      duration: 0.7,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                >
                  <button
                    onClick={() => goTo(id)}
                    data-cursor="link"
                    className="group flex items-baseline gap-4 py-1 text-left lg-short:py-0.5"
                  >
                    <span className="font-mono text-xs text-smoke transition-colors duration-300 group-hover:text-ember">
                      0{index + 1}
                    </span>
                    <HoverItalic
                      text={t.sections[id]}
                      className="text-[clamp(2.5rem,8vw,5.5rem)] leading-[1.05] text-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3 lg-short:text-[clamp(2rem,7vh,3.5rem)]"
                    />
                    <span
                      aria-hidden
                      className="-translate-x-4 font-display-italic text-2xl text-ember opacity-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:opacity-100 md:text-4xl"
                    >
                      ↗
                    </span>
                  </button>
                </motion.li>
              ))}
              {/* The blog is a route, not a section of this page, so it sits
                  below the section list with its own rule above it. */}
              <motion.li
                initial={{ y: 80, opacity: 0 }}
                animate={{
                  y: 0,
                  opacity: 1,
                  transition: {
                    delay: 0.25 + sectionIds.length * 0.07,
                    duration: 0.7,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
                className="mt-6 border-t border-line pt-6 lg-short:mt-3 lg-short:pt-3"
              >
                <Link
                  to={blogTo}
                  onClick={() => setOpen(false)}
                  data-cursor="link"
                  className="group flex items-baseline gap-4 py-1 text-left lg-short:py-0.5"
                >
                  <span className="font-mono text-xs text-smoke transition-colors duration-300 group-hover:text-ember">
                    ↗
                  </span>
                  <HoverItalic
                    text={t.blog.label}
                    className="text-[clamp(2.5rem,8vw,5.5rem)] leading-[1.05] text-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3 lg-short:text-[clamp(2rem,7vh,3.5rem)]"
                  />
                </Link>
              </motion.li>
              <motion.li
                initial={{ y: 80, opacity: 0 }}
                animate={{
                  y: 0,
                  opacity: 1,
                  transition: {
                    delay: 0.25 + (sectionIds.length + 1) * 0.07,
                    duration: 0.7,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <Link
                  to={askTo}
                  onClick={() => setOpen(false)}
                  data-cursor="link"
                  className="group flex items-baseline gap-4 py-1 text-left lg-short:py-0.5"
                >
                  <span className="font-mono text-xs text-ember transition-colors duration-300">
                    ⌘K
                  </span>
                  <HoverItalic
                    text={t.agent.pageTitle}
                    className="text-[clamp(2.5rem,8vw,5.5rem)] leading-[1.05] text-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3 lg-short:text-[clamp(2rem,7vh,3.5rem)]"
                  />
                </Link>
              </motion.li>
            </ul>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.6 } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="flex flex-wrap items-end justify-between gap-6"
            >
              <div className="flex gap-6 font-mono text-[11px] tracking-[0.18em] text-smoke">
                {socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="link"
                    className="group relative transition-colors hover:text-ember"
                  >
                    {social.label.toUpperCase()}
                    <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-ember transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100" />
                  </a>
                ))}
              </div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-smoke">
                {profile.location.toUpperCase()}
              </p>
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
