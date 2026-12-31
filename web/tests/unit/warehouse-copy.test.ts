// specs/stalls/w04-warehouse-floor.md §4, §5: the words (as BK-63), and the lessons' numbers (TS-35).
import { describe, expect, it } from 'vitest'
import {
  ALL_COPY,
  LESSON,
  LESSON_BAYS,
  NAME,
  num,
  openingOf,
  POOL,
  RESULT,
  rowsLine,
  short,
  spare,
} from '../../src/stalls/warehouse-floor/logic/index.ts'

describe('the copy', () => {
  it('never says a miss is wrong, never shouts, and never counts rounds', () => {
    for (const s of ALL_COPY) {
      expect(s).not.toMatch(/!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b/i)
      expect(s.trim()).toBe(s)
      expect(s).not.toMatch(/undefined|NaN/)
    }
  })

  it('every miss starts with "Not yet." (WF-21)', () => {
    for (const line of [
      RESULT.both,
      RESULT.total,
      ...[1, 20, 200].flatMap((n) => [spare(n), short(n)]),
    ])
      expect(line).toMatch(/^Not yet\. /)
  })

  it('counts in words, up to twenty, the tiles that are too many or short', () => {
    expect([1, 2, 11, 12, 20, 21].map(spare)).toEqual([
      'Not yet. One tile too many.',
      'Not yet. Two tiles too many.',
      'Not yet. Eleven tiles too many.',
      'Not yet. Twelve tiles too many.',
      'Not yet. Twenty tiles too many.',
      'Not yet. More than twenty tiles too many.',
    ])
    expect([1, 10, 21].map(short)).toEqual([
      'Not yet. One tile short.',
      'Not yet. Ten tiles short.',
      'Not yet. More than twenty tiles short.',
    ])
  })

  it('WF-13: rows are said one way', () => {
    expect(rowsLine({ x: 0, y: 10, w: 20, h: 4 })).toBe('4 rows of 20')
    expect(rowsLine({ x: 0, y: 10, w: 20, h: 1 })).toBe('1 row of 20')
    expect(rowsLine({ x: 0, y: 0, w: 7000, h: 4 })).toBe('4 rows of 7,000')
  })

  it('WF-18: numbers have a comma from a thousand on', () => {
    expect([1, 999, 1000, 28000, 99999].map(num)).toEqual(['1', '999', '1,000', '28,000', '99,999'])
    expect(NAME.part({ x: 0, y: 0, w: 7000, h: 4 }, 28000)).toBe('Part 7,000 × 4: 28,000 tiles')
  })

  it('WF-30: the opening line says what is to be tiled', () => {
    expect(openingOf({ across: 99, down: 99 })).toBe('Help Shakuntala order tiles for this floor')
    expect(openingOf({ across: 101, down: 3 })).toBe('Help Shakuntala order tiles for this dock')
  })

  it('WF-31: four steps, whose sums are true and whose sheets are never a round', () => {
    expect(LESSON).toHaveLength(4)
    for (const [, left, right] of LESSON.map((p) => p.text)
      .join(' ')
      .matchAll(/([\d +]+) = (\d+)/g))
      expect(left?.split('+').reduce((sum, n) => sum + Number(n), 0)).toBe(Number(right))
    const rounds = Object.values(POOL).flat()
    for (const l of LESSON_BAYS)
      expect(
        rounds.some(
          (b) =>
            b.across * b.down === l.across * l.down &&
            (b.across === l.across || b.across === l.down),
        ),
      ).toBe(false)
  })
})
