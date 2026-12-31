// specs/stalls/w09-rumor-mill.md §2 to §6, and HS-12 to HS-16 of w09-hollow-shops.md: the two ways, the rounds, what is kept and
// every word.
import { describe, expect, it } from 'vitest'
import {
  aheadFrom,
  better,
  comparedOn,
  curve,
  daysAround,
  graphOf,
  isRight,
  LATEST,
  reached,
  resultOf,
  rowsOf,
  wayOf,
  type Way,
} from '../../src/stalls/rumor-mill/reach.ts'
import {
  EVENTS,
  isFirstEver,
  MOST,
  MOST_PICKED,
  ROUNDS,
  type DayJob,
  type Job,
  type SendJob,
} from '../../src/stalls/rumor-mill/rounds.ts'
import {
  again,
  cardOf,
  firstMove,
  fresh,
  moveDay,
  pass,
  pickDay,
  ready,
  restore,
  send,
  type Card,
  type Work,
} from '../../src/stalls/rumor-mill/work.ts'
import * as words from '../../src/stalls/rumor-mill/words.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { finish, freshShop, nextPlay, type ShopState } from '../../src/stalls/shop/state.ts'

const SENDS = [1, 2, 3, 4] as const
const pool = (level: Level): readonly Job[] => ROUNDS.pool(level)
const all = LEVELS.flatMap(pool)
const isSend = (j: Job): j is SendJob => j.kind === 'send'
const isDay = (j: Job): j is DayJob => j.kind === 'day'
const sends = all.filter(isSend)
const days = all.filter(isDay)
const first = (level: Level): Job => {
  const job = pool(level).find((j) => j.id === ROUNDS.fixed[level])
  if (!job) throw new Error('no first round')
  return job
}
const sent = (to: readonly Card[]): Work => ({
  kind: 'send',
  cards: [to.flatMap((c, i) => (c === 0 ? [i] : [])), to.flatMap((c, i) => (c === 1 ? [i] : []))],
})
const on = (day: number): Work => ({ kind: 'day', day })
/** Every way to send four events. */
const SIXTEEN = Array.from({ length: 16 }, (_, k) =>
  [0, 1, 2, 3].map((i): Card => ((k >> i) & 1 ? 1 : 0)),
)
const works = (job: Job): Work[] =>
  isSend(job) ? SIXTEEN.map(sent) : Array.from({ length: job.last }, (_, i) => on(i + 1))
/** By the numbers alone, in another way than the game works them out. */
const exact = (w: Way, day: number): bigint =>
  w.kind === 'adds'
    ? BigInt(w.start) + BigInt(w.by) * BigInt(day - w.on)
    : BigInt(w.start) * BigInt(w.by) ** BigInt(day - w.on)
const answer = (job: Job): Work =>
  isSend(job)
    ? sent(job.events.map((e) => (exact(job.ways[1], e.day) > exact(job.ways[0], e.day) ? 1 : 0)))
    : on(job.ahead)
const sorted = (job: SendJob): number[] => job.events.map((e) => e.day).sort((a, b) => a - b)
const byFlyer = (job: SendJob): number => job.events.filter((e) => e.day < job.ahead).length
const steps = (level: Level): (readonly Job[])[] => {
  const easy = ROUNDS.among(level, 0, null)
  const more = ROUNDS.among(level, 1, easy[0]?.id ?? '')
  return [easy, more, ROUNDS.among(level, 2, more[0]?.id ?? '')]
}

describe('the two ways (RM-01, RM-20, HS-16)', () => {
  it('are worked out exactly, on every day of every round', () => {
    const bad: string[] = []
    for (const j of all)
      for (const w of j.ways)
        for (let d: number = w.on; d <= (isDay(j) ? j.last : Math.max(...sorted(j))); d++) {
          const v = reached(w, d)
          if (BigInt(v) !== exact(w, d) || Math.abs(curve(w, d) / (v || 1) - (v ? 1 : 0)) > 1e-9)
            bad.push(`${j.id} day ${String(d)}`)
        }
    expect(bad).toEqual([])
  })

  it('never are level on any day, and the one that multiplies gets ahead once, for good', () => {
    const bad: string[] = []
    for (const j of all) {
      const [a, m] = [wayOf(j, 'adds'), wayOf(j, 'multiplies')]
      const signs = Array.from({ length: LATEST }, (_, i) => exact(m, i + 1) - exact(a, i + 1))
      if (signs.some((s) => s === 0n)) bad.push(`level: ${j.id}`)
      if (signs.some((s, i) => (i + 1 >= j.ahead ? s < 0n : i + 1 === j.ahead - 1 && s > 0n)))
        bad.push(`crossing: ${j.id}`)
      // Where both rules are given it is behind from the first day on.
      if (j.level !== 3 && signs.some((s, i) => i + 1 < j.ahead && s > 0n)) bad.push(j.id)
    }
    expect(bad).toEqual([])
    const way = (kind: Way['kind'], start: number, by: number): Way => ({ kind, start, by, on: 0 })
    expect(aheadFrom(way('adds', 0, 200), way('multiplies', 10, 2))).toBe(8)
    // Level on a day, never behind, and still behind on day 20.
    expect(aheadFrom(way('adds', 0, 40), way('multiplies', 10, 2))).toBeNull()
    expect(aheadFrom(way('adds', 0, 1), way('multiplies', 10, 2))).toBeNull()
    expect(aheadFrom(way('adds', 0, 10_000_000), way('multiplies', 10, 2))).toBeNull()
  })
})

describe('the rounds (§4)', () => {
  it('RM-25: each level’s first round is the spec’s, and so is what is right', () => {
    const says = SENDS.map((level) => {
      const j = first(level)
      if (!isSend(j)) throw new Error('not that kind')
      const post = j.ways[0].kind === 'multiplies' ? 0 : 1
      const d = sorted(j)
      return [
        j.ways.map((w) => [w.kind, w.start, w.by, w.on]),
        d,
        d.filter((x) => better(j, x) === post),
      ]
    })
    expect(says).toEqual([
      [
        [
          ['adds', 0, 200, 0],
          ['multiplies', 10, 2, 0],
        ],
        [3, 6, 8, 10],
        [8, 10],
      ],
      [
        [
          ['adds', 500, 200, 0],
          ['multiplies', 10, 2, 0],
        ],
        [4, 7, 8, 11],
        [8, 11],
      ],
      [
        [
          ['adds', 100, 100, 1],
          ['multiplies', 15, 2, 1],
        ],
        [4, 6, 7, 9],
        [7, 9],
      ],
      [
        [
          ['adds', 0, 10_000, 0],
          ['multiplies', 10, 2, 0],
        ],
        [9, 13, 14, 17],
        [14, 17],
      ],
    ])
    expect(first(3).ways.map((w) => words.tableOf(w).map((t) => t.text))).toEqual([
      ['100', '200', '300'],
      ['15', '30', '60'],
    ])
    const five = first(5)
    expect(five).toMatchObject({ kind: 'day', last: 14, ahead: 11 })
    expect(five.ways.map((w) => [w.start, w.by])).toEqual([
      [1000, 500],
      [5, 2],
    ])
    expect(isFirstEver(first(1))).toBe(true)
    expect(all.filter(isFirstEver)).toHaveLength(1)
  })

  it('have ids of their own, and the same ones every time', () => {
    for (const level of LEVELS) {
      expect(pool(level)).toBe(pool(level))
      expect(pool(level)).toHaveLength(181)
      expect(pool(level).every((j) => j.level === level)).toBe(true)
    }
    expect(new Set(all.map((j) => j.id)).size).toBe(all.length)
  })

  it('have one right answer each, and every other says what the spec says it does', () => {
    const bad: string[] = []
    for (const j of all) {
      const right = works(j).filter((w) => isRight(j, w))
      if (JSON.stringify(right) !== JSON.stringify([answer(j)])) bad.push(j.id)
      for (const w of works(j)) {
        const result = resultOf(j, w)
        if (isDay(j)) {
          const d = w.kind === 'day' ? (w.day ?? 0) : 0
          const is = d === j.ahead ? 'right' : d < j.ahead ? 'before' : 'after'
          if (result !== is) bad.push(`${j.id} day ${String(d)}`)
          continue
        }
        const off = j.events.filter((_, i) => cardOf(w, i) !== cardOf(answer(j), i))
        const late = off.some((e) => e.day >= j.ahead)
        const early = off.some((e) => e.day < j.ahead)
        const is = late ? (early ? 'both' : 'late') : early ? 'early' : 'right'
        if (result !== is) bad.push(`${j.id} ${JSON.stringify(w)}`)
      }
    }
    expect(bad).toEqual([])
    // One step either side of the answer.
    for (const j of days) {
      expect([-1, 0, 1].map((by) => resultOf(j, on(j.ahead + by)))).toEqual([
        'before',
        'right',
        'after',
      ])
    }
  })

  it('RM-20: four different days each, some for each way, in no order, with counts to be read', () => {
    for (const j of sends) {
      const d = sorted(j)
      expect(new Set(d).size, j.id).toBe(4)
      expect(Math.min(...d), j.id).toBeGreaterThanOrEqual(j.level === 3 ? 4 : 2)
      expect(Math.max(...d), j.id).toBeLessThanOrEqual(LATEST)
      expect([1, 2, 3], j.id).toContain(byFlyer(j))
      const lie = j.events.map((e) => e.day)
      expect(lie, j.id).not.toEqual(d)
      expect(lie, j.id).not.toEqual([...d].reverse())
      expect(new Set(j.events.map((e) => e.what)).size, j.id).toBe(4)
      for (const e of j.events) {
        const [a, b] = j.ways.map((w) => reached(w, e.day)) as [number, number]
        expect(Math.max(a, b), j.id).toBeLessThanOrEqual(MOST)
        expect(Math.abs(a - b) * 20, j.id).toBeGreaterThanOrEqual(Math.max(a, b))
      }
    }
  })

  it('RM-21 to RM-23: the numbers of each level', () => {
    for (const j of all) {
      const [a, m] = [wayOf(j, 'adds'), wayOf(j, 'multiplies')]
      expect([2, 3]).toContain(m.by)
      if (j.level === 3) {
        expect(j.ways.map((w) => w.on)).toEqual([1, 1])
        continue
      }
      expect(j.ways.map((w) => [w.kind, w.on])).toEqual([
        ['adds', 0],
        ['multiplies', 0],
      ])
      expect([2, 5, 10, 20]).toContain(m.start)
      const range = (v: number, low: number, high: number): boolean => v >= low && v <= high
      const small = range(a.by, 50, 600)
      const huge = range(a.by, 1000, 20_000)
      if (j.level === 1) expect(small && a.start === 0, j.id).toBe(true)
      if (j.level === 2) expect(small && range(a.start, 200, 2000), j.id).toBe(true)
      if (j.level === 4) expect(huge && a.start === 0, j.id).toBe(true)
      if (j.level === 5)
        expect(
          (small && (a.start === 0 || range(a.start, 200, 2000))) || (huge && a.start === 0),
        ).toBe(true)
    }
  })

  it('RM-22: level 3’s tables, where only the third day tells the two apart', () => {
    const three = pool(3)
    const day = (j: Job, kind: Way['kind'], d: number): number => reached(wayOf(j, kind), d)
    // Both grow by the same factor from day 1 to day 2.
    const alike = three.filter(
      (j) =>
        day(j, 'adds', 2) * day(j, 'multiplies', 1) === day(j, 'multiplies', 2) * day(j, 'adds', 1),
    )
    expect(alike.length / three.length).toBeGreaterThan(0.4)
    // The table shows the one that adds as a sum and the other as a product, and never both ways.
    for (const j of three)
      for (const w of j.ways) {
        const [a, b, c] = [1, 2, 3].map((d) => reached(w, d)) as [number, number, number]
        expect(c - b === b - a, j.id).toBe(w.kind === 'adds')
        expect(b * b === a * c, j.id).toBe(w.kind === 'multiplies')
      }
    // Which card it is, and which begins with fewer, doesn't say which one multiplies.
    const second = three.filter((j) => j.ways[1].kind === 'multiplies').length / three.length
    expect(second).toBeGreaterThan(0.45)
    expect(second).toBeLessThan(0.55)
    const fewer = three.filter((j) => day(j, 'multiplies', 1) < day(j, 'adds', 1)).length
    expect(fewer / three.length).toBeLessThan(0.85)
  })

  it('RM-24: level 5’s day is never on the first two notches or the last, nor often the same', () => {
    const at = new Map<string, number>()
    for (const j of days) {
      expect([14, 20]).toContain(j.last)
      expect(j.ahead, j.id).toBeGreaterThan(2)
      expect(j.ahead, j.id).toBeLessThan(j.last)
      expect(Math.max(...j.ways.map((w) => reached(w, j.last))), j.id).toBeLessThanOrEqual(
        MOST_PICKED,
      )
      for (const k of [
        String(j.last),
        `${String(j.last)} ${String(j.ahead)}`,
        `any ${String(j.ahead)}`,
      ])
        at.set(k, (at.get(k) ?? 0) + 1)
    }
    const often = (k: string): number => at.get(k) ?? 0
    expect(Math.min(often('14'), often('20')) / days.length).toBeGreaterThan(0.35)
    const best = Math.max(...[...at].filter(([k]) => k.includes(' ')).map(([, n]) => n))
    expect(best / days.length).toBeLessThan(0.15)
    // So many notches from the end, or a part of the way along, is no better.
    for (const guess of [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => (j: DayJob) => j.last - n),
      ...[0.4, 0.5, 0.6, 0.7, 0.8].map((k) => (j: DayJob) => Math.round(j.last * k)),
    ])
      expect(days.filter((j) => guess(j) === j.ahead).length / days.length).toBeLessThan(0.2)
  })

  it('RM-26, HS-14: come closer to the crossing with each one right, and go back after a miss', () => {
    for (const level of LEVELS) {
      const [easy = [], more = [], most = []] = steps(level)
      for (const some of [easy, more, most]) {
        expect(some).toHaveLength(60)
        expect(some.every((j) => pool(level).includes(j))).toBe(true)
      }
      expect(new Set([...easy, ...more, ...most]).size).toBe(180)
      expect(ROUNDS.among(level, 5, most[0]?.id ?? '')).toBe(most)
      expect(ROUNDS.among(level, 0, most[0]?.id ?? '')).toBe(easy)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      if (level === 5) continue
      const next = (j: Job): number =>
        isSend(j) ? j.events.filter((e) => e.day === j.ahead || e.day === j.ahead - 1).length : -1
      expect(easy.every((j) => next(j) === 0)).toBe(true)
      expect(more.every((j) => next(j) === 1)).toBe(true)
      expect(most.every((j) => next(j) === 2)).toBe(true)
      expect(next(first(level))).toBeGreaterThan(0)
    }
    const [plain = [], head = [], huge = []] = steps(5)
    const adds = (j: Job): Way => wayOf(j, 'adds')
    expect(plain.every((j) => adds(j).start === 0 && adds(j).by <= 600)).toBe(true)
    expect(head.every((j) => adds(j).start > 0)).toBe(true)
    expect(huge.every((j) => adds(j).by >= 1000)).toBe(true)
  })

  it('are drawn without end, never one twice running', () => {
    const random = seededRandom(5)
    let s: ShopState = freshShop()
    const seen = new Set<string>()
    for (let i = 0; i < 4000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      expect(play.id).not.toBe(s.lastId)
      seen.add(play.id)
      s = finish(s, play, random() < 0.62, true).state
    }
    expect(seen.size).toBeGreaterThan(500)
  })
})

describe('no giveaway (HS-15, RM-20)', () => {
  /** How many of the four, from the soonest on, to send by flyer. */
  type Guess = (days: readonly number[]) => number
  const gaps = (d: readonly number[]): number[] => d.slice(1).map((v, i) => v - (d[i] ?? 0))
  const upTo =
    (at: (d: readonly number[]) => number): Guess =>
    (d) =>
      d.filter((v) => v <= at(d)).length
  const GUESSES: Readonly<Record<string, Guess>> = {
    'all by flyer': () => 4,
    'all by post': () => 0,
    'only the soonest by flyer': () => 1,
    'two and two': () => 2,
    'only the latest by post': () => 3,
    'cut at the widest gap': (d) => gaps(d).indexOf(Math.max(...gaps(d))) + 1,
    'cut at the last widest gap': (d) => gaps(d).lastIndexOf(Math.max(...gaps(d))) + 1,
    'cut at the narrowest gap': (d) => gaps(d).indexOf(Math.min(...gaps(d))) + 1,
    'cut at the last narrowest gap': (d) => gaps(d).lastIndexOf(Math.min(...gaps(d))) + 1,
    'cut half way from the first to the last': upTo((d) => ((d[0] ?? 0) + (d[3] ?? 0)) / 2),
    'cut at the average day': upTo((d) => d.reduce((s, v) => s + v, 0) / 4),
  }
  const wins = (jobs: readonly SendJob[], guess: Guess): number =>
    jobs.filter((j) => guess(sorted(j)) === byFlyer(j)).length / jobs.length

  it('one, two or three of the four go by post about as often', () => {
    for (const level of SENDS) {
      const jobs = pool(level).filter(isSend)
      for (const n of [1, 2, 3])
        expect(Math.abs(wins(jobs, () => n) - 1 / 3), String(level)).toBeLessThan(0.02)
    }
  })

  it('the days alone never say it, whatever the rule of thumb', () => {
    for (const level of SENDS) {
      const jobs = pool(level).filter(isSend)
      for (const [name, guess] of Object.entries(GUESSES)) {
        expect(wins(jobs, guess), `${String(level)}: ${name}`).toBeLessThan(0.4)
        // Nor among only the easier or the harder of them.
        for (const some of steps(level))
          expect(wins(some.filter(isSend), guess), `${String(level)}: ${name}`).toBeLessThan(0.55)
      }
    }
  })

  it('nor does one day of the calendar, even the best there is, or the best for doubling and for tripling', () => {
    for (const level of SENDS) {
      const jobs = pool(level).filter(isSend)
      const right = (some: readonly SendJob[]): number =>
        Math.max(
          ...Array.from(
            { length: LATEST },
            (_, t) =>
              some.filter((j) => j.events.every((e) => e.day < t === e.day < j.ahead)).length,
          ),
        )
      const times = (by: number): SendJob[] => jobs.filter((j) => wayOf(j, 'multiplies').by === by)
      expect(right(jobs) / jobs.length, String(level)).toBeLessThan(0.4)
      expect((right(times(2)) + right(times(3))) / jobs.length, String(level)).toBeLessThan(0.5)
    }
  })

  it('nor where a ticket lies, nor what is on it', () => {
    const late = (e: { day: number }, j: SendJob): boolean => e.day >= j.ahead
    for (const i of [0, 1, 2, 3]) {
      const n = sends.filter((j) => j.events.slice(i, i + 1).some((e) => late(e, j))).length
      expect(Math.abs(n / sends.length - 0.5)).toBeLessThan(0.08)
    }
    for (const what of EVENTS) {
      const mine = sends.flatMap((j) =>
        j.events.filter((e) => e.what === what).map((e) => late(e, j)),
      )
      expect(Math.abs(mine.filter(Boolean).length / mine.length - 0.5), what).toBeLessThan(0.12)
    }
  })

  it('and doubling thought of as adding, or as times two, never gets there', () => {
    for (const j of sends) {
      const [a, m] = [wayOf(j, 'adds'), wayOf(j, 'multiplies')]
      // As if the post added what it adds on its first day, every day.
      const straight = (d: number): number => m.start + m.start * (m.by - 1) * (d - m.on)
      const thinks = j.events.map((e) => straight(e.day) > reached(a, e.day))
      expect(thinks, j.id).not.toEqual(j.events.map((e) => e.day >= j.ahead))
    }
  })
})

describe('what is shown (RM-10, RM-11, RM-24)', () => {
  it('the paper of the first round, right and with a miss of each kind', () => {
    const j = first(1)
    if (!isSend(j)) throw new Error('not that kind')
    const paper = (w: Work): unknown[] => rowsOf(j, w).map((r) => [r.day, r.card, r.text, r.most])
    expect(paper(answer(j))).toEqual([
      [3, 0, '600', true],
      [6, 0, '1,200', true],
      [8, 1, '2,560', true],
      [10, 1, '10,240', true],
    ])
    const all0 = sent([0, 0, 0, 0])
    expect(paper(all0).slice(2)).toEqual([
      [8, 0, '1,600', false],
      [10, 0, '2,000', false],
    ])
    expect(rowsOf(j, all0).map((r) => r.otherText)).toEqual(['80', '640', '2,560', '10,240'])
    expect(rowsOf(j, fresh(j))).toEqual([])
    expect(words.lineFor(j, all0)).toBe(words.RESULT.late)
    expect(words.lineFor(j, sent([1, 1, 1, 1]))).toBe(words.RESULT.early)
    expect(words.lineFor(j, sent([1, 0, 0, 1]))).toBe(words.RESULT.both)
  })

  it('the graph has the crossing in sight, and says how far the post went where it leaves the top', () => {
    const j = first(1)
    expect(graphOf(j, answer(j))).toEqual({
      from: 0,
      to: 10,
      drawn: 10,
      top: 2688,
      marks: [
        { at: 1000, text: '1,000' },
        { at: 2000, text: '2,000' },
      ],
      over: { day: 10, text: '10,240' },
    })
    for (const r of all)
      for (const w of works(r)) {
        const g = graphOf(r, w)
        const flyers = reached(wayOf(r, 'adds'), g.to)
        const passing = reached(wayOf(r, 'multiplies'), r.ahead)
        const bad =
          g.top <= flyers ||
          g.top <= passing ||
          g.marks.length < 2 ||
          g.marks.length > 5 ||
          g.drawn > g.to ||
          (g.over !== null) !== reached(wayOf(r, 'multiplies'), g.drawn) > g.top
        if (bad) throw new Error(`${r.id} ${JSON.stringify(g)}`)
      }
  })

  it('at level 5 both numbers on the day and the day before, and no line past a day that missed', () => {
    const j = first(5)
    expect(daysAround(11).map((d) => comparedOn(j, d))).toEqual([
      { day: 10, flyers: '6,000', post: '5,120', ahead: 'flyers' },
      { day: 11, flyers: '6,500', post: '10,240', ahead: 'post' },
    ])
    expect(daysAround(1)).toEqual([1])
    expect([4, 11, 13].map((d) => graphOf(j, on(d)).drawn)).toEqual([4, 14, 13])
  })
})

describe('what the player does, and what is kept', () => {
  it('RM-02: a ticket goes to a card, to the other one, and back', () => {
    const j = first(1)
    let w = fresh(j)
    expect(ready(j, w)).toBe(false)
    w = send(j, w, 2, 0)
    w = send(j, w, 0, 0)
    expect(w).toEqual({ kind: 'send', cards: [[2, 0], []] })
    expect(send(j, w, 2, 0)).toBe(w)
    expect(send(j, w, 9, 0)).toBe(w)
    w = send(j, w, 2, 1)
    expect([0, 1, 2, 3].map((i) => cardOf(w, i))).toEqual([0, null, 1, null])
    expect(send(j, w, 2, null)).toEqual({ kind: 'send', cards: [[0], []] })
    // RM-41: on to the next way with each press.
    const presses = [1, 2, 3].reduce<Work[]>((l) => [...l, pass(j, l.at(-1) ?? fresh(j), 1)], [])
    expect(presses.map((p) => cardOf(p, 1))).toEqual([0, 1, null])
    // Every card has room for all four, and Submit is live then.
    expect(ready(j, sent([1, 1, 1, 1]))).toBe(true)
    expect(pickDay(j, w, 3)).toBe(w)
  })

  it('RM-24: the day slides between its ends, and is picked once it has been moved', () => {
    const j = first(5)
    const w = fresh(j)
    expect(ready(j, w)).toBe(false)
    expect(moveDay(j, w, -1)).toEqual(on(1))
    expect(moveDay(j, w, 1)).toEqual(on(2))
    expect(ready(j, pickDay(j, w, 1))).toBe(true)
    expect(pickDay(j, w, 99)).toEqual(on(14))
    expect(pickDay(j, w, 7.4)).toEqual(on(7))
    expect(pickDay(j, w, NaN)).toBe(w)
    expect(send(j, w, 0, 1)).toBe(w)
    expect(firstMove(j, w)).toBeNull()
  })

  it('HS-13: the hand always shows a move that is right', () => {
    const j = first(1)
    let w = fresh(j)
    for (let i = 0; i < 4; i++) {
      const move = firstMove(j, w)
      if (!move) throw new Error('no move')
      w = send(j, w, move.event, move.card)
    }
    expect(isRight(j, w)).toBe(true)
    expect(firstMove(j, w)).toBeNull()
  })

  it('HS-12: Again after a miss has it as it was left, and after a right one starts over', () => {
    for (const j of all) {
      expect(again(j, answer(j))).toBeNull()
      const miss = works(j).find((w) => !isRight(j, w))
      expect(miss && again(j, miss)).toBe(miss)
    }
  })

  it('comes back as it was, for every round', () => {
    const bad = all.filter((j) =>
      [fresh(j), ...works(j)].some(
        (w) => JSON.stringify(restore(j, JSON.parse(JSON.stringify(w)))) !== JSON.stringify(w),
      ),
    )
    expect(bad).toEqual([])
    const j = first(1)
    expect(restore(j, { kind: 'send', cards: [[3], [0]] })).toEqual({
      kind: 'send',
      cards: [[3], [0]],
    })
  })

  it('takes anything at all, and starts fresh where it doesn’t fit', () => {
    const junk: unknown[] = [null, undefined, 0, 1.5, NaN, 'x', '', true, [], [1], {}, () => 0]
    const odd: unknown[] = [
      { kind: 'send' },
      { kind: 'send', cards: null },
      { kind: 'send', cards: [[0]] },
      { kind: 'send', cards: [[0], 'x'] },
      { kind: 'send', cards: [[0], [0]] },
      { kind: 'send', cards: [[4], []] },
      { kind: 'send', cards: [[0.5], [-1]] },
      { kind: 'send', cards: [[], [], []] },
      { kind: 'day' },
      { kind: 'day', day: 0 },
      { kind: 'day', day: 21 },
      { kind: 'day', day: 2.5 },
      { kind: 'day', day: '3' },
    ]
    for (const level of LEVELS)
      for (const x of [...junk, ...odd])
        expect(restore(first(level), x)).toEqual(fresh(first(level)))
    // Another kind of round's work.
    expect(restore(first(1), on(3))).toEqual(fresh(first(1)))
    expect(restore(first(5), sent([0, 1, 0, 1]))).toEqual(fresh(first(5)))
    // Another round's day, past the end of this one's slider.
    expect(restore(first(5), on(18))).toEqual(fresh(first(5)))
  })
})

describe('the words (§3 to §6)', () => {
  const texts = (o: object): string[] =>
    Object.values(o).flatMap((v: unknown) =>
      typeof v === 'string' ? [v] : typeof v === 'object' && v !== null ? texts(v) : [],
    )
  it('keep to the copy rules', () => {
    const said = new Set([
      ...[words.OPENINGS, words.SECONDS, words.RESULT, words.LESSONS, words.REAL].flatMap(texts),
      ...texts(words.SIGN),
      ...texts(words.NAME),
      ...all.flatMap((j) => [
        words.told(j),
        words.cameTo(j, answer(j)),
        ...([0, 1] as const).flatMap((c) => words.SIGN.says(j, c)),
      ]),
    ])
    for (const t of said) {
      expect(t).not.toContain('!')
      expect(t).not.toMatch(/\b(wrong|incorrect|test|level|score|round 1|try again)\b/i)
      expect(t).not.toMatch(/undefined|NaN|null/)
    }
    for (const t of texts(words.OPENINGS)) expect(t.split(' ').length).toBeLessThanOrEqual(8)
  })

  it('say Yes to what is right and Not yet to the rest, in one of the spec’s lines', () => {
    const lines = new Set<string>(Object.values(words.RESULT))
    const heard = new Set<string>()
    for (const j of all)
      for (const w of works(j)) {
        const line = words.lineFor(j, w)
        heard.add(line)
        if (!lines.has(line) || !line.startsWith(isRight(j, w) ? 'Yes. ' : 'Not yet. '))
          throw new Error(`${j.id}: ${line}`)
      }
    expect(heard).toEqual(lines)
  })

  it('write the rules and the tables as the cards have them', () => {
    const rule = (j: Job, c: Card): string =>
      words
        .ruleOf(j.ways[c])
        .map((p) => (p.up ? `^${p.text}` : p.text))
        .join(' ')
    expect(rule(first(1), 0)).toBe('people = 200 × days')
    expect(rule(first(1), 1)).toBe('people = 10 × 2 ^days')
    expect(rule(first(2), 0)).toBe('people = 500 + 200 × days')
    expect(words.SIGN.says(first(2), 0).join(' ')).toBe(
      'start with 500 people, reach 200 more people every day',
    )
    expect(words.SIGN.says(first(3), 0)).toEqual(['people so far'])
    expect(LEVELS.map((l) => [words.openingOf(first(l)), words.secondOf(first(l))])).toEqual([
      [words.OPENINGS.send, 'By flyer, or by online post?'],
      [words.OPENINGS.send, 'By flyer, or by online post?'],
      [words.OPENINGS.send, 'By Way A, or by Way B?'],
      [words.OPENINGS.send, 'By flyer, or by online post?'],
      ['When does the post first get ahead?', 'Pick the first day it reaches more.'],
    ])
  })

  it('RM-41: say by ear what is where, the job, and what each reached beside the other way', () => {
    const j = first(1)
    const w = send(j, fresh(j), 0, 1)
    expect(words.NAME.event(j, w, 0)).toBe('Movie night, on day 6: by post')
    expect(words.NAME.event(j, w, 1)).toBe('Town fair, on day 10: not sent yet')
    expect(words.told(j)).toBe(
      'Flyers reach 200 more people every day: people equals 200 times days. ' +
        'A post starts with 10 people, doubles every day: people equals 10 times 2 to the power of days. ' +
        'The events: Movie night on day 6, Town fair on day 10, Bake sale on day 3, Big game on day 8.',
    )
    expect(words.cameTo(j, answer(j))).toContain(
      'Big game, day 8: 2,560 by post, and 1,600 by flyer.',
    )
    // Level 3 never says which one multiplies, by ear either.
    for (const r of pool(3)) expect(words.told(r)).not.toMatch(/flyer|post|doubl|tripl|times/i)
    expect(words.told(first(3))).toContain(
      'Way B, people so far: 15 on day 1, 30 on day 2, 60 on day 3.',
    )
    expect(words.cameTo(first(5), on(11))).toBe(
      'On day 10: flyers 6,000, the post 5,120. On day 11: flyers 6,500, the post 10,240.',
    )
  })

  it('RM-31, TS-35: no lesson has a round’s numbers', () => {
    expect(words.LESSONS.map((b) => b.length)).toEqual([4, 3])
    for (const j of all) {
      const [a, m] = [wayOf(j, 'adds'), wayOf(j, 'multiplies')]
      expect(a.by, j.id).not.toBe(30)
      expect(m.start, j.id).not.toBe(4)
      // 30, 60, 90 and 30, 60, 120, and 4, 8, 16, as a table would have them.
      if (j.level === 3) for (const w of j.ways) expect([4, 30], j.id).not.toContain(w.start)
    }
  })
})
