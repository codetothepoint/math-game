// specs/stalls/w04-bakery.md §2-§3 (BK-11, BK-12, BK-20 to BK-24) and D R-01 to R-05.
import { describe, expect, it } from 'vitest'
import {
  drawRound,
  equals,
  exactCount,
  frac,
  LEVELS,
  maxFill,
  MEASURES,
  POOL,
  sameRound,
  seededRandom,
  SLOTS,
  toText,
  workingMeasures,
  type Level,
  type PoolRound,
} from '../../src/stalls/bakery/logic/index.ts'

const label = (p: PoolRound): string =>
  `L${String(p.level)} ${toText(p.amount)} ${p.unit} with ${p.measures.join('+')}`

describe('measures (BK-11, BK-12)', () => {
  it('are the four flour measures and the egg, with the jug and egg-tray limits', () => {
    expect(MEASURES.half.size).toEqual(frac(1, 2))
    expect(MEASURES.third.size).toEqual(frac(1, 3))
    expect(MEASURES.quarter.size).toEqual(frac(1, 4))
    expect(MEASURES.eighth.size).toEqual(frac(1, 8))
    expect(MEASURES.egg.size).toEqual(frac(1, 12))
    expect(MEASURES.egg.unit).toBe('dozen')
    expect(
      [MEASURES.half, MEASURES.third, MEASURES.quarter, MEASURES.eighth].map((m) => m.limit),
    ).toEqual([4, 6, 8, 16])
    expect(MEASURES.egg.limit).toBe(12)
    // The jug holds 2 cups; the egg tray one dozen.
    for (const m of [MEASURES.half, MEASURES.third, MEASURES.quarter, MEASURES.eighth]) {
      expect(equals(frac(m.limit * m.size.n, m.size.d), frac(2))).toBe(true)
    }
  })
})

describe('the pool (§3)', () => {
  it('BK-20/BK-21: every round and its exact count, exactly as tabled', () => {
    const table = Object.fromEntries(
      LEVELS.map((l) => [
        l,
        POOL[l].map((p) => [label(p), p.measures.map((m) => exactCount(p.amount, m))]),
      ]),
    )
    expect(table).toEqual({
      1: [
        ['L1 1 cup with half', [2]],
        ['L1 1 cup with quarter', [4]],
        ['L1 1/2 cup with quarter', [2]],
        ['L1 1/4 cup with eighth', [2]],
      ],
      2: [
        ['L2 1/2 cup with eighth', [4]],
        ['L2 3/4 cup with eighth', [6]],
        ['L2 1 cup with eighth', [8]],
      ],
      3: [
        ['L3 1/4 dozen with egg', [3]],
        ['L3 1/2 dozen with egg', [6]],
        ['L3 2/3 dozen with egg', [8]],
        ['L3 3/4 dozen with egg', [9]],
        ['L3 5/6 dozen with egg', [10]],
      ],
      4: [
        ['L4 6/8 cup with quarter', [3]],
        ['L4 4/8 cup with quarter', [2]],
        ['L4 4/8 cup with half', [1]],
        ['L4 8/8 cup with quarter', [4]],
      ],
      5: [
        ['L5 1/4 cup with half+eighth', [null, 2]],
        ['L5 1/4 cup with third+eighth', [null, 2]],
        ['L5 1/4 cup with half+third+eighth', [null, null, 2]],
        ['L5 1/2 cup with third+quarter', [null, 2]],
        ['L5 1/2 cup with third+eighth', [null, 4]],
        ['L5 1/2 cup with third+quarter+eighth', [null, 2, 4]],
        ['L5 3/4 cup with half+eighth', [null, 6]],
        ['L5 3/4 cup with third+eighth', [null, 6]],
        ['L5 3/4 cup with half+third+eighth', [null, null, 6]],
        ['L5 2/3 cup with third+quarter', [2, null]],
        ['L5 2/3 cup with third+eighth', [2, null]],
      ],
    })
  })

  it('BK-20: level 4 amounts stay as the old card writes them', () => {
    expect(POOL[4].map((p) => toText(p.amount))).toEqual(['6/8', '4/8', '4/8', '8/8'])
  })

  it('BK-21: level-5 trays list the largest measure first', () => {
    for (const p of POOL[5]) {
      const sizes = p.measures.map((m) => MEASURES[m].size)
      for (let i = 1; i < sizes.length; i++) {
        const a = sizes[i - 1]
        const b = sizes[i]
        if (!a || !b) throw new Error('missing size')
        expect(a.d < b.d, label(p)).toBe(true)
      }
    }
  })

  it('D R-01 (BK-22): every round has an exact answer; every level-5 tray has a measure that cannot make it', () => {
    for (const l of LEVELS) {
      for (const p of POOL[l]) {
        expect(workingMeasures(p).length, label(p)).toBeGreaterThan(0)
        if (l === 5) expect(workingMeasures(p).length, label(p)).toBeLessThan(p.measures.length)
        else expect(p.measures, label(p)).toHaveLength(1)
      }
    }
  })

  it('D R-05 (BK-22): no matching bottom number at levels 1-4; no own size for quarter amounts at level 5', () => {
    for (const l of [1, 2, 3, 4] as const) {
      for (const p of POOL[l]) {
        for (const m of p.measures) expect(MEASURES[m].size.d, label(p)).not.toBe(p.amount.d)
      }
    }
    for (const p of POOL[5]) {
      if (p.amount.d === 3) {
        expect(p.measures).toContain('third')
        continue
      }
      for (const m of p.measures) expect(MEASURES[m].size.d, label(p)).not.toBe(p.amount.d)
    }
    // Neither "smallest" nor "matching bottom number" works on every level-5 round.
    const smallestWorks = POOL[5].every((p) => {
      const last = p.measures[p.measures.length - 1]
      return last !== undefined && exactCount(p.amount, last) !== null
    })
    const matchingWorks = POOL[5].every((p) =>
      p.measures.some((m) => MEASURES[m].size.d === p.amount.d),
    )
    expect(smallestWorks).toBe(false)
    expect(matchingWorks).toBe(false)
  })

  it("D R-03: the slot count is the level's largest answer plus 2; the jug never holds less than the answer", () => {
    expect(SLOTS).toEqual({ 1: 6, 2: 10, 3: 12, 4: 6, 5: 8 })
    for (const l of LEVELS) {
      let largest = 0
      for (const p of POOL[l]) {
        for (const m of p.measures) {
          const exact = exactCount(p.amount, m)
          if (exact === null) continue
          largest = Math.max(largest, exact)
          expect(MEASURES[m].limit, label(p)).toBeGreaterThanOrEqual(exact)
          expect(maxFill(l, m), label(p)).toBeGreaterThanOrEqual(exact)
        }
      }
      expect(SLOTS[l], `level ${String(l)}`).toBe(largest + 2)
    }
  })

  it('every pool round is in the unit its measures use', () => {
    for (const l of LEVELS) {
      for (const p of POOL[l]) {
        for (const m of p.measures) expect(MEASURES[m].unit, label(p)).toBe(p.unit)
      }
    }
  })
})

describe('the draw (BK-23, BK-24)', () => {
  const DRAWS = 20000

  it.each(LEVELS)(
    'D R-02 at level %i: never the same round twice in a row over many seeded draws',
    (level: Level) => {
      const random = seededRandom(1000 + level)
      let previous: PoolRound | null = null
      const seen = new Map<string, number>()
      for (let i = 0; i < DRAWS; i++) {
        const round = drawRound(level, previous, random)
        expect(round.level).toBe(level)
        if (previous) expect(sameRound(round, previous)).toBe(false)
        seen.set(label(round), (seen.get(label(round)) ?? 0) + 1)
        previous = round
      }
      // Every pool entry comes up.
      expect(seen.size).toBe(POOL[level].length)
    },
  )

  it('level 5 draws an amount uniformly, then one of its trays', () => {
    const random = seededRandom(55)
    let previous: PoolRound | null = null
    const amounts = new Map<string, number>()
    for (let i = 0; i < DRAWS; i++) {
      const round = drawRound(5, previous, random)
      amounts.set(toText(round.amount), (amounts.get(toText(round.amount)) ?? 0) + 1)
      previous = round
    }
    expect([...amounts.keys()].sort()).toEqual(['1/2', '1/4', '2/3', '3/4'])
    for (const n of amounts.values()) expect(Math.abs(n / DRAWS - 0.25)).toBeLessThan(0.02)
  })

  it('levels 1-4 draw uniformly from the rounds left open', () => {
    const random = seededRandom(9)
    let previous: PoolRound | null = null
    const seen = new Map<string, number>()
    for (let i = 0; i < DRAWS; i++) {
      const round = drawRound(1, previous, random)
      seen.set(label(round), (seen.get(label(round)) ?? 0) + 1)
      previous = round
    }
    for (const n of seen.values()) expect(Math.abs(n / DRAWS - 0.25)).toBeLessThan(0.02)
  })

  it('takes the random source it is given (repeatable)', () => {
    const r1 = seededRandom(3)
    const r2 = seededRandom(3)
    let p1: PoolRound | null = null
    let p2: PoolRound | null = null
    for (let i = 0; i < 50; i++) {
      p1 = drawRound(2, p1, r1)
      p2 = drawRound(2, p2, r2)
      expect(label(p1)).toBe(label(p2))
    }
    const zero = (): number => 0
    const first = drawRound(1, null, zero)
    expect(label(first)).toBe('L1 1 cup with half')
    expect(label(drawRound(1, first, zero))).toBe('L1 1 cup with quarter')
  })

  it('BK-24: flour rounds are rolls or biscuits, egg rounds a cake', () => {
    const random = seededRandom(21)
    const flour = new Set<string>()
    for (let i = 0; i < 200; i++) flour.add(drawRound(2, null, random).batch)
    expect([...flour].sort()).toEqual(['biscuits', 'rolls'])
    for (let i = 0; i < 50; i++) expect(drawRound(3, null, random).batch).toBe('cake')
  })
})
