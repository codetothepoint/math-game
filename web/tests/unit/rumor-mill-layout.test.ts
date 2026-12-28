// specs/stalls/w09-rumor-mill.md §6 and specs/stalls/w09-hollow-shops.md §5: where everything in the Rumor Mill is, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { panelIn } from '../../src/stalls/calculator/calculator.ts'
import { planOf } from '../../src/stalls/rumor-mill/plan.ts'
import { ROUNDS, type Job } from '../../src/stalls/rumor-mill/rounds.ts'
import { RUMOR } from '../../src/stalls/rumor-mill/view.ts'
import { ruleOf } from '../../src/stalls/rumor-mill/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { wide } from '../../src/stalls/shop/pen.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { clash, faults, nothingTouches, seen, type Spot } from '../hollow-rules.ts'
import { answer, DAY, miss, part, people, TICKET } from '../rumor-stand.ts'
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

/** What a rule says, as wide as it can be. */
const long = (job: Job): number =>
  Math.max(
    ...job.ways.map((way) =>
      wide(
        ruleOf(way)
          .map((p) => p.text)
          .join(' '),
        14,
      ),
    ),
  )
/** The lowest phone on its side with a notch is the only one where the calculator lies over the cards. */
const over = ([w, h]: Size, safe: Edges): boolean => w === 568 && h === 320 && safe !== NONE

describe('beside the open calculator (RM-43)', () => {
  const windows: readonly (readonly [Size, Edges])[] = [
    [[844, 390], NONE],
    [[930, 394], NONE],
    ...WINDOWS.filter(([w, s]) => !over(w, s)),
  ]
  windows.forEach(([size, safe], nth) => {
    it(`both rules can be read, and every day, in ${titled(size, safe)}`, () => {
      const view = viewOf(size, safe)
      for (const level of LEVELS) {
        const pool = ROUNDS.pool(level)
        const longest = pool.reduce((a, b) => (long(b) > long(a) ? b : a))
        const some = [
          pool.find((j) => j.id === ROUNDS.fixed[level]),
          longest,
          pool[(nth * 17 + level * 5) % pool.length],
        ].filter((j) => j !== undefined)
        some.forEach((job, i) => {
          const where = `${job.id} in ${titled(size, safe)}`
          const g = open(part, { window: size, safe, calm: true, kept: kept(level, job.id) })
          // With nothing sent yet, and with everything.
          if (i) answer(g, job)
          g.press('Calculator')
          run(0.2)
          const p = planOf(view, shapeOf(...size), job, true)
          const px = (r: Rect): Spot => [
            (r.x - view.left) / view.dp,
            (r.y - view.top) / view.dp,
            r.w / view.dp,
            r.h / view.dp,
          ]
          const panel = px(panelIn(p.room, view.dp))
          // It gives of its own size only where it must.
          const [w, h] = size
          expect(panel[2], where).toBeGreaterThanOrEqual(w === 320 || w === 480 ? 290 : 283)
          expect(panel[3], where).toBeGreaterThanOrEqual(222)
          if (w >= 800 && h >= 390) {
            expect(panel[2], where).toBeGreaterThanOrEqual(safe === NONE ? 319 : 300)
            expect(panel[3], where).toBeGreaterThanOrEqual(270)
          }
          const art = seen(g, 'art')
          for (const card of [0, 1] as const) {
            const rule = px(p.cards[card].rule)
            const its = art.filter((s) => clash(s.spot, rule))
            const all = its.map((s) => s.words.trim()).join(' ')
            // Its numbers, or the table's three days.
            const { start, by } = job.ways[card]
            const want =
              level === 3 ? [1, 2, 3].map((d) => people(job, card, d)) : [by].concat(start || [])
            for (const v of want) expect(all, where).toContain(v.toLocaleString('en-US'))
            expect(all, where).toContain(level === 3 ? '3' : 'days')
            expect(clash(px(p.cards[card].box), panel), where).toBe(false)
            for (const it of its) {
              expect(it.size, `${it.words}: ${where}`).toBeGreaterThanOrEqual(11.9)
              // On its own paper, all of it.
              expect(it.spot[0], `${it.words}: ${where}`).toBeGreaterThanOrEqual(rule[0] + 1)
              expect(it.spot[0] + it.spot[2], `${it.words}: ${where}`).toBeLessThanOrEqual(
                rule[0] + rule[2] - 1,
              )
            }
          }
          // Every event is there with its day, for a finger to take; and at level 5 the slider, where it is there at all.
          const tickets = g.all(TICKET)
          if (job.kind === 'send') {
            expect(tickets).toHaveLength(4)
            tickets.forEach((t, k) => {
              const spot: Spot = [t.x, t.y, t.w, t.h]
              expect(clash(spot, panel), where).toBe(false)
              const days = art.filter((s) => clash(s.spot, spot)).map((s) => s.words.trim())
              expect(days.join(' ').split(' '), where).toContain(String(job.events[k]?.day))
              for (const u of tickets.slice(k + 1))
                expect(clash(spot, [u.x, u.y, u.w, u.h]), where).toBe(false)
            })
          } else for (const k of g.all(DAY)) expect(clash([k.x, k.y, k.w, k.h], panel)).toBe(false)
          // And nothing that is written touches anything else, the calculator's own keys among it.
          expect(faults(g, size, safe), where).toEqual([])
          g.press('Close the calculator')
          run(0.2)
          expect(faults(g, size, safe), where).toEqual([])
          g.game.stop()
        })
      }
    })
  })
})
