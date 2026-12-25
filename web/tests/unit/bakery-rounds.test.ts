import { describe, expect, it } from 'vitest'
import {
  add,
  ALL_ROUNDS,
  compare,
  drawRound,
  equals,
  exactCount,
  FIXED,
  frac,
  isWhole,
  JUG,
  LEVELS,
  MEASURES,
  POOL,
  scalarPiles,
  seededRandom,
  toText,
  totalOf,
  type MeasureId,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'

const pool = LEVELS.flatMap((l) => POOL[l].flat())

/** Every way to fill `n` slots from `piles`, in order. */
function fillings(piles: readonly MeasureId[], n: number): MeasureId[][] {
  if (n === 0) return [[]]
  return fillings(piles, n - 1).flatMap((f) => piles.map((p) => [...f, p]))
}

describe('the round pool (BK-20, BK-21, BK-22)', () => {
  it('holds the table, level by level', () => {
    const rows = (l: (typeof LEVELS)[number]) =>
      POOL[l].flat().map((r) => `${toText(r.amount)} | ${r.piles.join(' ')} | ${String(r.limit)}`)
    expect(rows(1)).toEqual([
      '1 | 1/2 1/4 | 2',
      '1 | 1/2 1/4 | 4',
      '1/2 | 1/4 1/8 | 2',
      '1/4 | 1/2 1/8 | 2',
    ])
    expect(rows(2)).toEqual(['1/2 | 1/8 + | 10', '3/4 | 1/8 + | 10', '1 | 1/8 + | 10'])
    expect(rows(4)).toEqual([
      '6/8 | 1/4 + | 6',
      '4/8 | 1/4 + | 6',
      '4/8 | 1/2 + | 6',
      '8/8 | 1/4 + | 6',
    ])
    expect(rows(5)).toEqual([
      '1/4 | 1/2 1/8 + | 8',
      '1/4 | 1/3 1/8 + | 8',
      '1/4 | 1/2 1/3 1/8 + | 8',
      '1/2 | 1/3 1/4 + | 8',
      '1/2 | 1/3 1/8 + | 8',
      '1/2 | 1/3 1/4 1/8 + | 8',
      '3/4 | 1/2 1/8 + | 8',
      '3/4 | 1/3 1/8 + | 8',
      '3/4 | 1/2 1/3 1/8 + | 8',
      '2/3 | 1/3 1/4 + | 8',
      '2/3 | 1/3 1/8 + | 8',
    ])
  })

  it('has no egg round while level 3 waits for its drawings (BK-28)', () => {
    expect(LEVELS).toEqual([1, 2, 4, 5])
    expect(ALL_ROUNDS.some((r) => (r.level as number) === 3)).toBe(false)
  })

  it.each(ALL_ROUNDS.map((r) => [`${String(r.level)}: ${r.job}`, r] as const))(
    'level %s can be made with one measure, inside the slot and jug limits (BK-46, R-01)',
    (_name, r) => {
      const counts = scalarPiles(r).flatMap((m) => exactCount(r.amount, m) ?? [])
      expect(counts.length).toBeGreaterThan(0)
      expect(Math.min(...counts)).toBeLessThanOrEqual(r.limit)
      expect(compare(r.amount, JUG)).toBeLessThanOrEqual(0)
      // R-05: the measure the amount is named by is never a trivial single answer below level 4.
      if (r.level < 4) expect(Math.min(...counts)).toBeGreaterThan(1)
      // Largest measure first, then the plus.
      const worth = scalarPiles(r).map((m) => MEASURES[m])
      for (const [i, w] of worth.entries()) {
        const next = worth[i + 1]
        if (next) expect(compare(w, next)).toBeGreaterThan(0)
      }
      expect(r.piles.includes('+')).toBe(r.level !== 1)
    },
  )

  it('level 5 always has a measure that can make the amount and one that cannot (BK-21)', () => {
    for (const r of POOL[5].flat()) {
      const can = scalarPiles(r).map((m) => exactCount(r.amount, m) !== null)
      expect(can).toContain(true)
      expect(can).toContain(false)
    }
  })

  it('level 1 has exactly one right way to fill its shape, mixed fillings included (BK-26)', () => {
    for (const r of [...POOL[1].flat(), FIXED[1]]) {
      const right = fillings(scalarPiles(r), r.given).filter((f) => equals(totalOf(f), r.amount))
      expect(right).toHaveLength(1)
      expect(new Set(right[0]).size).toBe(1)
      for (const m of scalarPiles(r)) expect(toText(MEASURES[m])).not.toBe(toText(r.amount))
    }
  })
})

describe('the fixed first rounds (BK-25, BK-27)', () => {
  it('are the ones the table names', () => {
    const row = (r: Round) => `${toText(r.amount)} | ${r.piles.join(' ')} | ${String(r.given)}`
    expect(LEVELS.map((l) => row(FIXED[l]))).toEqual([
      '1/4 | 1/8 | 2',
      '1/2 | 1/8 + | 1',
      '6/8 | 1/4 + | 1',
      '1/2 | 1/3 1/4 + | 1',
    ])
    expect(LEVELS.filter((l) => FIXED[l].story)).toEqual([1])
  })
})

describe('the draw (BK-23)', () => {
  it('never repeats the last job, over many draws', () => {
    const random = seededRandom(4)
    for (const l of LEVELS) {
      let last: string | null = null
      const seen = new Set<string>()
      for (let i = 0; i < 600; i++) {
        const r = drawRound(l, last, random)
        expect(r.level).toBe(l)
        expect(r.job).not.toBe(last)
        last = r.job
        seen.add(r.job)
      }
      expect(seen.size).toBe(POOL[l].flat().length)
    }
  })

  it('draws an amount first and then a bench, so 2/3 with two benches is as common as 1/4 with three', () => {
    const random = seededRandom(9)
    const n = { few: 0, many: 0 }
    for (let i = 0; i < 6000; i++) {
      const r = drawRound(5, null, random)
      if (toText(r.amount) === '2/3') n.few++
      if (toText(r.amount) === '1/4') n.many++
    }
    expect(n.few / 6000).toBeCloseTo(0.25, 1)
    expect(n.many / 6000).toBeCloseTo(0.25, 1)
  })
})

describe('exact arithmetic (BK-10)', () => {
  it('adds without rounding', () => {
    expect(add(frac(1, 3), frac(1, 8))).toEqual({ n: 11, d: 24 })
    expect(isWhole(pool.reduce((s, r) => add(s, r.amount), frac(0)))).toBe(false)
  })
})
