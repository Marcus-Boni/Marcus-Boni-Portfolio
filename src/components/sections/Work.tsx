import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react'

import { gsap } from '@/animations/gsap'
import { ProjectDemoModal } from '@/components/ui/ProjectDemoModal'
import { HoverItalic } from '@/components/ui/HoverItalic'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { useSiteContent } from '@/content/SiteContentContext'
import type { Project, ProjectDemo } from '@/data/profile'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useScramble } from '@/hooks/useScramble'
import { useGsapScope } from '@/hooks/useScrollReveal'
import { useLanguage } from '@/i18n/LanguageContext'
import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import {
  WORK_TRAVEL_RATIO,
  formatDuration,
  workTrackDistance,
  type DemoProject,
} from '@/lib/work-layout'

function PlayTriangleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M3.5 2.4L11.6 7L3.5 11.6V2.4Z" />
    </svg>
  )
}

function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
    >
      <path d="M4.5 11.5L11.5 4.5" />
      <path d="M5.5 4.5H11.5V10.5" />
    </svg>
  )
}

function prefersDataSaver(): boolean {
  if (typeof navigator === 'undefined') return false
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return Boolean(conn?.saveData)
}

/**
 * Hairline-framed cinema plate inside each curated project panel.
 *
 * Paints the WebP poster immediately, mounts the lightweight muted UI preview
 * MP4 only once the plate nears the viewport, pauses automatically off-screen
 * or when the tab hides, and stays strictly static under `prefers-reduced-motion`
 * or `saveData`. Keeping the film inside its own architectural frame preserves
 * flat `ink` surfaces behind every line of copy in both dark and light schemes.
 */
function AmbientDemoPlate({
  demo,
  demoBadge,
  reduced,
  paused,
}: {
  demo: ProjectDemo
  demoBadge: string
  reduced: boolean
  paused: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [shouldMountVideo, setShouldMountVideo] = useState(false)
  const [inView, setInView] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    if (reduced || prefersDataSaver()) return
    const node = hostRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const warmObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountVideo(true)
          warmObserver.disconnect()
        }
      },
      { rootMargin: '260px 260px' },
    )

    const playObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting)
        setInView(visible)
      },
      { threshold: 0.08 },
    )

    warmObserver.observe(node)
    playObserver.observe(node)
    return () => {
      warmObserver.disconnect()
      playObserver.disconnect()
    }
  }, [reduced])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !shouldMountVideo) return

    const sync = () => {
      const shouldPlay = inView && !paused && !reduced && document.visibilityState === 'visible'
      if (shouldPlay) {
        void video.play().catch(() => {
          /* autoplay blocked: poster remains crisp */
        })
      } else {
        video.pause()
      }
    }

    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      video.pause()
    }
  }, [inView, paused, reduced, shouldMountVideo])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="relative my-6 aspect-video w-full overflow-hidden border border-line bg-ink-soft transition-colors duration-500 group-hover:border-ember/60 group-focus-within:border-ember/60 lg:my-5 lg:aspect-auto lg:min-h-0 lg:flex-1 lg-short:my-3.5"
    >
      {/* Poster image: instant paint, reduced-motion truth, zero layout shift */}
      <img
        src={demo.poster}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn(
          'h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]',
          !reduced && 'group-hover:scale-[1.03] group-focus-within:scale-[1.03]',
        )}
      />

      {/* Lightweight muted ambient UI loop */}
      {shouldMountVideo && !reduced && (
        <video
          ref={videoRef}
          src={demo.preview}
          poster={demo.poster}
          muted
          loop
          playsInline
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          className={cn(
            'absolute inset-0 h-full w-full object-cover object-center transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] group-focus-within:scale-[1.03]',
            videoReady ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}

      {/* Subtle centered play signifier on hover/focus */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/0 transition-colors duration-500 group-hover:bg-ink/25 group-focus-within:bg-ink/25">
        <span className="flex size-14 scale-90 items-center justify-center rounded-full border border-ember bg-ink/85 text-ember opacity-0 backdrop-blur-[2px] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 group-hover:opacity-100 group-focus-within:scale-100 group-focus-within:opacity-100">
          <PlayTriangleIcon className="ml-0.5 size-4" />
        </span>
      </div>

      {/* Real runtime readout tucked cleanly in the corner */}
      <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-2 border border-line bg-ink/90 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-bone uppercase tabular-nums backdrop-blur-[2px]">
        <span className="size-1.5 rounded-full bg-ember" />
        <span>{demoBadge}</span>
        <span className="text-smoke">·</span>
        <span>{formatDuration(demo.duration)}</span>
      </span>
    </div>
  )
}

function ProjectPanel({
  project,
  ordinal,
  gallery,
  reduced,
  modalOpen,
  onOpenDemo,
}: {
  project: Project
  ordinal: string
  gallery: boolean
  reduced: boolean
  modalOpen: boolean
  onOpenDemo?: (project: DemoProject) => void
}) {
  const { locale, t } = useLanguage()
  const hasDemo = Boolean(project.demo?.video && onOpenDemo)
  const numberRef = useRef<HTMLSpanElement>(null)
  const { ref: ctaRef, scramble: scrambleCta } = useScramble<HTMLSpanElement>(
    hasDemo ? t.work.watchDemo : t.work.viewOnGithub,
  )
  const moveTo = useRef<{ x: (v: number) => void; y: (v: number) => void } | null>(
    null,
  )

  useLayoutEffect(() => {
    const el = numberRef.current
    if (!el || reduced || !window.matchMedia('(pointer: fine)').matches) return
    moveTo.current = {
      x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }),
    }
    return () => {
      moveTo.current = null
      gsap.set(el, { x: 0, y: 0 })
    }
  }, [reduced])

  const onEnter = () => scrambleCta()
  const onMove = (event: PointerEvent<HTMLElement>) => {
    if (!moveTo.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const relX = (event.clientX - rect.left) / rect.width - 0.5
    const relY = (event.clientY - rect.top) / rect.height - 0.5
    moveTo.current.x(relX * 36)
    moveTo.current.y(relY * 24)
  }
  const onLeave = () => {
    moveTo.current?.x(0)
    moveTo.current?.y(0)
  }

  // Projects without a demo video keep the classic direct-link editorial panel.
  if (!hasDemo || !project.demo || !onOpenDemo) {
    return (
      <a
        href={project.url}
        target="_blank"
        rel="noreferrer"
        data-cursor="view"
        aria-label={`${project.title} — ${t.work.viewOnGithub}`}
        onPointerEnter={onEnter}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={() => trackEvent('outbound_click', { label: project.title })}
        className={cn(
          'group relative flex w-[86vw] shrink-0 flex-col justify-between border-l border-line px-6 py-10 md:w-[44rem] md:px-12 lg:py-10 lg-short:py-8 xl:py-14',
          gallery && 'lg:[container-type:size]',
        )}
      >
        <span
          ref={numberRef}
          aria-hidden
          className={cn(
            'text-outline pointer-events-none absolute -top-2 right-4 font-sans text-[clamp(5rem,10vw,9rem)] font-bold transition-colors duration-500 will-change-transform group-hover:text-outline-ember',
            gallery &&
              'lg:top-[48%] lg:right-10 lg:-translate-y-1/2 lg:text-[clamp(4rem,calc(100cqh-16.5rem),11rem)] lg:leading-none',
          )}
        >
          {ordinal}
        </span>

        <header>
          <p
            className={cn(
              'font-mono text-[10px] leading-relaxed tracking-[0.25em] text-smoke uppercase',
              gallery ? 'max-lg:pr-28' : 'pr-28',
            )}
          >
            {project.year} — {project.stack.join(' / ')}
          </p>
          <h3 className="mt-6 text-[clamp(2.4rem,5vw,4.5rem)] leading-[0.95] text-bone">
            <HoverItalic text={project.title} />
          </h3>
        </header>

        <div className="mt-10 md:mt-0">
          <p className="max-w-md text-sm leading-relaxed text-bone-dim md:text-base">
            {project.description[locale]}
          </p>
          <span className="mt-8 inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.22em] text-bone uppercase transition-colors group-hover:text-ember">
            <span className="h-px w-10 bg-current transition-all duration-300 group-hover:w-16" />
            <span ref={ctaRef}>{t.work.viewOnGithub}</span>
          </span>
        </div>
      </a>
    )
  }

  const demoProject = project as DemoProject
  const handleSurfaceClick = (event: MouseEvent<HTMLElement>) => {
    // Explicit controls (GitHub link or Watch Demo button) handle their own clicks.
    if ((event.target as HTMLElement).closest('a, button')) return
    onOpenDemo(demoProject)
  }

  return (
    <article
      data-cursor="play"
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={handleSurfaceClick}
      className="group relative flex w-[86vw] shrink-0 cursor-pointer flex-col justify-between overflow-hidden border-l border-line px-6 py-8 md:w-[44rem] md:px-10 lg:py-7 lg-short:py-5 xl:px-12 xl:py-10"
    >
      {/* Top ember signal hairline on hover/focus */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] origin-left scale-x-0 bg-ember transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-within:scale-x-100"
      />

      {/* Top editorial header — fixed single-line metadata & title so every plate aligns on one rail */}
      <header className="relative z-10 flex shrink-0 items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-[10px] leading-relaxed tracking-[0.24em] text-smoke uppercase">
            {project.year} — {project.stack.join(' / ')}
          </p>
          <h3 className="mt-3 text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.02] text-bone lg-short:mt-2 lg-short:text-[clamp(1.85rem,3.2vw,2.75rem)]">
            <HoverItalic text={project.title} singleLine />
          </h3>
        </div>

        <span
          ref={numberRef}
          aria-hidden="true"
          className="text-outline pointer-events-none shrink-0 font-sans text-[clamp(3.2rem,5vw,4.75rem)] leading-[0.82] font-bold transition-colors duration-500 will-change-transform group-hover:text-outline-ember"
        >
          {ordinal}
        </span>
      </header>

      {/* Center band: razor-sharp framed ambient cinema plate */}
      <AmbientDemoPlate
        demo={project.demo}
        demoBadge={t.work.demoBadge}
        reduced={reduced}
        paused={modalOpen}
      />

      {/* Bottom copy + explicit dual actions (always visible, AA on pure ink) */}
      <div className="relative z-10 shrink-0">
        <p className="line-clamp-2 max-w-xl text-sm leading-relaxed text-bone-dim md:text-[15px] lg:min-h-[3.25em] lg-short:text-sm">
          {project.description[locale]}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 md:flex-nowrap lg-short:mt-3.5">
          <button
            type="button"
            data-cursor="link"
            onClick={() => onOpenDemo(demoProject)}
            aria-label={`${project.title} — ${t.work.watchDemo} (${formatDuration(project.demo.duration)})`}
            className="group/btn inline-flex min-h-11 items-center gap-3 font-mono text-[11px] tracking-[0.22em] text-bone uppercase transition-colors hover:text-ember"
          >
            <span className="inline-flex size-7 items-center justify-center border border-ember/70 bg-ink text-ember transition-colors group-hover/btn:border-ember group-hover/btn:bg-ember group-hover/btn:text-ink">
              <PlayTriangleIcon className="ml-0.5 size-3" />
            </span>
            <span ref={ctaRef}>{t.work.watchDemo}</span>
            <span className="text-smoke tabular-nums">
              {formatDuration(project.demo.duration)}
            </span>
          </button>

          <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:inline-block" />

          {project.liveUrl && (
            <>
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                data-cursor="view"
                aria-label={`${project.title} — ${t.work.visitSite}`}
                onClick={() => trackEvent('outbound_click', { label: `${project.title} (site)` })}
                className="inline-flex min-h-11 items-center gap-2 font-mono text-[11px] tracking-[0.22em] text-bone uppercase transition-colors hover:text-ember"
              >
                <span>{t.work.liveSite}</span>
                <ArrowUpRightIcon className="size-3.5" />
              </a>

              <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:inline-block" />
            </>
          )}

          <a
            href={project.url}
            target="_blank"
            rel="noreferrer"
            data-cursor="view"
            aria-label={`${project.title} — ${t.work.viewOnGithub}`}
            onClick={() => trackEvent('outbound_click', { label: project.title })}
            className="inline-flex min-h-11 items-center gap-2 font-mono text-[11px] tracking-[0.22em] text-bone-dim uppercase transition-colors hover:text-ember"
          >
            <span>{t.work.github}</span>
            <ArrowUpRightIcon className="size-3.5" />
          </a>
        </div>
      </div>
    </article>
  )
}

/**
 * Selected work. Desktop: a pinned section where scroll drives a horizontal
 * track of case panels. Touch/mobile: a plain vertical stack.
 */
export function Work() {
  const { t } = useLanguage()
  const reduced = usePrefersReducedMotion()
  const { content } = useSiteContent()
  const { projects, profile } = content

  // Projects marked `home: false` stay in the dossier, `/fit`, and API,
  // keeping the home gallery focused on the curated demonstrations.
  const visibleProjects = useMemo(
    () => projects.filter((project) => project.home !== false),
    [projects],
  )

  const demoProjects = useMemo(
    () =>
      visibleProjects.filter((project): project is DemoProject =>
        Boolean(project.demo?.video),
      ),
    [visibleProjects],
  )

  const [activeDemoIndex, setActiveDemoIndex] = useState<number | null>(null)

  const handleOpenDemo = useCallback(
    (target: DemoProject) => {
      const idx = demoProjects.findIndex(
        (item) => (item.id && item.id === target.id) || item.title === target.title,
      )
      if (idx >= 0) setActiveDemoIndex(idx)
    },
    [demoProjects],
  )

  const handleCloseDemo = useCallback(() => {
    setActiveDemoIndex(null)
  }, [])

  const scopeRef = useGsapScope<HTMLElement>(
    ({ root }) => {
      const track = root.querySelector<HTMLElement>('[data-track]')
      if (!track) return

      const count = root.querySelector<HTMLElement>('[data-work-count]')
      const bar = root.querySelector<HTMLElement>('[data-work-progress]')
      let shown = 0

      const mm = gsap.matchMedia()
      mm.add('(min-width: 1024px)', () => {
        const distance = () =>
          workTrackDistance({
            trackWidth: track.scrollWidth,
            visibleWidth: track.clientWidth,
          })
        gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: () => `+=${distance() * WORK_TRAVEL_RATIO}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            // Position readout, written straight to the DOM: the panel count is
            // read live so content arriving from the CMS never leaves it stale.
            onUpdate: (self) => {
              if (bar) bar.style.transform = `scaleX(${self.progress})`
              const total = track.children.length
              const current = Math.min(total, Math.floor(self.progress * total) + 1)
              if (count && current !== shown) {
                shown = current
                count.textContent = String(current).padStart(2, '0')
              }
            },
          },
        })
      })
      return () => mm.revert()
    },
    [visibleProjects.length],
  )

  return (
    <section id="work" ref={scopeRef} aria-label={t.work.label}>
      <div
        className={cn(
          'px-5 pt-28 md:px-8 md:pt-32 lg:pl-24 lg:pt-24 lg-short:pt-16 xl:pt-32',
          // A column, so the track below can take whatever height the heading
          // leaves: the panels then run to the bottom edge of the screen.
          // The panels leave through the gutter, which is the section rail's:
          // they fade out before they reach its numbers.
          !reduced && 'lg:flex lg:h-svh lg:flex-col lg:overflow-hidden lg:mask-[linear-gradient(to_right,transparent_5rem,black_6rem)]',
        )}
      >
        <SectionHeading number="03" label={t.work.label} />

        <div className="mt-10 flex items-end justify-between lg:mt-12 lg-short:mt-8">
          <h2 className="wdth-condensed font-sans text-mega leading-[0.9] font-bold uppercase">
            {t.work.title}
          </h2>
          {!reduced && (
            <div className="hidden pb-4 font-mono text-[10px] tracking-[0.25em] text-smoke uppercase lg:flex lg:flex-col lg:items-end lg:gap-3">
              <p data-cursor="drag">{t.work.hint}</p>
              <p aria-hidden className="flex items-center gap-4">
                <span className="tabular-nums">
                  <span data-work-count className="text-bone">01</span>
                  {' / '}
                  {String(visibleProjects.length + 1).padStart(2, '0')}
                </span>
                <span className="block h-px w-28 bg-line">
                  <span
                    data-work-progress
                    className="block h-px w-full origin-left scale-x-0 bg-ember"
                  />
                </span>
              </p>
            </div>
          )}
        </div>

        <div
          data-track
          className={cn(
            'mt-12 flex flex-col gap-16 will-change-transform lg:mt-10 lg-short:mt-6 xl:mt-16',
            !reduced && 'lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-0',
          )}
        >
          {visibleProjects.map((project, idx) => (
            <ProjectPanel
              key={project.id ?? project.title}
              project={project}
              ordinal={String(idx + 1).padStart(2, '0')}
              gallery={!reduced}
              reduced={reduced}
              modalOpen={activeDemoIndex !== null}
              onOpenDemo={project.demo?.video ? handleOpenDemo : undefined}
            />
          ))}

          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            data-cursor="view"
            onClick={() => trackEvent('outbound_click', { label: 'GitHub archive' })}
            className="group flex w-[86vw] shrink-0 flex-col items-start justify-center gap-6 border-l border-line px-6 py-10 md:w-[36rem] md:px-12 lg:py-10 lg-short:py-8 xl:py-14"
          >
            <span className="font-mono text-[10px] tracking-[0.25em] text-smoke uppercase">
              {t.work.others(Math.max(0, profile.repoCount - visibleProjects.length))}
            </span>
            <span className="text-[clamp(2.2rem,4.5vw,4rem)] leading-[1] text-bone">
              <HoverItalic text={t.work.archive} />
            </span>
          </a>
        </div>
      </div>

      <ProjectDemoModal
        activeIndex={activeDemoIndex}
        projects={demoProjects}
        onSelect={setActiveDemoIndex}
        onClose={handleCloseDemo}
      />
    </section>
  )
}
