// specs/stalls/w04-garden-plots.md §3 and §4: what a result shows, and where everything is in every window.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as part from '../../src/stalls/garden-plots/open.ts'
import { planFor, spadeBox } from '../../src/stalls/garden-plots/plan.ts'
import { PICTURES } from '../../src/stalls/garden-plots/real.ts'
import {
  bedsIn,
  inside,
  judge,
  ROUNDS,
  turned,
  type Bed,
  type Garden,
  type Work,
} from '../../src/stalls/garden-plots/rounds.ts'
import { BAD, GOOD } from '../../src/stalls/garden-plots/reason.ts'
import { cardsOn } from '../../src/stalls/garden-plots/scene.ts'
import { field, lineOf } from '../../src/stalls/garden-plots/show-rows.ts'
import { GARDEN } from '../../src/stalls/garden-plots/view.ts'
import { footOf, NAME, REAL, RESULT, resultOf } from '../../src/stalls/garden-plots/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Layout, Rect } from '../../src/stalls/shop/kind.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const b = (rows: number, cols: number): Bed => ({ rows, cols })
const work = (o: Partial<Work>): Work => ({ beds: [], fence: null, on: [], shelf: [], ...o })
const on = (s: string): Partial<Work> => ({ on: [...s].map((c) => c === '1') })
const shelf = (...all: Bed[]): Partial<Work> => ({ beds: [b(1, 1)], shelf: all })
const at = (level: Level, o: Partial<Work>, id: string = ROUNDS.fixed[level]): string =>
  kept(level, id, { work: work(o) })
const svg = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const texts = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])].map(
    (t) => t.textContent ?? '',
  )
/** How often a colour that only one thing has is drawn. */
const many = (g: Stand, colour: string): number => svg(g).split(colour).length - 1
const MOLE = 'fill="#7d6b86"'
const CASE = 'M13 6H33'
const FLOWER = '#ffe48a'
const SPROUT = '#8a5530'
const TICK = 'fill="#2f9e44"'
/** Submits, and goes to the end of what it shows: the same end as when it is left to play (SH-04, tested below). */
function settle(
  level: Level,
  o: Partial<Work>,
  id?: string,
  window = WINDOWS.wide as readonly [number, number],
): Stand {
  const g = open(part, { window, kept: at(level, o, id) })
  g.press('Submit')
  run(0.7)
  g.tap([window[0] / 2, 150])
  run(0.1)
  return g
}

describe('a bed (GP §3, GP-10)', () => {
  it('fits: everybody is in, they bloom, and the bed is counted by its rows', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, { beds: [b(3, 4)] }) })
    g.press('Submit')
    run(0.7)
    // Row by row: some are in, and the rest on their way or still in the tray.
    const half = many(g, SPROUT)
    expect(half).toBeGreaterThan(1)
    expect(half).toBeLessThan(12)
    expect(many(g, FLOWER)).toBe(0)
    run(12)
    expect(g.line()).toBe(RESULT.fits)
    expect(many(g, FLOWER)).toBe(12)
    expect(many(g, MOLE) + many(g, CASE)).toBe(0)
    expect(texts(g)).toEqual(expect.arrayContaining(['4', '8', '12', '3 × 4 = 12']))
    expect(many(g, '#ffcf33')).toBeGreaterThan(2) // the bees
    expect(g.played).toEqual(expect.arrayContaining(['hop', 'bloom', 'stone', 'write']))
    expect(g.said()).toBe(`3 rows of 4 has 12 holes for 12 seedlings. ${RESULT.fits}`)
  })

  it('has holes to spare: a mole in a hat in each, and then the player’s own bed counted', () => {
    const g = settle(1, { beds: [b(3, 5)] })
    expect(g.line()).toBe(RESULT.empty)
    expect(many(g, MOLE)).toBe(3)
    expect(many(g, FLOWER)).toBe(0)
    expect(texts(g)).toEqual(
      expect.arrayContaining(['5', '10', '15', '3 × 5 = 15', '15 − 12 = 3 empty']),
    )
    // The answer isn't given away.
    expect(texts(g).join()).not.toMatch(/3 × 4|4 × 3|2 × 6/)
    expect(g.said()).toContain('so 3 holes are empty.')
  })

  it('has seedlings to spare: each sits down with a suitcase', () => {
    const g = settle(1, { beds: [b(2, 4)] })
    expect(g.line()).toBe(RESULT.left)
    expect(many(g, CASE)).toBe(4)
    expect(many(g, MOLE)).toBe(0)
    expect(texts(g)).toEqual(expect.arrayContaining(['2 × 4 = 8', '12 − 8 = 4 left']))
    expect(g.said()).toContain('so 4 have no hole.')
  })

  it('GP-16: the second bed lies down on the first, turned or not, and that is said', () => {
    for (const [two, line, math] of [
      [b(4, 3), RESULT.turned, '3 × 4 = 4 × 3'],
      [b(3, 4), RESULT.twice, '3 × 4 = 12'],
    ] as const) {
      const g = open(part, {
        window: WINDOWS.wide,
        kept: at(2, { beds: [b(3, 4), two] }, '12:8x5'),
      })
      g.press('Submit')
      const turns: number[] = []
      for (let i = 0; i < 60; i++) {
        run(0.1)
        // Something with boards round it that is turned.
        for (const e of g.root.querySelectorAll('#art g[transform*="rotate"]'))
          if (e.innerHTML.includes('#e8b368'))
            turns.push(Number(/rotate\((-?[\d.]+)/.exec(e.getAttribute('transform') ?? '')?.[1]))
      }
      expect(Math.max(...turns) > 60).toBe(two.rows === 4)
      run(5)
      expect(g.line()).toBe(line)
      expect(texts(g)).toContain(math)
      // Once, and nothing is red: each of the two holds its tray.
      expect(texts(g).filter((s) => s === '3 × 4 = 12')).toHaveLength(1)
      const last = [...g.root.querySelectorAll('#art text')].filter((e) => e.textContent === '12')
      expect(last.map((e) => e.getAttribute('fill'))).toContain(GOOD)
      expect(svg(g)).not.toContain(BAD)
      g.game.stop()
    }
    // One that is off has its last count red.
    expect(svg(settle(2, { beds: [b(3, 8), b(3, 7)] }))).toContain(BAD)
  })

  it('speaks of one hole and of one seedling as one', () => {
    for (const [level, w, id, line] of [
      [1, { beds: [b(2, 8)] }, '15:8x5', RESULT.emptyOne],
      [1, { beds: [b(3, 5)] }, '16:8x5', RESULT.leftOne],
      [1, { beds: [b(3, 6)] }, '16:8x5', RESULT.empty],
      [5, shelf(b(2, 6), b(1, 13)), '12', RESULT.emptyOne],
      [5, shelf(b(5, 3)), '16', RESULT.leftOne],
      [4, on('10000'), 'one short', RESULT.gapsOne],
      [4, on('01000'), 'one over', RESULT.gaps],
    ] as const) {
      const garden: Garden | undefined =
        level === 4
          ? { ...ROUNDS.pool(4)[0]!, trays: [19, 21, 12, 16, 20] }
          : ROUNDS.pool(level).find((g) => g.id === id)
      const w1 = work(w)
      expect(resultOf(garden!, w1, judge(garden!, w1)), id).toBe(line)
    }
    const five = { ...ROUNDS.pool(4)[0]!, trays: [19, 21, 12, 16, 20] }
    const all = work(on('11000'))
    expect(NAME.end(five, all, judge(five, all))).toBe(
      '19 fills 4 rows of 4, and 3 are in the last one. 21 fills 5 rows of 4, and 1 is in the last one.',
    )
  })

  it('PT-04: each tray that went well has its tick, also when another didn’t; and the miss is what is shown', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, { beds: [b(3, 8), b(5, 5)] }) })
    g.press('Submit')
    const seen: number[] = []
    for (let i = 0; i < 40; i++) {
      run(0.1)
      seen.push(many(g, TICK))
    }
    expect(Math.max(...seen)).toBe(1)
    run(8)
    expect(g.line()).toBe(RESULT.emptyOne)
    expect(texts(g)).toEqual(expect.arrayContaining(['5 × 5 = 25', '25 − 24 = 1 empty']))
    // Both right: both are counted.
    const ok = settle(2, { beds: [b(3, 8), b(4, 6)] })
    expect(ok.line()).toBe(RESULT.fits)
    expect(texts(ok)).toEqual(
      expect.arrayContaining(['3 × 8 = 24', '4 × 6 = 24', '8', '16', '6', '12', '18', '24']),
    )
    expect(many(ok, FLOWER)).toBe(48)
  })
})

describe('along the fence (GP-17)', () => {
  it('a tray there always fits, and all three are written', () => {
    const g = settle(3, { beds: [b(2, 7), b(1, 1), b(3, 5)], fence: 1 })
    expect(g.line()).toBe(RESULT.fits)
    expect(texts(g)).toEqual(expect.arrayContaining(['14 = 2 × 7', '13 = 1 × 13', '15 = 3 × 5']))
    expect(many(g, FLOWER)).toBe(14 + 13 + 15)
  })

  it('the prime one left with a plot goes to the fence in the reason, in place of whoever was there', () => {
    const g = settle(3, { beds: [b(2, 7), b(2, 6), b(1, 1)], fence: 2 })
    expect(g.line()).toBe(RESULT.leftOne)
    expect(texts(g)).toEqual(
      expect.arrayContaining(['2 × 6 = 12', '13 − 12 = 1 left', '13 = 1 × 13']),
    )
    // Its 12 in the bed, its own 13 along the fence, and no 15 any more.
    expect(many(g, SPROUT)).toBe(12 + 13)
    // A miss with another one says nothing of the fence.
    const other = settle(3, { beds: [b(2, 7), b(1, 1), b(4, 4)], fence: 1 })
    expect(other.line()).toBe(RESULT.emptyOne)
    expect(texts(other).join()).not.toContain('= 1 ×')
  })
})

describe('the planter’s rows (GP-18)', () => {
  it('plants every tray it was given in rows, and hangs all five on the string', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, on('10101')) })
    g.press('Submit')
    const seen: number[] = []
    for (let i = 0; i < 34; i++) {
      run(0.1)
      seen.push(many(g, SPROUT) + many(g, FLOWER))
    }
    // Four more at a time, until all 60 are in.
    for (const n of seen) expect(n % 4).toBe(0)
    expect(Math.max(...seen)).toBe(12 + 20 + 28)
    run(10)
    expect(g.line()).toBe(RESULT.full)
    expect(texts(g)).toEqual(
      expect.arrayContaining(['4', '8', '12', '16', '20', '24', '28', '3 × 4', '5 × 4', '7 × 4']),
    )
    expect(texts(g)).toEqual(expect.arrayContaining(['18', '26']))
    expect(g.said()).toContain('12 fills 3 rows of 4. 20 fills 5 rows of 4. 28 fills 7 rows of 4.')
  })

  it('one that leaves gaps has moles in them, and hangs between two marks', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, on('01100')) })
    g.press('Submit')
    let moles = 0
    for (let i = 0; i < 30; i++) {
      run(0.1)
      moles = Math.max(moles, many(g, MOLE))
    }
    expect(moles).toBe(2)
    run(8)
    expect(g.line()).toBe(RESULT.gaps)
    expect(texts(g)).toContain('16 < 18 < 20')
    // The ones that were not loaded are still to be found out.
    expect(texts(g)).not.toContain('26')
    expect(texts(g)).not.toContain('28')
    expect(texts(g)).not.toContain('3 × 4')
  })

  it('one left behind gets up and waves, and then hangs at its number', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, on('10100')) })
    g.press('Submit')
    let waves = 0
    for (let i = 0; i < 50; i++) {
      run(0.1)
      if (svg(g).includes('stroke-width="26"')) waves++
    }
    expect(waves).toBeGreaterThan(10)
    run(8)
    expect(g.line()).toBe(RESULT.behind)
    expect(texts(g)).toContain('7 × 4')
    expect(texts(g)).not.toContain('26')
  })

  it('a tray hangs under its own number, and none hangs over another', () => {
    for (const box of [
      { x: 0, y: 0, w: 1100, h: 386 },
      { x: 0, y: 0, w: 600, h: 1000 },
    ])
      for (const g of ROUNDS.pool(4)) {
        const { hung, marks } = lineOf(box, [...g.trays.entries()], g.row)
        expect(hung, g.id).toHaveLength(5)
        const [first, last] = [marks[0]!, marks.at(-1)!]
        for (const { n, x, r } of hung) {
          const to = first[1] + ((n - first[0]) / (last[0] - first[0])) * (last[1] - first[1])
          if (n >= first[0]) expect(x, g.id).toBeCloseTo(to)
          expect(r.x).toBeGreaterThanOrEqual(-0.01)
          expect(r.x + r.w).toBeLessThanOrEqual(box.w + 0.01)
          expect(r.y + r.h).toBeLessThanOrEqual(box.h)
          expect(r.h).toBeGreaterThan(60)
        }
        for (const [i, a] of hung.entries())
          for (const o of hung.slice(i + 1)) expect(over(a.r, o.r), g.id).toBe(false)
        // And the beds have room beside each other, whichever are loaded.
        const beds = field(box, g.trays, g.row)
        const rects = beds.map((p) => ({ x: p.x, y: p.y, w: p.cols * p.c, h: p.rows * p.c + 50 }))
        for (const [i, a] of rects.entries()) {
          expect(a.y + a.h, g.id).toBeLessThanOrEqual(box.h + 0.01)
          for (const o of rects.slice(i + 1)) expect(over(a, o), g.id).toBe(false)
        }
      }
  })
})

describe('every bed there is (GP-19)', () => {
  it('goes from one to the next with a tick for each, and writes the pairs as a list', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(5, shelf(b(2, 6), b(4, 3))) })
    g.press('Submit')
    const seen: number[] = []
    for (let i = 0; i < 32; i++) {
      run(0.1)
      seen.push(many(g, TICK))
    }
    // The long row has its own from the start.
    expect([...new Set(seen)]).toEqual([1, 2, 3])
    run(10)
    expect(g.line()).toBe(RESULT.all)
    expect(texts(g).join(' ')).toContain('1 × 12, 2 × 6, 3 × 4')
  })

  it('one is missing: its outline, with no numbers on it', () => {
    const g = settle(5, shelf(b(2, 6)))
    expect(g.line()).toBe(RESULT.another)
    expect(texts(g).join(' ')).toContain('1 × 12, 2 × 6, ? × ?')
    expect(texts(g).filter((s) => s === '? × ?')).toHaveLength(2)
    expect(texts(g).join()).not.toMatch(/3 × 4|4 × 3/)
  })

  it('the first on the shelf that doesn’t fit is played out, though one is missing as well', () => {
    const g = settle(5, shelf(b(2, 6), b(3, 5), b(2, 5)))
    expect(g.line()).toBe(RESULT.empty)
    expect(texts(g)).toEqual(expect.arrayContaining(['3 × 5 = 15', '15 − 12 = 3 empty']))
    expect(texts(g).join()).not.toContain('?')
    const left = settle(5, shelf(b(2, 5)))
    expect(left.line()).toBe(RESULT.left)
    expect(texts(left)).toContain('12 − 10 = 2 left')
    expect(many(left, CASE)).toBe(2)
  })
})

describe('in time', () => {
  const cases: readonly [Level, Partial<Work>, string?][] = [
    [1, { beds: [b(3, 4)] }],
    [1, { beds: [b(7, 6)] }, '36:10x7'],
    [2, { beds: [b(3, 8), b(3, 8)] }],
    [3, { beds: [b(2, 7), b(3, 5), b(4, 4)] }],
    [4, on('11111')],
    [4, on('10100')],
    [5, shelf(b(2, 6), b(3, 4))],
    [5, shelf(b(2, 6))],
  ]
  it('is over soon', () => {
    for (const [level, w, id] of cases) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, w, id) })
      g.press('Submit')
      let t = 0
      for (; !g.labels().includes('Next') && t < 20; t += 0.1) run(0.1)
      expect(t, `${String(level)} ${JSON.stringify(w)}`).toBeGreaterThan(3)
      expect(t, `${String(level)} ${JSON.stringify(w)}`).toBeLessThan(9)
      g.game.stop()
    }
  }, 20_000)

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const [level, w, id] of cases) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, window: WINDOWS.wide, kept: at(level, w, id) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([500, 150])
        } else run(11)
        run(0.1)
        const out = [g.line(), ...texts(g), many(g, MOLE), many(g, CASE), many(g, FLOWER)].join('|')
        g.game.stop()
        return out
      }
      const slow = end(false, false)
      expect(end(false, true)).toBe(slow)
      expect(end(true, false)).toBe(slow)
    }
  }, 40_000)

  it('Again starts from nothing, and Next leaves nothing of it behind', () => {
    const g = settle(5, shelf(b(2, 6)))
    g.press('Again')
    run(0.2)
    expect(texts(g)).toContain('1 × 1')
    expect(texts(g).join()).not.toContain('?')
    expect(g.work<Work>()).toEqual(work({ beds: [b(1, 1)] }))
    const p = settle(4, on('10101'))
    p.press('Next')
    run(0.2)
    expect(many(p, FLOWER)).toBe(0)
    expect(p.root.querySelectorAll('#art > g')[1]?.innerHTML ?? '').toBe('')
  })
})

const over = (a: Rect, o: Rect): boolean =>
  a.x < o.x + o.w - 0.5 && o.x < a.x + a.w - 0.5 && a.y < o.y + o.h - 0.5 && o.y < a.y + a.h - 0.5

describe('where everything is (SH-30, SH-31)', () => {
  const all = { ...WINDOWS, low: [780, 360], little: [360, 640] } as const
  /** The layout the frame gives a window. */
  function layoutOf(window: readonly [number, number]): Layout {
    let at: Layout | null = null
    const g = open(
      {
        open: (box, host) =>
          openShop(box, host, {
            ...GARDEN,
            room(l) {
              at = l
              return ''
            },
          }),
      },
      { window },
    )
    g.game.stop()
    if (!at) throw new Error('no layout')
    return at
  }
  for (const [shape, window] of Object.entries(all))
    it(`nothing lies over anything else, in any round (${shape})`, () => {
      const at = layoutOf(window)
      const { view, corner } = at
      for (const level of LEVELS)
        for (const g of ROUNDS.pool(level)) {
          const q = planFor(at, g)
          const rects: [string, Rect][] = q.spots.flatMap(({ plot: p, block }, i) => [
            // The soil, and the strings beside it with their numbers.
            [
              `plot ${String(i)}`,
              {
                x: p.x - q.off - q.size * 0.66,
                y: p.y - q.off - q.size * 0.66,
                w: p.cols * p.c + q.off + q.size * 0.66,
                h: p.rows * p.c + q.off + q.size * 0.66,
              },
            ] as [string, Rect],
            [`tray ${String(i)}`, block.tray] as [string, Rect],
            // Where only its number is to be seen, that is on the tray.
            ...(block.tag ? [] : [[`sign ${String(i)}`, block.sign] as [string, Rect]]),
            [`math ${String(i)}`, block.math] as [string, Rect],
          ])
          if (q.strip) rects.push(['strip', q.strip])
          // GP-02: the spades, wherever a bed can end, are clear of all but their own plot.
          const name = `${shape} ${String(level)} ${g.id}`
          if (g.job === 'planter') {
            q.trays.forEach((r, i) => rects.push([`ground ${String(i)}`, r]))
            rects.push(['planter', q.planter], ['trailer', q.trailer])
          }
          if (g.job === 'shelf') rects.push(['shelf', q.shelf], ['plant it', q.plantIt])
          for (const [i, { plot: p }] of q.spots.entries())
            for (let rows = 1; rows <= p.rows; rows++)
              for (let cols = 1; cols <= p.cols; cols++) {
                const r = spadeBox(q, p, b(rows, cols))
                const what = `${name}: spade ${String(i)} at ${String(rows)} by ${String(cols)}`
                if (r.x < view.left || r.x + r.w > view.right) throw new Error(`${what}, the edge`)
                for (const [a, o] of rects)
                  if (a !== `plot ${String(i)}` && over(r, o)) throw new Error(`${what}, ${a}`)
              }
          for (const [i, [a, r]] of rects.entries()) {
            expect(r.w > 0 && r.h > 0, `${name}: ${a}`).toBe(true)
            expect(r.x, `${name}: ${a}`).toBeGreaterThanOrEqual(view.left)
            expect(r.x + r.w, `${name}: ${a}`).toBeLessThanOrEqual(view.right)
            // Under the top bar, and over the keeper and what they say, or clear of Submit.
            expect(r.y / view.dp, `${name}: ${a}`).toBeGreaterThanOrEqual(view.top / view.dp + 50)
            expect(r.y + r.h, `${name}: ${a}`).toBeLessThanOrEqual(
              (at.shape === 'wide' ? view.bottom : at.play.y + at.play.h) + 1,
            )
            if (at.shape === 'wide') expect(over(r, corner), `${name}: ${a}, Submit`).toBe(false)
            for (const [b, o] of rects.slice(i + 1))
              expect(over(r, o), `${name}: ${a}, ${b}`).toBe(false)
          }
          // A square is big enough to see its hole; the pictures and buttons are big enough to touch.
          for (const { plot } of q.spots)
            expect(plot.c / view.dp, name).toBeGreaterThan(
              // GP-15: and in every window that a phone in hand has, as big as a finger can aim at.
              shape === 'low' || shape === 'little' ? 16 : 24,
            )
          // GP-01: a tray whose seedlings can't be seen is still as big as a finger.
          for (const { block } of q.spots)
            if (block.tag) {
              expect([shape, level]).toEqual([at.shape === 'wide' ? shape : '', 3])
              expect(Math.min(block.tray.w, block.tray.h) / view.dp).toBeGreaterThanOrEqual(48)
            }
          if (g.job === 'shelf') {
            for (const r of cardsOn(q.shelf))
              expect(Math.min(r.w, r.h) / view.dp, name).toBeGreaterThan(shape === 'low' ? 36 : 44)
            expect(Math.min(q.plantIt.w, q.plantIt.h) / view.dp).toBeGreaterThanOrEqual(48)
          }
        }
    })

  it('the letters are never too small to read, at the start and at the end', () => {
    const w: Readonly<Record<Level, Partial<Work>>> = {
      1: { beds: [b(3, 5)] },
      2: { beds: [b(3, 8), b(4, 6)] },
      3: { beds: [b(2, 7), b(2, 6), b(1, 1)], fence: 2 },
      4: on('11100'),
      5: shelf(b(2, 6), b(4, 3)),
    }
    for (const window of Object.values(all))
      for (const level of LEVELS) {
        const g = open(part, { window, kept: at(level, w[level]) })
        run(0.5)
        const art = g.root.getElementById('art')!
        const units = Number(art.getAttribute('viewBox')?.split(' ')[2]) / window[0]
        const check = (): void => {
          for (const t of art.querySelectorAll('text')) {
            let scale = 1
            for (let e = t.parentElement; e && e !== (art as Element); e = e.parentElement)
              scale *= Number(/scale\(([\d.]+)/.exec(e.getAttribute('transform') ?? '')?.[1] ?? 1)
            const size = (Number(t.getAttribute('font-size')) * scale) / units
            expect(size, `${String(window)} ${String(level)} ${t.textContent}`).toBeGreaterThan(
              12.4,
            )
          }
        }
        check()
        g.press('Submit')
        run(0.7)
        g.tap([window[0] / 2, 150])
        run(0.1)
        check()
        g.game.stop()
      }
  }, 20_000)
})

describe('for real (GP-24, TS-57)', () => {
  it('has a picture for every panel, with the numbers its words have', () => {
    expect(GARDEN.story?.panels.map((p) => p.art)).toEqual(PICTURES)
    expect(PICTURES).toHaveLength(REAL.panels.length)
    for (const s of PICTURES) {
      expect(s).not.toMatch(/NaN|undefined/)
      expect(s.length).toBeGreaterThan(500)
    }
    // 6 rows of 12 cells.
    expect(PICTURES[0].split('#6b4023')).toHaveLength(73)
    expect(PICTURES[0]).toMatch(/>12<.*>6</)
    expect(PICTURES[2]).toMatch(/>13<.*>17</)
  })

  it('ends with a number of the round at every level, in the spec’s words, and gives no bed away', () => {
    const ends: Readonly<Record<Level, string>> = {
      1: 'Your 12 want straight rows too, with no hole to spare.',
      2: '72 can be 6 rows of 12, or 8 of 9. Your 24 can be two beds as well.',
      3: 'One of 14, 13 and 15 only makes one long row too.',
      4: 'In that tray a full row has 12. Here it has 4.',
      5: '72 can be 6 rows of 12, or 8 of 9. How many beds can 12 be?',
    }
    const spec = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-garden-plots.md'),
      'utf8',
    )
    for (const level of LEVELS) {
      const g = open(part, { kept: kept(level, ROUNDS.fixed[level]) })
      g.press('For real?')
      expect(g.said().startsWith(`${REAL.title} `)).toBe(true)
      expect(g.said().endsWith(ends[level])).toBe(true)
      expect(spec).toContain(`"${ends[level]}"`)
      g.game.stop()
      const pool = ROUNDS.pool(level)
      const other = pool.find((r) => r.trays[0] !== pool[0]?.trays[0])!
      expect(spoken(footOf(other))).not.toBe(ends[level])
    }
    expect(spoken(REAL.foot)).toBe(ends[1])
  })

  it('has its button beside Learn how in every window, as high as a finger, clear of all else', () => {
    for (const window of Object.values(WINDOWS))
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const box = (name: string): Rect => {
          const { x, y, w, h } = g.key(name)
          return { x, y, w, h }
        }
        const [real, learn] = [box('For real?'), box('Learn how')]
        expect(real.h).toBeGreaterThanOrEqual(48)
        expect(real.x).toBeGreaterThanOrEqual(learn.x + learn.w)
        expect(real.x + real.w).toBeLessThanOrEqual(window[0] - 56)
        for (const name of g.labels())
          if (name !== 'For real?' && !/^(Learn how|One |Longer|Shorter)/.test(name))
            expect(over(box(name), { ...real, h: real.h - 4 }), `${String(window)} ${name}`).toBe(
              false,
            )
        g.game.stop()
      }
  })
})

it('every bed a round asks for can be dug in its plot, one way or the other', () => {
  for (const level of [1, 2, 3, 5] as const)
    for (const g of ROUNDS.pool(level))
      for (const n of g.trays)
        for (const x of bedsIn(n, g.plot))
          expect(inside(x, g.plot) || inside(turned(x), g.plot), g.id).toBe(true)
})
