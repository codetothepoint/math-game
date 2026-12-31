// Science Fair: nothing in the way of what is dragged (specs/stalls/w04-fair-shops.md FR-03), and what comes of a round
// (specs/stalls/w04-science-fair.md §3).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { foot, growing, middle, POT, rect, right } from '../../src/stalls/science-fair/plan.ts'
import { POTS } from '../../src/stalls/science-fair/plants.ts'
import { seats } from '../../src/stalls/science-fair/plot.ts'
import { standSpot } from '../../src/stalls/science-fair/scene.ts'
import { RESULT, SAYS } from '../../src/stalls/science-fair/words.ts'
import { at, work, art, SEVEN, solve } from '../fair-judge.ts'
import { inkOf, run, setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

describe('nothing lies in the way (FR-03)', () => {
  const grow = (r: Rect, by: number): Rect => rect(r.x - by, r.y - by, r.w + 2 * by, r.h + 2 * by)
  const meets = (a: Rect, b: Rect): boolean =>
    a.x < right(b) && b.x < right(a) && a.y < foot(b) && b.y < foot(a)
  it('what is dragged touches no button, card or label all along its way, at every level in every window', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const level of LEVELS) {
        const { g, f, p, looks, dp } = at(level, window)
        const { buttons, forReal, say, whole, ledger, pad } = p.frame
        const cards: [string, Rect][] = [
          ['Learn how', buttons.learnHow],
          ['For real?', forReal],
          ['Submit', buttons.submit],
          ['what Percy says', say],
          ['notepad', rect(right(whole) - 60 * dp, foot(whole) - 66 * dp, 60 * dp, 66 * dp)],
          ['the buttons', pad],
          ...(level < 5 ? [['ledger', ledger] satisfies [string, Rect]] : []),
          ...(p.tabs ?? []).map((r, i): [string, Rect] => [`tab ${String(i)}`, r]),
          ...p.prizes.map((c, i): [string, Rect] => [`prize ${String(i)}`, c.card]),
          ...p.sums.map((c, i): [string, Rect] => [`sum ${String(i)}`, c.all]),
        ]
        /** The box of a thing from here to there, but for the cards it lies on and is meant for. */
        const way = (
          what: string,
          box: (t: number) => Rect,
          own: readonly string[],
          more: readonly [string, Rect][] = [],
        ): void => {
          for (let t = 0; t <= 1.0001; t += 0.04)
            for (const [card, r] of [...cards, ...more])
              if (!own.includes(card))
                expect(
                  meets(grow(box(t), 7.9 * dp), r),
                  `${name} ${String(level)}: ${what} at ${t.toFixed(2)} by ${card}`,
                ).toBe(false)
        }
        const mix = (a: number, b: number, t: number): number => a + (b - a) * t
        if (level < 5)
          for (let i = f.given; i < f.heights.length; i++) {
            const from = standSpot(p, looks, i, f.given)
            way(
              `plant ${String(i)}`,
              (t) => {
                const inch = growing(t, p.stand.inch, p.bench.inch)
                const [x, y] = [mix(from.x, p.bench.rim.x, t), mix(from.y, p.bench.rim.y, t)]
                const w = (POT.w * inch) / 96
                const up = (f.heights[i]! * inch) / 8
                return rect(x - w / 2, y - up, w, up + (POTS[looks[i]!.size][1] * inch) / 96)
              },
              [],
              [
                ['the stand’s sign', p.stand.sign],
                ['the ruler’s sign', p.bench.sign],
              ],
            )
          }
        // Its place is all of a plant, a letter or a team's card: it goes to the nearest of it.
        const to: [Rect, string[]][] =
          level === 5
            ? // The two cards are beside each other, and each is a place for it.
              p.sums.map((c) => [c.all, ['sum 0', 'sum 1']])
            : f.heights.flatMap((h, i): [Rect, string[]][] => {
                const s = standSpot(p, looks, i, f.given)
                const up = (h * p.stand.inch) / 8
                const seat = f.plot === 'none' ? null : seats(p.plot, f.heights)[i]
                return [
                  ...(i < f.given
                    ? []
                    : [[rect(s.x, s.y - up, 0, up + 20), []] satisfies [Rect, string[]]]),
                  ...(seat ? [[rect(seat.x, seat.y, 0, 0), []] satisfies [Rect, string[]]] : []),
                ]
              })
        p.prizes.forEach((prize, r) => {
          for (const [place, own] of to) {
            const b = {
              x: Math.max(place.x, Math.min(right(place), prize.at.x)),
              y: Math.max(place.y, Math.min(foot(place), prize.at.y)),
            }
            way(
              `ribbon ${String(r)}`,
              (t) => rect(mix(prize.at.x, b.x, t) - 21, mix(prize.at.y, b.y, t) - 21, 42, 42),
              [
                ...p.prizes.flatMap((q, k) =>
                  q.card === prize.card ? [`prize ${String(k)}`] : [],
                ),
                ...own,
              ],
            )
          }
        })
        if (f.plot === 'empty' || f.plot === 'given')
          f.heights.forEach((_, i) => {
            const from = p.tray!.cells[i]
            if (!from) return
            const a = middle(from.tile)
            // Its place is all of the paper over its mark.
            const seat = seats(p.plot, f.heights)[i]!
            const b = { x: seat.x, y: Math.min(seat.y, a.y) }
            way(
              `letter ${String(i)}`,
              (t) =>
                rect(
                  mix(a.x, b.x, t) - p.plot.w / 2,
                  mix(a.y, b.y, t) - p.plot.h / 2,
                  p.plot.w,
                  p.plot.h,
                ),
              ['ledger', 'the buttons', 'sum 0'],
            )
          })
        g.game.stop()
      }
  }, 30_000)
})

describe('the result (SN §3, SN-10, SN-11)', () => {
  const MISSES: readonly (readonly [Level, Parameters<typeof solve>[1], string])[] = [
    [1, { line: [1, 1] }, RESULT.height],
    [2, { pins: [0, 2] }, RESULT.taller],
    [2, { pins: [2, 3] }, RESULT.taller],
    [3, { plot: [3, -1] }, RESULT.plot],
    [4, { sum: [0, -1] }, RESULT.amount],
    [5, { sum: [0, 1] }, RESULT.total],
    [5, { pins: [0] }, RESULT.team],
  ]
  it('says what is off, and Change it gives everything back as it was', () => {
    for (const [level, off, line] of MISSES) {
      const { g } = at(level, SEVEN.wide)
      solve(g, off)
      const was = work(g)
      g.press('Submit')
      expect(g.labels()).not.toContain('Change it')
      run(14)
      expect(g.line()).toBe(line)
      expect(g.labels()).toContain('Change it')
      expect(g.labels()).not.toContain('Again')
      g.press('Change it')
      // Open where it can be put right.
      const i = off?.line?.[0]
      const team = level === 5 ? off?.sum?.[0] : undefined
      expect(work(g)).toEqual({
        ...was,
        ...(i === undefined ? {} : { at: i, tab: 'stand' }),
        ...(team === undefined ? {} : { sum: team }),
      })
      expect(g.key('Submit').node.disabled).toBe(false)
      // It counts for nothing.
      g.press('Submit')
      run(14)
      expect(g.state()).toMatchObject({ level })
      g.game.stop()
    }
  }, 30_000)

  it('only what the player measured goes to the ruler, and each that is right gets its tick', () => {
    const { g } = at(3, SEVEN.wide)
    solve(g)
    g.press('Submit')
    const went = new Set<string>()
    let ticks = 0
    for (let i = 0; i < 26; i++) {
      run(0.1)
      const said = art(g)
      const m = /id="lens"/.test(said)
      if (m) went.add(String(Math.floor((i - 1) / 8)))
      ticks = Math.max(ticks, said.split('#2f9e44').length - 1)
    }
    expect(went.size).toBe(3)
    expect(ticks).toBeGreaterThanOrEqual(3)
    expect(g.played).toContain('ding')
  })

  it('a height that is off: how it was written, the marks counted, and not what it is', () => {
    const { g } = at(1, SEVEN.wide)
    solve(g, { line: [1, 2] })
    g.press('Submit')
    run(14)
    const words = inkOf(g.root.querySelector('#art > g:last-of-type')!).map((t) => t.words)
    expect(words).toContain('You wrote')
    expect(words.join(' ')).toContain('Plant B')
    expect(words.join(' ')).toMatch(/2 1 2( |$)/)
    // 2 1/4 is two marks past 2. Its name is nowhere.
    expect(words).not.toContain('4')
    expect(g.said()).toContain('Plant B is not 2 and 1 half inches tall.')
    expect(g.said()).toContain(SAYS.height(1))
  })

  it('a wrong amount or total is not put right on the screen (SN-17, SN-18)', () => {
    for (const [level, off] of [
      [4, [0, 1]],
      [5, [0, 3]],
    ] as const) {
      const { g } = at(level, SEVEN.wide)
      solve(g, { sum: off })
      g.press('Submit')
      run(14)
      const words = inkOf(g.root.querySelector('#art > g:last-of-type')!).map((t) => t.words)
      expect(words).toContain('You wrote')
      expect(words).not.toContain('=')
      g.game.stop()
    }
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const level of LEVELS) {
      const ends = [false, true].flatMap((calm) =>
        [false, true].map((hurried) => {
          const { g } = at(level, SEVEN.wide, null, calm)
          solve(g)
          g.press('Submit')
          run(0.8)
          if (hurried) g.tap([400, 200])
          run(14)
          const why = g.root.querySelector('#art > g:last-of-type')!.innerHTML
          const line = g.line()
          g.game.stop()
          return `${line} ${why}`
        }),
      )
      expect(new Set(ends).size, String(level)).toBe(1)
    }
  }, 30_000)

  it('SN-18: the goat has the cover until the round is judged, and swallows it', () => {
    const { g } = at(5, SEVEN.wide)
    const covers = (): number => art(g).split('>Ledger<').length - 1
    expect(covers()).toBe(1)
    solve(g)
    g.press('Submit')
    run(14)
    expect(covers()).toBe(0)
    expect(g.played).toEqual(expect.arrayContaining(['gulp', 'hiccup']))
  })
})
