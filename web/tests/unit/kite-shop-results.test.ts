// specs/stalls/w04-kite-shop.md §3, FR-03, FR-07: where everything is beside a result, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ALL, faults, hurried, job, LEVELS, only, planOf, stand } from '../kite-stand.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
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
