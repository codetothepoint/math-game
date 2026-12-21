// specs/stalls/w04-bakery.md BK-10: exact fractions, written form kept.
import { describe, expect, it } from 'vitest'
import {
  compare,
  dividedBy,
  equals,
  frac,
  isWhole,
  reduce,
  sameWritten,
  times,
  timesInt,
  toText,
} from '../../src/stalls/bakery/logic/index.ts'

describe('Bakery fractions (BK-10)', () => {
  it('keeps the written form and compares by value', () => {
    const sixEighths = frac(6, 8)
    expect(toText(sixEighths)).toBe('6/8')
    expect(equals(sixEighths, frac(3, 4))).toBe(true)
    expect(sameWritten(sixEighths, frac(3, 4))).toBe(false)
    expect(reduce(sixEighths)).toEqual({ n: 3, d: 4 })
    expect(toText(frac(1))).toBe('1')
  })

  it('does exact arithmetic', () => {
    expect(timesInt(frac(1, 8), 6)).toEqual({ n: 3, d: 4 })
    expect(times(frac(2, 3), frac(3, 4))).toEqual({ n: 1, d: 2 })
    expect(dividedBy(frac(3, 4), frac(1, 8))).toEqual({ n: 6, d: 1 })
    expect(dividedBy(frac(1, 2), frac(1, 3))).toEqual({ n: 3, d: 2 })
    expect(isWhole(frac(8, 8))).toBe(true)
    expect(isWhole(frac(3, 2))).toBe(false)
    expect(compare(frac(3, 4), frac(6, 8))).toBe(0)
    expect(compare(frac(2, 3), frac(3, 4))).toBeLessThan(0)
    expect(compare(frac(5, 4), frac(1))).toBeGreaterThan(0)
  })

  it('refuses non-integers, zero denominators and negatives', () => {
    expect(() => frac(0.5, 1)).toThrow()
    expect(() => frac(1, 0)).toThrow()
    expect(() => frac(-1, 2)).toThrow()
    expect(() => dividedBy(frac(1, 2), frac(0))).toThrow()
  })

  it('is immutable', () => {
    const f = frac(1, 2)
    expect(Object.isFrozen(f)).toBe(true)
  })
})
