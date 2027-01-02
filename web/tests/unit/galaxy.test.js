// Where the worlds are on the star chart (specs/design/universe.md, for TS-48).
import { describe, expect, it } from 'vitest'
import { findWorld, WORLDS } from '../../src/data/worlds.ts'
import {
  ARM,
  HOP,
  ROUND,
  along,
  apart,
  arrange,
  course,
  onLine,
} from '../../src/places/star-chart/galaxy.js'

const at = (t) => {
  const [r, a] = along(t)
  return [r * Math.cos(a), r * Math.sin(a)]
}
const between = ([x, y], [u, v]) => Math.hypot(x - u, y - v)

describe('the galaxy', () => {
  it('TS-48: world n is √n from the middle, and every hop is the same length', () => {
    for (let n = 1; n <= 12; n++) {
      expect(between(at(n), [0, 0])).toBeCloseTo(Math.sqrt(n), 9)
      if (n < 12) expect(between(at(n), at(n + 1))).toBeCloseTo(HOP, 9)
    }
    // the square numbers lie whole steps out
    expect([1, 4, 9].map((n) => along(n)[0])).toEqual([1, 2, 3])
  })
  it('TS-48: the route always goes on round the same way, and the arms drawn on the sky follow it', () => {
    for (let t = 1.05; t <= 12; t += 0.05) expect(along(t)[1]).toBeGreaterThan(along(t - 0.05)[1])
    ROUND.forEach((a, i) => {
      const r = Math.sqrt(i + 1)
      expect(Math.abs(a - (2 * HOP * r + ARM.bend / r + ARM.from))).toBeLessThan(0.04)
    })
  })
  const sizes = [0.86, 0.9, 0.94, 1.2, 0.95, 1, 0.92, 1.02, 1.1, 1.04, 0.98, 1.08]
  // a long name goes on two lines, but on one in a window much wider than it is tall
  const words = Array.from({ length: 12 }, (_, i) => findWorld(WORLDS, i + 1).name.split(' '))
  const sized = (long) =>
    words.map((w) => ({
      w: (long ? w.join(' ').length : Math.max(...w.map((x) => x.length))) * 9.5 + 4,
      h: long ? 20 : 20 * w.length,
    }))
  const names = sized(false)
  it.each([
    ['folded, sideways', 927, 400],
    ['unfolded, upright', 891, 924],
    ['unfolded, sideways', 924, 891],
    ['a wide window', 1600, 900],
    ['a small, nearly square window', 620, 700],
    ['a nearly square window', 700, 800],
  ])('TS-48, GF-30: %s: every world and name shows whole, clear of the others', (_, W, H) => {
    const corners = [
      [0, 0, 62, 62],
      [W - 62, 0, W, 62],
    ]
    const names = sized(W > H * 1.35)
    const g = arrange({ W, H, names, sizes, corners })
    expect([g.w, g.h]).toEqual([W, H])
    expect(g.globe).toBeGreaterThan(29)
    expect(apart(g.at, g.globe, names, sizes, corners)).toBe(true)
    g.at.forEach(([x, y], i) => {
      const r = sizes[i] * g.globe
      expect(Math.min(x - r, x - names[i].w / 2, y - r)).toBeGreaterThan(0)
      expect(Math.max(x + r, x + names[i].w / 2)).toBeLessThan(W)
      expect(y + 1.1 * r + names[i].h).toBeLessThan(H)
    })
  })
  it.each([
    [400, 927],
    [400, 860],
    [360, 780],
    [891, 924],
    [927, 400],
    [1600, 900],
  ])('TS-48: lies wide in every window, never squeezed: %i by %i', (W, H) => {
    const g = arrange({ W, H, names, sizes })
    expect(g.ax / g.ay).toBeGreaterThanOrEqual(1.5 - 1e-9)
    expect(g.ax / g.ay).toBeLessThanOrEqual(2.4 + 1e-9)
    expect(g.h).toBe(H) // so it is moved along one way only
    expect(apart(g.at, g.globe, names, sizes)).toBe(true)
    // the whole of it can be slid into view: nothing hangs over an end
    g.at.forEach(([x, y], i) => {
      const r = sizes[i] * g.globe
      expect(Math.min(x - r, x - names[i].w / 2, y - r)).toBeGreaterThan(0)
      expect(Math.max(x + r, x + names[i].w / 2)).toBeLessThan(g.w)
      expect(y + 1.1 * r + names[i].h).toBeLessThan(H)
    })
    // an upright phone shows a good part of it at once, with worlds big enough to know
    expect(g.w).toBeLessThanOrEqual(W * 2.7)
    expect(g.globe).toBeGreaterThan(29)
  })
  it('TS-48: a window too small for the names gets a galaxy bigger than itself, to move about in', () => {
    const g = arrange({ W: 280, H: 420, names, sizes })
    expect(g.globe).toBeGreaterThanOrEqual(30)
    expect(g.w * g.h).toBeGreaterThan(280 * 420)
    expect(apart(g.at, g.globe, names, sizes)).toBe(true)
  })
  it.each([
    [0, 0],
    [1, 700],
    [150, 300],
    [240, 240],
    [2560, 1080],
  ])('TS-48: there is a layout for any window at all: %i by %i', (W, H) => {
    const g = arrange({ W, H, names, sizes })
    expect(apart(g.at, g.globe, names, sizes)).toBe(true)
  })

  it.each([
    ['folded, sideways', 927, 400],
    ['unfolded, upright', 891, 924],
    ['folded, upright', 400, 927],
    ['a wide window', 1600, 900],
    ['a small, nearly square window', 620, 700],
  ])('TS-66: %s: the ship follows the route, and never flies through a world', (_, W, H) => {
    const g = arrange({ W, H, names: sized(W > H * 1.35), sizes }),
      line = (t) => {
        const [r, a] = along(t)
        return [
          (r * Math.cos(a + g.turn) * g.ax) / g.globe,
          (r * Math.sin(a + g.turn) * g.ay) / g.globe,
        ]
      },
      // the clearest places beside a world, as the chart picks one (star-chart.js)
      berths = sizes.map((size, i) =>
        [0.8, Math.PI - 0.8, 0.35, Math.PI - 0.35, Math.PI / 2, -0.2, Math.PI + 0.2]
          .map((a) => {
            const [x, y] = line(i + 1),
              p = [x + Math.cos(a) * (size * 1.2 + 0.6), y - Math.sin(a) * (size * 1.2 + 0.6)]
            return [p, Math.min(...sizes.map((r, j) => between(p, line(j + 1)) / r))]
          })
          .sort((a, b) => b[1] - a[1])
          .slice(0, 2)
          .map(([p]) => p),
      )
    let least = Infinity,
      jump = 0,
      off = 0
    for (let from = 1; from <= 12; from++)
      for (let to = 1; to <= 12; to++)
        for (const i of [0, 1]) {
          if (from === to) continue
          const start = berths[from - 1][i],
            end = berths[to - 1][1 - i],
            way = course({ line, sizes, from, to, start, end }),
            at = onLine(way)
          expect(between(at(0), start) + between(at(1), end)).toBeLessThan(1e-6)
          let was = start
          for (let k = 0; k <= 1.0001; k += 0.002) {
            const p = at(Math.min(1, k))
            sizes.forEach((r, i) => (least = Math.min(least, between(p, line(i + 1)) / r)))
            jump = Math.max(jump, between(p, was))
            was = p
          }
          // half way between two worlds it is at the line
          for (let n = Math.min(from, to); n < Math.max(from, to); n++)
            off = Math.max(off, Math.min(...way.map((p) => between(p, line(n + 0.5)))))
        }
    expect(least).toBeGreaterThan(1.05)
    expect(off).toBeLessThan(0.4)
    expect(jump).toBeLessThan(0.5)
  })
})
