import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { cutTiles, swapTiles } from '@/animations/assembly'

const W = 48
const H = 27
/** A dark page with one bright panel and lines of type in it. */
const page = Float32Array.from({ length: W * H }, (_, i) => {
  const x = i % W
  const y = Math.floor(i / W)
  if (x < 24 || x >= 44 || y < 4 || y >= 23) return 0.05
  return y % 3 === 0 ? 0.2 : 0.9
})

describe('cutting a product into pieces', () => {
  it('covers the picture exactly, with no overlap and no gap', () => {
    const tiles = cutTiles(page, W, H, 120)
    expect(tiles).toHaveLength(120)
    const covered = new Uint8Array(W * H)
    for (const { x, y, w, h } of tiles) {
      for (let row = Math.round(y * H); row < Math.round((y + h) * H); row++) {
        for (let column = Math.round(x * W); column < Math.round((x + w) * W); column++) covered[row * W + column]++
      }
    }
    expect(new Set(covered)).toEqual(new Set([1]))
  })

  it('cuts along the layout, so no piece holds two different tones', () => {
    const mixed = cutTiles(page, W, H, 120).filter(({ x, y, w, h }) => {
      const tones = new Set<number>()
      for (let row = Math.round(y * H); row < Math.round((y + h) * H); row++) {
        for (let column = Math.round(x * W); column < Math.round((x + w) * W); column++) tones.add(page[row * W + column])
      }
      return tones.size > 1
    })
    expect(mixed).toEqual([])
  })

  it('puts a wrong plan together from every piece, each in a place of about its own shape', () => {
    const tiles = cutTiles(page, W, H, 120)
    let seed = 7
    const swapped = swapTiles(tiles, () => (seed = (seed * 16807) % 2147483647) / 2147483647)
    expect(new Set(swapped)).toEqual(new Set(tiles))
    expect(swapped).toHaveLength(tiles.length)
    expect(swapped.filter((tile, index) => tile !== tiles[index]).length).toBeGreaterThan(tiles.length / 2)
  })

  it('stops when nothing is left to cut', () => {
    const tiles = cutTiles(new Float32Array(16), 4, 4, 500)
    expect(tiles.length).toBeLessThanOrEqual(16)
    expect(tiles.reduce((sum, { w, h }) => sum + w * h, 0)).toBeCloseTo(1)
  })
})

describe('the film on the pieces', () => {
  it('is not paced by requestVideoFrameCallback, which crashes the tab when the product changes', () => {
    const source = readFileSync(new URL('../src/components/canvas/Assembly.tsx', import.meta.url), 'utf8')
    expect(source).not.toMatch(/\.requestVideoFrameCallback\(/)
  })
})
