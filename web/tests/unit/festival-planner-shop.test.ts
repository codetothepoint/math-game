// Festival Planner as one of the shops (specs/stalls/w04-octus-shops.md §9): apart from its own test, which is long enough without.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/fairgrounds/cast.js'
import { answers, jobOf } from '../../src/stalls/festival-planner/job.ts'
import { nameOf } from '../../src/stalls/festival-planner/names.ts'
import { FESTIVAL } from '../../src/stalls/festival-planner/view.ts'
import * as words from '../../src/stalls/festival-planner/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

keepsTheRules(
  'festival-planner',
  FESTIVAL,
  words,
  (g) => {
    // The first right answer there is, by keys alone.
    const { id } = g.state()['unfinished'] as { id: string }
    const j = jobOf(id)
    const [right = []] = answers(j)
    right.forEach((all, b) => {
      for (const i of all) {
        const name = nameOf(j.tickets[i]!.who)
        g.key(new RegExp(`^Put on: ${name},`)).node.click()
        const over = g.all(new RegExp(`^Move to .*: ${name}$`))[0]
        const here = (g.work<{ on: number[][] }>()?.on[b] ?? []).includes(i)
        if (!here) over?.node.click()
      }
    })
  },
  {
    cast: CAST,
    stays: true,
    openings: { 2: 'Fill the stage before the balloon and after it, exactly.' },
  },
)
