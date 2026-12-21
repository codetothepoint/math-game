// specs/stalls/w04-bakery.md §8: copy and voice (BK-60 to BK-63).
import { describe, expect, it } from 'vitest'
import {
  allStrings,
  BUILDER,
  cantBeDoneLine,
  LABELS,
  STAR_WORDS,
  cardTeachingLine,
  eggTeachingLine,
  frac,
  jobLine,
  measureName,
  measureTeachingLine,
  oldCardTeachingLine,
  oldCardWhyLine,
  POOL,
  readAmount,
  readOnTap,
  readSlateLine,
  slateLine,
  slateTeachingLine,
  type Batch,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'

function round(level: 1 | 2 | 3 | 4 | 5, i: number, batch: Batch = 'rolls'): Round {
  const p = POOL[level][i]
  if (!p) throw new Error('no such round')
  return { ...p, batch: p.unit === 'dozen' ? 'cake' : batch }
}

describe('BK-63: every string the stall can show', () => {
  const strings = allStrings()

  it('covers the stall (jobs, results, teaching, refusals, the hint, readings)', () => {
    expect(strings.length).toBeGreaterThan(100)
    expect(strings).toContain("The glass jug's here if you want it.")
    expect(strings).toContain("That's all the jug holds.")
    expect(strings).toContain('Not yet. Too many eggs. Look at the tray.')
    expect(strings).toContain('A cake next. Five sixths of a dozen eggs.')
    expect(strings).toContain("That's a proper cake.") // BK-43
    expect(strings).toContain('That cake rose just right.')
    expect(strings).toContain(
      'Six twelfths is the same number of eggs as a half. Same eggs, counted in twelfths.',
    )
    // BK-70: 2/3 = 2/3 is never chalked, so never taught.
    expect(strings).not.toContain(
      'Two thirds is the same amount of flour as two thirds. Same flour, smaller scoops.',
    )
  })

  it('includes the interface words, screen-reader names, star words and builder lines', () => {
    for (const w of [
      ...Object.values(LABELS),
      ...STAR_WORDS,
      ...Object.values(BUILDER),
      'Menu',
      'Leave',
      'Sound',
      'The flour sack',
      'The egg basket',
      'The board',
      'Empty slot',
      'The slate',
      'The glass jug',
      'The egg tray',
      'Half cup',
      'Little eighth scoop, tip it back',
      'An egg, tip it back',
      'The recipe card: six eighths of a cup',
      'The recipe card: five sixths of a dozen',
      'Play starts at challenge level 5.',
      'Tap again to start over',
    ])
      expect(strings, w).toContain(w)
  })

  it('has no exclamation mark, "wrong", "incorrect" or "try again"', () => {
    const bad = strings.filter((s) => /!|wrong|incorrect|try again/i.test(s))
    expect(bad).toEqual([])
  })

  it('has no empty or untrimmed string', () => {
    for (const s of strings) {
      expect(s.trim()).toBe(s)
      expect(s.length).toBeGreaterThan(0)
    }
  })
})

describe('BK-61: reading fractions aloud', () => {
  it("reads BK-61's table exactly", () => {
    expect(readAmount(frac(1), 'cup')).toBe('one cup')
    expect(readAmount(frac(1, 2), 'cup')).toBe('half a cup')
    expect(readAmount(frac(1, 3), 'cup')).toBe('a third of a cup')
    expect(readAmount(frac(2, 3), 'cup')).toBe('two thirds of a cup')
    expect(readAmount(frac(1, 4), 'cup')).toBe('a quarter of a cup')
    expect(readAmount(frac(3, 4), 'cup')).toBe('three quarters of a cup')
    expect(readAmount(frac(1, 8), 'cup')).toBe('one eighth of a cup')
    expect(readAmount(frac(6, 8), 'cup')).toBe('six eighths of a cup')
    expect(readAmount(frac(4, 8), 'cup')).toBe('four eighths of a cup')
    expect(readAmount(frac(8, 8), 'cup')).toBe('eight eighths of a cup')
    expect(readAmount(frac(1, 4), 'dozen')).toBe('a quarter of a dozen')
    expect(readAmount(frac(1, 2), 'dozen')).toBe('half a dozen')
    expect(readAmount(frac(2, 3), 'dozen')).toBe('two thirds of a dozen')
    expect(readAmount(frac(3, 4), 'dozen')).toBe('three quarters of a dozen')
    expect(readAmount(frac(5, 6), 'dozen')).toBe('five sixths of a dozen')
  })

  it('names the measures', () => {
    expect(measureName('half')).toBe('half cup')
    expect(measureName('third')).toBe('third cup')
    expect(measureName('quarter')).toBe('quarter cup')
    expect(measureName('eighth')).toBe('little eighth scoop')
  })

  it('a tap reads both ways where they differ', () => {
    expect(readOnTap(frac(3, 4), 'cup')).toBe('Three quarters, also said three fourths.')
    expect(readOnTap(frac(1, 4), 'cup')).toBe('A quarter, also said a fourth.')
    expect(readOnTap(frac(6, 8), 'cup')).toBe('Six eighths.')
    expect(readOnTap(frac(1, 2), 'cup')).toBe('A half.')
    expect(readOnTap(frac(1), 'cup')).toBe('One cup.')
    expect(readOnTap(frac(9, 12), 'dozen')).toBe('Nine twelfths.')
  })
})

describe('BK-60: job lines', () => {
  it('levels 1 and 2 give the reason on the first round of a visit only', () => {
    expect(jobLine(round(2, 1, 'rolls'), true)).toBe(
      "A tray of rolls next. Three quarters of a cup of flour. The other cups have gone next door, so all we've got is the little eighth scoop.",
    )
    expect(jobLine(round(2, 1, 'biscuits'), false)).toBe(
      'A pan of biscuits next. Three quarters of a cup of flour. Use the little eighth scoop.',
    )
    expect(jobLine(round(1, 0), false)).toBe(
      'A tray of rolls next. One cup of flour. Use the half cup.',
    )
  })

  it('level 3, 4 and 5', () => {
    expect(jobLine(round(3, 3), true)).toBe('A cake next. Three quarters of a dozen eggs.')
    expect(jobLine(round(4, 0), true)).toBe(
      'One of my old cards. Six eighths of a cup of flour. The quarter cup is back, so use that.',
    )
    expect(jobLine(round(5, 3, 'biscuits'), false)).toBe(
      'A pan of biscuits next. Half a cup of flour. Pick a measure off the tray.',
    )
  })
})

describe('BK-62: teaching lines', () => {
  it("D §5's lines for 3/4 with the 1/8", () => {
    expect(cardTeachingLine(frac(3, 4), 'cup')).toBe(
      'Three quarters, also said three fourths. The bottom number says the cup is split into 4 equal parts. The top number says take 3 of them.',
    )
    expect(measureTeachingLine('eighth')).toBe(
      'This little eighth scoop holds one eighth. Eight of them fill the cup.',
    )
    expect(slateTeachingLine(slateLine(frac(3, 4), frac(6, 8), 'cup'))).toBe(
      'Six eighths is the same amount of flour as three quarters. Same flour, smaller scoops.',
    )
    expect(eggTeachingLine(frac(3, 4))).toBe('A dozen is 12. Three quarters of a dozen.')
    expect(oldCardTeachingLine(round(4, 0))).toBe(
      'I wrote these when the eighth was the only scoop we had, so they count in eighths. The quarter cup is back now.',
    )
    // BK-62: D §5's last sentence, said in the why step.
    expect(oldCardWhyLine(round(4, 0))).toBe('Six eighths is three quarters.')
  })

  it('fills in for the round in front of the player', () => {
    expect(cardTeachingLine(frac(1, 2), 'cup')).toBe(
      'A half. The bottom number says the cup is split into 2 equal parts. The top number says take 1 of them.',
    )
    expect(measureTeachingLine('half')).toBe(
      'This half cup holds one half. Two of them fill the cup.',
    )
    expect(measureTeachingLine('third')).toBe(
      'This third cup holds one third. Three of them fill the cup.',
    )
    expect(slateTeachingLine(slateLine(frac(6, 8), frac(3, 4), 'cup'))).toBe(
      'Three quarters is the same amount of flour as six eighths. Same flour, bigger scoops.',
    )
    expect(slateTeachingLine(slateLine(frac(3, 4), frac(9, 12), 'dozen'))).toBe(
      'Nine twelfths is the same number of eggs as three quarters. Same eggs, counted in twelfths.',
    )
    expect(slateTeachingLine(slateLine(frac(1), frac(2, 2), 'cup'))).toBe(
      'Two halves is the same amount of flour as one cup. Same flour, smaller scoops.',
    )
    expect(oldCardWhyLine(round(4, 3))).toBe('Eight eighths is one cup.')
    expect(oldCardTeachingLine(round(4, 2))).toMatch(/The half cup is back now\.$/)
    expect(oldCardWhyLine(round(4, 2))).toBe('Four eighths is a half.')
  })

  it("BK-44: the can't-be-done line names a cup or the scoop", () => {
    expect(cantBeDoneLine(frac(3, 4), 'third')).toBe(
      "That cup won't land on three quarters of a cup. Look at the other measures on the tray.",
    )
    expect(cantBeDoneLine(frac(2, 3), 'eighth')).toMatch(/^That scoop won't land on two thirds/)
  })

  it('BK-72: slate lines read aloud', () => {
    expect(readSlateLine(slateLine(frac(3, 4), frac(6, 8), 'cup'))).toBe(
      'Three quarters is the same as six eighths.',
    )
  })
})
