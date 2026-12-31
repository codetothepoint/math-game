// specs/stalls/w09-rumor-mill.md §6 and specs/stalls/w09-hollow-shops.md §5: where everything in the Rumor Mill is, in every window.
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { RUMOR } from '../../src/stalls/rumor-mill/view.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { answer, miss } from '../rumor-stand.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

nothingTouches(RUMOR, { right: answer, miss, rounds: 1 })
