// specs/stalls/w04-stained-glass.md §3, FR-07: where everything is beside a result, in every window but the smallest phones.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Work } from '../../src/stalls/stained-glass/rounds.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'
import { answer, faults, HARD, hurried, job, miss, stand, WINDOWS } from '../stained-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
  it.each(WINDOWS)(
    'beside every result, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      for (const [level, id] of HARD) {
        const j = job(level, id)
        const a = answer(j)
        const worst: Work[] = [a, miss(j)]
        if (level === 3) worst.push({ ...a, fold: a.fold === 45 ? 0 : 45 })
        for (const [n, w] of worst.entries()) {
          const g = stand(level, window, w, {}, id)
          hurried(g, window)
          for (const f of faults(g, window)) bad.add(`${id} ${String(n)}: ${f}`)
          g.game.stop()
        }
      }
      expect([...bad]).toEqual([])
    },
    30_000,
  )
})
