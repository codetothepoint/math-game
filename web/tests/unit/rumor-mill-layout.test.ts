// specs/stalls/w09-rumor-mill.md §6 and specs/stalls/w09-hollow-shops.md §5: where everything in the Rumor Mill is, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { panelIn } from '../../src/stalls/calculator/calculator.ts'
import { planOf } from '../../src/stalls/rumor-mill/plan.ts'
import { ROUNDS } from '../../src/stalls/rumor-mill/rounds.ts'
import { RUMOR } from '../../src/stalls/rumor-mill/view.ts'
import type { Card } from '../../src/stalls/rumor-mill/work.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { clash, faults, nothingTouches, seen, type Spot } from '../hollow-rules.ts'
import { answer, miss, part } from '../rumor-stand.ts'
import { kept, open, run, setUp, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

nothingTouches(RUMOR, { right: answer, miss, rounds: 1 })

const WINDOWS: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]
const titled = ([w, h]: Size, safe: Edges): string =>
  `${String(w)} by ${String(h)}${safe === NONE ? '' : ' with a notch'}`

describe('beside the open calculator (RM-43)', () => {
  const big: readonly (readonly [Size, Edges])[] = [
    [[844, 390], NONE],
    [[930, 394], NONE],
    ...WINDOWS.filter(
      ([[w, h], safe]) =>
        (w >= 927 && h >= 400) || (w === 830 && h === 830) || (safe === NONE && h >= 860),
    ),
  ]
  for (const [size, safe] of big)
    it(`both rules can be read in ${titled(size, safe)}`, () => {
      const view = viewOf(size, safe)
      for (const level of LEVELS) {
        const id = ROUNDS.fixed[level]
        const job = ROUNDS.pool(level).find((j) => j.id === id)
        if (!job) throw new Error('no first round')
        const g = open(part, { window: size, safe, kept: kept(level, id) })
        g.press('Calculator')
        run(1)
        const p = planOf(view, shapeOf(...size), job, true)
        const px = (r: Rect): Spot => [
          (r.x - view.left) / view.dp,
          (r.y - view.top) / view.dp,
          r.w / view.dp,
          r.h / view.dp,
        ]
        const panel = px(panelIn(p.room, view.dp))
        expect(panel[2]).toBeGreaterThanOrEqual(319)
        expect(panel[3]).toBeGreaterThanOrEqual(270)
        const art = seen(g, 'art')
        for (const card of p.cards) {
          const rule = px(card.rule)
          const its = art.filter((s) => clash(s.spot, rule))
          const all = its.map((s) => s.words.trim())
          // Its numbers, or the table's three days.
          const { start, by } = job.ways[p.cards.indexOf(card) as Card]
          const want =
            level === 3 ? ['1', '2', '3'].map((d) => `day ${d}`) : [by].concat(start || [])
          for (const w of want)
            expect(all.join(' '), titled(size, safe)).toContain(w.toLocaleString('en-US'))
          expect(its.filter((s) => clash(s.spot, panel)).map((s) => s.words)).toEqual([])
          expect(clash(px(card.box), panel)).toBe(false)
          for (const it of its) expect(it.size, it.words).toBeGreaterThanOrEqual(11.9)
        }
        // And nothing that is outside of it touches anything else.
        g.press('Close the calculator')
        run(1)
        expect(faults(g, size, safe)).toEqual([])
        g.game.stop()
      }
    })
})
