// specs/stalls/w09-vine-wall.md: the rounds, what two pins come to, the curve, what is kept, and every word.
import { describe, expect, it } from 'vitest'
import {
  answers,
  averageOf,
  barsOf,
  compare,
  DAYS,
  growth,
  heightAt,
  isRight,
  NEIGHBORS,
  outcome,
  PAIRS,
  stringsOf,
  written,
  type Average,
  type Outcome,
} from '../../src/stalls/vine-wall/average.ts'
import { arcsOf, peaksIn, pointsOf } from '../../src/stalls/vine-wall/curve.ts'
import { cameOf, paperOf } from '../../src/stalls/vine-wall/paper.ts'
import {
  GOALS,
  GRID,
  isFirstEver,
  kindOf,
  ROUNDS,
  takenOff,
  type AverageRound,
  type CurveRound,
  type PhotoRound,
  type RuleRound,
  type Vine,
} from '../../src/stalls/vine-wall/rounds.ts'
import * as words from '../../src/stalls/vine-wall/words.ts'
import {
  again,
  fresh,
  pin,
  pinsFor,
  placesOf,
  ready,
  restore,
  type Work,
} from '../../src/stalls/vine-wall/work.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import {
  finish,
  freshShop,
  nextPlay,
  roundOf,
  type ShopState,
} from '../../src/stalls/shop/state.ts'

const all = LEVELS.flatMap((level) => ROUNDS.pool(level))
const first = (level: Level): Vine => {
  const r = ROUNDS.pool(level).find((v) => v.id === ROUNDS.fixed[level])
  if (!r) throw new Error(`no first round at ${String(level)}`)
  return r
}
const photoRounds = (ask: PhotoRound['ask']): PhotoRound[] =>
  all.filter((r): r is PhotoRound => r.ask === ask)
const averages = all.filter((r): r is AverageRound => r.level === 3)
const curves = all.filter((r): r is CurveRound => r.level === 4)
const rules = all.filter((r): r is RuleRound => r.level === 5)
type Spots = Exclude<Vine, RuleRound>
const parts = (r: Spots): Average[] => NEIGHBORS.map((p) => averageOf(r, p))
/** Everything a player can submit. */
const choices = (r: Vine): readonly (readonly number[])[] =>
  r.level === 5 ? DAYS.map((d) => [d]) : PAIRS
const workOf = (r: Vine, pins: readonly number[]): Work => ({ round: r.id, pins })
const share = (some: number, of: number): number => some / of

/**
 * How often a way of picking without the math is right, over some rounds. It says everything it might pick, and one of those is
 * taken at random.
 */
function wins<R extends Vine>(rounds: readonly R[], way: (r: R) => readonly (readonly number[])[]) {
  const sum = rounds.reduce((s, r) => {
    const picks = way(r)
    return s + (picks.length ? picks.filter((p) => isRight(r, p)).length / picks.length : 0)
  }, 0)
  return share(sum, rounds.length)
}
/** The pairs with the most of something. */
const most = <R extends Spots>(
  r: R,
  of: (a: Average, i: number) => number,
  pairs = NEIGHBORS,
): readonly (readonly number[])[] => {
  const v = pairs.map((p, i) => of(averageOf(r, p), i))
  return pairs.filter((_, i) => v[i] === Math.max(...v))
}

describe('the rounds (§4)', () => {
  it('VW-25: each level’s first round and what is right are the spec’s', () => {
    const shots = (r: Vine) => ('photos' in r ? r.photos.map((p) => [p.day, p.cm]) : null)
    expect(LEVELS.map((l) => first(l).ask)).toEqual([
      'fastest',
      'slowest',
      'average',
      'steepest',
      'beats',
    ])
    expect(shots(first(1))).toEqual([
      [0, 10],
      [2, 14],
      [3, 20],
      [7, 36],
      [9, 40],
    ])
    expect(shots(first(2))).toEqual([
      [0, 5],
      [1, 8],
      [4, 23],
      [8, 31],
      [10, 39],
    ])
    expect(shots(first(3))).toEqual([
      [0, 6],
      [2, 8],
      [4, 22],
      [5, 25],
      [8, 34],
    ])
    expect(LEVELS.map((l) => answers(first(l)))).toEqual([
      [[1, 2]],
      [[2, 3]],
      [[0, 2]],
      [[2, 3]],
      [[3]],
    ])
    expect(isFirstEver(first(1))).toBe(true)
    expect(all.filter(isFirstEver)).toHaveLength(1)
    const [one, two, , four, five] = LEVELS.map(first)
    // The jump that misleads, and what it comes to.
    if (one?.level !== 1 || two?.level !== 2 || four?.level !== 4 || five?.level !== 5)
      throw new Error('levels')
    expect(averageOf(one, [1, 2])).toEqual({ up: 6, over: 1 })
    expect(averageOf(one, [2, 3])).toEqual({ up: 16, over: 4 })
    expect(outcome(one, [2, 3])).toBe('jump')
    expect(written(averageOf(two, [2, 3])).text).toBe('2')
    expect(outcome(two, [0, 1])).toBe('smallJump')
    // The biggest climb over the longest way isn't it.
    expect(most(four, (a) => a.up)).toEqual([[1, 2]])
    expect(most(four, (a) => a.over)).toEqual([[1, 2]])
    expect(five.rule).toEqual({ kind: 'double', start: 5 })
    expect(barsOf(five, [3]).map((b) => b.grew)).toEqual([5, 10, 20, 40])
  })

  it('has enough, each with an id of its own that says all of it, the same in every build', () => {
    expect(LEVELS.map((l) => ROUNDS.pool(l).length)).toEqual([181, 169, 181, 145, 155])
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
    for (const l of LEVELS) {
      expect(ROUNDS.pool(l)).toBe(ROUNDS.pool(l))
      expect(ROUNDS.pool(l).every((r) => r.level === l)).toBe(true)
    }
    // Kept rounds are found again by these, so a change here loses what players left unfinished.
    const sum = all.reduce(
      (s, r) => [...r.id].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, s),
      7,
    )
    expect(sum).toMatchInlineSnapshot(`2669439809`)
  })

  it('has just as many right answers as the spec says, and each can be pinned', () => {
    for (const r of all) {
      const right = choices(r).filter((c) => isRight(r, c))
      expect(right, r.id).toEqual(answers(r))
      if (r.level === 3) expect([1, 2], r.id).toContain(right.length)
      else expect(right, r.id).toHaveLength(1)
      for (const c of right) {
        const work = c.reduce((w, i) => pin(r, w, i), fresh(r))
        expect(ready(r, work) && isRight(r, work.pins), r.id).toBe(true)
        // Pinned the other way round it is the same two.
        expect(isRight(r, [...work.pins].reverse())).toBe(true)
      }
    }
    expect(averages.filter((r) => answers(r).length === 2).length).toBeGreaterThan(5)
  })

  it('VW-20: days, heights and neighbors’ averages are whole and in bounds', () => {
    for (const r of all) {
      if (!('photos' in r)) continue
      expect(r.photos).toHaveLength(5)
      expect(r.photos[0]?.day).toBe(0)
      expect(r.photos[4]?.day).toBeLessThanOrEqual(12)
      for (const p of r.photos) {
        expect(Number.isInteger(p.day) && Number.isInteger(p.cm)).toBe(true)
        expect(p.cm, r.id).toBeGreaterThanOrEqual(4)
        expect(p.cm, r.id).toBeLessThanOrEqual(40)
      }
      const s = parts(r)
      expect(
        s.every((a) => a.over >= 1 && a.up % a.over === 0 && a.up !== 0),
        r.id,
      ).toBe(true)
      // Never at even times (§1).
      expect(new Set(s.map((a) => a.over)).size, r.id).toBeGreaterThan(1)
      if (r.ask !== 'shrink')
        expect(
          s.every((a) => a.up > 0),
          r.id,
        ).toBe(true)
    }
  })

  it('VW-20, VW-21: the right one is ahead by 1 a day at least, and the shrinking has two or three falls', () => {
    for (const ask of ['fastest', 'slowest', 'shrink'] as const)
      for (const r of photoRounds(ask)) {
        const speeds = parts(r).map((a) => (a.up / a.over) * (ask === 'fastest' ? 1 : -1))
        const [best = 0, next = 0] = [...speeds].sort((a, b) => b - a)
        expect(best - next, r.id).toBeGreaterThanOrEqual(1)
        const falls = parts(r).filter((a) => a.up < 0).length
        if (ask === 'shrink') expect([2, 3], r.id).toContain(falls)
      }
    expect(photoRounds('slowest').length).toBeGreaterThan(60)
    expect(photoRounds('shrink').length).toBeGreaterThan(60)
  })

  it('VW-22: no two neighbors have the average asked for, and each is asked for as often', () => {
    for (const r of averages) {
      expect(GOALS).toContain(r.goal)
      expect(
        parts(r).some((a) => a.up === r.goal * a.over),
        r.id,
      ).toBe(false)
    }
    for (const g of [2, 3, 4, 5, 6])
      expect(share(averages.filter((r) => r.goal === g).length, averages.length)).toBeCloseTo(
        0.2,
        1,
      )
  })

  it('VW-23: the curve’s dots are on whole squares, upward, not even, and a fifth apart', () => {
    for (const r of curves) {
      expect(r.dots).toHaveLength(5)
      for (const d of r.dots) {
        expect(Number.isInteger(d.along) && Number.isInteger(d.up)).toBe(true)
        expect(d.along >= 0 && d.along <= GRID.along && d.up >= 0 && d.up <= GRID.up, r.id).toBe(
          true,
        )
      }
      const s = parts(r)
      expect(
        s.every((a) => a.up >= 1 && a.over >= 1),
        r.id,
      ).toBe(true)
      expect(new Set(s.map((a) => a.over)).size, r.id).toBeGreaterThan(1)
      const order = [...s].sort(compare)
      if (r.ask === 'flattest') order.reverse()
      const [best, next] = [order[3], order[2]]
      if (!best || !next) throw new Error(r.id)
      const [steep, flat] = r.ask === 'steepest' ? [best, next] : [next, best]
      expect(5 * steep.up * flat.over, r.id).toBeGreaterThanOrEqual(6 * flat.up * steep.over)
    }
    expect(curves.filter((r) => r.ask === 'steepest').length).toBe(73)
  })

  it('VW-24: no day grows exactly the number asked for, and it is never the first day', () => {
    for (const r of rules) {
      const grows = DAYS.map((d) => growth(r.rule, d))
      expect(grows, r.id).not.toContain(r.goal)
      expect(
        grows.every((g, i) => i === 0 || g > (grows[i - 1] ?? 0)),
        r.id,
      ).toBe(true)
      const [[day = 0] = []] = answers(r)
      expect(day, r.id).toBeGreaterThan(0)
      expect(r.goal).toBeLessThanOrEqual(200)
      expect(growth(r.rule, day)).toBe(heightAt(r.rule, day + 1) - heightAt(r.rule, day))
    }
  })

  it('VW-27, HS-14: gets harder with each one right, and easier again after a miss', () => {
    const lead = (r: Vine): number => {
      if (r.level > 2 || !('photos' in r)) throw new Error(r.id)
      const v = parts(r).map((a) => (a.up / a.over) * (r.ask === 'fastest' ? 1 : -1))
      const [a = 0, b = 0] = v.sort((p, q) => q - p)
      return a - b
    }
    for (const level of LEVELS) {
      const easy = ROUNDS.among(level, 0, null)
      const more = ROUNDS.among(level, 1, easy[0]?.id ?? '')
      const hard = ROUNDS.among(level, 2, more[0]?.id ?? '')
      expect(ROUNDS.among(level, 2, hard[0]?.id ?? '')).toBe(hard)
      expect(ROUNDS.among(level, 0, hard[0]?.id ?? '')).toBe(easy)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      const lots = [easy, more, hard]
      for (const some of lots) {
        expect(some.length).toBeGreaterThanOrEqual(25)
        expect(some.every((r) => ROUNDS.pool(level).includes(r))).toBe(true)
      }
      if (level <= 2) {
        expect(Math.min(...easy.map(lead))).toBeGreaterThanOrEqual(3)
        expect(new Set(more.map(lead))).toEqual(new Set([2]))
        expect(new Set(hard.map(lead))).toEqual(new Set([1]))
      }
      if (level === 3) {
        const least = (r: Vine) => Math.min(...answers(r).map(([a = 0, b = 0]) => b - a - 1))
        expect(new Set(easy.map(least))).toEqual(new Set([1]))
        expect(Math.min(...more.map(least))).toBe(2)
        // At the last another pair comes within half a centimeter a day.
        for (const r of hard)
          if (r.level === 3)
            expect(
              PAIRS.some((p) => {
                const { up, over } = averageOf(r, p)
                const off = Math.abs(up - r.goal * over)
                return off > 0 && 2 * off <= over
              }),
              r.id,
            ).toBe(true)
      }
      if (level === 5) {
        const doubles = (rs: readonly Vine[]) =>
          rs.map((r) => r.level === 5 && r.rule.kind === 'double')
        expect(new Set(doubles(easy)).size).toBe(2)
        for (const r of easy)
          if (r.level === 5 && r.rule.kind === 'square') expect(r.rule.times).toBe(1)
        expect(doubles(more).some(Boolean)).toBe(false)
        expect(new Set(doubles(hard)).size).toBe(2)
      }
    }
    // Over thousands of rounds, as a player meets them.
    const random = seededRandom(5)
    let s: ShopState = freshShop()
    const seen = new Set<string>()
    for (let i = 0; i < 6000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      expect(roundOf(ROUNDS, play), play.id).not.toBeNull()
      expect(play.id).not.toBe(s.lastId)
      seen.add(play.id)
      s = finish(s, play, random() < 0.62, true).state
    }
    expect(seen.size).toBeGreaterThan(500)
  })

  it('VW-31, TS-35: no two photos have what the lesson’s snail does', () => {
    for (const r of all)
      if ('photos' in r)
        for (const p of PAIRS) {
          const { up, over } = averageOf(r, p)
          expect([`12/3`, `14/7`], r.id).not.toContain(`${String(Math.abs(up))}/${String(over)}`)
        }
  })
})

describe('no giveaway (HS-15)', () => {
  const kindsOf = (rs: readonly Spots[]) => {
    const kinds = rs.map((r) => {
      const [[i = 0] = []] = answers(r)
      const s = parts(r)
      const mine = s[i]
      if (!mine) throw new Error(r.id)
      const others = s.filter((a, k) => k !== i && (r.ask !== 'shrink' || a.up < 0))
      return kindOf(mine, others, r.ask === 'slowest' || r.ask === 'flattest')
    })
    // Never both, and never a tie.
    expect(kinds).not.toContain(null)
    return (['jump', 'time', 'neither'] as const).map((k) =>
      share(kinds.filter((v) => v === k).length, kinds.length),
    )
  }
  const askedIn: readonly (readonly [Vine['ask'], readonly Spots[]])[] = [
    ['fastest', photoRounds('fastest')],
    ['slowest', photoRounds('slowest')],
    ['shrink', photoRounds('shrink')],
    ['steepest', curves.filter((r) => r.ask === 'steepest')],
    ['flattest', curves.filter((r) => r.ask === 'flattest')],
  ]

  it('VW-20, VW-21, VW-23: about a third are the biggest jump, a third the shortest time, a third neither', () => {
    for (const [ask, rs] of askedIn)
      for (const v of kindsOf(rs)) {
        const curve = ask === 'steepest' || ask === 'flattest'
        expect(v, ask).toBeGreaterThan(curve ? 0.27 : 0.31)
        expect(v, ask).toBeLessThan(curve ? 0.4 : 0.36)
      }
  })
  /** A level's rounds as they get harder. */
  const stepsOf = (level: Level): readonly (readonly Vine[])[] => {
    const easy = ROUNDS.among(level, 0, null)
    const more = ROUNDS.among(level, 1, easy[0]?.id ?? '')
    return [easy, more, ROUNDS.among(level, 2, more[0]?.id ?? '')]
  }
  it('VW-20, VW-23: neither the biggest jump, nor the shortest time, nor the one with the time taken off it, at any step', () => {
    const least = (r: Vine) => r.ask === 'slowest' || r.ask === 'flattest'
    /** Of the stretches it can be, those with the most, or the least, of something. */
    const by =
      (of: (a: Average) => number) =>
      (r: Vine): readonly (readonly number[])[] => {
        if (r.level === 5) return []
        const some = NEIGHBORS.filter((p) => r.ask !== 'shrink' || averageOf(r, p).up < 0)
        return most(r, (a) => (least(r) ? -1 : 1) * of(a), some)
      }
    const ways = {
      takenOff: by(takenOff),
      jump: by((a) => Math.abs(a.up)),
      time: by((a) => -a.over),
    }
    for (const level of [1, 2, 4] as const)
      for (const [name, way] of Object.entries(ways)) {
        expect(wins(ROUNDS.pool(level), way), `${name} at ${String(level)}`).toBeLessThan(0.45)
        stepsOf(level).forEach((rs, step) => {
          expect(wins(rs, way), `${name} at ${String(level)}, ${String(step)}`).toBeLessThan(0.45)
        })
      }
    // The first rounds are fixed, and at levels 1 and 2 it isn't right there.
    for (const level of [1, 2] as const) expect(wins([first(level)], ways.takenOff)).toBe(0)
  })
  it('VW-24: nor the day it is first taller than the number asked for, at any step', () => {
    for (const rs of stepsOf(5))
      expect(
        wins(rs, (r) =>
          r.level === 5 ? [[DAYS.find((d) => heightAt(r.rule, d) > r.goal) ?? 0]] : [],
        ),
      ).toBeLessThan(0.45)
  })

  it('is at each place about as often', () => {
    for (const [ask, rs] of askedIn)
      for (const i of [0, 1, 2, 3]) {
        const v = wins(rs, () => [[i, i + 1]])
        expect(v, `${ask} ${String(i)}`).toBeGreaterThan(0.22)
        expect(v, `${ask} ${String(i)}`).toBeLessThan(0.28)
      }
    for (const p of PAIRS.filter(([a, b]) => b - a > 1))
      expect(
        wins(averages, () => [p]),
        String(p),
      ).toBeLessThan(0.3)
    for (const d of DAYS)
      expect(
        wins(rules, () => [[d]]),
        String(d),
      ).toBeLessThan(0.25)
  })

  it('no way of picking without the math wins half the time', () => {
    const far = (a: Average): number => a.up ** 2 + a.over ** 2
    const table: Record<string, number> = {}
    /** The four stretches from the biggest jump down. */
    const ranked = (r: Spots, sign: number) =>
      [...NEIGHBORS].sort((p, q) => sign * (averageOf(r, q).up - averageOf(r, p).up))
    for (const [ask, rs] of askedIn) {
      const sign = ask === 'slowest' || ask === 'flattest' ? -1 : 1
      const down = ask === 'shrink' ? -1 : 1
      const ways: Record<string, (r: Spots) => readonly (readonly number[])[]> = {
        jump: (r) => most(r, (a) => sign * down * a.up),
        time: (r) => most(r, (a) => -sign * a.over),
        nearest: (r) => most(r, (a) => -sign * far(a)),
        takenOff: (r) => most(r, (a) => sign * (down * a.up - a.over)),
        // Whatever is not the trap: neither the biggest jump nor the shortest time.
        notTrap: (r) => {
          const traps = [...most(r, (a) => sign * down * a.up), ...most(r, (a) => -sign * a.over)]
          return NEIGHBORS.filter((p) => !traps.includes(p) && (down > 0 || averageOf(r, p).up < 0))
        },
        second: (r) => ranked(r, sign * down).slice(1, 2),
        third: (r) => ranked(r, sign * down).slice(2, 3),
        smallest: (r) => ranked(r, sign * down).slice(3),
      }
      if (ask === 'shrink') {
        ways['anyFall'] = (r) => NEIGHBORS.filter((p) => averageOf(r, p).up < 0)
        ways['firstFall'] = (r) => NEIGHBORS.filter((p) => averageOf(r, p).up < 0).slice(0, 1)
        // Forgetting that it has to shrink.
        ways['steepestEitherWay'] = (r) => most(r, (a) => Math.abs(a.up / a.over))
      }
      for (const [name, way] of Object.entries(ways)) table[`${ask} ${name}`] = wins(rs, way)
    }
    // Level 3: the two speeds of the stretches in between, averaged as if each took as long.
    table['average meanOfSpeeds'] = wins(averages, (r) =>
      PAIRS.filter(([i, j]) => {
        const s = parts(r).slice(i, j)
        return j - i > 1 && s.reduce((t, a) => t + a.up / a.over, 0) === r.goal * s.length
      }),
    )
    table['average ends'] = wins(averages, () => [[0, 4]])
    table['average anyWider'] = wins(averages, () => PAIRS.filter(([a, b]) => b - a > 1))
    // Level 5: taking how tall it is for how much it grew.
    const tall = (r: RuleRound): number => DAYS.find((d) => heightAt(r.rule, d) > r.goal) ?? 0
    table['beats endsWhereTaller'] = wins(rules, (r) => [[Math.max(0, tall(r) - 1)]])
    table['beats startsWhereTaller'] = wins(rules, (r) => [[tall(r)]])
    table['beats last'] = wins(rules, () => [[7]])
    const squares = rules.filter((r) => r.rule.kind === 'square')
    table['beats startsWhereTaller, squares'] = wins(squares, (r) => [[tall(r)]])
    const rounded = Object.fromEntries(
      Object.entries(table).map(([k, v]) => [k, Math.round(v * 100)]),
    )
    expect(rounded).toMatchInlineSnapshot(`
      {
        "average anyWider": 18,
        "average ends": 6,
        "average meanOfSpeeds": 27,
        "beats endsWhereTaller": 1,
        "beats last": 12,
        "beats startsWhereTaller": 33,
        "beats startsWhereTaller, squares": 17,
        "fastest jump": 33,
        "fastest nearest": 9,
        "fastest notTrap": 20,
        "fastest second": 38,
        "fastest smallest": 9,
        "fastest takenOff": 40,
        "fastest third": 20,
        "fastest time": 34,
        "flattest jump": 39,
        "flattest nearest": 20,
        "flattest notTrap": 18,
        "flattest second": 25,
        "flattest smallest": 13,
        "flattest takenOff": 44,
        "flattest third": 24,
        "flattest time": 28,
        "shrink anyFall": 35,
        "shrink firstFall": 29,
        "shrink jump": 33,
        "shrink nearest": 19,
        "shrink notTrap": 35,
        "shrink second": 42,
        "shrink smallest": 0,
        "shrink steepestEitherWay": 44,
        "shrink takenOff": 33,
        "shrink third": 25,
        "shrink time": 25,
        "slowest jump": 33,
        "slowest nearest": 23,
        "slowest notTrap": 19,
        "slowest second": 24,
        "slowest smallest": 21,
        "slowest takenOff": 41,
        "slowest third": 23,
        "slowest time": 34,
        "steepest jump": 33,
        "steepest nearest": 30,
        "steepest notTrap": 16,
        "steepest second": 44,
        "steepest smallest": 3,
        "steepest takenOff": 34,
        "steepest third": 21,
        "steepest time": 40,
      }
    `)
    expect(Object.entries(table).filter(([, v]) => v > 0.45)).toEqual([])
  })
})

describe('what it comes to (§3)', () => {
  it('judges by the numbers alone, however two are pinned', () => {
    const seen = new Set<Outcome>()
    const lines = new Set(Object.values(words.RESULT))
    for (const r of all)
      for (const pins of choices(r)) {
        const said = outcome(r, pins)
        seen.add(said)
        const line = words.lineFor(r, workOf(r, pins))
        expect(lines.has(line)).toBe(true)
        expect(line.startsWith('Yes. '), r.id).toBe(isRight(r, pins))
        if (r.level === 5) {
          const [d = 0] = pins
          const [[day = 0] = []] = answers(r)
          expect(said, r.id).toBe(d === day ? 'first' : d < day ? 'less' : 'earlier')
          continue
        }
        const [i = 0, j = 0] = pins
        const a = averageOf(r, [i, j])
        const jumps = parts(r).map((p) => p.up)
        // Each says something true of what they pinned.
        if (said === 'jump') expect(a.up >= Math.max(...jumps) && a.over > 1, r.id).toBe(true)
        if (said === 'drop') expect(a.up <= Math.min(...jumps) && a.over > 1, r.id).toBe(true)
        if (said === 'smallJump') expect(a.up, r.id).toBe(Math.min(...jumps))
        if (said === 'fastestNotJump') expect(a.up).toBeLessThan(Math.max(...jumps))
        if (r.ask === 'average')
          expect(said).toBe(
            a.up === r.goal * a.over ? 'exactly' : a.up > r.goal * a.over ? 'tooSteep' : 'tooFlat',
          )
      }
    expect(seen).toEqual(new Set(Object.keys(words.RESULT)))
  })

  it('one photo or day either side of what is right is a miss', () => {
    for (const r of all)
      for (const right of answers(r))
        right.forEach((at, k) => {
          for (const next of [at - 1, at + 1]) {
            const pins = right.map((v, i) => (i === k ? next : v))
            if (next < 0 || next >= placesOf(r) || new Set(pins).size < pins.length) continue
            // At level 3 another pair can be right as well, and then it is one of the two.
            const also = r.level === 3 && answers(r).some((a) => String(a) === String(pins))
            expect(isRight(r, pins), `${r.id} ${String(pins)}`).toBe(also)
          }
        })
  })

  it('VW-10: every string has its number, and a steeper one a higher note', () => {
    const r = first(1)
    if (r.level !== 1) throw new Error('level')
    const { all: strings, theirs } = stringsOf(r, [3, 1])
    expect(strings.map(words.SIGN.each)).toEqual(['2 a day', '6 a day', '4 a day', '2 a day'])
    expect(strings.map((s) => s.note)).toEqual([0, 2, 1, 0])
    expect(theirs).toMatchObject({ from: 1, to: 3, up: 22, over: 5, note: 2 })
    expect(words.SIGN.each(theirs)).toBe('4.4 a day')
    for (const v of all) {
      if (v.level === 5) continue
      const s = stringsOf(v, [0, 1]).all
      for (const a of s)
        for (const b of s) expect(Math.sign(a.note - b.note)).toBe(Math.sign(compare(a, b)))
    }
  })

  it('VW-11: is written whole, or to one decimal, with ≈ only where that rounds it', () => {
    const w = (up: number, over: number) => {
      const { text, exact } = written({ up, over })
      return (exact ? '' : '≈ ') + text
    }
    expect([
      w(16, 4),
      w(-12, 4),
      w(28, 8),
      w(26, 6),
      w(-17, 3),
      w(1, 12),
      w(0, 3),
      w(-1, 4),
    ]).toEqual(['4', '−3', '3.5', '≈ 4.3', '≈ −5.7', '≈ 0.1', '0', '≈ −0.3'])
    // What isn't the goal is never written as if it were.
    for (const r of all)
      if ('photos' in r)
        for (const p of PAIRS) {
          const a = averageOf(r, p)
          const { text } = written(a)
          expect(text.endsWith('.0'), r.id).toBe(false)
          expect(Math.abs(Number(text.replace('−', '-')) - a.up / a.over)).toBeLessThan(0.0501)
        }
  })

  it('VW-24: draws each day up to the pick, and says which beat it', () => {
    const r = first(5)
    if (r.level !== 5) throw new Error('level')
    expect(barsOf(r, [4])).toEqual([
      { day: 0, grew: 5, beats: false },
      { day: 1, grew: 10, beats: false },
      { day: 2, grew: 20, beats: false },
      { day: 3, grew: 40, beats: true },
      { day: 4, grew: 80, beats: true },
    ])
  })
})

describe('the paper (VW-03)', () => {
  const said = (r: Vine, pins: readonly number[]): string => {
    const p = paperOf(r, pins)
    if (p.kind !== 'rule') return ''
    const text = (some: typeof p.rule): string =>
      some.map((x) => (x.up ? `^${x.text}` : x.text)).join(' ')
    return `${text(p.rule)} | ${p.less ? text(p.less) : ''} ${p.end.sign}`
  }
  it('writes the later photo first, whichever was pinned first, and works out nothing', () => {
    expect(paperOf(first(1), [3, 2])).toEqual({
      kind: 'photos',
      top: { label: 'how much it grew', later: '36', earlier: '20', unit: 'cm' },
      under: { label: 'how long it took', later: '7', earlier: '3', unit: 'days' },
      end: { sign: '=', asks: 'how many cm a day?' },
    })
    expect(paperOf(first(1), [3])).toMatchObject({ top: { later: null, earlier: '36' } })
    expect(paperOf(first(1), [])).toMatchObject({ under: { later: null, earlier: null } })
    expect(paperOf(first(3), []).end).toEqual({ sign: '=', goal: '4', unit: 'cm a day' })
    expect(cameOf(first(1), [2, 3])).toEqual({
      kind: 'photos',
      each: { text: '4', exact: true },
      unit: 'cm a day',
    })
  })
  it('VW-29: has only letters at level 4', () => {
    expect(paperOf(first(4), [3, 2])).toMatchObject({ kind: 'squares', from: 'C', to: 'D' })
    for (const r of curves)
      for (const p of PAIRS) expect(JSON.stringify(paperOf(r, p))).not.toMatch(/\d/)
    expect(cameOf(first(4), [2, 3])).toEqual({
      kind: 'squares',
      up: '3',
      along: '2',
      each: { text: '1.5', exact: true },
      unit: 'up for 1 along',
    })
  })
  it('VW-24: puts the days in the rule', () => {
    expect(said(first(5), [3])).toBe('height = 5 × 2 ^days | 5 × 2 ^4 − 5 × 2 ^3 >')
    expect(said(first(5), [])).toBe('height = 5 × 2 ^days |  >')
    const [one, two] = [1, 2].map((t) =>
      rules.find((r) => r.rule.kind === 'square' && r.rule.times === t && r.rule.plus === 3),
    )
    if (!one || !two) throw new Error('no squares')
    expect(said(one, [3])).toBe('height = days ^2 + 3 | ( 4 ^2 + 3 ) − ( 3 ^2 + 3 ) >')
    expect(said(two, [0])).toBe('height = 2 × days ^2 + 3 | ( 2 × 1 ^2 + 3 ) − ( 2 × 0 ^2 + 3 ) >')
    expect(cameOf(first(5), [3])).toEqual({
      kind: 'rule',
      later: '80',
      earlier: '40',
      grew: '40',
      unit: 'cm',
    })
  })
})

describe('the curve (VW-23, VW-28)', () => {
  it('goes through every dot, always upward, and smoothly', () => {
    for (const r of curves) {
      const points = pointsOf(r.dots, 8)
      expect(points).toHaveLength(4 * 2 * 8 + 1)
      r.dots.forEach((d, i) => {
        expect(points[i * 16], r.id).toEqual(d)
      })
      points.slice(1).forEach((p, i) => {
        const q = points[i]
        expect(q && p.along > q.along && p.up > q.up, r.id).toBe(true)
      })
      const arcs = arcsOf(r.dots)
      arcs.slice(1).forEach((b, i) => {
        const a = arcs[i]
        if (!a) return
        expect(a.to.up).toBeCloseTo(b.from.up, 9)
        // No corner where two arcs meet.
        const into = (a.to.up - a.by.up) / (a.to.along - a.by.along)
        const out = (b.by.up - b.from.up) / (b.by.along - b.from.along)
        expect(into, r.id).toBeCloseTo(out, 9)
      })
    }
  })
  it('VW-28: is steepest, or flattest, just where the right two dots are', () => {
    for (const r of curves) {
      const [[i = 0] = []] = answers(r)
      expect(peaksIn(r.dots, i, r.ask), r.id).toBe(true)
      const points = pointsOf(r.dots, 40)
      const slopes = points.slice(1).map((p, k) => {
        const q = points[k] ?? p
        return ((p.up - q.up) / (p.along - q.along)) * (r.ask === 'steepest' ? 1 : -1)
      })
      const at = slopes.indexOf(Math.max(...slopes))
      expect(Math.floor(at / 80), r.id).toBe(i)
    }
    // A bend between the wrong two is found.
    const bent = [0, 1, 7, 8, 9].map((along, i) => ({ along, up: [0, 1, 2, 3, 6][i] ?? 0 }))
    expect(peaksIn(bent, 0, 'steepest')).toBe(false)
    expect(peaksIn(bent, 3, 'steepest')).toBe(true)
  })
})

describe('the pins, and what is kept', () => {
  const r = first(1)
  const pins = (...taps: number[]): readonly number[] =>
    taps.reduce((w, i) => pin(r, w, i), fresh(r)).pins
  it('VW-02: a tap pins and unpins, and a third moves the one put in first', () => {
    expect(pins(1)).toEqual([1])
    expect(pins(1, 1)).toEqual([])
    expect(pins(3, 1)).toEqual([3, 1])
    expect(pins(3, 1, 0)).toEqual([1, 0])
    expect(pins(3, 1, 3)).toEqual([1])
    expect(pins(3, 1, 3, 4)).toEqual([1, 4])
    expect(pins(5, -1, 0.5)).toEqual([])
    expect([[], [1], [1, 2]].map((p) => ready(r, workOf(r, p)))).toEqual([false, false, true])
    const five = first(5)
    expect(pin(five, pin(five, fresh(five), 7), 2).pins).toEqual([2])
    expect(ready(five, workOf(five, [2]))).toBe(true)
  })
  it('comes back as it was, for every round and every choice', () => {
    for (const v of all)
      for (const c of [[], ...choices(v), ...choices(v).map((p) => [...p].reverse())]) {
        const work = workOf(v, c)
        expect(restore(v, JSON.parse(JSON.stringify(work)))).toEqual(work)
      }
  })
  it('takes anything at all', () => {
    const id = r.id
    const junk: unknown[] = [
      null,
      undefined,
      0,
      'x',
      [],
      {},
      true,
      Number.NaN,
      { pins: [0, 1] },
      { round: id },
      { round: id, pins: 'x' },
      { round: id, pins: [0, 0] },
      { round: id, pins: [0, 9] },
      { round: id, pins: [0, '1'] },
      { round: id, pins: [0, null] },
      { round: id, pins: [0, 1, 2] },
      { round: id, pins: [0.5] },
      { round: id, pins: { length: 1 } },
      { round: first(2).id, pins: [0, 1] },
    ]
    for (const x of junk) expect(restore(r, x), JSON.stringify(x)).toEqual(fresh(r))
    for (const v of all) expect(restore(v, workOf(r, [0, 1])).pins).toEqual(v === r ? [0, 1] : [])
  })
  it('HS-12: Again gives a miss back as it was left, and nothing after a right one', () => {
    for (const v of all)
      for (const c of choices(v)) {
        const work = workOf(v, c)
        expect(again(v, work)).toEqual(isRight(v, c) ? null : work)
      }
    expect(pinsFor(first(4))).toBe(2)
  })
})

describe('the words (§3 to §6)', () => {
  const book = [
    ...words.LESSONS.flat(),
    ...words.REAL.panels,
    { head: words.REAL.title, text: spoken(words.REAL.foot) },
  ].flatMap((p) => [p.head, p.text])
  it('are short, kind, and never shout', () => {
    const every = new Set([
      ...book,
      ...Object.values(words.RESULT),
      ...all.flatMap((r) => [
        words.openingOf(r),
        words.secondOf(r),
        words.told(r),
        ...choices(r).map((c) => words.cameTo(r, workOf(r, c))),
        ...Array.from({ length: placesOf(r) }, (_, i) => words.NAME.card(r, i)),
      ]),
    ])
    const bad = [...every].filter(
      (t) =>
        t === '' ||
        /!|undefined|NaN|null|\b(wrong|incorrect|test|level|score|round 1|try again)\b/i.test(t),
    )
    expect(bad).toEqual([])
    for (const line of Object.values(words.RESULT)) expect(line).toMatch(/^(Yes|Not yet)\. [A-Z]/)
    for (const r of all) {
      const opening = words.openingOf(r)
      expect(opening.split(' ').length, opening).toBeLessThanOrEqual(8)
      const goal = words.goalIn(r)
      expect(goal === null).toBe(r.level !== 3 && r.level !== 5)
      if (goal !== null) expect(opening).toContain(goal)
      expect(spoken(words.goalOf(r))).toBe(opening)
    }
    expect(words.openingOf(first(1))).toBe(words.ASKED)
    expect(words.secondOf(first(1))).toBe(words.OPENING)
    expect(words.openingOf(first(3))).toBe('Which photos average exactly 4 cm a day?')
    expect(words.openingOf(first(5))).toBe('When does it first beat 25 a day?')
    expect(words.LESSONS.map((b) => b.length)).toEqual([4, 3])
    expect(words.REAL.panels).toHaveLength(3)
  })
  it('VW-41: say by ear what is there and what came of it', () => {
    expect(words.NAME.card(first(1), 2)).toBe('day 3, 20 cm')
    expect(words.NAME.card(first(4), 1)).toBe('dot B, 3 squares along and 1 up from dot A')
    expect(words.NAME.card(first(5), 3)).toBe('day 3 to 4')
    expect(words.cameTo(first(1), workOf(first(1), [3, 2]))).toBe(
      'From day 3 to 7 it grew 16 cm in 4 days: 4 cm a day. Every stretch: day 0 to 2, 2 cm a day; day 2 to 3, 6 cm a day; day 3 to 7, 4 cm a day; day 7 to 9, 2 cm a day.',
    )
    expect(words.cameTo(first(4), workOf(first(4), [2, 3]))).toContain(
      'From dot C to dot D it goes 3 squares up, 2 along.',
    )
    expect(words.cameTo(first(5), workOf(first(5), [1]))).toBe(
      'On day 1 to 2 it grew 10 cm. Before that: day 0 to 1, 5 cm.',
    )
    expect(words.told(first(5))).toContain('5 times 2 to the power of the days')
    for (const r of photoRounds('shrink')) {
      const heard = words.cameTo(r, workOf(r, answers(r)[0] ?? []))
      expect(heard).toContain('shrank')
      expect(heard).toContain('minus ')
      expect(heard).not.toContain('−')
    }
  })
})
