// specs/stalls/w04-kite-shop.md §4: the kites, what is so of each, and the rounds. What is said of a kite is worked out here again,
// from where its corners are, in another way than the shop does it.
import { describe, expect, it } from 'vitest'
import { glyph, laid } from '../../src/stalls/kite-shop/sail.ts'
import {
  answer,
  differs,
  given,
  NOTHING,
  read,
  ROUNDS,
  turn,
  type Hung,
  type Job,
} from '../../src/stalls/kite-shop/rounds.ts'
import { ASKS, holds, SHAPES, type Ask } from '../../src/stalls/kite-shop/shapes.ts'
import {
  BEST,
  KINDS,
  LESSONS,
  lineOf,
  meansOf,
  OPENING,
  openingOf,
  RESULT,
  SAID,
  threes,
  told,
} from '../../src/stalls/kite-shop/words.ts'
import { LEVELS, only } from '../kite-stand.ts'

/** What a ruler and a protractor say of a kite as it is drawn. */
function measured(h: Hung) {
  const p = laid(h, 400, 400)
  const n = p.length
  const at = (i: number) => p[(i + n) % n] ?? { x: 0, y: 0 }
  const sides = p.map((a, i) => ({ x: at(i + 1).x - a.x, y: at(i + 1).y - a.y }))
  const long = sides.map((s) => Math.hypot(s.x, s.y))
  const way = sides.map((s) => (Math.atan2(s.y, s.x) * 180) / Math.PI)
  const angles = p.map((_, i) => {
    const turned = ((way[i] ?? 0) - (way[(i + n - 1) % n] ?? 0) + 720) % 360
    return 180 - turned
  })
  const between: number[] = []
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const d = Math.abs((way[i] ?? 0) - (way[j] ?? 0)) % 180
      between.push(Math.min(d, 180 - d))
    }
  return { n, long, angles, between }
}
const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b))
function truth(h: Hung, ask: Ask): boolean {
  const { n, long, angles, between } = measured(h)
  const [least, most] = [Math.min(...long), Math.max(...long)]
  switch (ask) {
    case 'P':
      return between.some((d) => close(d, 0))
    case 'D':
      return between.filter((d) => close(d, 0)).length >= 2
    case 'R':
    case 'S':
      return angles.some((a) => close(a, 90))
    case 'W':
      return angles.some((a) => a > 90.001)
    case 'N':
      return angles.every((a) => a < 89.999)
    case 'E':
      return close(least, most)
    case 'I':
      return long.some((a, i) => long.slice(i + 1).some((b) => close(a, b)))
    case 'T':
      return n === 3
    case 'M':
      return n > 4
  }
}
const all: readonly (readonly [number, Job])[] = LEVELS.flatMap((l) =>
  ROUNDS.pool(l).map((j) => [l, j] as const),
)
const signs = (h: Hung, asks: readonly Ask[]): string => asks.map((a) => +truth(h, a)).join('')
/** With the best questions, how many it takes at most to tell each from all others. */
function deep(kites: readonly Hung[], asks: readonly Ask[]): number {
  if (kites.length < 2) return 0
  let best = Infinity
  for (const a of asks) {
    const [yes, no] = [kites.filter((h) => truth(h, a)), kites.filter((h) => !truth(h, a))]
    if (yes.length && no.length)
      best = Math.min(best, 1 + Math.max(deep(yes, asks), deep(no, asks)))
  }
  return best
}
/** The questions that may come first, whoever is the lost one. */
const starts = (j: Job): Ask[] =>
  j.asks.filter((a) => {
    const [yes, no] = [j.kites.filter((h) => truth(h, a)), j.kites.filter((h) => !truth(h, a))]
    return 1 + Math.max(deep(yes, j.asks), deep(no, j.asks)) <= j.most
  })
const kinds = (j: Job): string[] => j.kites.map((h) => h.shape.id).sort()

describe('the kites (KS-22, KS-23)', () => {
  it('each has the facts that its drawing has, however it is turned', () => {
    for (const shape of SHAPES)
      for (const turned of [0, 15, 45, 100, 217, 330])
        for (const ask of ASKS)
          expect(holds(shape, ask), `${shape.id} ${String(turned)} ${ask}`).toBe(
            truth({ shape, turn: turned }, ask),
          )
  })
  it('none has a dent, and what isn’t square or parallel is 20° off or more', () => {
    for (const shape of SHAPES) {
      const { angles, between } = measured({ shape, turn: 0 })
      for (const a of angles) {
        expect(a, shape.id).toBeGreaterThan(5)
        expect(a, shape.id).toBeLessThan(175)
        if (!close(a, 90)) expect(Math.abs(a - 90), shape.id).toBeGreaterThanOrEqual(20)
      }
      for (const d of between) if (!close(d, 0)) expect(d, shape.id).toBeGreaterThanOrEqual(20)
    }
  })
  it('sides that aren’t all equal can be told from those that are', () => {
    for (const shape of SHAPES) {
      const { long } = measured({ shape, turn: 0 })
      if (!holds(shape, 'E'))
        expect(Math.max(...long) / Math.min(...long), shape.id).toBeGreaterThanOrEqual(1.25)
    }
  })
  it('has the narrowest name that fits (KS-27)', () => {
    for (const shape of SHAPES) {
      const h = { shape, turn: 0 }
      const [pairs, square, same] = [truth(h, 'D'), truth(h, 'S'), truth(h, 'E')]
      const name =
        shape.p.length === 3
          ? 'triangle'
          : shape.p.length > 4
            ? ['pentagon', 'hexagon'][shape.p.length - 5]
            : pairs
              ? square
                ? same
                  ? 'square'
                  : 'rectangle'
                : same
                  ? 'rhombus'
                  : 'parallelogram'
              : truth(h, 'P')
                ? 'trapezoid'
                : null
      if (name) expect(shape.name, shape.id).toBe(name)
      else expect(['kite', 'four sides'], shape.id).toContain(shape.name)
    }
  })
})

describe('the rounds (KS §4)', () => {
  it('each level has its kites and its questions', () => {
    const want = {
      1: [[5], 3],
      2: [[7], 3],
      3: [[6], 3],
      4: [[9], 4],
      5: [[9, 10], 4],
    } as const
    for (const [level, j] of all) {
      const [many, most] = want[level as 1]
      expect(many, j.id).toContain(j.kites.length)
      expect(j.most, j.id).toBe(most)
      expect(j.asks.length, j.id).toBeGreaterThan(most === 3 ? 3 : 4)
      expect(j.asks.length, j.id).toBeLessThanOrEqual(5)
      expect(j.lost).toBeLessThan(j.kites.length)
      expect(j.named, j.id).toBe(level === 4)
    }
    for (const level of LEVELS) expect(ROUNDS.pool(level).length).toBeGreaterThanOrEqual(14)
  })
  it('KS-24: no two kites answer alike, every question splits them, and asking well always leaves one', () => {
    for (const [, j] of all) {
      expect(new Set(j.kites.map((h) => signs(h, j.asks))).size, j.id).toBe(j.kites.length)
      for (const a of j.asks) {
        const yes = j.kites.filter((h) => truth(h, a)).length
        expect(yes, j.id).toBeGreaterThan(0)
        expect(yes, j.id).toBeLessThan(j.kites.length)
      }
      expect(deep(j.kites, j.asks), j.id).toBeLessThanOrEqual(j.most)
    }
  })
  it('KS-25: at level 1 all hang upright and any question may come first', () => {
    const level1 = ROUNDS.pool(1)
    for (const j of level1) {
      expect(j.kites.every((h) => h.turn === 0)).toBe(true)
      expect(starts(j), j.id).toEqual(j.asks)
    }
    for (const j of ROUNDS.pool(2))
      expect(
        j.kites.some((h) => h.turn % 90 !== 0),
        j.id,
      ).toBe(true)
  })
  it('KS-25: level 3 has one of each kind of triangle that can be told by eye', () => {
    for (const j of ROUNDS.pool(3))
      expect(j.kites.map((h) => signs(h, ['S', 'W', 'N', 'I', 'E'])).sort(), j.id).toEqual(
        ['00110', '00111', '01000', '01010', '10000', '10010'].sort(),
      )
  })
  it('KS-26: two pairs are never asked about where a kite has three, nor sides at a corner twice', () => {
    for (const [level, j] of all) {
      if (j.asks.includes('D'))
        expect(
          j.kites.every((h) => h.shape.p.length < 5),
          j.id,
        ).toBe(true)
      expect(j.asks.includes('S') && j.asks.includes('R'), j.id).toBe(false)
      if (level < 3)
        expect([...j.asks].sort().join(''), j.id).toMatch(
          level === 1 ? /^(EPSTW|EMPSW)$/ : /^(EPSTW|EMPSW|MPSTW)$/,
        )
      if (level !== 3)
        expect(
          j.asks.some((a) => 'NI'.includes(a)),
          j.id,
        ).toBe(false)
      if (level === 4) {
        const names = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'triangle']
        for (const h of j.kites) expect(names).toContain(h.shape.name)
      }
    }
  })
  it('KS-23: at levels 4 and 5 no kite lies askew', () => {
    for (const level of [4, 5] as const)
      for (const j of ROUNDS.pool(level)) for (const h of j.kites) expect(h.turn % 90, j.id).toBe(0)
  })
  it('KS-28: at level 5 two questions or more are bad ones to begin with', () => {
    for (const j of ROUNDS.pool(5)) {
      expect(j.asks.length - starts(j).length, j.id).toBeGreaterThanOrEqual(2)
      expect(deep(j.kites, j.asks), j.id).toBe(4)
    }
  })
  it('KS-29: no round of a level is another one again, and the lost one is of many kinds', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      const same = pool.map((j) => (level === 3 ? j.id : kinds(j).join()))
      expect(new Set(same).size).toBe(pool.length)
      const lost = new Set(pool.map((j) => j.kites[j.lost]?.shape.id))
      expect(lost.size, String(level)).toBeGreaterThanOrEqual(5)
    }
  })
  it('KS-34: none has the eight of the lessons', () => {
    for (const [, j] of all) expect(j.kites.length).not.toBe(8)
    expect(LESSONS[0]?.[2]?.text).toContain('Of 8 buttons')
  })
})

describe('what is said (KS §3, §5)', () => {
  it('KS-10: of every wrong kite it names what is so of one of the two and not of the other', () => {
    for (const [, j] of all) {
      const lost = j.kites[j.lost]!
      for (const [i, h] of j.kites.entries())
        for (const asked of [0, 1, j.most]) {
          const w = only(j, i, asked)
          const line = lineOf(j, w, i)
          if (i === j.lost) {
            expect(line).toBe(RESULT.right)
            continue
          }
          const by = differs(j, w, i)!
          expect(truth(h, by), j.id).not.toBe(truth(lost, by))
          expect(line).toBe(RESULT[`${by}${truth(h, by) ? 1 : 0}`])
          // What was asked comes first.
          const known = w.asked.find((a) => truth(h, a) !== truth(lost, a))
          if (known) expect(by).toBe(known)
          else expect(w.asked).not.toContain(by)
        }
    }
  })
  it('KS-10: what it says of numbers of sides is so', () => {
    for (const [, j] of all) {
      const many = j.kites[j.lost]!.shape.p.length
      for (const [i, h] of j.kites.entries()) {
        const line = lineOf(j, only(j, i), i)
        if (line === RESULT.T1) expect(many).toBeGreaterThan(h.shape.p.length)
        if (line === RESULT.T0) expect(many).toBe(3)
        if (line === RESULT.M1) expect(many).toBeLessThan(h.shape.p.length)
        if (line === RESULT.M0) expect(many).toBeGreaterThan(h.shape.p.length)
      }
    }
  })
  it('KS-03, KS-20: the child says what is so of the lost one', () => {
    for (const [, j] of all)
      for (const a of j.asks) expect(answer(j, a)).toBe(truth(j.kites[j.lost]!, a))
    for (const a of ASKS) {
      expect(SAID[a].yes).toMatch(/^Yes\. /)
      expect(SAID[a].no).toMatch(/^No\. /)
      expect(SAID[a].asks).toMatch(/\?$/)
    }
  })
  it('KS-21: at level 3 each question says what it asks and what such a triangle is called, and so does a wide corner at level 4', () => {
    const called = { S: 'right', W: 'obtuse', N: 'acute', E: 'equilateral', I: 'isosceles' }
    for (const [level, j] of all)
      for (const a of j.asks) {
        const means = meansOf(j, a)
        if (level === 3 || (level === 4 && a === 'W')) {
          expect(means).toBe(KINDS[a])
          expect(means.split(': ')[1]).toBe(called[a as 'S'])
        } else expect(means).toBe(SAID[a].means)
      }
    // The plain words of a corner are the same as elsewhere.
    for (const a of ['S', 'W', 'N'] as const) expect(KINDS[a]).toContain(`${SAID[a].means}: `)
    // One whose three sides are equal counts for both.
    expect(KINDS.I).toContain('2 or 3')
  })
  it('KS-02: the picture of equal sides is a triangle where all are triangles', () => {
    expect(glyph('E', true)).not.toBe(glyph('E'))
    for (const [level, j] of all) expect(threes(j), j.id).toBe(level === 3)
  })
  it('KS-30: the job at every level', () => {
    for (const [level, j] of all) expect(openingOf(j)).toBe(level === 5 ? BEST : OPENING)
  })
  it('a screen reader hears of each kite what tells it from the others', () => {
    for (const [, j] of all)
      expect(new Set(j.kites.map((_, i) => told(j, i))).size, j.id).toBe(j.kites.length)
    expect(told(ROUNDS.pool(1)[0]!, 0)).toBe(
      'four sides, four square corners, two pairs of parallel sides, all sides equal',
    )
  })
})

describe('what a player did', () => {
  const j = ROUNDS.pool(1)[0]!
  it('KS-04, KS-05: a card turns over and back, and the last one is handed over', () => {
    const w = [0, 1, 2, 3].reduce(turn, NOTHING)
    expect(given(j, w)).toBe(4)
    expect(given(j, turn(w, 2))).toBeNull()
    expect(given(j, turn(w, 4))).toBeNull()
  })
  it('only what this build can read comes back', () => {
    const good = { asked: ['P', 'W'], over: [3, 0] }
    expect(read(good, j)).toEqual(good)
    for (const bad of [
      null,
      7,
      {},
      { asked: ['P'] },
      { asked: ['P', 'P'], over: [] },
      { asked: ['P', 'S', 'W', 'E'], over: [] },
      { asked: ['D'], over: [] },
      { asked: [], over: [5] },
      { asked: [], over: [1, 1] },
      { asked: [], over: [0.5] },
      { asked: 'P', over: [] },
    ])
      expect(read(bad, j), JSON.stringify(bad)).toBeNull()
  })
})
