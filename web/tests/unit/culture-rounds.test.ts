// specs/stalls/w09-culture-room.md §2, §3 and §9: how a culture grows, the rounds, the marks and what is kept.
import { describe, expect, it } from 'vitest'
import {
  amount,
  bracket,
  cells,
  clock,
  doubled,
  growing,
  grown,
  halvings,
  judge,
  reading,
  ruleOf,
  spare,
  timeAt,
  written,
} from '../../src/stalls/culture-room/growth.ts'
import {
  heights,
  isHalving,
  markAt,
  reach,
  snap,
  step,
  withMark,
} from '../../src/stalls/culture-room/marks.ts'
import { curveOf, ROUNDS } from '../../src/stalls/culture-room/rounds.ts'
import { DOUBLE, GOLD, START, WAKE } from '../../src/stalls/culture-room/skin.ts'
import * as words from '../../src/stalls/culture-room/words.ts'
import { again, fresh, isRight, restore, type Work } from '../../src/stalls/culture-room/work.ts'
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
import { answer, first, settings } from '../culture-stand.ts'

const all = LEVELS.flatMap((level) => ROUNDS.pool(level))

describe('how it grows (CR-10)', () => {
  it('doubles up to what is needed, and then as the spec’s own numbers have it', () => {
    const n = first(1)
    const at = (minutes: number): number =>
      cells(n, 0, { at: [n.dueAt - minutes / 30], rung: 0 }, n.dueAt)
    expect([0, 30, 60, 90, 120, 150].map(at)).toEqual([50, 100, 200, 400, 800, 1280])
    expect(doubled(n, 0, { at: [3], rung: 0 }, n.dueAt)).toBe(1600)
  })

  it('past it, is what the rate in the spec makes of it, a little at a time', () => {
    for (const need of [320, 800, 1600]) {
      let v = need
      const small = 1e-4
      // At n million it is the full rate times (2N - n) / N.
      const rate = (n: number): number => (Math.log(2) * n * (2 * need - n)) / need
      for (let i = 0; i < 3 / small; i++) v += rate(v + (rate(v) * small) / 2) * small
      expect(grown(need, 3) / v).toBeCloseTo(1, 5)
      expect(grown(need, 0)).toBe(need)
      // Each doubling's time makes n / (2N - n) four times what it was, and it never gets to 2N.
      for (let t = 0; t < 8; t += 0.5) {
        const [a, b] = [grown(need, t), grown(need, t + 1)]
        expect(b / (2 * need - b) / (a / (2 * need - a))).toBeCloseTo(4, 4)
        expect(b).toBeLessThan(2 * need)
      }
    }
  })

  it('stays as it is until it has woken up (CR-38)', () => {
    const n = first(5)
    const set = { at: [2], rung: 0 }
    expect([2, 3, 4, 5, 8].map((k) => cells(n, 0, set, k))).toEqual([50, 50, 50, 100, 800])
    expect(growing(n, 0, set)).toBe(4)
    expect(growing(n, 0, { at: [7], rung: 0 })).toBe(0)
  })

  it('CR-04, CR-38: the rule on the card is true, however every flask of every round is set', () => {
    const bad: string[] = []
    for (const n of all)
      for (const set of settings(n))
        n.cultures.forEach((_, i) => {
          const { start, minutes, wait, double, sum, awake } = ruleOf(n, i, set)
          const v = cells(n, i, set, n.dueAt)
          const over = minutes - (wait ?? 0)
          // One that hasn't woken holds what it started with, and there is no more to it.
          const says = awake ? start * 2 ** (over / double) : start
          const waits = (n.cultures[i]?.wait ?? 0) * n.notch
          if (awake !== over >= 0 || (wait ?? 0) !== waits || minutes < 0) bad.push(n.id)
          // Up to what is needed it is what the flask came to, and past that more than the flask came to (CR-10).
          const real = sum <= n.need ? Math.abs(v / sum - 1) < 1e-9 : v < sum
          if (Math.abs(says / sum - 1) > 1e-9 || !real || wait === 0)
            bad.push(`${n.id} ${JSON.stringify(set)}`)
        })
    expect(bad).toEqual([])
    const five = (at: number) => ruleOf(first(5), 0, { at: [at], rung: 0 })
    expect(five(7)).toEqual({
      start: 50,
      minutes: 30,
      wait: 60,
      double: 30,
      sum: 50,
      awake: false,
    })
    expect(five(6)).toMatchObject({ minutes: 60, wait: 60, sum: 50, awake: true })
    expect(five(2)).toMatchObject({ minutes: 180, wait: 60, sum: 800, awake: true })
  })

  it('writes what it comes to as people do', () => {
    expect(reading(1280)).toEqual({ text: '1,280', exact: true })
    expect(reading(12.5)).toEqual({ text: '12.5', exact: true })
    expect(reading(6.25).text).toBe('6.25')
    expect(reading(565.685)).toEqual({ text: '570', exact: false })
    expect(reading(28.28)).toEqual({ text: '28', exact: false })
    expect(written(1600)).toBe('1,600')
    expect(clock(390)).toBe('6:30')
    expect(clock(600)).toBe('10:00')
  })
})

describe('the rounds (§9)', () => {
  it('CR-33: each level’s first round is the spec’s, and so is what is right', () => {
    const what = (level: Level) => {
      const n = first(level)
      const set = answer(n)
      return n.ladder ? amount(n, 0, set) : set.at.map((k) => clock(timeAt(n, k)))
    }
    expect(LEVELS.map(what)).toEqual([['6:00'], 12.5, ['5:00'], ['6:00', '5:00'], ['5:00']])
    for (const level of LEVELS) {
      const n = first(level)
      expect([n.need, n.due, n.notch]).toEqual([800, 480, 30])
    }
    const minutes = (level: Level) =>
      first(level).cultures.map((c) => [800 / 2 ** c.halvings, c.double * 30, c.wait * 30])
    expect(minutes(1)).toEqual([[50, 30, 0]])
    expect(minutes(3)).toEqual([[100, 60, 0]])
    expect(minutes(4)).toEqual([
      [50, 30, 0],
      [100, 60, 0],
    ])
    expect(minutes(5)).toEqual([[50, 30, 60]])
    expect(first(3).yesterday?.readings).toEqual([60, 85, 120, 170, 240])
    expect(clock(timeAt(first(2), 0))).toBe('5:00')
  })

  it('CR-33, CR-39: every round starts with the flask on the first notch and no marks, the first ever too', () => {
    for (const n of all)
      expect(fresh(n), n.id).toEqual({
        at: n.cultures.map(() => 0),
        rung: 0,
        marks: n.cultures.map(() => []),
        last: null,
      })
    // At level 2 that is the most the flask can be set to.
    expect(amount(first(2), 0, fresh(first(2)))).toBe(100)
  })

  it('CR-21, CR-30 to CR-32: every round has one right answer, where it can be set, and no near miss', () => {
    expect(all.length).toBeGreaterThan(900)
    for (const n of all) {
      const every = settings(n)
      const right = every.filter((s) => isRight(n, s))
      expect(right, n.id).toEqual([answer(n)])
      const set = answer(n)
      const [low, high] = bracket(n.need)
      const bad: string[] = []
      n.cultures.forEach((c, i) => {
        // What the bracket says and what the notches say are the same, however it is set.
        for (const s of every) {
          const v = cells(n, i, s, n.dueAt)
          const said = judge(n, i, s)
          const seen = v < low ? 'less' : v > high ? 'more' : 'right'
          if (said !== seen || !Number.isInteger(spare(n, i, s)) || v >= 2 * n.need)
            bad.push(JSON.stringify(s))
        }
        expect(c.wait > 0).toBe(n.level === 5)
        if (n.ladder) return
        const at = set.at[i] ?? 0
        expect(at, n.id).toBeGreaterThan(0)
        expect(at, n.id).toBeLessThan(n.dueAt - 1)
      })
      expect(bad, n.id).toEqual([])
      if (n.ladder) {
        // CR-35: at least one on either side of it.
        expect(n.ladder.rungs).toBe(5)
        expect(set.rung, n.id).toBeGreaterThan(0)
        expect(set.rung, n.id).toBeLessThan(n.ladder.rungs - 1)
      }
    }
  })

  it('CR-30, CR-32: its numbers are friendly ones', () => {
    for (const n of all) {
      expect([320, 400, 480, 640, 800, 960, 1200, 1600]).toContain(n.need)
      expect([15, 20, 30]).toContain(n.notch)
      expect(n.due % 60).toBe(0)
      // CR-32: seven to ten notches, and the last is when they are due.
      expect(n.dueAt, n.id).toBeGreaterThanOrEqual(6)
      expect(n.dueAt, n.id).toBeLessThanOrEqual(9)
      expect(timeAt(n, n.dueAt)).toBe(n.due)
      expect(timeAt(n, 0)).toBeGreaterThanOrEqual(60)
      n.cultures.forEach((c, i) => {
        expect([1, 2, 3]).toContain(c.double)
        // Two decimals at most, wherever the ladder stands.
        for (let rung = 0; rung < (n.ladder?.rungs ?? 1); rung++)
          expect(Number.isInteger(amount(n, i, { at: [0, 0], rung }) * 4), n.id).toBe(true)
      })
      expect(n.cultures.length).toBe(n.level === 4 ? 2 : 1)
      if (n.level === 4) expect(n.cultures[0]?.double).not.toBe(n.cultures[1]?.double)
    }
  })

  it('CR-31: thinking in a straight line never gets there', () => {
    for (const n of all)
      n.cultures.forEach((c, i) => {
        const start = n.need / 2 ** c.halvings
        // The same number off for each doubling: what the first halving takes, or what the flask holds.
        for (const off of [n.need / 2, start]) {
          const doublings = (n.need - start) / off
          expect(doublings, n.id).not.toBe(c.halvings)
          const at = n.dueAt - doublings * c.double - c.wait
          if (!n.ladder && Number.isInteger(at) && at >= 0)
            expect(judge(n, i, { at: n.cultures.map(() => at), rung: 0 }), n.id).not.toBe('right')
        }
        // As many times less as there are halvings, or twice that many, or as there are notches.
        if (n.ladder)
          for (const less of [c.halvings, 2 * c.halvings, n.dueAt])
            expect(n.need / less, n.id).not.toBe(start)
        // The wait forgotten.
        if (c.wait)
          expect(judge(n, i, { at: [n.dueAt - c.halvings * c.double], rung: 0 })).toBe('less')
      })
  })

  it('CR-36: yesterday’s curve gives the doubling time away, once it is read, and nothing else', () => {
    expect(curveOf(60, 2)).toEqual([60, 85, 120, 170, 240])
    for (const n of ROUNDS.pool(3)) {
      const y = n.yesterday
      if (!y) throw new Error(n.id)
      const { readings } = y
      expect(y.from + readings.length).toBeLessThanOrEqual(n.dueAt)
      expect(Math.max(...readings)).toBeLessThan(bracket(n.need)[0])
      expect(readings).not.toContain(amount(n, 0, answer(n)))
      expect(new Set(readings).size).toBe(readings.length)
      // Exactly twice as much is always that many notches on, and never any other number of them.
      const twice = readings.flatMap((a, i) =>
        readings.flatMap((b, j) => (b === 2 * a ? [j - i] : [])),
      )
      expect(new Set(twice), n.id).toEqual(new Set([n.cultures[0]?.double]))
    }
    for (const level of [1, 2, 4, 5] as const)
      expect(ROUNDS.pool(level).every((n) => n.yesterday === null)).toBe(true)
  })

  it('CR-34: gets harder with each one right, and easier again after a miss', () => {
    for (const level of LEVELS) {
      // The round before says how far it has come: a step on from there, once that was right.
      const easy = ROUNDS.among(level, 0, null)
      const after = (from: typeof easy, climb = 3) => ROUNDS.among(level, climb, from[0]?.id ?? '')
      const more = after(easy)
      const most = after(more)
      const still = after(most)
      expect(after(most, 0)).toBe(easy)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      for (const some of [easy, more, most]) {
        expect(some.length).toBeGreaterThan(30)
        expect(some.every((n) => ROUNDS.pool(level).includes(n))).toBe(true)
      }
      const long = (ns: typeof easy): number =>
        ns.reduce(
          (s, n) => s + n.cultures.reduce((q, c) => q + c.halvings * c.double + c.wait, 0),
          0,
        ) / ns.length
      expect(long(more)).toBeGreaterThan(long(easy))
      expect(long(most)).toBeGreaterThan(long(easy))
      expect(still).toBe(most)
      expect(easy.every((n) => n.notch === 30)).toBe(true)
      expect(most.every((n) => n.notch < 30)).toBe(true)
    }
    // As a player meets them: a level's first round, whatever came of it, and then an easy one.
    const met: string[] = []
    for (const level of LEVELS)
      for (const right of [true, false]) {
        const random = seededRandom(level)
        const was = { ...freshShop(), level, met: LEVELS.filter((l) => l < level) }
        const opened = nextPlay(was, ROUNDS, random)
        expect(opened.fixed).toBe(true)
        let s: ShopState = finish(was, opened, right, true).state
        for (let i = 0; i < 3 && s.level === level; i++) {
          const play = nextPlay(s, ROUNDS, random)
          const easy = ROUNDS.among(level, 0, null)
          const more = ROUNDS.among(level, 1, easy[0]?.id ?? null)
          const step = [easy, more].findIndex((ns) => ns.some((n) => n.id === play.id))
          if (step !== [0, 1, -1][i]) met.push(`${String(level)} ${String(right)} ${String(i)}`)
          s = finish(s, play, true, true).state
        }
      }
    expect(met).toEqual([])
    // And over thousands of rounds.
    const random = seededRandom(11)
    let s: ShopState = freshShop()
    const seen = new Set<string>()
    for (let i = 0; i < 6000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      const n = roundOf(ROUNDS, play)
      if (!n) throw new Error(play.id)
      if (!play.fixed) expect(ROUNDS.among(s.level, s.climb, s.lastId).includes(n)).toBe(true)
      expect(play.id).not.toBe(s.lastId)
      seen.add(play.id)
      s = finish(s, play, random() < 0.62, true).state
    }
    expect(seen.size).toBeGreaterThan(600)
  })

  it('CR-49: no lesson’s number is a round’s', () => {
    // 20 and 40 are only ever read off the lesson's curve together with 14 and 28.
    for (const n of all) {
      n.cultures.forEach((_, i) => {
        for (let rung = 0; rung < (n.ladder?.rungs ?? 1); rung++)
          expect([3, 6, 12, 24, 14, 28]).not.toContain(amount(n, i, { at: [0, 0], rung }))
      })
      expect(n.notch).not.toBe(60)
      for (const v of [14, 28]) expect(n.yesterday?.readings ?? []).not.toContain(v)
    }
  })
})

describe('marks (CR-03, CR-40)', () => {
  it('snap to a halving that is near, and to a sixteenth otherwise', () => {
    const n = first(2)
    const u = 224 / 1660
    expect([800, 400, 200, 100].map((v) => snap(n, u, v * u))).toEqual([800, 400, 200, 100])
    expect(snap(n, u, 780 * u)).toBe(800)
    expect(snap(n, u, 610 * u)).toBe(600)
    expect(snap(n, u, 1e4)).toBe(1600)
    for (const v of heights(n).filter((h) => isHalving(n, h)))
      expect(snap(n, u, reach(n, u, v)), String(v)).toBe(v)
    // Low down each halving is as far from the next as a finger can tell, on under the bottom line.
    const lows = [100, 50, 25, 12.5, 6.25].map((v) => reach(n, u, v))
    lows.slice(1).forEach((y, i) => {
      expect((lows[i] ?? 0) - y).toBeGreaterThanOrEqual(10.9)
    })
    expect(snap(n, u, 1)).toBe(50)
    expect(snap(n, u, -200)).toBe(6.25)
  })

  it('go up and down by keys, by halvings too, and stop at either end', () => {
    const n = first(1)
    expect(step(n, null, 1)).toBe(800)
    expect(step(n, 800, -1)).toBe(750)
    expect(step(n, 750, 1)).toBe(800)
    expect(step(n, 800, -1, true)).toBe(400)
    expect(step(n, 750, -1, true)).toBe(400)
    expect(step(n, 1600, 1)).toBe(1600)
    expect(step(n, 12.5, -1)).toBe(12.5)
    for (const m of all) expect(heights(m).every((v) => Number.isInteger(v * 4))).toBe(true)
  })

  it('are one to a notch, in order', () => {
    let lot = withMark([], 5, 100)
    lot = withMark(lot, 3, 50)
    lot = withMark(lot, 5, 200)
    expect(lot).toEqual([
      { notch: 3, value: 50 },
      { notch: 5, value: 200 },
    ])
    expect(markAt(withMark(lot, 5, null), 5)).toBeNull()
  })
})

describe('what is kept (CR-60)', () => {
  it('comes back as it was, for every round', () => {
    for (const n of all) {
      const some = settings(n)
      for (const set of [some[0], some.at(-1), answer(n)]) {
        if (!set) continue
        const work: Work = {
          ...set,
          marks: n.cultures.map((_, i) => [{ notch: i + 1, value: n.need / 4 }]),
          last: null,
        }
        expect(restore(n, JSON.parse(JSON.stringify(work)))).toEqual(work)
      }
    }
  })

  it('takes anything at all, and leaves out what doesn’t fit', () => {
    const n = first(1)
    const start = fresh(n)
    for (const x of [null, 0, 'x', [], {}, { at: 'x' }, { at: [99], rung: 0 }, { at: [1.5] }])
      expect(restore(n, x)).toEqual(start)
    const odd = restore(n, {
      at: [3],
      rung: 0,
      marks: [
        [{ notch: 8, value: 400 }, { notch: 2, value: 401 }, { notch: 2, value: 100 }, 7],
        [{ notch: 1, value: 100 }],
      ],
      last: { at: [4], rung: 0 },
    })
    // Not on the last notch, not at a height a mark can't have; and what was right was never a miss.
    expect(odd).toEqual({ at: [3], rung: 0, marks: [[{ notch: 2, value: 100 }]], last: null })
    expect(restore(first(2), { at: [3], rung: 1 })).toEqual(fresh(first(2)))
    expect(restore(first(2), { at: [0], rung: 5 })).toEqual(fresh(first(2)))
  })

  it('CR-39: Again after a miss has the flask where it was left, and the miss beside it', () => {
    const n = first(1)
    const miss: Work = { at: [6], rung: 0, marks: [[{ notch: 6, value: 200 }]], last: null }
    expect(again(n, miss)).toEqual({ ...miss, last: { at: [6], rung: 0 } })
    expect(again(n, { ...miss, at: [4] })).toBeNull()
  })
})

describe('what it says (§10)', () => {
  it('CR-46: says in the words of the spec what comes of every way to set every round', () => {
    const lines = new Set<string>(Object.values(words.RESULT))
    const bad: string[] = []
    for (const n of all)
      for (const s of settings(n)) {
        const line = words.lineFor(n, s)
        const right = isRight(n, s)
        // Of one flask it says the round's own amount.
        const own =
          right && n.level !== 4 ? `Yes. ${written(n.need)} million, right on time.` : null
        if ((own ? line !== own : !lines.has(line)) || line.startsWith('Yes') !== right)
          bad.push(`${n.id} ${JSON.stringify(s)}: ${line}`)
        if (halvings(n, 0, s) < 1) bad.push(n.id)
      }
    expect(bad).toEqual([])
  })

  it('CR-45: the goal says how many, by when, and how many there are to start with', () => {
    const says = (level: Level) => spoken(words.goalOf(first(level), fresh(first(level))))
    expect(LEVELS.map(says)).toEqual([
      'Grow 50 million cells into 800 million by 8:00.',
      'Reach 800 million cells by 8:00, starting at 5:00.',
      'Grow 100 million cells into 800 million by 8:00.',
      'Grow A and B into 800 million cells each by 8:00.',
      'Grow 50 million cells into 800 million by 8:00.',
    ])
    for (const n of all) {
      const goal = words.goalOf(n, fresh(n))
      expect(spoken(goal)).toContain(`by ${clock(n.due)}`)
      // CR-04: every number on its chip has the color it has everywhere: what is needed is gold.
      const chips = goal.flatMap((b) => (typeof b === 'string' ? [] : [[b.chip, b.fill]]))
      const need = [written(n.need), GOLD]
      expect(chips).toEqual(
        n.level === 2 || n.level === 4 ? [need] : [[written(amount(n, 0, fresh(n))), START], need],
      )
    }
  })

  it('CR-50: what there is to know about a flask is how many it holds, how fast they double and any wait', () => {
    const says = (level: Level, i = 0, known = true) => {
      const n = first(level)
      return words.factsOf(n, i, fresh(n), known).map(spoken)
    }
    expect(says(1)).toEqual(['50 million to start', 'doubles every 30 min'])
    expect(says(2)).toEqual(['100 million at 5:00', 'doubles every 30 min'])
    expect(says(3, 0, false)).toEqual(['100 million to start', 'doubles every ? min'])
    expect(says(3)).toEqual(['100 million to start', 'doubles every 60 min'])
    expect(says(4, 1)).toEqual(['100 million to start', 'doubles every 60 min'])
    expect(says(5)).toEqual([
      '50 million to start',
      'wakes up in 60 min',
      'then doubles every 30 min',
    ])
    for (const n of all)
      n.cultures.forEach((c, i) => {
        const chips = words
          .factsOf(n, i, fresh(n), true)
          .flat()
          .flatMap((b) => (typeof b === 'string' ? [] : [[b.chip, b.fill]]))
        expect(chips, n.id).toEqual([
          [written(amount(n, i, fresh(n))), START],
          ...(c.wait ? [[String(c.wait * n.notch), WAKE]] : []),
          [String(c.double * n.notch), DOUBLE],
        ])
      })
  })
})
