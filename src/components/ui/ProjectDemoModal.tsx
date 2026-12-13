import { AnimatePresence, motion } from 'framer-motion'
import { useLenis } from 'lenis/react'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'

import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useLanguage } from '@/i18n/LanguageContext'
import { trackEvent } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { formatDuration, type DemoProject } from '@/lib/work-layout'

/* ─── Authored geometric icons (1.5px stroke, Signal & Ink precision) ─────── */

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M4.2 2.8L13.2 8L4.2 13.2V2.8Z" />
    </svg>
  )
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <rect x="3.5" y="2.75" width="3" height="10.5" />
      <rect x="9.5" y="2.75" width="3" height="10.5" />
    </svg>
  )
}

function VolumeIcon({ muted, className }: { muted: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 6.75H6.25L10.5 3.5V14.5L6.25 11.25H3V6.75Z" />
      {muted ? (
        <>
          <path d="M13 7L16.5 11" />
          <path d="M16.5 7L13 11" />
        </>
      ) : (
        <>
          <path d="M13 6.5C14 7.4 14 10.6 13 11.5" />
          <path d="M15.2 4.5C17 6.3 17 11.7 15.2 13.5" />
        </>
      )}
    </svg>
  )
}

function FullscreenIcon({ active, className }: { active: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
      className={className}
    >
      {active ? (
        <>
          <path d="M6.5 3V6.5H3" />
          <path d="M11.5 3V6.5H15" />
          <path d="M6.5 15V11.5H3" />
          <path d="M11.5 15V11.5H15" />
        </>
      ) : (
        <>
          <path d="M3 6.5V3H6.5" />
          <path d="M15 6.5V3H11.5" />
          <path d="M3 11.5V15H6.5" />
          <path d="M15 11.5V15H11.5" />
        </>
      )}
    </svg>
  )
}

function CloseIcon({ className }: { className?: string }) {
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
      <path d="M3.5 3.5L12.5 12.5" />
      <path d="M12.5 3.5L3.5 12.5" />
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

function ChevronIcon({ dir, className }: { dir: 'left' | 'right'; className?: string }) {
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
      {dir === 'left' ? <path d="M10 3.5L5.5 8L10 12.5" /> : <path d="M6 3.5L10.5 8L6 12.5" />}
    </svg>
  )
}

const pad2 = (n: number) => String(n).padStart(2, '0')

interface ScreeningPlayerProps {
  project: DemoProject
  muted: boolean
  onMutedChange: (next: boolean) => void
  onRetry: () => void
  hasMultiple: boolean
  onStepReel: (delta: number) => void
  onClose: () => void
  dialogRef: React.RefObject<HTMLDivElement | null>
}

/**
 * Keyed per-reel video stage so switching projects resets transport state
 * cleanly via React remount instead of synchronous setState inside effects.
 */
function ScreeningPlayer({
  project,
  muted,
  onMutedChange,
  onRetry,
  hasMultiple,
  onStepReel,
  onClose,
  dialogRef,
}: ScreeningPlayerProps) {
  const { t } = useLanguage()
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const scrubberRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)

  const [playing, setPlaying] = useState(false)
  const [buffering, setBuffering] = useState(true)
  const [failed, setFailed] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(project.demo.duration)
  const [bufferedRatio, setBufferedRatio] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Start playback on mount (triggered from a direct user click).
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = muted
    const attempt = video.play()
    if (attempt && typeof attempt.catch === 'function') {
      attempt.catch(() => {
        // Fallback to muted if a browser policy rejects unmuted autoplay.
        video.muted = true
        onMutedChange(true)
        void video.play().catch(() => {
          setPlaying(false)
          setBuffering(false)
        })
      })
    }
    // Only auto-start when this keyed stage mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync fullscreen state with browser events.
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0
      void video.play()
    } else {
      video.pause()
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    const next = !video.muted
    video.muted = next
    onMutedChange(next)
  }, [onMutedChange])

  const seekTo = useCallback(
    (seconds: number) => {
      const video = videoRef.current
      if (!video) return
      const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration
      if (total <= 0) return
      const clamped = Math.max(0, Math.min(total, seconds))
      video.currentTime = clamped
      setCurrentTime(clamped)
    },
    [duration],
  )

  const toggleFullscreen = useCallback(() => {
    const host = stageRef.current
    if (!host) return
    if (document.fullscreenElement) {
      void document.exitFullscreen?.()
    } else if (host.requestFullscreen) {
      void host.requestFullscreen()
    }
  }, [])

  // Keyboard shortcuts + Tab focus trap while screening room is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === 'Escape') {
        event.preventDefault()
        if (document.fullscreenElement) {
          void document.exitFullscreen?.()
        } else {
          onClose()
        }
        return
      }

      if (event.key === 'Tab') {
        const container = dialogRef.current
        if (!container) return
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
        return
      }

      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      switch (event.key) {
        case ' ':
        case 'k':
        case 'K':
          if ((tag === 'A' || tag === 'BUTTON') && event.key === ' ') return
          event.preventDefault()
          togglePlay()
          break
        case 'm':
        case 'M':
          event.preventDefault()
          toggleMute()
          break
        case 'f':
        case 'F':
          event.preventDefault()
          toggleFullscreen()
          break
        case 'ArrowLeft':
          event.preventDefault()
          if (event.shiftKey) onStepReel(-1)
          else seekTo(currentTime - 5)
          break
        case 'ArrowRight':
          event.preventDefault()
          if (event.shiftKey) onStepReel(1)
          else seekTo(currentTime + 5)
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dialogRef, onClose, togglePlay, toggleMute, toggleFullscreen, onStepReel, seekTo, currentTime])

  const scrubFromClientX = useCallback(
    (clientX: number) => {
      const bar = scrubberRef.current
      if (!bar) return
      const rect = bar.getBoundingClientRect()
      if (rect.width <= 0) return
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const total = duration > 0 ? duration : project.demo.duration
      seekTo(ratio * total)
    },
    [duration, project.demo.duration, seekTo],
  )

  const onScrubDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    scrubFromClientX(event.clientX)
  }

  const onScrubMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    scrubFromClientX(event.clientX)
  }

  const onScrubUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const totalDuration = duration > 0 ? duration : project.demo.duration
  const progress = totalDuration > 0 ? Math.min(1, currentTime / totalDuration) : 0

  return (
    <div ref={stageRef} className="flex min-h-0 flex-auto flex-col overflow-hidden bg-ink">
      <div className="relative flex min-h-0 flex-auto flex-col items-center justify-center overflow-hidden bg-ink p-3 sm:px-6 sm:py-5 lg-short:py-3.5">
        <div className="relative aspect-video min-h-0 max-h-full w-full overflow-hidden">
          <video
            ref={videoRef}
            src={project.demo.video}
            poster={project.demo.poster}
            playsInline
            preload="auto"
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration)
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onProgress={(e) => {
              const v = e.currentTarget
              if (v.buffered.length > 0 && v.duration > 0) {
                setBufferedRatio(
                  Math.min(1, v.buffered.end(v.buffered.length - 1) / v.duration),
                )
              }
            }}
            onPlay={() => {
              setPlaying(true)
              setBuffering(false)
            }}
            onPause={() => setPlaying(false)}
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onEnded={() => setPlaying(false)}
            onError={() => {
              setBuffering(false)
              setPlaying(false)
              setFailed(true)
            }}
            className="absolute inset-0 h-full w-full cursor-pointer object-contain"
          >
            <track kind="captions" />
          </video>

          {/* Center play affordance when paused */}
          {!playing && !failed && !buffering && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={t.work.modal.play}
              data-cursor="link"
              className="group/play absolute inset-0 flex items-center justify-center bg-ink/30 transition-colors hover:bg-ink/20"
            >
              <span className="flex size-16 items-center justify-center rounded-full border border-ember bg-ink/85 text-bone transition-transform duration-300 group-hover/play:scale-105 group-hover/play:text-ember sm:size-20">
                <PlayIcon className="ml-0.5 size-6 sm:size-7" />
              </span>
            </button>
          )}

          {/* Minimal buffering indicator */}
          {buffering && !failed && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <span className="size-8 animate-spin rounded-full border border-line border-t-ember" />
            </div>
          )}

          {/* Graceful error state */}
          {failed && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink/92 p-6 text-center">
              <p className="font-mono text-xs tracking-[0.14em] text-bone-dim uppercase">
                {t.work.modal.error}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onRetry}
                  className="border border-ember px-4 py-2 font-mono text-[11px] tracking-[0.2em] text-ember uppercase transition-colors hover:bg-ember hover:text-ink"
                >
                  {t.work.modal.retry}
                </button>
                <a
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-line px-4 py-2 font-mono text-[11px] tracking-[0.2em] text-bone uppercase transition-colors hover:border-bone"
                >
                  {t.work.viewOnGithub} ↗
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Docked Transport Controls (unobstructed video + AA contrast) ── */}
      <div className="shrink-0 border-t border-line bg-ink-soft px-4 pt-2.5 pb-3 sm:px-6">
        <div
          ref={scrubberRef}
          role="slider"
          tabIndex={0}
          aria-label={t.work.modal.seek}
          aria-valuemin={0}
          aria-valuemax={Math.round(totalDuration)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatDuration(currentTime)} / ${formatDuration(totalDuration)}`}
          onPointerDown={onScrubDown}
          onPointerMove={onScrubMove}
          onPointerUp={onScrubUp}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault()
              seekTo(currentTime - 2)
            } else if (event.key === 'ArrowRight') {
              event.preventDefault()
              seekTo(currentTime + 2)
            }
          }}
          data-cursor="link"
          className="group/scrub relative flex h-5 cursor-pointer items-center touch-none select-none"
        >
          <span className="relative block h-[2px] w-full bg-line transition-[height] duration-200 group-hover/scrub:h-[3px]">
            <span
              className="absolute inset-y-0 left-0 bg-smoke/45"
              style={{ width: `${bufferedRatio * 100}%` }}
            />
            <span
              className="absolute inset-y-0 left-0 bg-ember"
              style={{ width: `${progress * 100}%` }}
            />
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember opacity-0 transition-opacity duration-200 group-hover/scrub:opacity-100 group-focus-visible/scrub:opacity-100"
            style={{ left: `${progress * 100}%` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              data-cursor="link"
              aria-label={playing ? t.work.modal.pause : t.work.modal.play}
              className="inline-flex size-9 items-center justify-center border border-line text-bone transition-colors hover:border-ember hover:text-ember"
            >
              {playing ? (
                <PauseIcon className="size-3.5" />
              ) : (
                <PlayIcon className="ml-0.5 size-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              data-cursor="link"
              aria-label={muted ? t.work.modal.unmute : t.work.modal.mute}
              className={cn(
                'inline-flex size-9 items-center justify-center border transition-colors',
                muted
                  ? 'border-ember/60 text-ember hover:border-ember'
                  : 'border-line text-bone-dim hover:border-ember hover:text-ember',
              )}
            >
              <VolumeIcon muted={muted} className="size-4" />
            </button>

            <span className="font-mono text-[11px] tracking-[0.14em] text-bone-dim tabular-nums">
              <span className="text-bone">{formatDuration(currentTime)}</span>
              <span className="text-smoke"> / </span>
              {formatDuration(totalDuration)}
            </span>
          </div>

          <p className="hidden font-mono text-[10px] tracking-[0.16em] text-smoke uppercase lg:block">
            {t.work.modal.shortcuts}
          </p>

          <div className="flex items-center gap-2">
            {hasMultiple && (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => onStepReel(-1)}
                  data-cursor="link"
                  aria-label={t.work.modal.previous}
                  className="inline-flex size-9 items-center justify-center border border-line text-bone-dim transition-colors hover:border-ember hover:text-ember"
                >
                  <ChevronIcon dir="left" className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onStepReel(1)}
                  data-cursor="link"
                  aria-label={t.work.modal.next}
                  className="-ml-px inline-flex size-9 items-center justify-center border border-line text-bone-dim transition-colors hover:border-ember hover:text-ember"
                >
                  <ChevronIcon dir="right" className="size-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              data-cursor="link"
              aria-label={isFullscreen ? t.work.modal.exitFullscreen : t.work.modal.fullscreen}
              className="inline-flex size-9 items-center justify-center border border-line text-bone-dim transition-colors hover:border-ember hover:text-ember"
            >
              <FullscreenIcon active={isFullscreen} className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ProjectDemoModalProps {
  /** Index into `projects`, or `null` when the screening room is closed. */
  activeIndex: number | null
  projects: DemoProject[]
  onSelect: (index: number) => void
  onClose: () => void
}

/**
 * Signal & Ink editorial screening room.
 *
 * Loads the full 1080p MP4 with audio strictly on demand, docks custom hairline
 * transport controls cleanly beneath the 16:9 canvas so frames stay unobstructed
 * and contrast holds AA across both dark and light schemes, pauses Lenis smooth
 * scroll while open, and offers instant switching across all project reels plus
 * direct GitHub access.
 */
export function ProjectDemoModal({
  activeIndex,
  projects,
  onSelect,
  onClose,
}: ProjectDemoModalProps) {
  const open = activeIndex !== null && activeIndex >= 0 && activeIndex < projects.length
  const project = open ? projects[activeIndex] : null
  const { locale, t } = useLanguage()
  const reduced = usePrefersReducedMotion()
  const lenis = useLenis()
  const titleId = useId()

  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const [muted, setMuted] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  // Pause Lenis + lock page scroll + manage focus return cleanly.
  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true })
    })

    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = prevOverflow
      lenis?.start()
      previousFocusRef.current?.focus?.({ preventScroll: true })
    }
  }, [open, lenis])

  const stepReel = useCallback(
    (delta: number) => {
      if (activeIndex === null || projects.length <= 1) return
      const next = (activeIndex + delta + projects.length) % projects.length
      onSelect(next)
    },
    [activeIndex, projects.length, onSelect],
  )

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && project && activeIndex !== null && (
        <motion.div
          key="project-demo-modal"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.01 : 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/92 p-3 backdrop-blur-md sm:p-6 md:p-8"
          data-lenis-prevent
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-label={t.work.modal.dialogLabel}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: reduced ? 0.01 : 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden border border-line bg-ink text-bone sm:max-h-[calc(100dvh-3rem)] md:max-h-[calc(100dvh-4rem)]"
          >
            {/* ── Masthead ── */}
            <header className="relative z-10 flex shrink-0 flex-col gap-3 border-b border-line bg-ink px-4 py-3.5 sm:px-6 sm:py-4 md:flex-row md:items-center md:justify-between md:gap-6">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.2em] uppercase">
                  <span className="shrink-0 text-ember tabular-nums">
                    {pad2(activeIndex + 1)} / {pad2(projects.length)}
                  </span>
                  <span aria-hidden="true" className="text-line">
                    ·
                  </span>
                  <span className="truncate text-smoke">
                    {project.year} — {project.stack.slice(0, 4).join(' / ')}
                  </span>
                </div>
                <h2
                  id={titleId}
                  className="mt-1 truncate font-display text-2xl leading-[1.1] text-bone sm:text-[1.85rem]"
                >
                  {project.title}
                </h2>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-2.5 md:flex-nowrap">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="link"
                    onClick={() =>
                      trackEvent('outbound_click', { label: `${project.title} (modal site)` })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border border-ember/70 px-3 font-mono text-[10px] tracking-[0.2em] text-ember uppercase transition-colors hover:border-ember hover:bg-ember hover:text-ink"
                  >
                    <span>{t.work.visitSite}</span>
                    <ArrowUpRightIcon className="size-3.5" />
                  </a>
                )}

                <a
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="link"
                  onClick={() =>
                    trackEvent('outbound_click', { label: `${project.title} (modal)` })
                  }
                  className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border border-line px-3 font-mono text-[10px] tracking-[0.2em] text-bone uppercase transition-colors hover:border-ember hover:text-ember"
                >
                  <span>{t.work.viewOnGithub}</span>
                  <ArrowUpRightIcon className="size-3.5" />
                </a>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  data-cursor="link"
                  aria-label={t.work.modal.close}
                  className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap border border-line px-3 font-mono text-[10px] tracking-[0.2em] text-bone-dim uppercase transition-colors hover:border-ember hover:text-ember"
                >
                  <span className="hidden sm:inline">{t.work.modal.close}</span>
                  <CloseIcon className="size-3.5" />
                </button>
              </div>
            </header>

            {/* ── Keyed video stage + transport rail ── */}
            <ScreeningPlayer
              key={`${project.demo.video}:${reloadNonce}`}
              project={project}
              muted={muted}
              onMutedChange={setMuted}
              onRetry={() => setReloadNonce((n) => n + 1)}
              hasMultiple={projects.length > 1}
              onStepReel={stepReel}
              onClose={onClose}
              dialogRef={dialogRef}
            />

            {/* ── Bottom description + Reel Switcher ── */}
            <footer className="relative z-10 shrink-0 border-t border-line bg-ink px-4 py-3.5 sm:px-6">
              <div className="flex flex-col gap-3">
                <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-bone-dim sm:text-sm">
                  {project.description[locale]}
                </p>

                {projects.length > 1 && (
                  <nav
                    aria-label={t.work.modal.reelLabel}
                    className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                  >
                    {projects.map((item, idx) => {
                      const active = idx === activeIndex
                      return (
                        <button
                          key={item.id ?? item.title}
                          type="button"
                          onClick={() => onSelect(idx)}
                          aria-current={active ? 'true' : undefined}
                          data-cursor="link"
                          className={cn(
                            'group/tab relative inline-flex shrink-0 items-center gap-2 border px-2.5 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors',
                            active
                              ? 'border-ember bg-ember/10 text-bone'
                              : 'border-line text-smoke hover:border-bone-dim hover:text-bone',
                          )}
                        >
                          <span className={cn('tabular-nums', active && 'text-ember')}>
                            {pad2(idx + 1)}
                          </span>
                          <span>{item.title}</span>
                          <span className="text-smoke tabular-nums">
                            {formatDuration(item.demo.duration)}
                          </span>
                        </button>
                      )
                    })}
                  </nav>
                )}
              </div>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
