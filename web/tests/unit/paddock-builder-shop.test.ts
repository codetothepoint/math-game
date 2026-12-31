// Paddock Builder, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in paddock-builder.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { PADDOCK } from '../../src/stalls/paddock-builder/view.ts'
import * as words from '../../src/stalls/paddock-builder/words.ts'
import { play } from '../paddock-hands.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
keepsTheRules('paddock-builder', PADDOCK, words, play, {
  stays: true,
  openings: { 2: words.OPENINGS[2] },
})
