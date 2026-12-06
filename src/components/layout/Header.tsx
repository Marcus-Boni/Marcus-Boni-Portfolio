import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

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

/** Staggered rise for the menu's entries, in reading order. */
const entryMotion = (index: number) => ({
  initial: { y: 80, opacity: 0 },
  animate: {
    y: 0,
    opacity: 1,
    transition: { delay: 0.25 + index * 0.07, duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: { opacity: 0, transition: { duration: 0.2 } },
})

// Sized by the shorter of width and height so the whole menu fits the window
// without scrolling; the overlay still scrolls if a window is smaller still.
const ENTRY = 'group flex items-baseline gap-4 py-1 text-left'
const PRIMARY_TEXT =
  'text-[clamp(2.25rem,min(8vw,8.5svh),5.5rem)] leading-[1.05] text-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3'
const SECONDARY_TEXT =
  'text-[clamp(1.75rem,min(5vw,6svh),3.25rem)] leading-[1.1] text-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-3'
const ORDINAL = 'font-mono text-xs text-smoke transition-colors duration-300 group-hover:text-ember'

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
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (open) lenis?.stop()
    else lenis?.start()
  }, [open, lenis])

  // The open menu is modal: the page behind it leaves the tab order and the
  // accessibility tree, Escape closes it, and focus goes in and comes back.
  useEffect(() => {
    if (!open) return
    const menu = menuRef.current
    const header = headerRef.current
    const toggle = menuButtonRef.current
    const behind = [...(menu?.parentElement?.children ?? [])].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== menu && el !== header,
    )
    for (const el of behind) el.inert = true
    menu?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      for (const el of behind) el.inert = false
      // reclaim focus only if it was left in the menu; a route link moves it on
      const active = document.activeElement
      if (!active || active === document.body || menu?.contains(active))
        toggle?.focus({ preventScroll: true })
    }
  }, [open, menuButtonRef])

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
        ref={headerRef}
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
            onClick={() => goTo('hero')}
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
              aria-controls="site-menu"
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
            ref={menuRef}
            key="menu"
            id="site-menu"
            aria-label={t.header.menu}
            initial="closed"
            animate="open"
            exit="closed"
            variants={overlayVariants}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            data-lenis-prevent
            className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-ink-soft"
          >
            <div className="flex min-h-full flex-col justify-between gap-10 px-5 pt-24 pb-8 md:px-8 md:pt-28 md:pb-10">
              <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
                <ul className="flex flex-col">
                  {sectionIds.map((id, index) => (
                    <motion.li key={id} {...entryMotion(index)}>
                      <button
                        type="button"
                        onClick={() => goTo(id)}
                        data-cursor="link"
                        className={ENTRY}
                      >
                        <span className={ORDINAL}>{String(index + 1).padStart(2, '0')}</span>
                        <HoverItalic text={t.sections[id]} className={PRIMARY_TEXT} />
                        <span
                          aria-hidden
                          className="-translate-x-4 font-display-italic text-2xl text-ember opacity-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:opacity-100 md:text-4xl"
                        >
                          ↗
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </ul>

                {/* Routes, not sections of this page: their own group, under a
                    rule on small screens and in a side column from lg. */}
                <ul className="flex flex-col gap-1 border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pb-2 lg:pl-10">
                  <motion.li {...entryMotion(sectionIds.length)}>
                    <Link
                      to={blogTo}
                      onClick={() => setOpen(false)}
                      data-cursor="link"
                      className={ENTRY}
                    >
                      <span className={ORDINAL}>↗</span>
                      <HoverItalic text={t.blog.label} className={SECONDARY_TEXT} />
                    </Link>
                  </motion.li>
                  <motion.li {...entryMotion(sectionIds.length + 1)}>
                    <Link
                      to={askTo}
                      onClick={() => setOpen(false)}
                      data-cursor="link"
                      className={ENTRY}
                    >
                      <span className="font-mono text-xs text-ember">⌘K</span>
                      <HoverItalic text={t.agent.pageTitle} className={SECONDARY_TEXT} />
                    </Link>
                  </motion.li>
                </ul>
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.6 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="flex flex-wrap items-end justify-between gap-6 border-t border-line pt-5"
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
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
