// Feed Barn as one of the shops (specs/stalls/w04-octus-shops.md §9): apart from its own test, which is long enough without.
import { afterEach, beforeEach } from 'vitest'
import { FEED } from '../../src/stalls/feed-barn/view.ts'
import * as words from '../../src/stalls/feed-barn/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

keepsTheRules(
  'feed-barn',
  FEED,
  words,
  (g) => {
    g.all(/^(A dinner of|Ten bales in a net)/)[0]?.node.click()
    for (const k of g.all(/^Put it in/)) k.node.click()
  },
  { openings: { 4: words.BACKWARDS } },
)
