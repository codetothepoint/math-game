// specs/stalls/w04-loading-dock.md §4, §5: the words (as BK-63), and the lessons' numbers (TS-35).
import { describe, expect, it } from 'vitest'
import {
  ALL_COPY,
  FIXED,
  GOOD,
  LESSON,
  LESSON_LOADS,
  LEVELS,
  nameOf,
  POOL,
  share,
  THE_END,
  WRITE,
} from '../../src/stalls/loading-dock/logic/index.ts'

describe('the copy', () => {
  it('never says a miss is wrong, never shouts, and never counts rounds, pulls or coal', () => {
    for (const s of ALL_COPY) {
      expect(s).not.toMatch(/!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b/i)
      expect(s).not.toMatch(/undefined|NaN|—|coal|submit|\bmiss/i)
      expect(s.trim()).toBe(s)
    }
  })

  it('LD-04, LD-07: what Mary says has the true number in it, and is very short', () => {
    expect(GOOD(17)).toBe('Good. Now share 17.')
    expect(THE_END(1)).toBe("Only 1 left. That can't go round.")
    expect(THE_END(0)).toBe('Fair and square.')
    for (const line of [GOOD(999), THE_END(8)]) expect(line.split(' ').length).toBeLessThan(8)
  })

  it('LD-12: the docket writes the usual way, with nothing left over left out', () => {
    const load = { crates: 137, trucks: 4 }
    expect(WRITE.sum([30, 4], 34)).toBe('30 + 4 = 34')
    expect(WRITE.answer(load, 34, 1)).toBe('137 ÷ 4 = 34 R 1')
    expect(WRITE.answer({ crates: 52, trucks: 4 }, 13, 0)).toBe('52 ÷ 4 = 13')
  })

  it('LD-31, LD-32: four steps, and numbers that are never a round', () => {
    expect(LESSON).toHaveLength(4)
    for (const { text } of LESSON) expect(text.split(' ').length).toBeLessThan(18)
    expect(LESSON_LOADS.map(share)).toEqual([
      { each: 13, left: 0 },
      { each: 11, left: 4 },
    ])
    const rounds = LEVELS.flatMap((l) => [...POOL[l], FIXED[l].load]).map(nameOf)
    for (const l of LESSON_LOADS) expect(rounds).not.toContain(nameOf(l))
  })
})
