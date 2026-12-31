// Fourfair's four shops on the smallest phones (specs/stalls/w04-fair-shops.md FR-07): a finger on anything does what its key does, and
// Festival Planner's tickets are wide enough for one.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run, setUpHollow, tidy } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { answers } from '../../src/stalls/festival-planner/job.ts'
import { plan, spots } from '../../src/stalls/festival-planner/plan.ts'
import { ROUNDS as DAYS } from '../../src/stalls/festival-planner/rounds.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { LOW, SHOPS, stand } from '../fair-low.ts'
import { layout, stand as festival } from '../festival-stand.ts'

beforeEach(setUpHollow)
afterEach(tidy)

/**
 * For the keyboard alone: a finger takes the fence, the ticket or the rope itself. On the plot it takes the nearest letter (SN-19), and
 * level 4 of the fair asks for one amount, which is always lit.
 */
const ALONE =
  /^(One yard|Middle fence|Move to|\d+ (inches|centimeters) (more|less)|Take the letter|How much taller)/
/** The frame's own, and the tools'. */
const FRAME = /^(Learn how|For real\?|Submit|Notepad)$/

describe.each(Object.keys(SHOPS))('%s on the smallest phones', (shop) => {
  it.each(LOW)('a finger on anything does what its key does, in %i by %i', (...window) => {
    const bad: string[] = []
    for (const level of LEVELS) {
      const first = stand(shop, level, window, 'half')
      const work = first.work() ?? undefined
      const names = first
        .all(/./)
        .map((k) => k.node.getAttribute('aria-label') ?? '')
        .filter((name) => !ALONE.test(name) && !FRAME.test(name))
      first.game.stop()
      for (const name of names) {
        const after = [true, false].map((byKey) => {
          const g = stand(shop, level, window, 'half', { work })
          if (byKey) g.press(name)
          else g.tap(g.key(name).middle)
          run(0.3)
          const all = [JSON.stringify(g.work()), g.labels().join()]
          g.game.stop()
          return all.join()
        })
        if (after[0] !== after[1]) bad.push(`level ${String(level)}: ${name}`)
      }
    }
    expect(bad).toEqual([])
  })
})

describe('Festival Planner’s tickets there (FV-06)', () => {
  it.each(LOW)('are 48 wide, and every right answer fits, in %i by %i', (...window) => {
    const bad = new Set<string>()
    for (const level of LEVELS) {
      const g = festival(level, window, DAYS.fixed[level])
      const at = layout()
      g.game.stop()
      for (const j of DAYS.pool(level)) {
        const p = plan(at, j)
        for (const on of answers(j))
          if (on.some((b) => b.length > p.most)) bad.add(`${j.id} takes only ${String(p.most)}`)
        const most = j.boards.flatMap((_, b) => spots(p, j, b, p.most, Math.min(p.most, 2)).at)
        for (const r of [...p.homes, ...most])
          if (Math.min(r.w, r.h) < 48 * p.dp)
            bad.add(
              `level ${String(level)}: ${(r.w / p.dp).toFixed(1)} by ${(r.h / p.dp).toFixed(1)}`,
            )
      }
    }
    expect([...bad]).toEqual([])
  })
})
