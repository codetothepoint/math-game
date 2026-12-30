// Town Hall Errands, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in town-hall-errands.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { ERRANDS } from '../../src/stalls/town-hall-errands/view.ts'
import * as words from '../../src/stalls/town-hall-errands/words.ts'
import { play } from '../errand-hands.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('town-hall-errands', ERRANDS, words, play, {
  stays: true,
  arrow: true,
  openings: { 2: words.ASKS.tables },
})
