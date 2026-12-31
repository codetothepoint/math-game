// Science Fair played through by a finger (specs/stalls/w04-science-fair.md §2), in some of the seven windows.
import { afterEach, beforeEach, describe } from 'vitest'
import { playsByFinger } from '../fair-judge.ts'
import { setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

describe('by a finger, in these windows (SN-02 to SN-05, SN-16 to SN-18, FR-04)', () => {
  playsByFinger(['small', 'tablet', 'unfolded', 'upright'])
})
