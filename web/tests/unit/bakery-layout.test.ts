// specs/stalls/w04-bakery.md BK-74, BK-76, BK-78; specs/equation-building.md EQ-22 to EQ-24; the windows are those of
// specs/platform/target-screens.md. Sizes in dp.
import { describe, expect, it } from 'vitest'
import {
  ALL_ROUNDS,
  Equation,
  equality,
  frac,
  type Fraction,
  type SlateLine,
  equationRules,
  exactCount,
  scalarPiles,
  type MeasureId,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'
import {
  equalityFit,
  jugMarks,
  layoutEquation,
  measure,
  rowUnits,
  slateLayout,
  type Box,
  type Measured,
} from '../../src/stalls/bakery/view/layout.js'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }
const WINDOWS = {
  'folded, sideways': { W: 927, H: 400, safe: NONE },
  'folded, sideways, with insets': { W: 927, H: 400, safe: { ...NONE, left: 32, bottom: 20 } },
  'folded, upright': { W: 400, H: 927, safe: { ...NONE, top: 40, bottom: 20 } },
  'unfolded, sideways': { W: 924, H: 891, safe: NONE },
  'unfolded, upright': { W: 891, H: 924, safe: { ...NONE, top: 40, bottom: 20 } },
  'a small phone': { W: 360, H: 640, safe: NONE },
}
/** The round's equation with `n` values of its first measure that is no bigger than the rest. */
function equationOf(round: Round, n: number): Equation<MeasureId> {
  const eq = new Equation<MeasureId>(equationRules({ ...round, given: 1, limit: 30 }))
  while (eq.terms.length < n) eq.extend(eq.terms[0]!, 1)
  return eq
}
const lay = (M: Measured, round: Round, n: number) =>
  layoutEquation(M, equationOf(round, n), round.amount)
const apart = (a: Box, b: Box): boolean =>
  a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y

describe.each(Object.entries(WINDOWS))('the Bakery’s layout, %s', (_, window) => {
  const inside = ({ x, y, w, h }: Box): boolean =>
    x >= window.safe.left &&
    y >= window.safe.top &&
    x + w <= window.W - window.safe.right &&
    y + h <= window.H - window.safe.bottom

  it('keeps the board, the piles, Submit and Learn how in the window and apart, for every round', () => {
    for (const round of ALL_ROUNDS)
      for (const why of [false, true]) {
        const M = measure(window, round, why)
        const piles = M.piles.map(({ x, y }) => ({ x: x - 24, y: y - 28, w: 48, h: 56 }))
        // While the result shows there are no piles to take from, and Bake again has their place (BK-141).
        const all = [M.board, M.go, M.learn, ...(why ? [M.again] : [...piles, M.pad])]
        for (const box of all) expect(inside(box), JSON.stringify(box)).toBe(true)
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1))
            expect(apart(a, b), `${JSON.stringify(a)} over ${JSON.stringify(b)}`).toBe(true)
        })
        for (const { w, h } of [M.go, M.again, M.learn])
          expect(Math.min(w, h)).toBeGreaterThanOrEqual(48)
      }
  })

  it('EQ-24: the amount is always in view, and every slot can be reached', () => {
    for (const round of ALL_ROUNDS)
      for (let n = 1; n <= round.limit; n++) {
        const M = measure(window, round, false)
        const E = lay(M, round, n)
        const { board } = M
        expect(E.amount.x + 20).toBeLessThanOrEqual(board.x + board.w)
        expect(E.equals.x).toBeGreaterThan(board.x)
        for (const c of E.cells) {
          if (!c.scrolls) expect(c.x - c.w / 2).toBeGreaterThanOrEqual(board.x)
          expect(c.x + c.w / 2 - E.max).toBeLessThanOrEqual(board.x + board.w)
          expect([c.y - 28 >= board.y, c.y + 28 <= board.y + board.h]).toEqual([true, true])
        }
      }
  })
})

describe('BK-76: how much fits', () => {
  const folded = WINDOWS['folded, sideways']
  const most = (window: typeof folded, round: Round): number => {
    const M = measure(window, round, false)
    let n = 1
    while (n < 20 && !lay(M, round, n + 1).over) n++
    return n
  }
  it('on the folded phone, sideways: 7 values with two or three piles, 6 with four', () => {
    for (const round of ALL_ROUNDS) {
      const n = round.piles.length
      const fits = most(folded, round)
      if (n === 4) expect(fits).toBe(6)
      else expect(fits, JSON.stringify(round)).toBeGreaterThanOrEqual(7)
    }
  })

  it('so levels 1 and 4, and every exact answer at level 5, never scroll there', () => {
    for (const round of ALL_ROUNDS) {
      const M = measure(folded, round, false)
      if (round.level === 1) expect(lay(M, round, round.given).over).toBe(false)
      if (round.level === 4) expect(lay(M, round, round.limit).over).toBe(false)
      if (round.level === 5)
        for (const measure of scalarPiles(round)) {
          const exact = exactCount(round.amount, measure)
          if (exact !== null) expect(lay(M, round, exact).over).toBe(false)
        }
    }
  })

  it('on the unfolded phone nothing scrolls', () => {
    for (const window of [WINDOWS['unfolded, sideways'], WINDOWS['unfolded, upright']])
      for (const round of ALL_ROUNDS)
        expect(lay(measure(window, round, false), round, round.limit).over).toBe(false)
  })
})

describe('EQ-03: the board while a card is over it', () => {
  it('opens where the plus would go, with a new space on that side of it', () => {
    const round = ALL_ROUNDS.find((r) => r.level === 2)!
    const M = measure(WINDOWS['folded, sideways'], round, false)
    const eq = equationOf(round, 3)
    eq.terms.forEach((term, i) => {
      for (const side of [-1, 1] as const) {
        const E = layoutEquation(M, eq, round.amount, { at: { term, side } })
        // The opening is two cells, a plus and a space, right beside the term the card is over.
        const at = E.cells.findIndex((c) => E.fake.includes(c))
        expect(E.fake).toHaveLength(2)
        expect(E.cells.slice(at, at + 2)).toEqual(E.fake)
        expect(at).toBe(side < 0 ? i * 2 : i * 2 + 1)
      }
    })
  })

  it('a drop writes exactly what the open equation showed, scrolled boards included', () => {
    for (const window of Object.values(WINDOWS))
      for (const round of ALL_ROUNDS.filter((r) => r.level === 2 || r.level === 5))
        for (let n = 1; n < 10; n++)
          for (let i = 0; i < n; i++)
            for (const side of [-1, 1] as const) {
              const M = measure(window, round, false)
              const eq = equationOf(round, n)
              const shown = layoutEquation(M, eq, round.amount, {
                at: { term: eq.terms[i]!, side },
              })
              const slot = eq.extend(eq.terms[i]!, side)
              const after = layoutEquation(M, eq, round.amount, { scroll: shown.scroll })
              expect(after.cells.map((c) => [c.type, c.x, c.y])).toEqual(
                shown.cells.map((c) => [c.type, c.x, c.y]),
              )
              expect(shown.fake.some((c) => c.type === 'term')).toBe(true)
              expect(eq.terms.indexOf(slot!)).toBe(side < 0 ? i : i + 1)
            }
  })
})

describe('BK-50: the jug', () => {
  it('is marked in thirds with a third about, in eighths otherwise, and holds two cups only where one is not enough', () => {
    expect(jugMarks(frac(2, 3), frac(2, 3), ['1/3', '1/3'])).toEqual({ cups: 1, parts: 3 })
    expect(jugMarks(frac(1, 2), frac(7, 12), ['1/3', '1/4'])).toEqual({ cups: 1, parts: 3 })
    expect(jugMarks(frac(3, 4), frac(3, 4), ['1/4', '1/2'])).toEqual({ cups: 1, parts: 8 })
    expect(jugMarks(frac(1), frac(3, 4), ['1/4', '1/2'])).toEqual({ cups: 2, parts: 8 })
    expect(jugMarks(frac(3, 4), frac(9, 8), ['1/8'])).toEqual({ cups: 2, parts: 8 })
  })
})

describe('BK-70, BK-73: equalities in chalk', () => {
  const line = (amount: Fraction, ...values: MeasureId[]): SlateLine => equality(amount, values)!
  const short = [
    line(frac(1, 2), '1/4', '1/4'),
    line(frac(1, 2), '1/8', '1/8', '1/8', '1/8'),
    line(frac(3, 4), '1/8', '1/8', '1/8', '1/8', '1/8', '1/8'),
    line(frac(1), '1/4', '1/4', '1/4', '1/4'),
  ]
  const mixed = line(frac(1, 2), '1/4', '1/8', '1/8')
  const long = line(frac(1), '1/4', '1/8', '1/8', '1/8', '1/8', '1/8', '1/8')

  it('every line on the wall is at least 13 dp, in its place, the latest at the bottom', () => {
    for (const s of [1.34, 1.47, 1.67, 1.85, 2.05, 2.5, 4])
      for (const lines of [short, [...short.slice(1), mixed], [short[0]!, mixed, long]]) {
        const shown = slateLayout(lines, s)
        let bottom = -23
        for (const { size, rows, h, y, line: l } of shown) {
          expect(size * s).toBeGreaterThanOrEqual(13)
          expect(y - h / 2).toBeGreaterThanOrEqual(bottom - 1e-9)
          bottom = y + h / 2
          expect(rowUnits(Math.ceil(l.right.length / rows)) * size).toBeLessThanOrEqual(38 + 1e-9)
        }
        expect(bottom).toBeLessThanOrEqual(23)
        const order = shown.map((l) => lines.indexOf(l.line))
        expect(order).toEqual([...order].sort((a, b) => a - b))
      }
    // Ordinary ones are never passed over: as many as there is room for, on the smallest phone too.
    expect([1.34, 1.67, 1.85, 2.5].map((s) => slateLayout(short, s).length)).toEqual([2, 3, 3, 4])
    // Nor is a mixed one of the kind the rounds have, from the owner's folded phone up.
    for (const s of [1.85, 2.05, 2.5, 4])
      expect(slateLayout([short[0]!, mixed], s).at(-1)?.line).toBe(mixed)
  })

  it('a mixed one is written as large as its box allows', () => {
    const { rows, size } = equalityFit(3, 110, 84, 24)
    expect(rows).toBe(2)
    expect(size).toBeGreaterThan(13)
    expect(equalityFit(1, 110, 66, 24).rows).toBe(1)
  })
})
