// Slide Repair, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in slide-repair.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { SLIDE } from '../../src/stalls/slide-repair/view.ts'
import * as words from '../../src/stalls/slide-repair/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'
import { play, SEND } from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('slide-repair', SLIDE, words, play, {
  wordy: 12,
  cast: CAST,
  openings: { 2: words.OPENINGS[2] },
  called: { submit: SEND },
})
