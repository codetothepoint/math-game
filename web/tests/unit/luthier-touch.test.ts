// specs/stalls/w09-hollow-shops.md §5: nothing the player reads at the Luthier touches anything else, in every window CR-57 names.
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { LUTHIER } from '../../src/stalls/luthier/view.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { lay, wayOf } from '../luthier-play.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

nothingTouches(LUTHIER, {
  right: (g, r) => {
    lay(g, r, wayOf(r, 0))
  },
  miss: (g, r, which) => {
    lay(g, r, wayOf(r, which + 1))
  },
})
