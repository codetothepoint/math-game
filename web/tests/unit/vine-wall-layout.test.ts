// specs/stalls/w09-vine-wall.md §6, w09-hollow-shops.md §5: where everything on the Vine Wall is, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { fit } from '../../src/stalls/shop/split.ts'
import { answers, DAYS, isRight, PAIRS } from '../../src/stalls/vine-wall/average.ts'
import { climbedOf, grownOf } from '../../src/stalls/vine-wall/graph.ts'
import {
  blanksOf,
  graphOf,
  lettersOf,
  paneOf,
  photosOf,
  planOf,
  squaresOf,
} from '../../src/stalls/vine-wall/plan.ts'
import { pointsOf } from '../../src/stalls/vine-wall/curve.ts'
import { under } from '../../src/stalls/vine-wall/tags.ts'
import { ROUNDS, type Vine } from '../../src/stalls/vine-wall/rounds.ts'
import { VINE_WALL } from '../../src/stalls/vine-wall/view.ts'
import type { View } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, type Size } from '../culture-stand.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { setUpHollow, tidy, wideOf, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const PLACE = /^(day|dot) /
const pinAll = (g: Stand, pins: readonly number[]): void => {
  for (const i of pins) {
    const key = g.all(PLACE)[i]
    if (!key) throw new Error(`no place ${String(i)}`)
    g.press(key.node.getAttribute('aria-label') ?? '')
  }
}
/** The most, the least and the longest that can be got to by a miss. */
const misses = (round: Vine): readonly (readonly number[])[] => {
  const all = round.level === 5 ? DAYS.map((d) => [d]) : PAIRS.map((q) => [...q])
  const some = all.filter((p) => !isRight(round, p))
  return round.level === 5
    ? [some.at(-1) ?? [], some[0] ?? [], some[Math.floor(some.length / 2)] ?? []]
    : [
        some.find(([a = 0, b = 0]) => b - a === 4) ?? some[0] ?? [],
        some.find(([a = 0, b = 0]) => b - a === 1) ?? some[0] ?? [],
        some.find(([a = 0, b = 0]) => b - a === 2) ?? some[0] ?? [],
      ]
}
nothingTouches(VINE_WALL, {
  rounds: 1,
  right: (g, round) => {
    pinAll(g, answers(round)[0] ?? [])
  },
  miss: (g, round, which) => {
    pinAll(g, misses(round)[which % 3] ?? [])
  },
})

const viewOf = ([W, H]: Size, safe = NONE): View => {
  const [w] = fit(W, H, safe)
  const dp = w / (W - safe.left - safe.right)
  return {
    left: -safe.left * dp,
    top: -safe.top * dp,
    right: (W - safe.left) * dp,
    bottom: (H - safe.top) * dp,
    dp,
    tall: H > W,
    safe,
  }
}
const inside = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
const first = (level: Level): Vine => {
  const r = ROUNDS.pool(level).find((r) => r.id === ROUNDS.fixed[level])
  if (!r) throw new Error('no first round')
  return r
}

describe('where everything is (VW-40, HS-06)', () => {
  const all = [...ALL.map((w) => [w, NONE] as const), ...NOTCHED]
  it('has every photo on the board, apart from the others, and wide enough for a finger and its words', () => {
    for (const [size, safe] of all) {
      const v = viewOf(size, safe)
      const { scene, whole, paper } = planOf(v, shapeOf(...size))
      const at = size.join(' by ')
      expect(inside(scene, whole) && inside(paper, whole), at).toBe(true)
      for (const { cards, row } of [photosOf(scene), blanksOf(scene)]) {
        cards.forEach((c, i) => {
          expect(inside(c, scene), `${at}: ${String(i)}`).toBe(true)
          // The gold frame, and the pin over it.
          expect(c.y - 8, at).toBeGreaterThan(scene.y)
          expect(Math.min(c.w, c.h) / v.dp, at).toBeGreaterThanOrEqual(48)
          const next = cards[i + 1]
          if (next && i + 1 !== row && (i + 1) % row !== 0)
            expect(next.x - c.x - c.w, at).toBeGreaterThanOrEqual(5.9)
        })
      }
      for (const c of photosOf(scene).cards) {
        const { big, small } = lettersOf(c)
        expect(wideOf('day 12', small), at).toBeLessThan(c.w - 4)
        expect(wideOf('40', big) + wideOf('cm', Math.max(12.5, big * 0.72)) + 5, at).toBeLessThan(
          c.w - 4,
        )
        // High enough to see 2 cm more or less, but in the lowest window there is with a notch at both ends.
        expect((paneOf(c).u * 40) / v.dp, at).toBeGreaterThan(
          size[1] === 320 && safe !== NONE ? 28 : 60,
        )
      }
    }
  })
  it('has level 4’s dots on the paper with their letters, and its squares square', () => {
    for (const [nth, [size, safe]] of all.entries()) {
      const { scene } = planOf(viewOf(size, safe), shapeOf(...size))
      for (const [i, r] of ROUNDS.pool(4).entries()) {
        // Every fourth round, others in every window.
        if (r.level !== 4 || i % 4 !== nth % 4) continue
        const s = squaresOf(scene, r)
        // Its letters, as big as they are drawn: on the sheet, and clear of the curve and of whatever string is drawn.
        const curve = pointsOf(r.dots, 6).map((d) => s.at(d))
        s.letters.forEach((p, i) => {
          const at = `${size.join(' by ')}: ${'ABCDE'.charAt(i)} of ${r.id}`
          const [lw, lh] = [s.size * 0.66, s.size * 0.72]
          const b = { x: p.x - lw / 2, y: p.y - lh / 2, w: lw, h: lh }
          expect(inside(b, s.sheet, 0), at).toBe(true)
          const lines = [
            ...PAIRS.map(([m, n]) => [m, n].map((k) => s.at(r.dots[k] ?? { along: 0, up: 0 }))),
            ...curve.slice(1).map((q, k) => [curve[k] ?? q, q]),
          ]
          // `under` counts 3 beside a box as well.
          const thin = { x: b.x + 3, y: b.y + 3, w: b.w - 6, h: b.h - 6 }
          for (const [m, n] of lines) if (m && n) expect(under(thin, m, n), at).toBeLessThan(1)
        })
        for (const d of r.dots) {
          const p = s.at(d)
          expect(inside({ x: p.x - 24, y: p.y - 26, w: 48, h: 44 }, s.sheet, 1), r.id).toBe(true)
        }
        const [a, b] = [s.at({ along: 0, up: 0 }), s.at({ along: 1, up: 1 })]
        expect(b.x - a.x).toBeCloseTo(a.y - b.y)
      }
    }
  })
  it('has the tips of the vines on the graph at their days and heights', () => {
    const { scene } = planOf(viewOf([930, 394]), 'wide')
    const r = first(1)
    if (r.level !== 1) throw new Error()
    const g = graphOf(scene, r)
    expect(g.x(9)).toBeCloseTo(g.right)
    expect(g.y(20)).toBeCloseTo((g.y(10) + g.y(30)) / 2)
    expect(g.y(40)).toBeGreaterThan(scene.y + 10)
  })
})

describe('the numbers of the strings', () => {
  const clear = (
    tags: ReturnType<typeof grownOf>['tags'],
    scene: Rect,
    where: string,
  ): string[] => {
    const boxes = tags.map((t) => {
      const w = wideOf(t.words, t.size) + t.size * 0.8
      return { x: t.put.x - w / 2, y: t.put.y - t.size * 0.67, w, h: t.size * 1.34 }
    })
    const bad: string[] = []
    boxes.forEach((a, i) => {
      if (!inside(a, scene)) bad.push(`${where}: ${tags[i]?.words ?? ''} is off it`)
      boxes.slice(i + 1).forEach((b) => {
        if (
          Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 &&
          Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5
        )
          bad.push(`${where}: ${tags[i]?.words ?? ''} on another`)
      })
    })
    return bad
  }
  for (const size of [
    [930, 394],
    [568, 320],
    [400, 860],
    [320, 568],
  ] as readonly Size[])
    it(`never lie on each other, whatever is pinned, in a window of ${size.join(' by ')}`, () => {
      const { scene } = planOf(viewOf(size), shapeOf(...size))
      const bad = LEVELS.slice(0, 4).flatMap((level) => {
        const pool = ROUNDS.pool(level)
        return pool
          .filter((_, i) => i % 6 === 0)
          .flatMap((r) =>
            PAIRS.filter((_, i) => i % 3 === 0).flatMap((pins) => {
              if (r.level === 5) return []
              const right = isRight(r, pins)
              const it =
                r.level === 4 ? climbedOf(scene, r, pins, right) : grownOf(scene, r, pins, right)
              return clear(it.tags, scene, `${r.id} ${pins.join()}`)
            }),
          )
      })
      expect(bad).toEqual([])
    }, 20_000)
})
