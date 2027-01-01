// Surveyor's Tent, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in surveyors-tent.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { TENT } from '../../src/stalls/surveyors-tent/view.ts'
import * as words from '../../src/stalls/surveyors-tent/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'
import { play } from '../surveyors-tent-hands.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('surveyors-tent', TENT, words, play, {
  cast: CAST,
  wordy: 12,
  called: { submit: /^Dig( there| both)?$/ },
  says: /^(Yes|Not yet)\. /,
})
