import { describe, expect, it } from 'vitest'

import { lanes, layThreads, pair, ring, type LoomLayout } from '@/animations/loom'
import { experience, projects, techStack } from '@/data/profile'
import { provenPractices, stackThreads } from '@/lib/stack-threads'

const all = stackThreads({ techStack, projects, experience }, 'pt')
/** Every set of threads the page can show: by practice, and by tool. */
const cloths = [
  ...provenPractices(all, 'pt').map(({ shown }) => shown.map(({ tools }) => tools)),
  ...techStack.map(({ name }) => all.filter(({ tools }) => tools.includes(name)).slice(0, 3).map(({ tools }) => tools)),
].filter((threads) => threads.length > 0)

/** The page's own setting: deliveries on top, then wrapped names, layer by layer. */
function layout(width: number, across: number, count: number): LoomLayout {
  const words: LoomLayout['words'] = []
  const quiet: LoomLayout['quiet'] = []
  const column = (width - 24 * (across - 1)) / across
  const heads = Array.from({ length: count }, (_, i) => ({
    x: (i % across) * (column + 24), y: 60 + Math.floor(i / across) * 100, width: column, height: 80,
  }))
  let y = 90 + Math.ceil(count / across) * 100
  ;['frontend', 'backend', 'data', 'ops'].forEach((category, layer) => {
    quiet.push({ x: 0, y, width: 120, height: 17 })
    y += 30
    let x = 0
    for (const { name } of techStack.filter((tech) => tech.category === category)) {
      const size = name.length * 9
      if (x + size > width) [x, y] = [0, y + 52]
      words.push({ name, layer, x, y, width: size, height: 32 })
      x += size + 34
    }
    y += 90
  })
  return { words, heads, quiet, left: 0, right: width }
}

describe('laying the threads', () => {
  it.each([['wide', 980, 4], ['notebook', 600, 4], ['phone', 335, 2]] as const)(
    'on a %s page, no thread touches a name its delivery did not use',
    (_, width, across) => {
      for (const threads of cloths) {
        const page = layout(width, across, threads.length)
        const boxes = [...page.words, ...page.heads.map((box) => ({ ...box, name: 'a delivery' }))]
        layThreads(page, threads).forEach((spans, thread) => {
          for (const { rest, y0, y1 } of spans) {
            rest.forEach((x, i) => {
              const y = y0 + (i * (y1 - y0)) / (rest.length - 1)
              const under = boxes.find((word) =>
                x > word.x && x < word.x + word.width && y > word.y + 1 && y < word.y + word.height - 1)
              expect(under?.name ?? null, `${threads[thread]} at ${Math.round(x)},${Math.round(y)}`).toBeNull()
            })
          }
        })
      }
    },
  )

  it('ties every thread to each tool it used, from the delivery it belongs to', () => {
    for (const threads of cloths) {
      const page = layout(980, 4, threads.length)
      layThreads(page, threads).forEach((spans, thread) => {
        const tied = new Set(spans.map(({ word }) => page.words[word].name))
        expect([...tied].sort()).toEqual([...threads[thread]].sort())
        const head = page.heads[thread]
        expect(Math.min(...spans.map(({ y0 }) => y0))).toBe(head.y + head.height)
      })
    }
  })
})

describe('lanes', () => {
  it('keeps threads in order and apart inside a gap', () => {
    const spots = lanes([50, 52, 51], [{ x: 30, y: 0, width: 40, height: 20 }], 0, 200)
    expect(spots.every((x) => x <= 21 || x >= 79)).toBe(true)
    expect(new Set(spots).size).toBe(3)
  })

  it('leaves the threads where they were heading when a row has no gap', () => {
    expect(lanes([10], [{ x: -20, y: 0, width: 400, height: 20 }], 0, 200)).toEqual([10])
  })
})

it('gives every stop at least one string when layers differ in size', () => {
  expect(pair(['a'], ['x', 'y'])).toEqual([['a', 'x'], ['a', 'y']])
  expect(pair(['a', 'b', 'c'], ['x', 'y'])).toEqual([['a', 'x'], ['b', 'x'], ['c', 'y']])
})

it('lets a string lose energy at any frame rate, and never gain it', () => {
  for (const dt of [1 / 240, 1 / 60, 0.05, 2]) {
    let [a, w] = [10, 0]
    for (let t = 0; t < 40; t++) {
      const before = Math.hypot(a, w)
      ;[a, w] = ring(a, w, 44, 2.6, dt)
      expect(Math.hypot(a, w)).toBeLessThan(before)
    }
  }
})
