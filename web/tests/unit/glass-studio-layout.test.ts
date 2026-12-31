// specs/stalls/w09-glass-studio.md §6, w09-hollow-shops.md §5: where everything in the Glass Studio is, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { GLASS_STUDIO } from '../../src/stalls/glass-studio/view.ts'
import * as part from '../../src/stalls/glass-studio/open.ts'
import { ROUNDS } from '../../src/stalls/glass-studio/rounds.ts'
import {
  judge,
  lastOf,
  openingOf,
  type Plan,
  type Round,
} from '../../src/stalls/glass-studio/rules.ts'
import { NOTCHED } from '../culture-stand.ts'
import {
  AGAIN,
  COOL_IT,
  CRACKED,
  find,
  LATE,
  planNow,
  plans,
  RIGHT,
  same,
  setPlan,
} from '../glass-play.ts'
import { faults, nothingTouches } from '../hollow-rules.ts'
import { kept, open, run, setUpHollow, tidy } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

nothingTouches(GLASS_STUDIO, {
  says: [RIGHT, new RegExp(`${CRACKED.source}|${LATE.source}`)],
  called: [COOL_IT, AGAIN],
  right: (g, round) => {
    const plan = find(round, 'whole')
    if (plan) setPlan(g, plan)
  },
  miss: (g, round, which) => {
    // As it opens, too late, or left alone too hot.
    const plan =
      which % 2 ? find(round, round.gas ? (which % 4 === 1 ? 'alone' : 'late') : 'late') : null
    if (plan) setPlan(g, plan)
    else if (!same(planNow(g), openingOf(round))) throw new Error('not as it opens')
  },
})

describe('the longest results, in the lowest window with a notch (GL-10, GL-40)', () => {
  const [window, safe] = NOTCHED.find(([[, h]]) => h === 320) ?? []
  /** One plan for everything that a round can say of a miss. */
  function misses(r: Round): readonly Plan[] {
    const met = new Map<string, Plan>()
    for (const p of plans(r, false)) {
      const v = judge(r, p)
      const what =
        v.kind === 'cracked'
          ? JSON.stringify(v.broke)
          : v.kind === 'late'
            ? `late ${String(lastOf(p).t === r.gas?.safe)}`
            : v.kind
      // The one with the most to say of how long it took.
      if (v.kind !== 'whole' && !met.has(what)) met.set(what, p)
      if (v.kind !== 'whole' && p.every((s) => s.h % 1 !== 0)) met.set(what, p)
    }
    return [...met.values()]
  }
  it.each([3, 5] as const)(
    'every round of level %i',
    (level) => {
      if (!window || !safe) throw new Error('no such window')
      const bad = new Set<string>()
      for (const r of ROUNDS.pool(level))
        for (const p of misses(r)) {
          const g = open(part, {
            ...{ window, safe, calm: true },
            kept: kept(level, r.id, { work: { round: r.id, plan: p }, begun: true }),
          })
          g.press(COOL_IT)
          run(0.7)
          g.tap([window[0] / 2, window[1] / 2])
          run(0.2)
          expect(g.line(), r.id).toMatch(new RegExp(`${CRACKED.source}|${LATE.source}`))
          for (const f of faults(g, window, safe)) bad.add(`${f}: ${r.id} ${JSON.stringify(p)}`)
          g.game.stop()
        }
      expect([...bad]).toEqual([])
    },
    60_000,
  )
})
