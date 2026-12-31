// specs/stalls/w04-rope-and-tailor.md RO-01, RO-10, RO-17: where there is little room, and where the roll is empty.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import * as part from '../../src/stalls/rope-and-tailor/open.ts'
import { ROUNDS, type Job, type Work } from '../../src/stalls/rope-and-tailor/rounds.ts'
import { says } from '../../src/stalls/rope-and-tailor/words.ts'
import { open, setUpHollow, tidy, wordBox, type Stand } from '../shop-stand.ts'
import {
  apart,
  art,
  at,
  boxOf,
  first,
  job,
  LOWS,
  planOf,
  settle,
  stand,
  W,
  WINDOWS,
  type Size,
} from '../rope-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const of = (window: Size, level: Level, j: Job, w: Work | null = null): Stand =>
  open(part, { window, world: 4, kept: at(level, w, j.id) })
const words = (g: Stand, window: Size, id = 'art'): { t: string; r: Rect }[] =>
  [...g.root.querySelectorAll(`#${id} text`)].map((t) => ({
    t: t.textContent,
    r: boxOf(wordBox(t, window)),
  }))
const within = (r: Rect, q: Rect, by: number): boolean =>
  r.x >= q.x + by && r.x + r.w <= q.x + q.w - by && r.y >= q.y && r.y + r.h <= q.y + q.h

describe('on the lowest phones (RO-01, RO-04, RO-18)', () => {
  it.each(LOWS)('an order is inside its frame, whatever it is, in %d by %d', (...window) => {
    const bad: string[] = []
    for (const j of ROUNDS.pool(3)) {
      const g = of(window, 3, j)
      const { pictures } = planOf(window, j)
      const tags = [...g.root.querySelectorAll('#art rect[fill="#fff3c4"]')].map((t) => {
        const of = (a: string): number => Number(t.getAttribute(a))
        return { x: of('x'), y: of('y'), w: of('width'), h: of('height') }
      })
      expect(tags.length).toBe(j.orders.length)
      tags.forEach((t, i) => {
        const q = pictures[i]!
        if (!within(t, q, 5) || t.y < q.y + 5 || t.y + t.h > q.y + q.h - 5)
          bad.push(`${j.id} ${String(i)}`)
        const on = words(g, window).filter(({ r }) =>
          within(r, { ...q, y: q.y - 4, h: q.h + 8 }, 0),
        )
        for (const { t: said, r } of on)
          if (r.x < q.x + 6 || r.x + r.w > q.x + q.w - 6) bad.push(`${j.id} ${said}`)
      })
      g.game.stop()
    }
    expect(bad).toEqual([])
  })
  it.each(LOWS)('nothing is over anything else, at every level, in %d by %d', (...window) => {
    for (const level of LEVELS) {
      const w = level === 5 ? W(30, [], [72, 72, 10, 84]) : null
      const g = stand(level, window, w)
      const p = planOf(window, first(level))
      const all = [
        ...(p.onCard ? [] : p.pictures),
        ...[p.counter.all, p.yours, p.less, p.more, p.act, p.note, p.slate],
        ...(p.tens ?? []),
        g.key('Submit'),
      ].filter((r) => r !== null)
      for (const [i, r] of all.entries())
        for (const [k, q] of all.slice(i + 1).entries())
          expect(
            apart(r, q),
            `${String(level)}: ${String(i)}, ${String(i + 1 + k)}`,
          ).toBeGreaterThan(2)
      // What Rayhan says is over nothing either.
      for (const { t, r } of words(g, window, 'line'))
        for (const q of all) expect(apart(r, q), `${String(level)}: "${t}"`).toBeGreaterThan(4)
      for (const { t, r } of words(g, window))
        expect(within(r, { x: 0, y: 0, w: window[0], h: window[1] }, 4), t).toBe(true)
      for (const o of first(level).orders)
        for (const word of says(o).split(/[ \u00a0]/)) expect(art(g)).toContain(word)
      g.game.stop()
    }
  })
  it('RO-10: no name in the reason is over another, however long the rope', () => {
    for (const window of [...LOWS, ...WINDOWS])
      for (const id of ['long:4y', 'long:6y', 'long:17f']) {
        const g = of(window, 5, job(5, id), W(84, [], [84, 84, 84, 84]))
        settle(g)
        const on = words(g, window).filter(({ t }) => /^\d+ (yards?|feet|foot)$/.test(t))
        const { counter: c } = planOf(window, job(5, id))
        const names = on.filter(({ r }) => r.y > c.lane.y && r.y < c.all.y + c.all.h)
        expect(names.length).toBeGreaterThan(0)
        for (const [i, a] of names.entries())
          for (const b of names.slice(i + 1)) expect(apart(a.r, b.r)).toBeGreaterThan(2)
        g.game.stop()
      }
  })
  it.each(LOWS)('RO-10: what it comes to is on its plates, in %d by %d', (...window) => {
    const bad: string[] = []
    const ends: readonly (readonly [Level, string, Work])[] = [
      [1, '6.5f', W(84)],
      [2, '5f7i', W(60)],
      [3, '1f6i+1y+2f2i', W(0, [18, 30, 32])],
      [3, '1y1f+1f4i+1.5f', W(0, [48, 10, 24])],
      [4, '2m45c', W(240)],
      [5, 'long:17f', W(84, [], [84, 84, 84, 84])],
    ]
    for (const [level, id, w] of ends) {
      const j = job(level, id)
      const g = of(window, level, j, w)
      settle(g)
      const p = planOf(window, j)
      for (const [i, plate] of p.after.entries()) {
        const on = words(g, window).filter(
          ({ r }) => r.y + r.h / 2 > plate.y && r.y + r.h / 2 < plate.y + plate.h,
        )
        const name = on.find(({ t }) => (i ? /^The order/ : /^Your (rope|ribbon)/).test(t))
        if (!name) bad.push(`${id}: no ${String(i)}`)
        for (const { t, r } of on)
          if (apart(r, plate) < 0 && !within(r, plate, 6)) bad.push(`${id}: ${t}`)
        for (const q of [g.key('Next'), g.key('Change it'), p.slate, p.counter.all])
          if (apart(plate, q) < 2) bad.push(`${id}: ${String(i)} touches`)
      }
      g.game.stop()
    }
    expect(bad).toEqual([])
  })
})
