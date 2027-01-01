// The Kite Shop, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in kite-shop.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'
import { jobOf } from '../../src/stalls/kite-shop/rounds.ts'
import { KITES } from '../../src/stalls/kite-shop/view.ts'
import * as words from '../../src/stalls/kite-shop/words.ts'
import { leave } from '../kite-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** The lost one alone, whatever is there of the last try. */
function play(g: Stand): void {
  const { id } = (g.state()['unfinished'] ?? {}) as { id: string }
  const j = jobOf(id)
  if (g.all(/^Ask: /).length && !g.key(/^Ask: /).node.disabled) g.press(/^Ask: /)
  leave(g, j, j.lost)
}
keepsTheRules('kite-shop', KITES, words, play, {
  cast: CAST,
  wordy: 12,
  // The hand rests on the question itself: there is nowhere to drag it.
  arrow: true,
  called: { submit: /^Hand it over$/ },
})
