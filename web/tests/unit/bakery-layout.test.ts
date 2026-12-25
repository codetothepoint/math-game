// specs/stalls/w04-bakery.md BK-74, BK-76, BK-78; specs/equation-building.md EQ-22 to EQ-24; the windows are those of
// specs/platform/target-screens.md. Sizes in dp.
import { describe, expect, it } from 'vitest'
import {
  ALL_ROUNDS,
  Equation,
  equationRules,
  exactCount,
  scalarPiles,
  type MeasureId,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'
import {
  layoutEquation,
  measure,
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
        const all = [M.board, M.go, M.learn, ...(why ? [M.again] : piles)]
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
