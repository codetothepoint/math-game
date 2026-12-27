// specs/stalls/w04-loading-dock.md §4, §5: the words (as BK-63), and the lessons' numbers (TS-35).
import { describe, expect, it } from 'vitest'
import {
  ALL_COPY,
  CARGO,
  CARGOES,
  FIXED,
  GOOD,
  LESSON,
  LESSON_LOADS,
  LEVELS,
  NAME,
  nameOf,
  NOT_YET,
  share,
  SIGN,
  THE_END,
  WRITE,
  WRITE_IT,
} from '../../src/stalls/loading-dock/logic/index.ts'
import { allOf } from '../dock-loads.ts'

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

  it('LD-15, LD-20: the plates and the leftovers in a few short words, and each thing said is said once', () => {
    const said = [WRITE_IT, NOT_YET, ...CARGOES.flatMap((c) => Object.values(CARGO[c]))]
    expect(said).toHaveLength(14)
    expect(new Set(said).size).toBe(14)
    for (const line of said) expect(line.split(' ').length).toBeLessThan(8)
    expect(Object.values(SIGN)).toEqual(['Next boat', 'One more trip', 'Open and share'])
  })

  it('LD-20, LD-44: at the plates the sum is read out and never its answer, and a miss tells what is on a truck', () => {
    expect(NAME.write([100, 3], 3)).toBe('3 left. Now write what each truck got. 100 + 3.')
    expect(NAME.write([200, 20, 1], 0)).toBe('Now write what each truck got. 200 + 20 + 1.')
    expect(NAME.count(213, 3)).toBe('Not yet. Count a truck. 2 stacks, 1 row, 3 single crates.')
    expect(NAME.count(103, 3)).toBe('Not yet. Count a truck. 1 stack, no rows, 3 single crates.')
    expect(NAME.count(1021, 4)).toBe(
      'Not yet. Count a truck. 1 block, no stacks, 2 rows, 1 single crate.',
    )
  })

  it('LD-31, LD-32: four steps, and numbers that are never a round', () => {
    expect(LESSON).toHaveLength(4)
    for (const { text } of LESSON) expect(text.split(' ').length).toBeLessThan(18)
    expect(LESSON_LOADS.map(share)).toEqual([
      { each: 13, left: 0 },
      { each: 11, left: 4 },
    ])
    const rounds = new Set(LEVELS.flatMap((l) => [...allOf(l), FIXED[l].load]).map(nameOf))
    for (const l of LESSON_LOADS) expect(rounds.has(nameOf(l))).toBe(false)
  })
})
