// Science Fair, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in science-fair.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/fairgrounds/cast.js'
import { SCIENCE } from '../../src/stalls/science-fair/view.ts'
import * as words from '../../src/stalls/science-fair/words.ts'
import { play } from '../fair-judge.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('science-fair', SCIENCE, words, play, {
  stays: true,
  cast: CAST,
  openings: { 2: words.OPENINGS[2] },
})
