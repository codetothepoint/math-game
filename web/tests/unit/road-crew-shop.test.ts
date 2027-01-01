// Road Crew, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in road-crew.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { CREW } from '../../src/stalls/road-crew/view.ts'
import * as words from '../../src/stalls/road-crew/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'
import { play } from '../road-crew-hands.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('road-crew', CREW, words, play, {
  cast: CAST,
  wordy: 12,
  called: { submit: /^Open the roads$/ },
})
