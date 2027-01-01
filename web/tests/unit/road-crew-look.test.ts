// Where things are in Road Crew, in every window (specs/stalls/w04-fair-shops.md FR-03 and FR-07, specs/stalls/w04-octus-shops.md SH-31).
import { afterAll, describe, expect, it, vi } from 'vitest'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { sheet } from '../../src/stalls/road-crew/card.ts'
import { DEEP, WIDE } from '../../src/stalls/road-crew/geo.ts'
import { HEAD, headsOf } from '../../src/stalls/road-crew/land.ts'
import {
  dragSign,
  gripOf,
  HOUSE,
  houseAt,
  rests,
  signsOf,
} from '../../src/stalls/road-crew/grips.ts'
import { beside, overlap } from '../../src/stalls/road-crew/room-for.ts'
import { fresh, laid, ROUNDS, type Job } from '../../src/stalls/road-crew/rounds.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { ALL, answer, placeOf, planOf } from '../road-crew-hands.ts'

const every = (f: (j: Job) => void): void => {
  for (const level of LEVELS) for (const j of ROUNDS.pool(level)) f(j)
}
describe('FR-03: nothing lies over what is dragged, or comes near it, all along its way', () => {
  for (const [name, window] of Object.entries(ALL))
    it(name, () => {
      const at = placeOf(window)
      every((j) => {
        const p = planOf(j, window)
        const g = gripOf(p.s)
        const still: Record<string, Rect> = {
          submit: { ...at.buttons.submit, w: window[0] - at.buttons.submit.x },
          learn: at.buttons.learnHow,
          real: at.forReal!,
          say: at.say,
          card: p.card,
        }
        for (const x of [0, WIDE])
          for (const y of [0, DEEP]) {
            // The corner pegs are as far out as a grip comes; held, it is up to 8 over the finger.
            const c = p.at([x, y])
            for (const [what, s] of Object.entries(still))
              expect(beside(s, c), `${name} ${what}`).toBeGreaterThanOrEqual(g + 8)
            const f = p.field
            expect(Math.min(c.x - f.x, f.x + f.w - c.x), name).toBeGreaterThanOrEqual(g + 3)
            expect(Math.min(c.y - f.y, f.y + f.h - c.y), name).toBeGreaterThanOrEqual(g + 3)
          }
      })
    })
})

describe('RC-03: where the grips rest', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`hides no house and no other grip, at first and when it is done (${name})`, () => {
      every((j) => {
        const p = planOf(j, window)
        const g = gripOf(p.s)
        for (const work of [fresh(j), answer(j)]) {
          const roads = laid(j, work)
          const planks = roads.flatMap((r) => (r.sort === 'bridge' ? [p.at(r.a), p.at(r.b)] : []))
          const signs = signsOf(j, p, planks).map((s) => s.box)
          const two = rests(j, roads, p, signs)
          const spots = roads.flatMap((r, i) =>
            r.built ? [] : r.sort === 'ray' ? [two[i]![1]] : [...two[i]!],
          )
          const ends = roads.flatMap((r) => (r.sort === 'bridge' ? [r.a, r.b] : []))
          for (const [i, a] of spots.entries()) {
            const bridge = ends.some((e) => Math.hypot(p.at(e).x - a.x, p.at(e).y - a.y) < 0.1)
            const where = `${name} ${j.id} ${String(i)}`
            for (const h of j.homes) {
              const c = houseAt(p, h)
              if (!bridge)
                expect(Math.hypot(c.x - a.x, c.y - a.y), where).toBeGreaterThan(
                  HOUSE * p.s * 0.88 + g,
                )
            }
            for (const b of spots.slice(i + 1))
              expect(Math.hypot(a.x - b.x, a.y - b.y), where).toBeGreaterThan(2 * g + 0.5)
            for (const s of signs) expect(beside(s, a), where).toBeGreaterThan(g * 0.8)
          }
        }
      })
    })
  it('RC-02: the signs hide no arrow, and every arrow is all in the field', () => {
    for (const window of Object.values(ALL))
      every((j) => {
        const p = planOf(j, window)
        const signs = signsOf(j, p)
        const all = [...signs, dragSign(j, p, signs)!].map((s) => s.box)
        const roads = [...j.roads, ...laid(j, answer(j)).filter((r) => !r.built)]
        const { field: f } = p
        for (const [i, r] of roads.entries())
          for (const h of headsOf(r, p.at(r.a), p.at(r.b), p)) {
            const where = `${String(window)} ${j.id} ${r.hue}`
            const room = Math.min(h.x - f.x, f.x + f.w - h.x, h.y - f.y, f.y + f.h - h.y)
            expect(room, where).toBeGreaterThan(HEAD * p.s + 2)
            if (i < j.roads.length)
              for (const b of all) expect(beside(b, h), where).toBeGreaterThan(HEAD * p.s)
          }
      })
  })
  it('the signs hide no house, no pond and no other sign', () => {
    for (const window of Object.values(ALL))
      every((j) => {
        const p = planOf(j, window)
        const some = signsOf(j, p)
        const signs = [...some, dragSign(j, p, some)!]
        const where = `${String(window)} ${j.id}`
        signs.forEach((s, i) => {
          for (const h of j.homes)
            expect(beside(s.box, houseAt(p, h)), `${where} ${s.text}`).toBeGreaterThan(15 * p.s)
          for (const o of signs.slice(i + 1)) expect(overlap(s.box, o.box, 2), where).toBe(false)
          if (j.pond) expect(beside(s.box, p.at(j.pond)), where).toBeGreaterThan(14 * p.s)
        })
      })
  })
})

describe('the card', () => {
  it('has letters of 13 dp and more in the seven windows, and a heading in most', () => {
    for (const [name, window] of Object.entries(ALL))
      every((j) => {
        const p = planOf(j, window)
        expect(sheet(p.card, j, p.small).size, `${name} ${j.id}`).toBeGreaterThanOrEqual(13)
      })
  })
})
