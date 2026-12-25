import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import type { Box, Progress, Step } from '@/animations/assembly'
import { gsap } from '@/animations/gsap'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { isLocaleTransitioning } from '@/lib/locale-transition'
import { paintColor, useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'
import type { DemoProject } from '@/lib/work-layout'

type Engine = NonNullable<ReturnType<typeof import('@/animations/assembly')['createAssembly']>>

interface AssemblyProps {
  project: DemoProject
  /** The step switched off, or `null` with all five at work. */
  off: Step | null
  /** Steps that have started, 0 to 5, as the opening plays. */
  onReach: (steps: number) => void
}

const ORDER: Step[] = ['plan', 'ai', 'test', 'review', 'sign']
/** When each step comes on in the opening, and for how long (seconds). */
const OPENING: Record<Step, [at: number, lasts: number]> = {
  plan: [0.1, 0.6],
  ai: [0.55, 1.5],
  test: [2.1, 0.75],
  review: [2.85, 0.65],
  sign: [3.5, 0.7],
}

/** What is left standing with one step off: nothing is signed over a fault. */
const standing = (off: Step | null): Progress => ({
  plan: off === 'plan' ? 0 : 1,
  ai: off === 'ai' ? 0 : 1,
  test: off === 'test' ? 0 : 1,
  review: off === 'review' ? 0 : 1,
  sign: off === null ? 1 : 0,
})

/** How long the signed picture is held before its film runs (seconds). */
const HOLD = 0.9

const pieces = () => (window.innerWidth < 768 ? 420 : 900)

const sameFilm = (a: DemoProject, b: DemoProject) =>
  a.demo.poster === b.demo.poster && a.demo.preview === b.demo.preview

const savesData = () =>
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)

/**
 * The picture of a product that five steps put together (see
 * `animations/assembly`). It draws over the nearest `[data-assembly]`, wider
 * than its own frame, and steps back behind `[data-assembly-quiet]`.
 *
 * The opening plays once, when the frame and enough of the steps are on
 * screen. After that a change of `off` moves the same numbers, and a new
 * `project` comes apart and is put together again. Signed, the still picture
 * is held a moment and gives way to the product's film. The clock is GSAP's ticker, only while on screen. Under
 * `prefers-reduced-motion` nothing moves: each state is painted once.
 *
 * The component ships with the page and the engine arrives as the section
 * comes near (CLAUDE.md, pitfall 1). Without WebGL2 the picture stays.
 */
export function Assembly({ project, off, onReach }: AssemblyProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const controls = useRef<{ show: (project: DemoProject) => void; switchOff: (off: Step | null) => void; repaint: () => void } | null>(null)
  const latest = useRef({ project, off, onReach })
  const [live, setLive] = useState(false)
  const reduced = usePrefersReducedMotion()
  const theme = useTheme()

  useLayoutEffect(() => { latest.current = { project, off, onReach } })

  useEffect(() => {
    const frame = frameRef.current
    const figure = frame?.closest<HTMLElement>('[data-assembly]')
    const host = figure?.querySelector<HTMLElement>('[data-assembly-canvas]')
    if (!frame || !figure || !host) return

    let engine: Engine | null = null
    let disposed = false
    let inView = false
    let enough = false
    let failed = false
    let swapping = false
    let running = false
    let opened = false
    let ready = false
    let wanted = latest.current.project
    let time = 0
    let held = 0
    let uploaded = -1
    let opening: gsap.core.Timeline | null = null

    const done: Progress = { plan: 0, ai: 0, test: 0, review: 0, sign: 0 }
    const look = { x: 0, y: 0, press: 0, tiltX: 0, tiltY: 0, rolling: 0, hand: 0 }
    const aim = { x: 0, y: 0, press: 0, tiltX: 0, tiltY: 0 }

    const canvas = document.createElement('canvas')
    canvas.className = 'size-full'
    host.append(canvas)

    const film = document.createElement('video')
    Object.assign(film, { crossOrigin: 'anonymous', muted: true, loop: true, playsInline: true, preload: 'auto' })
    const films = !reduced && !savesData()

    const tick = (_time: number, delta: number) => {
      // lagSmoothing is off (SmoothScroll), so a tab coming back reports one long frame
      const step = Math.min(delta, 50) / 1000
      time += step
      const ease = 1 - Math.exp(-step * 7)
      if (aim.press && look.press < 0.02) Object.assign(look, { x: aim.x, y: aim.y })
      for (const key of ['x', 'y', 'press', 'tiltX', 'tiltY'] as const) look[key] += (aim[key] - look[key]) * ease
      // the picture is signed as it was put together, and only then it moves
      held = done.sign === 1 ? held + step : 0
      if (films && held > HOLD && film.readyState >= 2) {
        if (film.paused) void film.play().catch(() => {})
        // its own clock paces the uploads; `requestVideoFrameCallback` would, but
        // Chromium crashes the tab if the source changes with a callback pending
        const moment = Math.floor(film.currentTime * 30)
        if (moment !== uploaded) engine?.roll(film)
        uploaded = moment
        look.rolling += (1 - look.rolling) * (1 - Math.exp(-step * 4))
      } else if (done.sign === 0) {
        look.rolling = 0
        if (!film.paused) film.pause()
        if (film.currentTime > 0) film.currentTime = 0
      }
      engine?.draw(done, time, look)
    }
    const still = () => engine?.draw(done, time, look)
    const sync = () => {
      const run = inView && !reduced && ready
      if (run && enough && !opened) {
        if (latest.current.off) go(latest.current.off)
        else open()
      }
      if (run === running) return
      running = run
      if (run) gsap.ticker.add(tick)
      else {
        gsap.ticker.remove(tick)
        film.pause()
      }
    }
    const halt = () => {
      opening?.kill()
      opening = null
      gsap.killTweensOf(done)
      gsap.killTweensOf(look)
    }

    const open = (pace = 1) => {
      opened = true
      halt()
      look.hand = 0
      Object.assign(done, { plan: 0, ai: 0, test: 0, review: 0, sign: 0 })
      latest.current.onReach(0)
      opening = gsap.timeline({ onComplete: () => { opening = null } })
      ORDER.forEach((step, index) => {
        const [at, lasts] = OPENING[step]
        opening?.call(() => latest.current.onReach(index + 1), undefined, at)
        opening?.to(done, { [step]: 1, duration: lasts, ease: step === 'ai' ? 'none' : 'sine.inOut' }, at)
      })
      opening.timeScale(pace)
    }

    /** From wherever it stands to what one step off (or none) leaves standing. */
    const go = (next: Step | null) => {
      opened = true
      halt()
      latest.current.onReach(ORDER.length)
      const target = standing(next)
      if (next !== 'ai') gsap.to(look, { hand: 0, duration: 0.4 })
      for (const step of ORDER) {
        if (step === 'ai' && next === 'ai') {
          // apart at once, and then by hand: a few pieces at a time, for as long as it takes
          gsap.to(done, {
            ai: 0, duration: 1.7 * done.ai, ease: 'none',
            onComplete: () => {
              look.hand = 1
              gsap.to(done, { ai: 0.6, duration: 50, ease: 'none' })
            },
          })
          continue
        }
        if (done[step] === target[step]) continue
        // the signature goes first and comes back last
        const signing = step === 'sign' && target.sign === 1
        const waits = signing && (['plan', 'ai', 'test', 'review'] as const).some((other) => done[other] < 1)
        gsap.to(done, {
          [step]: target[step],
          duration: step === 'ai' ? 1.7 : step === 'sign' ? (signing ? 0.9 : 0.35) : 0.95,
          delay: waits ? (done.ai < 1 ? 1.6 : 0.85) : 0,
          ease: step === 'ai' ? 'none' : 'sine.inOut',
        })
      }
    }

    const settle = () => {
      opened = true
      halt()
      const { off: missing } = latest.current
      Object.assign(done, standing(missing))
      look.hand = missing === 'ai' ? 1 : 0
      if (missing === 'ai') done.ai = 0.4
      latest.current.onReach(ORDER.length)
      still()
    }

    const measure = () => {
      const area = canvas.getBoundingClientRect()
      const box = (el: Element) => {
        const rect = el.getBoundingClientRect()
        return { x: rect.left - area.left, y: rect.top - area.top, width: rect.width, height: rect.height }
      }
      const around = (a: Box, b: Box): Box => {
        const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)]
        return {
          x, y,
          width: Math.max(a.x + a.width, b.x + b.width) - x,
          height: Math.max(a.y + a.height, b.y + b.height) - y,
        }
      }
      const [title, steps, products] = [...figure.querySelectorAll('[data-assembly-quiet]')].map(box)
      const place = box(frame)
      // beside the frame the words are one column; stacked, the frame sits between them
      const column = steps.x + steps.width <= place.x
      engine?.fit(area.width, area.height, place,
        column ? [around(title, steps), products] : [title, around(steps, products)])
    }
    const paint = () => engine?.paint({
      page: paintColor(host, '--color-ink'),
      type: paintColor(host, '--color-bone'),
      ember: paintColor(host, '--color-ember'),
    })

    /** The picture first; its film follows and is not waited for. */
    const fetchPicture = async (next: DemoProject) => {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = next.demo.poster
      try {
        await image.decode()
      } catch (error) {
        if (sameFilm(wanted, next)) throw error
        return false
      }
      if (disposed || failed || !sameFilm(wanted, next)) return false
      engine?.load(image, pieces())
      look.rolling = 0
      uploaded = -1
      if (films) film.src = next.demo.preview
      return true
    }
    /** `false` if it was given up. The reader may choose another product meanwhile. */
    const load = async () => {
      while (!(await fetchPicture(wanted))) if (disposed || failed) return false
      return true
    }
    /** Anything the engine cannot do leaves the plain picture on the page. */
    const giveUp = () => {
      failed = true
      ready = false
      sync()
      halt()
      canvas.remove()
      if (disposed) return
      setLive(false)
      latest.current.onReach(ORDER.length)
    }
    const swap = () => load().then((loaded) => {
      if (!loaded) return
      swapping = false
      Object.assign(done, { plan: 0, ai: 0, test: 0, review: 0, sign: 0 })
      if (reduced) settle()
      else if (latest.current.off) go(latest.current.off)
      else open(1.25)
    }).catch(giveUp)

    controls.current = {
      show: (next) => {
        // the CMS answers with new objects: only another film is another product
        const same = sameFilm(next, wanted)
        wanted = next
        if (same || !ready || swapping) return
        swapping = true
        halt()
        if (reduced || !running) void swap()
        else {
          gsap.to(done, { sign: 0, duration: 0.25, ease: 'none' })
          gsap.to(done, { ai: 0, duration: 0.95, ease: 'none', onComplete: () => void swap() })
        }
      },
      switchOff: (next) => {
        // a swap ends on whatever is switched off by then
        if (!ready || swapping || (!opened && !next)) return
        if (reduced) settle()
        else go(next)
      },
      repaint: () => { paint(); still() },
    }

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      void import('@/animations/assembly').then(async ({ createAssembly }) => {
        if (disposed) return
        engine = createAssembly(canvas)
        if (!engine) return
        canvas.addEventListener('webglcontextlost', giveUp)
        paint()
        measure()
        if (!(await load()) || failed) return
        ready = true
        setLive(true)
        // a language switch is mid view-transition: it should find the work done
        if (reduced || isLocaleTransitioning()) settle()
        sync()
        still()
      }).catch(giveUp)
    }, { rootMargin: '900px 0px' })
    near.observe(frame)

    // the opening waits for the steps as well: they say what is being seen
    const list = figure.querySelector('[data-assembly-steps]') ?? frame
    let framed = false
    let listed = false
    const shown = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (target === frame) {
          inView = isIntersecting
          framed = intersectionRatio >= 0.25
        }
        if (target === list) listed = intersectionRatio >= 0.4
      }
      enough = framed && listed
      sync()
    }, { threshold: [0, 0.25, 0.4] })
    shown.observe(frame)
    shown.observe(list)

    const resize = new ResizeObserver(() => { measure(); still() })
    resize.observe(host)
    resize.observe(frame)

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const area = canvas.getBoundingClientRect()
      const box = frame.getBoundingClientRect()
      const across = (event.clientX - box.left) / box.width
      const down = (event.clientY - box.top) / box.height
      aim.x = event.clientX - area.left
      aim.y = event.clientY - area.top
      aim.press = across > 0 && across < 1 && down > 0 && down < 1 ? 1 : 0
      aim.tiltY = gsap.utils.clamp(-1, 1, across * 2 - 1) * 0.07
      aim.tiltX = gsap.utils.clamp(-1, 1, down * 2 - 1) * -0.06
    }
    const onLeave = () => Object.assign(aim, { press: 0, tiltX: 0, tiltY: 0 })
    if (!reduced) {
      figure.addEventListener('pointermove', onMove, { passive: true })
      figure.addEventListener('pointerleave', onLeave)
    }

    return () => {
      disposed = true
      controls.current = null
      halt()
      gsap.ticker.remove(tick)
      near.disconnect()
      shown.disconnect()
      resize.disconnect()
      figure.removeEventListener('pointermove', onMove)
      figure.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', giveUp)
      film.pause()
      film.removeAttribute('src')
      film.load()
      engine?.dispose()
      canvas.remove()
      setLive(false)
    }
  }, [reduced])

  useEffect(() => { controls.current?.show(project) }, [project])
  useEffect(() => { controls.current?.switchOff(off) }, [off])
  useLayoutEffect(() => { controls.current?.repaint() }, [theme])

  return (
    <div ref={frameRef} className="aspect-video w-full">
      <img
        src={project.demo.poster} alt={project.title} width={1280} height={720} loading="lazy" decoding="async"
        className={cn('size-full object-cover', live && 'opacity-0', !live && off && 'grayscale')}
      />
    </div>
  )
}
