// specs/stalls/w04-kite-shop.md §2, FR-03, FR-07: where everything is, in every window, before the kite is handed over and after.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUNDS } from '../../src/stalls/kite-shop/rounds.ts'
import { LABELS, meansOf } from '../../src/stalls/kite-shop/words.ts'
import {
  ALL,
  apart,
  art,
  faults,
  hurried,
  job,
  LEVELS,
  low,
  markup,
  only,
  planOf,
  stand,
  WINDOWS,
  words,
} from '../kite-stand.ts'
import { run, setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
  it.each(ALL)(
    'at the start, with work done, and with every question asked, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      for (const level of LEVELS) {
        const j = job(level)
        const some = { asked: j.asks.slice(0, 1), over: [0, 2] }
        for (const [n, w] of [null, some, only(j, 1)].entries()) {
          const g = stand(level, window, w)
          for (const f of faults(g, window)) bad.add(`${String(level)}/${String(n)}: ${f}`)
          g.game.stop()
        }
      }
      expect([...bad]).toEqual([])
    },
  )
  it.each(ALL)('what is there is apart, for every round there is, in %d by %d', (...window) => {
    const gap = low(window) ? 1.5 : 2.4
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const p = planOf(window, j)
        const things = [...p.cards.map((c) => c.r), ...p.chips]
        for (const [i, r] of things.entries()) {
          const name = `${j.id} ${String(i)}`
          expect(Math.min(r.w, r.h), name).toBeGreaterThanOrEqual(low(window) ? 43 : 47.3)
          for (const q of things.slice(i + 1)) expect(apart(r, q), name).toBeGreaterThan(gap)
        }
        // Each is on its own board, and the boards are apart.
        for (const c of p.cards) expect(-apart(c.r, p.wall), j.id).toBeGreaterThan(0)
        for (const r of p.chips) expect(-apart(r, p.board), j.id).toBeGreaterThan(0)
        expect(apart(p.wall, p.board)).toBeGreaterThanOrEqual(5)
        // A kite is big enough to be looked at.
        for (const c of p.cards)
          expect(Math.min(c.kite.w, c.kite.h), j.id).toBeGreaterThan(low(window) ? 20 : 40)
      }
  })
  it.each(ALL)(
    'beside every result, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      for (const level of LEVELS) {
        const j = job(level)
        for (const i of [j.lost, (j.lost + 1) % j.kites.length, (j.lost + 3) % j.kites.length]) {
          const g = stand(level, window, only(j, i))
          hurried(g, window)
          for (const f of faults(g, window, planOf(window, j).wall))
            bad.add(`${String(level)}/${String(i)}: ${f}`)
          g.game.stop()
        }
      }
      expect([...bad]).toEqual([])
    },
    30_000,
  )
})
it('KS-02, KS-27: in a wide window every question has its plain words, and the kites of level 4 their names', () => {
  for (const window of [WINDOWS[0]!, [1180, 820]] as const)
    for (const level of LEVELS) {
      const j = job(level)
      const g = stand(level, window)
      for (const a of j.asks) if (a !== 'D') expect(art(g), a).toContain(meansOf(j, a))
      const names = words(g, window).map((w) => w.t)
      if (j.named) for (const h of j.kites) expect(names).toContain(h.shape.name)
      expect(art(g)).toContain(LABELS.one)
      g.game.stop()
    }
})
it('FR-06: nothing moves or changes size as the notepad opens, in every window', () => {
  for (const window of WINDOWS)
    for (const level of LEVELS) {
      const g = stand(level, window, { asked: [], over: [0] })
      const was = markup(g)
      g.press('Notepad')
      run(0.4)
      expect(markup(g)).toBe(was)
      g.game.back()
      g.game.stop()
    }
})
