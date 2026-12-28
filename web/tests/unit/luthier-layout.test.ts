// specs/stalls/w09-luthier.md §6, specs/stalls/w09-hollow-shops.md §5: where everything at the Luthier is, in every window CR-57 names,
// and that nothing the player reads touches anything else.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { worth } from '../../src/stalls/luthier/lengths.ts'
import { planOf, whereOf, type SlotPlan } from '../../src/stalls/luthier/plan.ts'
import type { LuthierRound } from '../../src/stalls/luthier/rounds.ts'
import { LUTHIER } from '../../src/stalls/luthier/view.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { ALL, NONE, NOTCHED, viewOf } from '../culture-stand.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'
import { lay, wayOf } from '../luthier-play.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const inside = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
const apart = (a: Rect, b: Rect): boolean =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5

describe('where everything is (LU-40)', () => {
  for (const [size, safe] of [...ALL.map((w) => [w, NONE] as const), ...NOTCHED])
    it(`has a place for every round in a window of ${size.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, () => {
      const v = viewOf(size, safe)
      const p = planOf(v, shapeOf(...size))
      const bad = new Set<string>()
      const is = (ok: boolean, what: string): void => {
        if (!ok) bad.add(what)
      }
      const buttons = Object.entries(p.buttons)
      for (const [name, b] of buttons) is(inside(b, p.whole), `${name} is off the window`)
      is(apart(p.paper, p.buttons.submit), 'the paper over Submit')
      is(apart(p.forReal, p.buttons.submit) && apart(p.forReal, p.paper), 'For real? over the math')
      is(inside(p.paper, p.whole), 'the paper is off the window')
      const slot = (a: SlotPlan, r: LuthierRound): void => {
        if (r.kind === 'frets') return
        // A piece may stick out by a centimeter (LU-03), and all of it is seen.
        is(a.x1 + a.u <= a.neck.x + a.neck.w, 'what sticks out is off the neck')
        is(a.ruler + a.rh < a.neck.y + a.neck.h, 'the ruler is off the neck')
        is(a.u >= (p.whole.w < 500 && p.foot ? 9 : 22), `a centimeter is only ${String(a.u)}`)
        a.cells.forEach((c, i) => {
          is(inside(c.whole, a.rack), 'a piece is off the rack')
          is(Math.min(c.whole.w, c.whole.h) >= 48, 'a piece too small for a finger')
          is(Math.abs(c.piece.w - worth(r.rack[i] ?? { a: 0, r: 0 }) * a.u) < 1e-6, 'its length')
          for (const d of a.cells.slice(i + 1)) is(apart(c.whole, d.whole), 'a piece over another')
        })
        a.tray?.cells.forEach((c, i, all) => {
          is(inside(c.whole, a.neck, 1), 'a square is off the neck')
          is(c.whole.w >= 46 && c.whole.h >= 48, 'a square too small for a finger')
          is(c.whole.x > a.x1 || c.whole.y + c.whole.h < a.y - a.ph / 2, 'a square over the slot')
          for (const d of all.slice(i + 1)) is(apart(c.whole, d.whole), 'a square over another')
        })
        if (a.cant) {
          is(inside(a.cant, a.neck), '“can’t be done” is off the neck')
          is(a.cant.h >= 48, '“can’t be done” is too small')
          is(a.cant.x > a.x1 + a.u - 1 || a.cant.y + a.cant.h < a.flags - 30, 'it is over the slot')
        }
      }
      for (const level of LEVELS)
        for (const r of LUTHIER.rounds.pool(level).filter((_, i) => i % 4 === 0)) {
          const a = whereOf(p, r)
          is(inside(a.neck, p.whole) && inside(a.rack, p.whole), 'the guitar is off the window')
          for (const b of [p.paper, p.buttons.submit]) {
            is(apart(a.rack, b), 'the rack over the math')
            is(apart(a.neck, b), 'the guitar over the math')
          }
          is(apart(a.neck, a.rack), 'the guitar over the rack')
          if (a.kind === 'slot') slot(a, r)
          else
            a.cards.forEach((c, i) => {
              is(inside(c, a.rack), 'a card is off the rack')
              is(c.w >= 48 && c.h >= 40, `a card too small: ${c.h.toFixed()}`)
              for (const d of a.cards.slice(i + 1)) is(apart(c, d), 'a card over another')
              for (const q of a.places) is(inside(q, a.neck), 'a place is off the neck')
            })
        }
      expect([...bad]).toEqual([])
    })
})

nothingTouches(LUTHIER, {
  right: (g, r) => {
    lay(g, r, wayOf(r, 0))
  },
  miss: (g, r, which) => {
    lay(g, r, wayOf(r, which + 1))
  },
})
