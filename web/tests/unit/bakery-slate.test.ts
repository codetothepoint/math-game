// specs/stalls/w04-bakery.md §9: the slate (BK-70, BK-71).
import { describe, expect, it } from 'vitest'
import {
  chalk,
  frac,
  slateLine,
  slateView,
  type SlateLine,
} from '../../src/stalls/bakery/logic/index.ts'

type Written = readonly [number, number] | readonly [number]
const L = (a: Written, b: Written, unit: 'cup' | 'dozen' = 'cup'): SlateLine =>
  slateLine(frac(a[0], a[1] ?? 1), frac(b[0], b[1] ?? 1), unit)

describe('the slate (BK-70, BK-71)', () => {
  it('keeps the latest four, newest at the bottom', () => {
    let s: readonly SlateLine[] = []
    const lines = [
      L([3, 4], [6, 8]),
      L([1, 2], [2, 4]),
      L([3, 4], [9, 12], 'dozen'),
      L([6, 8], [3, 4]),
      L([1], [2, 2]),
    ]
    for (const l of lines) s = chalk(s, l)
    expect(s).toEqual(lines.slice(1))
  })

  it('the same equality made again moves to the bottom', () => {
    let s: readonly SlateLine[] = []
    for (const l of [L([3, 4], [6, 8]), L([1, 2], [2, 4]), L([1], [4, 4])]) s = chalk(s, l)
    s = chalk(s, L([3, 4], [6, 8]))
    expect(s).toEqual([L([1, 2], [2, 4]), L([1], [4, 4]), L([3, 4], [6, 8])])
    // 6/8 = 3/4 (level 4) is a different line from 3/4 = 6/8.
    s = chalk(s, L([6, 8], [3, 4]))
    expect(s).toHaveLength(4)
  })

  it('never reduces either side, and draws them stacked', () => {
    const v = slateView([L([3, 4], [6, 8]), L([6, 8], [3, 4]), L([1], [2, 2])], null)
    expect(v[0]).toEqual({
      left: { numerator: 3, denominator: 4, whole: false },
      right: { numerator: 6, denominator: 8, whole: false },
      smudged: false,
    })
    expect(v[1]?.left).toEqual({ numerator: 6, denominator: 8, whole: false })
    expect(v[2]?.left).toEqual({ numerator: 1, denominator: 1, whole: true })
    expect(v[2]?.right).toEqual({ numerator: 2, denominator: 2, whole: false })
  })

  it('BK-71: a line equal in value to the round in play is a smudge', () => {
    const s = [L([3, 4], [6, 8]), L([6, 8], [3, 4]), L([1, 2], [2, 4]), L([3, 4], [9, 12], 'dozen')]
    expect(slateView(s, frac(3, 4)).map((l) => l.smudged)).toEqual([true, true, false, true])
    expect(slateView(s, frac(4, 8)).map((l) => l.smudged)).toEqual([false, false, true, false])
    expect(slateView(s, null).map((l) => l.smudged)).toEqual([false, false, false, false])
  })

  it('a line must be an equality', () => {
    expect(() => L([3, 4], [5, 8])).toThrow()
  })
})
