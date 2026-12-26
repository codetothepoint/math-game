// specs/stalls/w04-loading-dock.md §4, §5: the words (as BK-63), and the lessons' numbers (TS-35).
import { describe, expect, it } from 'vitest'
import {
  ALL_COPY,
  LESSON,
  LESSON_LOADS,
  nameOf,
  POOL,
  FIXED,
  LEVELS,
  RESULT,
  share,
  WRITE,
} from '../../src/stalls/loading-dock/logic/index.ts'

describe('the copy', () => {
  it('never says a miss is wrong, never shouts, and never counts rounds', () => {
    for (const s of ALL_COPY) {
      expect(s).not.toMatch(/!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b/i)
      expect(s.trim()).toBe(s)
      expect(s).not.toMatch(/undefined|NaN/)
    }
    expect(RESULT.short).toMatch(/^Not yet\. /)
    expect(ALL_COPY).toContain('Out of coal. There was more to share.')
    for (const s of ALL_COPY) expect(s).not.toContain('—')
  })

  it('LD-12: the docket writes the usual way, with nothing left over left out', () => {
    const load = { crates: 137, trucks: 4 }
    expect(WRITE.sum([30, 4], 34)).toBe('30 + 4 = 34')
    expect(WRITE.sum([34], 34)).toBe('34')
    expect(WRITE.shared(load, 34, 1)).toBe('4 × 34 + 1 = 137')
    expect(WRITE.answer(load, 34, 1)).toBe('137 ÷ 4 = 34 R 1')
    expect(WRITE.shared({ crates: 52, trucks: 4 }, 13, 0)).toBe('4 × 13 = 52')
    expect(WRITE.answer({ crates: 52, trucks: 4 }, 13, 0)).toBe('52 ÷ 4 = 13')
  })

  it('LD-31, LD-32: four steps whose sums are true, and whose numbers are never a round', () => {
    expect(LESSON).toHaveLength(4)
    for (const [, a, b, n] of LESSON.map((p) => p.text)
      .join(' ')
      .matchAll(/(\d+) × (\d+) = (\d+)/g))
      expect(Number(a) * Number(b)).toBe(Number(n))
    expect(LESSON_LOADS.map(share)).toEqual([
      { each: 13, left: 0 },
      { each: 11, left: 4 },
    ])
    const rounds = LEVELS.flatMap((l) => [...POOL[l], FIXED[l].load]).map(nameOf)
    for (const l of LESSON_LOADS) expect(rounds).not.toContain(nameOf(l))
  })
})
