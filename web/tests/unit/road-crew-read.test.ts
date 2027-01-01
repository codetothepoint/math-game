// That everything in Road Crew can be read, in every window (specs/stalls/w04-fair-shops.md FR-03, specs/stalls/w04-octus-shops.md SH-31).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setUp, setUpHollow, tidy } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { NONE } from '../culture-stand.ts'
import { faults } from '../hollow-rules.ts'
import { ALL, stand } from '../road-crew-hands.ts'
import { looked, may } from '../road-crew-looked.ts'

beforeEach(setUpHollow)
afterEach(tidy)

describe('the notepad has the corner', () => {
  it.each(Object.values(ALL))('in a window of %i by %i', (...window) => {
    for (const level of LEVELS) {
      const g = stand(level, window)
      expect(g.all('Notepad')).toHaveLength(1)
      expect(g.all('Calculator')).toHaveLength(0)
      expect(faults(g, window, NONE, may).filter((f) => f.includes('Notepad'))).toEqual([])
      g.game.stop()
    }
  })
})

describe('nothing that is read touches anything else that is read', () => {
  beforeEach(setUp)
  Object.entries(ALL).forEach(([name, window], nth) => {
    it(
      name,
      () => {
        const bad = new Map<string, string>()
        looked(
          window,
          (g, where) => {
            for (const f of faults(g, window, NONE, may)) if (!bad.has(f)) bad.set(f, where)
          },
          nth,
        )
        expect([...bad].map(([f, where]) => `${f}: ${where}`)).toEqual([])
      },
      30_000,
    )
  })
})
