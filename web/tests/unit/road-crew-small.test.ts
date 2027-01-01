// That Road Crew can be played and read on the smallest phones (specs/stalls/w04-fair-shops.md FR-07).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setUpHollow, tidy, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { sheet } from '../../src/stalls/road-crew/card.ts'
import { ROUNDS, type Job } from '../../src/stalls/road-crew/rounds.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { NONE } from '../culture-stand.ts'
import { clash, faults, type Spot } from '../hollow-rules.ts'
import { LOW, planOf, type Size } from '../road-crew-hands.ts'
import { looked, may } from '../road-crew-looked.ts'

beforeEach(setUpHollow)
afterEach(tidy)

const every = (f: (j: Job) => void): void => {
  for (const level of LEVELS) for (const j of ROUNDS.pool(level)) f(j)
}
describe('FR-07: the smallest phones', () => {
  const alone = /^(Pick up|Move it)/
  /** All there is to touch is in the window, 44 dp or more, with nothing over it. */
  function wrong(g: Stand, [W, H]: Size): string[] {
    const keys = g.all(/./).filter(({ node }) => !alone.test(node.getAttribute('aria-label') ?? ''))
    const out: string[] = []
    keys.forEach((k, i) => {
      const name = k.node.getAttribute('aria-label') ?? ''
      if (Math.min(k.w, k.h) < 44) out.push(`${name} is small`)
      if (k.x < -0.5 || k.y < -0.5 || k.x + k.w > W + 0.5 || k.y + k.h > H + 0.5)
        out.push(`${name} is off`)
      for (const o of keys.slice(i + 1))
        if (clash([k.x, k.y, k.w, k.h] as Spot, [o.x, o.y, o.w, o.h] as Spot, 4.5))
          out.push(`${name} on ${o.node.getAttribute('aria-label') ?? ''}`)
    })
    return out
  }
  const read = (g: Stand, window: Size): string[] =>
    faults(g, window, NONE, may).filter((f) => {
      const [, size] = / is only ([\d.]+)$/.exec(f) ?? []
      return size ? Number(size) < 9.4 : true
    })
  LOW.forEach((window, nth) => {
    it(`can be played and read in ${window.join(' by ')}`, () => {
      const bad = new Set<string>()
      looked(
        window,
        (g, where) => {
          for (const f of [...wrong(g, window), ...read(g, window)]) bad.add(`${where}: ${f}`)
        },
        nth,
      )
      expect([...bad]).toEqual([])
      every((j) => {
        const p = planOf(j, window)
        expect(() => sheet(p.card, j, p.small), j.id).not.toThrow()
      })
    }, 30_000)
  })
})
