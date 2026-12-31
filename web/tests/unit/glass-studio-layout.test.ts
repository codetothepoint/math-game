// specs/stalls/w09-glass-studio.md §6, w09-hollow-shops.md §5: where everything in the Glass Studio is, in every window.
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { GLASS_STUDIO } from '../../src/stalls/glass-studio/view.ts'
import { openingOf } from '../../src/stalls/glass-studio/rules.ts'
import {
  AGAIN,
  COOL_IT,
  CRACKED,
  find,
  LATE,
  planNow,
  RIGHT,
  same,
  setPlan,
} from '../glass-play.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

nothingTouches(GLASS_STUDIO, {
  rounds: 1,
  says: [RIGHT, new RegExp(`${CRACKED.source}|${LATE.source}`)],
  called: [COOL_IT, AGAIN],
  right: (g, round) => {
    const plan = find(round, 'whole')
    if (plan) setPlan(g, plan)
  },
  miss: (g, round, which) => {
    // As it opens, too late, or left alone too hot.
    const plan = which % 2 ? find(round, round.gas ? 'alone' : 'late') : null
    if (plan) setPlan(g, plan)
    else if (!same(planNow(g), openingOf(round))) throw new Error('not as it opens')
  },
})
