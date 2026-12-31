// specs/stalls/w09-timber-lab.md §2 to §5: what the sprays do, the rounds, the shelf, the spots and the words.
import { describe, expect, it } from 'vitest'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { finish, freshShop, nextPlay, roundOf } from '../../src/stalls/shop/state.ts'
import {
  compare,
  countOn,
  endOf,
  mostOf,
  nearest,
  outcome,
  rightOrder,
  ruleOf,
  spotsOn,
  timesBy,
  whyOf,
  type Rule,
} from '../../src/stalls/timber-lab/mold.ts'
import { hasBeam, isFirstEver, ROUNDS, type Board } from '../../src/stalls/timber-lab/rounds.ts'
import { spotsFor, type Wood } from '../../src/stalls/timber-lab/spots.ts'
import * as words from '../../src/stalls/timber-lab/words.ts'
import {
  again,
  down,
  firstMove,
  fresh,
  isRight,
  placeOf,
  put,
  ready,
  restore,
  waiting,
  type Work,
} from '../../src/stalls/timber-lab/work.ts'
import type { Round } from '../../src/stalls/timber-lab/rounds.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'

const all = LEVELS.flatMap((level) => ROUNDS.pool(level))
const first = (level: Level): Round => {
  const r = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!r) throw new Error('no first round')
  return r
}
const at = <T>(items: readonly T[], i: number): T => {
  const item = items[i]
  if (item === undefined) throw new Error(`nothing at ${String(i)}`)
  return item
}
const every: readonly (readonly number[])[] = [0, 1, 2, 3].flatMap((a) =>
  [0, 1, 2, 3].flatMap((b) =>
    [0, 1, 2, 3].flatMap((c) => (new Set([a, b, c]).size === 3 ? [[a, b, c, 6 - a - b - c]] : [])),
  ),
)
const on = (round: Round, shelf: readonly number[]): Work => ({ round: round.id, shelf })
/** What a rule comes to in the machine's own numbers: good enough to check the fractions against. */
const roughly = (b: Board, day: number): number =>
  b.beam
    ? b.start * 0.5 ** (day / (5730 * 365.25))
    : b.start * (b.by / 100) ** ((day * b.twice) / b.every)
const inOrder = (r: Round): Board[] => rightOrder(r).map((i) => at(r.boards, i))

describe('what a spray does', () => {
  it('counts in exact fractions, and as a person with a calculator would', () => {
    for (const r of all)
      r.boards.forEach((b, i) => {
        const v = roughly(b, r.day)
        const { least, most } = countOn(b, r.day)
        expect(Number(least.over) / Number(least.under), r.id).toBeLessThanOrEqual(v * (1 + 1e-9))
        expect(Number(most.over) / Number(most.under), r.id).toBeGreaterThanOrEqual(v * (1 - 1e-9))
        expect(Math.abs(endOf(r, i) - v), r.id).toBeLessThanOrEqual(0.5 + 1e-9)
        expect(Number.isInteger(timesBy(b, r.day)) || b.beam, r.id).toBe(true)
      })
  })

  it('tells two counts apart by the smallest step there is, and calls none the same that isn’t', () => {
    const one = 100n ** 20n
    const c = (over: bigint) => ({ least: { over, under: one }, most: { over, under: one } })
    expect(compare(c(7n), c(8n))).toBeLessThan(0)
    expect(compare(c(8n), c(7n))).toBeGreaterThan(0)
    expect(compare(c(7n), c(7n))).toBe(0)
    // The carbon is less than it was, by less than anything it is ever put beside.
    const beam = at(first(4).boards, 3)
    expect(beam.beam).toBe(true)
    expect(nearest(countOn(beam, 12))).toBe(90)
    const { least, most } = countOn(beam, 12)
    expect(least.over * most.under).toBeLessThan(most.over * least.under)
  })

  it('TL-27: rounds to the nearest spot, half a spot up', () => {
    const c = (over: bigint, under: bigint) => ({ least: { over, under }, most: { over, under } })
    expect([c(1458n, 10n), c(5n, 2n), c(249n, 100n), c(7n, 1n)].map(nearest)).toEqual([
      146, 3, 2, 7,
    ])
  })

  it('goes from today’s count to the last without ever turning back', () => {
    for (const r of all)
      r.boards.forEach((b, i) => {
        const days = Array.from({ length: 41 }, (_, k) => spotsOn(r, i, (r.day * k) / 40))
        expect(days[0]).toBe(b.start)
        expect(days.at(-1)).toBe(endOf(r, i))
        const steps = days.slice(1).map((v, k) => (v - at(days, k)) * (b.by > 100 ? 1 : -1))
        expect(Math.min(...steps), r.id).toBeGreaterThanOrEqual(0)
        expect(Math.max(...days), r.id).toBe(mostOf(r, i))
        expect(mostOf(r, i)).toBeLessThanOrEqual(400)
      })
  })

  it('TL-01, TL-10, TL-22 to TL-25: is written as the spec has it', () => {
    const text = ({ start, by, power, words: w }: Rule): string => {
      const up = power?.pieces.map((p) => p.text).join(' ') ?? ''
      return [start, by ?? '', power?.parens ? `(${up})` : up, w ?? ''].join('|')
    }
    const written = (level: Level) =>
      first(level).boards.map((b) => text(ruleOf(b, first(level).day)))
    expect(written(1)).toEqual(['200|0.9|3|', '10|2|3|', '320|0.5|3|', '120|1.2|3|'])
    expect(written(2)).toEqual([
      '300|||loses 50% a day',
      '35|2|2|',
      '200|||loses 10% a day',
      '80|1.2|2|',
    ])
    expect(written(4)).toEqual([
      '320|0.5|(12 / 3)|halves every 3 days',
      '20|2|(12 / 6)|doubles every 6 days',
      '120|0.5|(12 / 12)|halves every 12 days',
      '90|0.5|(12 days / 5,730 years)|halves every 5,730 years',
    ])
    expect(written(5)).toEqual([
      '100|1.1|(2 × 4)|changes twice a day',
      '100|0.9|(2 × 4)|changes twice a day',
      '100|1.2|4|',
      '100|0.8|4|',
    ])
    const why = (level: Level) => first(level).boards.map(whyOf)
    expect(why(1)).toEqual([
      'loses 10% a day',
      'doubles every day',
      'loses 50% a day',
      'gains 20% a day',
    ])
    expect(why(5)[0]).toBe('gains 10% twice a day')
    for (const r of all)
      for (const b of r.boards) {
        const { by, power } = ruleOf(b, r.day)
        // HS-04, and no multiplier where the rule is in words.
        if (power) expect(power.parens).toBe(power.pieces.length > 1)
        expect(by === null).toBe(b.words)
        expect(power === null).toBe(b.words)
      }
  })
})

describe('the rounds (§4)', () => {
  it('TL-26: each level’s first round is the spec’s', () => {
    const counts = LEVELS.map((l) => rightOrder(first(l)).map((i) => endOf(first(l), i)))
    expect(counts).toEqual([
      [40, 80, 146, 207],
      [75, 115, 140, 162],
      [56, 72, 104, 147],
      [20, 60, 80, 90],
      [41, 43, 207, 214],
    ])
    expect(LEVELS.map((l) => first(l).day)).toEqual([3, 2, 10, 12, 4])
    expect(isFirstEver(first(1))).toBe(true)
    expect(all.filter(isFirstEver)).toHaveLength(1)
  })

  it('are enough, all different, and the same whenever they are asked for', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool).toHaveLength(121)
      expect(ROUNDS.pool(level)).toBe(pool)
      expect(pool.every((r) => r.level === level)).toBe(true)
    }
    expect(new Set(all.map((r) => `${String(r.level)} ${r.id}`)).size).toBe(all.length)
  })

  it('have one right order, and any other is a miss of the kind the spec says', () => {
    const bad: string[] = []
    for (const r of all) {
      const values = r.boards.map((b) => roughly(b, r.day))
      let right = 0
      for (const shelf of every) {
        const v = shelf.map((i) => at(values, i))
        const falls = [1, 2, 3].filter((k) => at(v, k) < at(v, k - 1))
        const o = outcome(r, shelf)
        const marked = o.places.flatMap((p, k) => (p.marked ? [k] : []))
        // Two neighbors the wrong way round: change them back and it climbs.
        const swap = [0, 1, 2].filter((k) => {
          const w = [...v]
          ;[w[k], w[k + 1]] = [at(v, k + 1), at(v, k)]
          return falls.length > 0 && w.every((x, i) => i === 0 || x > at(w, i - 1))
        })
        const [verdict, marks] =
          falls.length === 0
            ? ['right', []]
            : swap.length === 1
              ? ['swap', [at(swap, 0), at(swap, 0) + 1]]
              : ['other', falls]
        if (verdict === 'right') right++
        if (o.verdict !== verdict || marked.join() !== marks.join())
          bad.push(`${r.id} ${shelf.join()}`)
        if (isRight(r, on(r, shelf)) !== (verdict === 'right')) bad.push(r.id)
      }
      if (right !== 1) bad.push(`${r.id}: ${String(right)}`)
    }
    expect(bad).toEqual([])
    const marks = every.map((s) => outcome(first(1), s)).filter((o) => o.verdict === 'other')
    expect(marks.every((o) => o.places.some((p) => p.marked))).toBe(true)
    expect(every.filter((s) => outcome(first(1), s).verdict === 'swap')).toHaveLength(3)
  })

  it('TL-20, TL-25: end up far enough apart, with nothing too full or too bare', () => {
    for (const r of all) {
      const v = inOrder(r).map((b) => roughly(b, r.day))
      const [ratio, spots] = r.level < 5 ? [1.1, 1] : [1.01, 2]
      for (const k of [1, 2, 3]) {
        expect(at(v, k) / at(v, k - 1), r.id).toBeGreaterThanOrEqual(ratio - 1e-9)
        expect(at(v, k) - at(v, k - 1), r.id).toBeGreaterThanOrEqual(spots - 1e-6)
      }
      r.boards.forEach((b, i) => {
        expect(Math.min(b.start, roughly(b, r.day)), r.id).toBeGreaterThanOrEqual(3 - 1e-9)
        expect(mostOf(r, i), r.id).toBeLessThanOrEqual(400)
      })
      expect(new Set(r.boards.map((_, i) => endOf(r, i))).size, r.id).toBe(4)
    }
  })

  it('TL-20b: no day is asked for so often that it can be counted on, and each of them now and then', () => {
    const days: Readonly<Record<Level, readonly number[]>> = {
      1: [2, 3, 4],
      2: [2, 3, 4],
      3: Array.from({ length: 13 }, (_, i) => 8 + i),
      4: [6, 8, 12, 18, 20, 24, 30],
      5: [2, 4, 6, 8, 10],
    }
    const share = {
      1: [0.3, 0.37],
      2: [0.3, 0.37],
      3: [0, 0.2],
      4: [1 / 12, 0.2],
      5: [1 / 12, 0.3],
    }
    for (const level of LEVELS) {
      const rounds = ROUNDS.pool(level)
      const [least = 0, most = 1] = share[level]
      expect(new Set(rounds.map((r) => r.day))).toEqual(new Set(days[level]))
      for (const day of days[level]) {
        const its = rounds.filter((r) => r.day === day).length / rounds.length
        expect(its, `day ${String(day)} at level ${String(level)}`).toBeGreaterThanOrEqual(least)
        expect(its, `day ${String(day)} at level ${String(level)}`).toBeLessThanOrEqual(most)
      }
    }
  })
  it('TL-24, TL-32: never says that carbon halves, but only the rare kind that does', () => {
    const said = JSON.stringify([
      words.REAL,
      words.LESSONS,
      ROUNDS.pool(4).flatMap((r) => [
        words.told(r),
        r.boards.map((_, i) => words.NAME.board(r, i)),
      ]),
    ])
    expect(said).toMatch(/carbon/i)
    expect(said.replaceAll(/(?:[Oo]ne rare kind of|rare) carbon/g, '')).not.toMatch(/carbon/i)
  })
  it('TL-21 to TL-25: hold what their level is for', () => {
    const growing = (r: Round): number => r.boards.filter((b) => b.by > 100).length
    for (const r of all) {
      const { boards, day, level } = r
      const id = `${String(level)} ${r.id}`
      expect(boards).toHaveLength(4)
      if (level < 5) {
        expect(new Set(boards.map((b) => b.start)).size, id).toBe(4)
        expect([1, 2, 3], id).toContain(growing(r))
      } else expect(new Set(boards.map((b) => b.start)).size, id).toBe(1)
      expect(
        boards.filter((b) => b.words),
        id,
      ).toHaveLength(level === 2 ? 2 : 0)
      expect(
        boards.every((b) => b.clock === (level === 4)),
        id,
      ).toBe(true)
      expect(boards.filter((b) => b.beam).length, id).toBeLessThanOrEqual(level === 4 ? 1 : 0)
      const by = boards.map((b) => b.by)
      if (level <= 3) expect(new Set(by).size, id).toBe(4)
      if (level === 1 || level === 2) {
        const can = [50, 80, 90, 110, 120, 150, 200, 300, ...(level === 2 ? [10] : [])]
        expect(
          by.every((v) => can.includes(v)),
          id,
        ).toBe(true)
        expect(day >= 2 && day <= 4, id).toBe(true)
      }
      if (level === 3) {
        expect(
          by.every((v) => v >= 90 && v <= 115),
          id,
        ).toBe(true)
        expect(day >= 8 && day <= 20, id).toBe(true)
      }
      if (level === 4) for (const b of boards) expect(b.beam || day % b.every === 0, id).toBe(true)
      if (level === 5) {
        expect(day % 2, id).toBe(0)
        // One looks as if it did less than it does: closer to 1 than another on its side, and yet it does more.
        const less = boards.some((a) =>
          boards.some(
            (b) =>
              a.by > 100 === b.by > 100 &&
              Math.abs(a.by - 100) < Math.abs(b.by - 100) &&
              Math.abs(Math.log(roughly(a, day) / a.start)) >
                Math.abs(Math.log(roughly(b, day) / b.start)),
          ),
        )
        expect(less, id).toBe(true)
      }
    }
    const beams = ROUNDS.pool(4).filter(hasBeam).length / ROUNDS.pool(4).length
    expect(beams).toBeGreaterThan(0.3)
    expect(beams).toBeLessThan(0.4)
    // A tenth left, and a tenth lost beside it.
    const left = ROUNDS.pool(2).filter((r) => r.boards.some((b) => b.by === 10))
    expect(left.every((r) => r.day === 2)).toBe(true)
    const both = left.filter((r) => r.boards.some((b) => b.by === 90)).length
    expect(both).toBeGreaterThan(121 * 0.3)
    expect(both).toBeLessThan(121 * 0.45)
  })

  it('TL-28: get harder with each one right, and easier again after a miss', () => {
    const closest = (r: Round): number => {
      const v = inOrder(r).map((b) => roughly(b, r.day))
      return Math.min(...[1, 2, 3].map((k) => at(v, k) / at(v, k - 1)))
    }
    for (const level of LEVELS) {
      const easy = ROUNDS.among(level, 0, null)
      const more = ROUNDS.among(level, 1, at(easy, 0).id)
      const most = ROUNDS.among(level, 2, at(more, 0).id)
      expect(ROUNDS.among(level, 5, at(most, 0).id)).toBe(most)
      expect(ROUNDS.among(level, 0, at(most, 0).id)).toBe(easy)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      for (const some of [easy, more, most]) {
        expect(some).toHaveLength(40)
        expect(some.every((r) => ROUNDS.pool(level).includes(r))).toBe(true)
      }
      const [a, b, c] = [easy, more, most].map((s) => s.map(closest)) as [
        number[],
        number[],
        number[],
      ]
      expect(Math.min(...a)).toBeGreaterThan(Math.max(...b))
      expect(Math.min(...b)).toBeGreaterThan(Math.max(...c))
    }
  })

  it('never run out, and never come twice running', () => {
    const random = seededRandom(5)
    let s = freshShop()
    const seen = new Set<string>()
    for (let i = 0; i < 3000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      expect(play.id).not.toBe(s.lastId)
      expect(roundOf(ROUNDS, play)).not.toBeNull()
      seen.add(play.id)
      s = finish(s, play, random() < 0.7, true).state
    }
    expect(seen.size).toBeGreaterThan(250)
  })
})

describe('no giveaway (HS-15, TL-20)', () => {
  type Way = (b: Board, day: number, i: number) => number
  /** How often lining them up by that number is right. Those it can't tell apart are guessed at. */
  const wins = (rounds: readonly Round[], way: Way): number => {
    const luck = rounds.map((r) => {
      const v = rightOrder(r).map((i) => way(at(r.boards, i), r.day, i))
      if (v.some((x, k) => k > 0 && x < at(v, k - 1))) return 0
      const same = v.map((x, k) => v.slice(0, k + 1).filter((y) => y === x).length)
      return 1 / same.reduce((p, k) => p * k, 1)
    })
    return luck.reduce((a, b) => a + b, 0) / rounds.length
  }
  const side = (b: Board): number => (b.by > 100 ? 1 : -1)

  it('the order is never today’s, or its reverse, or the multipliers’, or the one they lie in', () => {
    const never: Record<string, Way> = {
      lying: (_, __, i) => i,
      today: (b) => b.start,
      'today backward': (b) => -b.start,
      multiplier: (b) => b.by,
      'pace of the clock': (b, day) => b.by * 1000 + side(b) * timesBy(b, day),
    }
    for (const level of LEVELS)
      for (const [name, way] of Object.entries(never))
        if (level < 5 || !name.startsWith('today'))
          expect(wins(ROUNDS.pool(level), way), `${String(level)} ${name}`).toBe(0)
  })

  it('no way round the math works often', () => {
    const seldom: Record<string, Way> = {
      'multiplier backward': (b) => -b.by,
      'one time only': (b) => b.start * b.by,
      'the same number of spots every time': (b, day) =>
        b.start * (100 + (b.by - 100) * timesBy(b, day)),
      'times the multiplier, times the days': (b, day) => b.start * b.by * timesBy(b, day),
      'fading first, then by today': (b) => side(b) * 1000 + b.start,
      'fading first, then by the multiplier backward': (b) => side(b) * 1000 - b.by,
      'the share taken for the multiplier': (b) => b.start * Math.abs(b.by - 100),
      // Not in the spec: the clock's number taken for how many times.
      'the clock’s number for the times': (b) => b.start * (b.by / 100) ** b.every,
      'twice a day does more, every 2 days less': (b) =>
        side(b) * (b.twice > 1 ? 3 : b.every > 1 ? 1 : 2),
      'lying backward': (_, __, i) => -i,
    }
    const table = LEVELS.map((level) =>
      Object.entries(seldom).map(([name, way]) => [name, wins(ROUNDS.pool(level), way)] as const),
    )
    if (process.env['SHOW']) console.log(table.map((t) => Object.fromEntries(t)))
    table.forEach((t, k) => {
      for (const [name, won] of t) expect(won, `${String(k + 1)} ${name}`).toBeLessThan(0.4)
    })
  })

  it('no one board gives its place away', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      const share = (where: (r: Round) => number): number => {
        const places = pool.map(where)
        return (
          Math.max(...[0, 1, 2, 3].map((k) => places.filter((p) => p === k).length)) / pool.length
        )
      }
      const place = (r: Round, by: (b: Board) => number): number => {
        const v = inOrder(r).map(by)
        return v.indexOf(Math.max(...v))
      }
      // Where the first and the last of the right order lie under the shelf.
      expect(share((r) => at(rightOrder(r), 0))).toBeLessThan(0.4)
      expect(share((r) => at(rightOrder(r), 3))).toBeLessThan(0.4)
      if (level === 5) continue
      expect(share((r) => place(r, (b) => b.start))).toBeLessThan(0.45)
      expect(share((r) => place(r, (b) => -b.start))).toBeLessThan(0.45)
      expect(share((r) => place(r, (b) => b.by))).toBeLessThan(0.5)
    }
    // The old beam isn't always the most or the least.
    const beams = ROUNDS.pool(4).filter(hasBeam)
    const where = beams.map((r) => inOrder(r).findIndex((b) => b.beam))
    for (const k of [0, 1, 2, 3])
      expect(where.filter((p) => p === k).length / beams.length).toBeLessThan(0.5)
    expect(new Set(where).size).toBeGreaterThanOrEqual(3)
  })
})

describe('the shelf (TL-02, TL-03)', () => {
  const r = first(1)
  it('takes boards, changes two, and lets one go down', () => {
    const none = fresh(r)
    expect(none.shelf).toEqual([null, null, null, null])
    expect(waiting(none)).toEqual([0, 1, 2, 3])
    const one = put(none, 2, 0)
    expect(one.shelf).toEqual([2, null, null, null])
    expect(put(one, 2, 3).shelf).toEqual([null, null, null, 2])
    // From under the shelf onto a taken place: the other goes down.
    expect(put(one, 1, 0).shelf).toEqual([1, null, null, null])
    const two = put(one, 1, 3)
    expect(put(two, 1, 0).shelf).toEqual([1, null, null, 2])
    expect(down(two, 2).shelf).toEqual([null, null, null, 1])
    expect(down(two, 3)).toBe(two)
    expect(put(two, 1, 3)).toBe(two)
    expect(put(two, 1, 4)).toBe(two)
    expect(put(two, 7, 1)).toBe(two)
    expect(placeOf(two, 1)).toBe(3)
    expect(placeOf(two, 0)).toBeNull()
    expect(waiting(two)).toEqual([0, 3])
    expect(none.shelf).toEqual([null, null, null, null])
  })

  it('is ready with all four on it', () => {
    let w = fresh(r)
    rightOrder(r).forEach((b, k) => {
      expect(ready(r, w)).toBe(false)
      w = put(w, b, k)
    })
    expect(ready(r, w)).toBe(true)
    expect(ready(first(2), w)).toBe(false)
    expect(isRight(r, w)).toBe(true)
  })

  it('HS-12: Again after a miss has the boards where they were, and after a right one none', () => {
    const right = on(r, rightOrder(r))
    expect(again(r, right)).toBeNull()
    const miss = on(r, [0, 1, 2, 3])
    expect(again(r, miss)).toEqual(miss)
    expect(restore(r, again(r, right))).toEqual(fresh(r))
  })

  it('SH-01: the first move the hand shows is right', () => {
    const { board, place } = firstMove(r)
    expect([at(r.boards, board).start, place]).toEqual([320, 0])
  })

  it('comes back as it was, and takes anything at all', () => {
    for (const round of all)
      for (const shelf of [[null, 2, null, 0], rightOrder(round), [null, null, null, null]]) {
        const work: Work = { round: round.id, shelf }
        expect(restore(round, JSON.parse(JSON.stringify(work)))).toEqual(work)
      }
    const { id } = r
    const holes: unknown[] = []
    holes.length = 4
    for (const x of [
      null,
      undefined,
      0,
      'x',
      true,
      [],
      {},
      { shelf: [0, 1, 2, 3] },
      { round: id },
      { round: id, shelf: 'abcd' },
      { round: id, shelf: [0, 1, 2] },
      { round: id, shelf: [0, 0, null, null] },
      { round: id, shelf: [4, null, null, null] },
      { round: id, shelf: [0.5, -1, '1', {}] },
      { round: id, shelf: holes },
      { round: first(2).id, shelf: [0, 1, 2, 3] },
    ])
      expect(restore(r, x)).toEqual(fresh(r))
  })
})

describe('the spots', () => {
  const wood: Wood = { x: 10, y: 20, w: 160, h: 58, most: 320, seed: 3 }
  const tag = { x: 118, y: 24, w: 48, h: 18 }
  it('are exactly as many as there are, each clear of the others and of the tag', () => {
    const shapes: readonly Partial<Wood>[] = [
      {},
      { w: 58, h: 160 },
      { w: 300, h: 40 },
      { w: 90, h: 90 },
      { behind: tag },
    ]
    for (const most of [1, 3, 10, 57, 146, 320, 400])
      for (const shape of shapes) {
        const w = { ...wood, ...shape, most }
        const spots = spotsFor(w)
        expect(spots).toHaveLength(most)
        let near = Infinity
        spots.forEach((a, i) => {
          expect(a.x - a.r >= w.x && a.x + a.r <= w.x + w.w).toBe(true)
          expect(a.y - a.r >= w.y && a.y + a.r <= w.y + w.h).toBe(true)
          if (w.behind) {
            const dx = Math.max(tag.x - a.x, 0, a.x - tag.x - tag.w)
            const dy = Math.max(tag.y - a.y, 0, a.y - tag.y - tag.h)
            expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(a.r)
          }
          for (const b of spots.slice(i + 1))
            near = Math.min(near, Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r)
        })
        expect(near).toBeGreaterThan(0)
      }
  })

  it('are in the same places every time, the few among the many, and all over the board', () => {
    const spots = spotsFor(wood)
    expect(spotsFor({ ...wood })).toEqual(spots)
    expect(spotsFor({ ...wood, seed: 4 })).not.toEqual(spots)
    // The first few reach every quarter of the board.
    const quarters = new Set(
      spots.slice(0, 10).map((s) => `${String(s.x > 90)} ${String(s.y > 49)}`),
    )
    expect(quarters.size).toBe(4)
  })
})

describe('the words (§3, §5, TL-42)', () => {
  const lines = (r: Round): string[] => [
    spoken(words.goalOf(r)),
    words.openingOf(r),
    words.told(r),
    ...r.boards.flatMap((b, i) => [words.NAME.board(r, i), whyOf(b), ruleOf(b, r.day).words ?? '']),
    ...[0, 1, 2, 3].map((k) => words.NAME.place(r, on(r, [0, 1, 2, 3]), k)),
    words.cameTo(r, on(r, [3, 1, 2, 0])),
    words.cameTo(r, on(r, rightOrder(r))),
  ]
  it('keep the copy rules, in every round', () => {
    const copy = [
      ...Object.values(words.RESULT),
      ...words.LESSONS.flat().flatMap((p) => [p.head, p.text]),
      words.REAL.head,
      words.REAL.last,
      ...words.REAL.pictures.flatMap((p) => [p.head, p.text]),
      ...Object.values(words.SIGN.waiting),
      words.NAME.under,
      ...all.flatMap(lines),
    ]
    const bad = copy.filter((s) =>
      /!|undefined|NaN|\b(wrong|incorrect|test|level|score|round 1|try again)\b/i.test(s),
    )
    expect(bad).toEqual([])
    for (const r of all)
      for (const line of [spoken(words.goalOf(r)), words.openingOf(r)])
        expect(line.split(' ').length).toBeLessThanOrEqual(8)
    expect(words.OPENING).toBe(words.openingOf(first(1)))
  })

  it('TL-24: say spots where one of them is carbon', () => {
    expect(spoken(words.goalOf(first(4)))).toBe('Line them up by spots on day 12.')
    expect(words.openingOf(first(4))).toBe('Fewest first. The pictures show today.')
    expect(spoken(words.goalOf(first(3)))).toBe('Line them up by mold on day 10.')
    expect(words.openingOf(first(3))).toBe('Least first. The pictures show today.')
    expect(words.NAME.board(first(4), 3)).toBe(
      '90 dots of rare carbon in an old beam today, times 0.5, to the power of 12 days divided by 5,730 years, halves every 5,730 years',
    )
  })

  it('the keeper says the spec’s line for everything that can stand on the shelf', () => {
    const { right, worstFirst, swap, other } = words.RESULT
    for (const r of all)
      for (const shelf of every) {
        const line = words.lineFor(r, on(r, shelf))
        const o = outcome(r, shelf)
        const least = at(r.boards, at(rightOrder(r), 0)).start
        const worst = r.level < 5 && r.boards.every((b) => b.start <= least)
        expect(line).toBe(
          o.verdict === 'right'
            ? worst
              ? worstFirst
              : right
            : o.verdict === 'swap'
              ? swap
              : other,
        )
      }
    expect(words.lineFor(first(1), on(first(1), rightOrder(first(1))))).toBe(worstFirst)
    expect(words.cameTo(first(1), on(first(1), rightOrder(first(1))))).toBe(
      'Spots on day 3, from left to right. 1st: 40, loses 50% a day. 2nd: 80, doubles every day. ' +
        '3rd: 146, loses 10% a day. 4th: 207, gains 20% a day.',
    )
  })

  it('TS-35: no lesson works a round', () => {
    for (const r of all)
      for (const b of r.boards) {
        expect([75, 130, 169, 25], r.id).not.toContain(b.by)
        expect(b.start === 20 && b.by === 150, r.id).toBe(false)
        expect(b.words && b.by === 150, r.id).toBe(false)
      }
  })
})
