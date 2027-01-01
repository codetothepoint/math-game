// specs/stalls/w04-skate-ramp.md §3 to §5: the rounds, what comes of each stack of wedges, and the words.
import { describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import {
  complete,
  fits,
  forgotRock,
  jobOf,
  nothing,
  offBy,
  put,
  read,
  ROUNDS,
  steepOf,
  without,
  type Job,
} from '../../src/stalls/skate-ramp/rounds.ts'
import {
  clueOf,
  clueSum,
  footOf,
  LESSONS,
  lineOf,
  NAME,
  openingOf,
  OVER,
  REAL,
  RESULT,
  sumOf,
  totalOf,
} from '../../src/stalls/skate-ramp/words.ts'
import { answers, job, right, W, ways } from '../skate-stand.ts'

const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)
const pool = (level: Level): readonly Job[] => ROUNDS.pool(level)
const need = (j: Job): number => j.needs[0]!

describe('the rounds (SK §4)', () => {
  it('each level has sixteen or more, and each can be done with the wedges it gives', () => {
    for (const level of LEVELS) {
      expect(pool(level).length).toBeGreaterThanOrEqual(16)
      for (const j of pool(level)) {
        const all = answers(j)
        expect(all.length, j.id).toBeGreaterThan(0)
        for (const w of all)
          w.piles.forEach((pile, k) =>
            expect(j.rock + sum(pile.map((i) => j.rack[i]!)), j.id).toBe(j.needs[k]),
          )
        // No two wedges are the same, and none is too thin to be taken.
        expect(new Set(j.rack).size, j.id).toBe(j.rack.length)
        expect(Math.min(...j.rack)).toBeGreaterThanOrEqual(10)
      }
    }
  })
  it('the first rounds are the spec’s', () => {
    expect(job(1)).toMatchObject({ needs: [50], rock: 0, rack: [30, 45, 15, 35, 20] })
    expect(job(2)).toMatchObject({ needs: [70], rock: 25, rack: [33, 12, 40, 18, 27] })
    expect(job(3)).toMatchObject({ needs: [65], mystery: { i: 1, whole: 90, known: [62] } })
    expect(job(4)).toMatchObject({
      ...{ needs: [80], rock: 22, rack: [24, 34, 13, 41, 29] },
      mystery: { i: 1, whole: 180, known: [146] },
    })
    expect(job(5)).toMatchObject({ needs: [50, 66], rack: [27, 18, 24, 32, 15] })
    // §1: 45° leaves 5°, and there are two ways.
    expect(answers(job(1)).map((w) => w.piles[0]!.map((i) => job(1).rack[i]).sort())).toEqual(
      expect.arrayContaining([
        [20, 30],
        [15, 35],
      ]),
    )
  })
  it('SK-20: level 1 is in fives to 60°, of two or three wedges and never one', () => {
    for (const j of pool(1)) {
      for (const v of [...j.rack, need(j)]) expect(v % 5).toBe(0)
      expect(Math.max(...j.rack)).toBeLessThanOrEqual(45)
      expect(need(j)).toBeGreaterThanOrEqual(35)
      expect(need(j)).toBeLessThanOrEqual(60)
      expect(j.rack).toHaveLength(5)
    }
  })
  it('levels 1 to 4: two or three wedges do it, one alone never, and some miss by little either way', () => {
    for (const level of [1, 2, 3, 4] as const)
      for (const j of pool(level)) {
        const sizes = answers(j).map((w) => w.piles[0]!.length)
        expect(Math.min(...sizes), j.id).toBeGreaterThanOrEqual(2)
        expect(Math.min(...sizes), j.id).toBeLessThanOrEqual(3)
        const off = ways(j).map((w) => offBy(j, w)[0]!)
        expect(
          off.some((v) => v > 0),
          j.id,
        ).toBe(true)
        expect(
          off.some((v) => v && Math.abs(v) <= 6),
          j.id,
        ).toBe(true)
      }
  })
  it('SK-21: on a rock, in numbers that aren’t fives, and the slip without the rock is there to make', () => {
    for (const [i, j] of pool(2).entries()) {
      expect(j.rock).toBeGreaterThanOrEqual(16)
      expect(j.rock).toBeLessThanOrEqual(29)
      expect(need(j)).toBeGreaterThanOrEqual(59)
      expect(need(j)).toBeLessThanOrEqual(81)
      if (i) for (const v of j.rack) expect(v % 5, j.id).not.toBe(0)
      const all = Array.from({ length: 2 ** j.rack.length }, (_, bits) =>
        sum(j.rack.filter((_, k) => bits & (1 << k))),
      )
      expect(all, j.id).toContain(need(j))
    }
  })
  it('SK-22, SK-23: the wedge with no number makes the corner or the edge, and no way goes without it', () => {
    for (const level of [3, 4] as const)
      for (const j of pool(level)) {
        const { i, whole, known } = j.mystery!
        expect(whole).toBe(level === 3 ? 90 : 180)
        expect(j.rack[i]! + sum(known), j.id).toBe(whole)
        for (const w of answers(j)) expect(w.piles[0], j.id).toContain(i)
        expect(known.length).toBeLessThanOrEqual(level === 3 ? 1 : 2)
        expect(clueOf(j.mystery!)[0]).toBe(known.length > 1 ? 'These three make' : 'These two make')
        const [lo, hi] = level === 3 ? [47, 80] : [63, 82]
        expect(need(j)).toBeGreaterThanOrEqual(lo)
        expect(need(j)).toBeLessThanOrEqual(hi)
        if (level === 4) {
          expect(j.rock).toBeGreaterThanOrEqual(14)
          expect(j.rock).toBeLessThanOrEqual(29)
        } else expect(j.rock).toBe(0)
      }
    const three = pool(4).filter((j) => j.mystery!.known.length > 1).length / pool(4).length
    expect(three).toBeGreaterThan(0.6)
    expect(three).toBeLessThan(0.75)
  })
  it('SK-24: two ramps use every wedge, and there is one way to share them', () => {
    for (const j of pool(5)) {
      expect(sum(j.needs)).toBe(sum(j.rack))
      expect(answers(j), j.id).toHaveLength(1)
      const [a, b] = j.needs as [number, number]
      expect(Math.abs(a - b)).toBeGreaterThanOrEqual(9)
      expect(Math.min(a, b)).toBeGreaterThanOrEqual(45)
      expect(Math.max(a, b)).toBeLessThanOrEqual(82)
      // With every wedge used the two misses are equal and opposite.
      for (const w of ways(j).filter((w) => complete(j, w))) {
        const [l, r] = offBy(j, w) as [number, number]
        expect(l + r).toBe(0)
      }
    }
  })
  it('SK-25, SH-21: no round has the numbers of a lesson', () => {
    for (const level of LEVELS)
      for (const j of pool(level)) {
        for (const w of answers(j))
          for (const pile of w.piles)
            expect([...pile.map((i) => j.rack[i]!)].sort(), j.id).not.toEqual([30, 40])
        if (j.mystery) for (const v of [50, 130]) expect(j.mystery.known).not.toContain(v)
      }
  })
  it('SK-26: goes from fewer wedges to more, and further on once one is right', () => {
    for (const level of LEVELS) {
      const least = pool(level).map((j) =>
        Math.min(...answers(j).map((w) => w.piles.flat().length)),
      )
      // But for the fixed first round, which is where it begins.
      expect(least.slice(1)).toEqual(least.slice(1).sort())
      const [start, later] = [ROUNDS.among!(level, 0, null), ROUNDS.among!(level, 1, null)]
      expect(start[0]).toBe(pool(level)[0])
      expect(start).not.toContain(pool(level).at(-1))
      expect(later).toContain(pool(level).at(-1))
      expect(later).not.toContain(pool(level)[0])
      expect(new Set([...start, ...later]).size).toBe(pool(level).length)
    }
  })
})

describe('what comes of it (SK §3)', () => {
  it('a degree either side of what is needed is too low or too steep, and the line is true of every stack', () => {
    for (const level of LEVELS)
      for (const j of pool(level).slice(0, 6))
        for (const w of ways(j).filter((q) => complete(j, q))) {
          const [off = 0] = offBy(j, w)
          const line = lineOf(j, w)
          if (off === 0) expect(line).toMatch(/^Yes\. /)
          else {
            expect(line).toMatch(/^Not yet\. /)
            const [first] = /too (low|steep)/.exec(line)!
            expect(first).toBe(off < 0 ? 'too low' : 'too steep')
            // EU-03: it never says how much it ought to be.
            expect(line).not.toMatch(/\d/)
          }
        }
    const one = jobOf('50:30.19.21.35.20')
    expect(lineOf(one, W([0, 1]))).toBe(RESULT.low)
    expect(lineOf(one, W([0, 2]))).toBe(RESULT.steep)
    expect(lineOf(one, W([0, 4]))).toBe(RESULT.right)
  })
  it('SK-05: one ramp goes to 110° and no further, and two to straight up', () => {
    const j = jobOf('80:45.46.44.20.21')
    expect(fits(j, W([1, 2]), 3, 0)).toBe(true)
    expect(steepOf(j, put(W([1, 2]), 3, 0))).toEqual([110])
    expect(fits(j, W([1, 2]), 4, 0)).toBe(false)
    const two = jobOf('50/70:45.46.44.20.21')
    expect(fits(two, W([1], []), 2, 0)).toBe(true)
    expect(fits(two, W([0], []), 1, 0)).toBe(false)
    // One that is there already may be laid there again.
    expect(fits(j, W([1, 2, 3]), 3, 0)).toBe(true)
    expect(without(W([1, 2]), 1)).toEqual(W([2]))
  })
  it('SK-17, SK-21: every slip without the rock can be tried at level 2, and none gives away the "?"', () => {
    const slips = (j: Job): number =>
      ways(j).filter((w) => w.piles.flat().length && forgotRock(j, w)).length
    for (const j of pool(2)) expect(slips(j), j.id).toBeGreaterThan(0)
    for (const level of [1, 3, 4, 5] as const)
      for (const j of pool(level)) expect(slips(j), j.id).toBe(0)
    // 21 + ? + 36 is the 75 that is needed, and a rock of 16 lies under it.
    const secret = job(4, '75r16:21.18.41.36.27?2=54+108')
    expect(steepOf(secret, W([0, 1, 3]))).toEqual([91])
    expect(forgotRock(secret, W([0, 1, 3]))).toBe(false)
    expect(totalOf(secret, W([0, 1, 3]), 0)).toBe('is too steep')
  })
  it('SK-06, SK-15, SK-16: the sum has no total of its own, and a miss doesn’t tell what the "?" is', () => {
    const j = job(3)
    expect(sumOf(j, W([0, 1]), 0)).toBe('45° + ?')
    expect(totalOf(j, W([0, 1]), 0)).toBe('is too steep')
    expect(totalOf(j, W([1, 2]), 0)).toBe('is too low')
    expect(sumOf(j, W([3, 1]), 0, true)).toBe('37° + 28°')
    expect(totalOf(j, W([3, 1]), 0)).toBe('= 65°')
    // A stack without it has nothing to hide.
    expect(totalOf(j, W([0, 2]), 0)).toBe('= 62°')
    expect(clueSum(j.mystery!, 28, false)).toBe('62° + ? = 90°')
    expect(clueSum(j.mystery!, 28, true)).toBe('90° − 62° = 28°')
    const three = jobOf('76r24:22.38.32.19.14?2=83+59').mystery!
    expect(clueSum(three, 38, true)).toBe('180° − 83° − 59° = 38°')
    expect(clueSum(three, 38, false)).toBe('83° + 59° + ? = 180°')
    expect(sumOf(job(2), W([0]), 0)).toBe('25° + 33°')
    expect(sumOf(job(1), nothing(job(1)), 0)).toBe('')
    for (const level of LEVELS)
      for (const q of pool(level))
        for (const w of ways(q).slice(0, 12))
          w.piles.forEach((_, k) => expect(sumOf(q, w, k)).not.toMatch(/=/))
  })
  it('SK-17: knows when the rock was left out', () => {
    expect(forgotRock(job(2), W([2, 1, 3]))).toBe(true)
    expect(forgotRock(job(2), W([0, 1]))).toBe(false)
    expect(forgotRock(job(1), W([0, 4]))).toBe(false)
  })
  it('reads back what was made, and nothing else', () => {
    const j = job(5)
    for (const w of ways(j).slice(0, 60)) expect(read(JSON.parse(JSON.stringify(w)), j)).toEqual(w)
    for (const bad of [
      ...[
        null,
        3,
        {},
        { piles: [] },
        { piles: [[0]] },
        { piles: [[0], [0]] },
        { piles: [[9], []] },
      ],
      ...[{ piles: [[0, 1, 2, 3], []] }, { piles: [[0.5], []] }, { piles: ['01', []] }],
    ])
      expect(read(bad, j), JSON.stringify(bad)).toBeNull()
  })
})

describe('the words (SK §5)', () => {
  it('FR-02: every job is in a dozen words, with the round’s own number', () => {
    for (const level of LEVELS)
      for (const j of pool(level)) {
        const line = openingOf(j)
        expect(line.split(' ').length).toBeLessThanOrEqual(12)
        if (level < 5) expect(line).toContain(`${String(need(j))}°`)
        expect(line.includes('rock')).toBe(j.rock > 0)
        expect(line.includes('no number')).toBe(j.mystery !== null)
      }
    expect(OVER.split(' ').length).toBeLessThanOrEqual(12)
  })
  it('a screen reader hears what the others see, and never what the "?" is', () => {
    expect(NAME.job(job(4))).toBe(
      'The ramp needs 80 degrees. The rock is 22 degrees. The wedges are 24, one with no number, 13, 41 and 29 degrees. The wedge with no number and 146 degrees make a straight edge, 180 degrees.',
    )
    expect(NAME.now(job(4), W([0, 1]))).toBe(
      'On the ramp: a rock of 22 plus 24 plus the wedge with no number.',
    )
    expect(NAME.now(job(5), W([0], []))).toBe('On the left ramp: 27. On the right ramp: nothing.')
    expect(NAME.end(job(5), W([0, 2], [1, 3, 4]))).toContain(
      'The left ramp needs 50 degrees and is too steep.',
    )
    for (const j of [...pool(3), ...pool(4)]) {
      const hidden = String(j.rack[j.mystery!.i])
      const { i } = j.mystery!
      for (const s of [NAME.put(j, i), NAME.take(j, i), NAME.now(j, W([i]))])
        expect(s).not.toContain(hidden)
    }
  })
  it('the lessons’ sums are right, and For real? has its numbers', () => {
    const said = LESSONS.flat().map((p) => p.text)
    expect(said).toHaveLength(7)
    for (const [, a, op, b, c] of said.join(' ').matchAll(/(\d+)°? ([−+]) (\d+)°? = (\d+)/g))
      expect(op === '+' ? Number(a) + Number(b) : Number(a) - Number(b)).toBe(Number(c))
    // 1 in 12 is under 5 degrees.
    expect((Math.atan(1 / 12) * 180) / Math.PI).toBeLessThan(5)
    expect(REAL.panels).toHaveLength(3)
    expect(JSON.stringify(footOf(job(2)))).toContain('70°')
  })
  it('right() and answers() of this test agree with the judge', () => {
    for (const w of ways(job(2))) expect(right(job(2), w)).toBe(offBy(job(2), w)[0] === 0)
  })
})
