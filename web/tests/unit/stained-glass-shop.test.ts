// Stained Glass, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in the other files named after it.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { jobOf } from '../../src/stalls/stained-glass/rounds.ts'
import { GLASS } from '../../src/stalls/stained-glass/view.ts'
import * as words from '../../src/stalls/stained-glass/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy, type Stand } from '../shop-stand.ts'
import { build } from '../stained-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** A window that matches, whatever is there of the last try. */
function play(g: Stand): void {
  const { id } = (g.state()['unfinished'] ?? {}) as { id: string }
  build(g, jobOf(id))
}
keepsTheRules('stained-glass', GLASS, words, play, {
  cast: CAST,
  wordy: 13,
  called: { submit: /^Let the sun in$/ },
  openings: words.OPENINGS,
  says: words.SAYS,
})
