// Skate Ramp, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in skate-ramp.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { jobOf } from '../../src/stalls/skate-ramp/rounds.ts'
import { SKATE } from '../../src/stalls/skate-ramp/view.ts'
import * as words from '../../src/stalls/skate-ramp/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy, type Stand } from '../shop-stand.ts'
import { answers, build } from '../skate-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** A ramp that is right, whatever is there of the last try. */
function play(g: Stand): void {
  const { id } = (g.state()['unfinished'] ?? {}) as { id: string }
  const j = jobOf(id)
  build(g, j, answers(j)[0]!)
}
keepsTheRules('skate-ramp', SKATE, words, play, {
  cast: CAST,
  wordy: 12,
  called: { submit: /^Try the jump$/ },
  openings: { 2: words.OPENINGS.rock },
})
