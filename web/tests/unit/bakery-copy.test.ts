import { describe, expect, it } from 'vitest'
import {
  add,
  ALL_COPY,
  ALL_ROUNDS,
  equals,
  frac,
  inWords,
  LESSONS,
  MEASURES,
  type Fraction,
} from '../../src/stalls/bakery/logic/index.ts'

describe('the copy (BK-60 to BK-63)', () => {
  it('never says a miss is wrong, never shouts, and never counts rounds', () => {
    for (const s of ALL_COPY) {
      expect(s).not.toMatch(/!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b/i)
      expect(s.trim()).toBe(s)
    }
  })

  it('writes every amount in the pool out in words (BK-61)', () => {
    expect([...new Set(ALL_ROUNDS.map((r) => inWords(r.amount)))].sort()).toEqual([
      'a quarter of a cup',
      'eight eighths of a cup',
      'four eighths of a cup',
      'half a cup',
      'one cup',
      'six eighths of a cup',
      'three quarters of a cup',
      'two thirds of a cup',
    ])
  })
})

describe("the lessons' numbers (BK-134)", () => {
  const written = (text: string): Fraction[] =>
    [...text.matchAll(/\{(\d+)\/(\d+)\}/g)].map((m) => frac(Number(m[1]), Number(m[2])))

  it('adds in sixths and fifths, which are never on a bench', () => {
    const bench = Object.values(MEASURES)
    for (const part of [frac(1, 6), frac(1, 5)])
      expect(bench.some((m) => equals(m, part))).toBe(false)
    expect(equals(add(frac(1, 5), frac(2, 5)), frac(3, 5))).toBe(true)
  })

  it('writes no bench measure but the half its last step renames', () => {
    const inText = LESSONS.flat().flatMap((p) => written(p.text))
    const bench = inText.filter((f) =>
      Object.values(MEASURES).some((m) => m.n === f.n && m.d === f.d),
    )
    expect(bench).toEqual([frac(1, 2)])
  })

  it('runs four steps, then four more', () => {
    expect(LESSONS.map((b) => b.length)).toEqual([4, 4])
  })
})
