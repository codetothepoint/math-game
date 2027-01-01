// Lighthouse, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in the other files named after it.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { LIGHTHOUSE } from '../../src/stalls/lighthouse/view.ts'
import * as words from '../../src/stalls/lighthouse/words.ts'
import { play } from '../lighthouse-hands.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('lighthouse', LIGHTHOUSE, words, play, {
  cast: CAST,
  wordy: 13, // LH-26: the owner played it so
  openings: words.OPENINGS,
  called: { submit: /^Flash the lamp$/ },
})
