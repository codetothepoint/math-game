// specs/stalls/w04-rope-and-tailor.md
import { readFileSync } from 'node:fs'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { told } from '../../src/stalls/shop/story.ts'
import * as part from '../../src/stalls/rope-and-tailor/open.ts'
import { pieceAt, placeIn } from '../../src/stalls/rope-and-tailor/pictures.ts'
import { xAt, type Plan } from '../../src/stalls/rope-and-tailor/plan.ts'
import {
  complete,
  laid,
  leftOn,
  LONG,
  mostOut,
  nothing,
  offBy,
  reachOf,
  read,
  rollOf,
  ropesOf,
  ROUNDS,
  turnOf,
  type Order,
  type Work,
} from '../../src/stalls/rope-and-tailor/rounds.ts'
import { PICTURES } from '../../src/stalls/rope-and-tailor/real.ts'
import * as words from '../../src/stalls/rope-and-tailor/words.ts'
import { open, run, setUpHollow, tidy, WINDOWS as FIVE } from '../shop-stand.ts'

import {
  art,
  at,
  first,
  job,
  lane,
  lineOf,
  markup,
  planOf,
  says,
  settle,
  stand,
  sumOf,
  W,
  work,
} from '../rope-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('the orders (RO §4)', () => {
  it('starts each level with the round the spec gives', () => {
    expect(LEVELS.map((l) => first(l).orders.map(says))).toEqual([
      ['3 feet'],
      ['1 yard 2 feet'],
      ['1 foot 6 inches', '1 yard', '2 feet 2 inches'],
      ['1 meter 40 centimeters'],
      ['4 yards'],
    ])
    expect(LEVELS.map((l) => first(l).orders.map((o) => o.long))).toEqual([
      [36],
      [60],
      [18, 36, 26],
      [140],
      [144],
    ])
    expect(rollOf(first(3))).toBe(80)
  })

  it('RO-15 to RO-19, RO-24: every round keeps every promise', () => {
    const never = [12, 24, 25, 84, 300]
    const exempt = ['2 yards 1 foot']
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool.length).toBeGreaterThanOrEqual(10)
      expect(new Set(pool.map((j) => j.orders.map(says).join())).size).toBe(pool.length)
      let [round, all] = [0, 0]
      for (const j of pool) {
        expect(j.unit).toBe(level === 4 ? 'centimeter' : 'inch')
        expect(j.kind).toBe(level === 3 ? 'roll' : level === 5 ? 'long' : 'one')
        const named = j.orders.map(says)
        expect(new Set(j.orders.map((o) => o.long)).size, j.id).toBe(j.orders.length)
        for (const o of j.orders) {
          // Worked out again, in halves, from its own parts.
          const halves = o.parts.reduce((n, q) => n + q.n * 2 * LONG[q.unit], 0)
          expect(halves).toBe(o.long * 2)
          expect(Number.isInteger(o.long)).toBe(true)
          if (!exempt.includes(says(o))) expect(never).not.toContain(o.long)
          expect(o.long).toBeGreaterThan(level === 5 ? reachOf(j) : 0)
          if (level !== 5) expect(o.long).toBeLessThanOrEqual(reachOf(j))
          all++
          if (o.long % (level === 4 ? 50 : 10) === 0) round++
        }
        const units = j.orders[0]!.parts.map((q) => q.unit).join()
        if (level === 1) expect(units).toBe('foot')
        if (level === 2) expect(units).not.toBe('foot')
        if (level === 3) expect([2, 3]).toContain(named.length)
        if (level === 4) {
          expect(units).toMatch(/^meter/)
          expect(j.orders[0]!.long).toBeLessThanOrEqual(245)
        }
        if (level === 5) expect(units).toMatch(/^(yard|foot)$/)
      }
      expect(round / all, `level ${String(level)}`).toBeLessThanOrEqual(0.25)
    }
    const ids = (l: Level): string[] => ROUNDS.pool(l).flatMap((j) => j.orders.map(says))
    expect(ids(1).sort()).toEqual(
      ['3 feet', '4 feet', '5 feet', '6 feet']
        .concat([1, 2, 3, 4, 5, 6].map((n) => `${String(n)}\u00a01/2 feet`))
        .sort(),
    )
    expect(ids(4)).toEqual(expect.arrayContaining(['half a meter', '1\u00a01/2 meters']))
    expect(ids(5)).toEqual(expect.arrayContaining(['3 yards', '6 yards', '8 feet', '17 feet']))
  })

  it('every round can be cut right with what it gives, and a unit either side of that is a miss', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const long = j.orders.map((o) => o.long)
        const made = (by: number): Work => {
          if (j.kind === 'roll') return W(0, [long[0]! + by, ...long.slice(1)])
          const held: number[] = []
          let left = long[0]! + by
          while (left > reachOf(j)) {
            held.push(72)
            left -= 72
          }
          return W(left, [], held)
        }
        const right = made(0)
        expect(read(JSON.parse(JSON.stringify(right)), j), j.id).toEqual(right)
        expect(complete(j, right)).toBe(true)
        expect(offBy(j, right).every((n) => n === 0)).toBe(true)
        expect(lineOf(j, right)).toMatch(/^Yes\. /)
        expect(offBy(j, made(-1))[0]).toBe(-1)
        expect(lineOf(j, made(-1))).toMatch(/^Not yet\. .* 1 (inch|centimeter) short\.$/)
        expect(lineOf(j, made(1))).toMatch(/^Not yet\. .* 1 (inch|centimeter) too long\.$/)
      }
  })

  it('says the lines of the spec, for the first that misses', () => {
    const [one, roll, ribbon] = [first(1), first(3), first(4)]
    expect(lineOf(one, W(36))).toBe('Yes. 3 feet is 36 inches.')
    expect(lineOf(one, W(32))).toBe('Not yet. It’s 4 inches short.')
    expect(lineOf(one, W(40))).toBe('Not yet. It’s 4 inches too long.')
    expect(lineOf(roll, W(0, [18, 36, 26]))).toBe('Yes. Every rope reaches.')
    expect(lineOf(roll, W(0, [18, 32, 30]))).toBe('Not yet. The rope for 1 yard is 4 inches short.')
    expect(lineOf(ribbon, W(141))).toBe('Not yet. It’s 1 centimeter too long.')
    expect(lineOf(job(4, '0.5m'), W(50))).toBe('Yes. Half a meter is 50 centimeters.')
    expect(lineOf(job(1, '2.5f'), W(30))).toBe('Yes. 2\u00a01/2 feet is 30 inches.')
  })

  it('RO-10: lays an order out in feet or meters, and writes the sum of it', () => {
    const of = (l: Level, id: string): Order => job(l, id).orders[0]!
    expect(sumOf(of(1, '3f'))).toBe('3 × 12 = 36')
    expect(sumOf(of(1, '5.5f'))).toBe('5 × 12 + 6 = 66')
    expect(sumOf(of(1, '1.5f'))).toBe('12 + 6 = 18')
    expect(sumOf(of(2, '1y2f'))).toBe('5 × 12 = 60')
    expect(sumOf(of(4, '1m40c'))).toBe('100 + 40 = 140')
    expect(sumOf(of(4, '0.5m'))).toBe('100 ÷ 2 = 50')
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level).flatMap((j) => j.orders)) {
        const { many, each, rest, yards } = laid(o)
        expect(many * each + rest).toBe(o.long)
        expect(yards * 3).toBeLessThanOrEqual(many)
        // The sum is true.
        const [left, right] = sumOf(o).split(' = ')
        const [a, by, b, , c] = left!.split(' ')
        const n = Number(a)
        const m = Number(b)
        const sum = by === '×' ? n * m : by === '÷' ? n / m : n + m
        expect(sum + Number(c ?? 0)).toBe(Number(right))
      }
  })

  it('RO-20, RO-21, RO-25: has the spec’s words, and says what it says of the real world', () => {
    const spec = readFileSync('../specs/stalls/w04-rope-and-tailor.md', 'utf8').replaceAll("'", '’')
    for (const line of [words.OPENING, ...Object.values(words.OPENINGS)])
      expect(spec).toContain(`"${line}"`)
    for (const line of [...words.SLATE.inch, ...words.SLATE.centimeter])
      expect(spec).toContain(`"${line}"`)
    const { roll, unit, yours, goes, ...rest } = words.LABELS
    for (const l of [roll, unit, yours, goes].flatMap((q) => Object.values(q)))
      expect(spec).toContain(`"${l}"`)
    for (const l of Object.values(rest)) expect(spec).toContain(`"${l}"`)
    expect(spec).toContain(words.CHANGE)
    expect(PICTURES).toHaveLength(3)
    expect(new Set(PICTURES).size).toBe(3)
    const g = open(part, { kept: at(4) })
    g.press('For real?')
    expect(g.said()).toBe(
      told({
        ...words.REAL,
        panels: words.REAL.panels.map((q) => ({ ...q, art: '' })),
        foot: words.footOf(first(4)),
      }),
    )
    expect(g.said()).toContain('1 meter 40 centimeters, and the ruler says centimeters.')
  })

  it('SH-50: takes back only what can have been made', () => {
    const [one, roll, long] = [first(1), first(3), first(5)]
    for (const bad of [null, 3, {}, { out: 4 }, W(-1), W(85), W(3.5), W(3, [4]), W(3, [], [4])])
      expect(read(bad, one)).toBeNull()
    expect(read(W(0, [18, null]), roll)).toBeNull()
    expect(read(W(0, [80, 36, null]), roll)).toBeNull() // more than was on it
    expect(read(W(63, [18, null, null]), roll)).toBeNull()
    expect(read(W(62, [18, null, null]), roll)).toEqual(W(62, [18, null, null]))
    expect(read(W(9, [], [1, 2, 3, 4, 5]), long)).toBeNull()
    expect(read(W(9, [], [1, 2, 3, 4]), long)).toEqual(W(9, [], [1, 2, 3, 4]))
    expect(ropesOf(long, W(9, [], [1, 2]))).toEqual([12])
    expect([
      nothing(roll).cuts,
      turnOf(roll, W(0, [1, null, 2])),
      mostOut(roll, W(0, [1, 1, 1])),
    ]).toEqual([[null, null, null], 1, 0])
    expect(leftOn(roll, W(20, [18, null, null]))).toBe(62)
  })
})

describe('the rope (RO-02, RO-03, FR-04)', () => {
  const wide = FIVE.wide
  const p1 = (): Plan => planOf(wide, first(1))
  const spot = (p: Plan, v: number): readonly [number, number] => [xAt(p.counter, v), lane(p)]

  it('is dragged by its grip, or from near it, and follows the finger at once to the inch', () => {
    for (const more of [{}, { pointerType: 'touch' }])
      for (const off of [
        [0, 0],
        [30, -8],
        [-20, 20],
      ] as const) {
        const g = stand(1, wide)
        const p = p1()
        const from = [spot(p, 0)[0] + off[0], spot(p, 0)[1] + off[1]] as const
        g.send('down', from, 'art', more)
        expect(work(g).out).toBe(0)
        for (const v of [1.6, 12, 40.4, 36]) {
          g.send('move', [from[0] + v * p.counter.k, from[1] + 5], 'art', more)
          expect(work(g).out).toBe(Math.round(v))
          expect(art(g)).toContain(`Your rope${String(Math.round(v))} inches`)
        }
        // Lit while it is held.
        expect(markup(g)).toContain('rgba(255,246,205')
        g.send('up', [from[0] + 36 * p.counter.k, from[1]], 'art', more)
        run(0.2)
        expect(markup(g)).not.toContain('rgba(255,246,205')
        expect(work(g).out).toBe(36)
        g.game.stop()
      }
  })
  it('goes where the counter is touched, stops at its two ends, and isn’t taken from anywhere else', () => {
    const g = stand(1, wide)
    const p = p1()
    g.tap(spot(p, 50))
    expect(work(g).out).toBe(50)
    g.tap([xAt(p.counter, 20), p.counter.rule.y + 8]) // on the rule itself
    expect(work(g).out).toBe(20)
    g.drag(spot(p, 20), [wide[0] - 1, lane(p)])
    expect(work(g).out).toBe(84)
    g.drag(spot(p, 84), [0, lane(p)])
    expect(work(g).out).toBe(0)
    expect(g.key('Submit').node.disabled).toBe(true)
    for (const [x, y] of [
      [600, 150],
      [60, 150],
      [p.yours.x + 20, p.yours.y + 20],
    ] as const)
      g.drag([x, y], [x + 80, y])
    expect(work(g).out).toBe(0)
  })
  it('FR-05, SH-33: − and + take it one less and one more, by a tap and by a key', () => {
    const g = stand(1, wide, W(35))
    const mid = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
    g.tap(mid(p1().more))
    expect(work(g).out).toBe(36)
    g.tap(mid(p1().less))
    g.press('1 inch less')
    expect(work(g).out).toBe(34)
    g.press('10 inches more')
    expect(work(g).out).toBe(44)
    expect(g.said()).toBe('Your rope: 44 inches.')
    // Level 4 has the tens on the screen.
    const r = stand(4, wide, W(35))
    const p4 = planOf(wide, first(4))
    r.tap(mid(p4.tens![1]))
    r.tap(mid(p4.tens![1]))
    r.tap(mid(p4.tens![0]))
    r.tap(mid(p4.more))
    expect(work(r).out).toBe(46)
    expect(art(r)).toContain('−1+1−10+10')
    expect(art(g)).toMatch(/−1\+1$/)
    expect(p1().tens).toBeNull()
  })
  it('is where it is drawn on a phone with a notch, too', () => {
    const safe = { top: 0, right: 44, bottom: 21, left: 44 }
    const g = stand(1, [844, 390], null, { safe })
    const [less, more] = [g.key('10 inches less'), g.key('10 inches more')]
    // The keyboard's two halves of the counter are all of it, within the safe edges.
    expect(less.x).toBeGreaterThanOrEqual(44)
    expect(more.x + more.w).toBeLessThanOrEqual(800)
    const y = more.y + more.h * 0.7
    const ends: number[] = []
    for (const x of [more.x, more.x + 100]) {
      g.tap([x, y])
      ends.push(work(g).out)
      const svg = g.root.getElementById('art')!
      const left = Number(svg.getAttribute('viewBox')!.split(' ')[0])
      const grip = [...svg.querySelectorAll('ellipse')].filter(
        (e) => e.getAttribute('fill') === '#fbc231' && Number(e.getAttribute('rx')) > 17,
      )
      // The end of the rope is under the finger, to half an inch.
      expect(Math.abs(Number(grip.at(-1)!.getAttribute('cx')) - left - x)).toBeLessThan(5)
    }
    expect(ends[1]).toBeGreaterThan(ends[0]!)
  })
  it('lets go of the rope when the window changes or the finger is taken away', () => {
    const g = stand(1, wide)
    const p = p1()
    g.send('down', spot(p, 0))
    g.send('move', spot(p, 30))
    g.send('cancel', spot(p, 30))
    g.send('move', spot(p, 60))
    // Nothing was done with it: the rope is as long as it was.
    expect(work(g).out).toBe(0)
    const more = stand(1, wide, W(35))
    more.send('down', spot(p, 35), 'art', { pointerType: 'touch' })
    more.send('move', spot(p, 50), 'art', { pointerType: 'touch' })
    expect(work(more).out).toBe(50)
    more.send('cancel', spot(p, 50), 'art', { pointerType: 'touch' })
    run(0.5)
    expect(work(more).out).toBe(35)
    expect(art(more)).toContain('Your rope35 inches')
    // A touch on the counter itself, too.
    more.send('down', spot(p, 70))
    more.send('cancel', spot(p, 70))
    expect(work(more).out).toBe(35)
    // The next one is as good as ever.
    more.drag(spot(p, 35), spot(p, 36))
    expect(work(more).out).toBe(36)
  })
  it('FR-04: follows from the first movement, however small, and a tap that wobbles is still a tap', () => {
    const g = stand(1, wide)
    const p = p1()
    const { k } = p.counter
    const touch = { pointerType: 'touch' }
    const [x, y] = spot(p, 0)
    expect(k).toBeLessThan(9)
    g.send('down', [x, y], 'art', touch)
    g.send('move', [x + k * 0.6, y], 'art', touch)
    expect(work(g).out).toBe(1)
    g.send('up', [x + k, y], 'art', touch)
    const wobble = ([ax, ay]: readonly [number, number]): void => {
      g.send('down', [ax, ay], 'art', touch)
      for (const [dx, dy] of [
        [3, 2],
        [-2, 4],
        [1, -3],
      ] as const)
        g.send('move', [ax + dx, ay + dy], 'art', touch)
      g.send('up', [ax + 1, ay - 3], 'art', touch)
      run(0.1)
    }
    const mid = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
    wobble(mid(p.more))
    expect(work(g).out).toBe(2)
    wobble(mid(p.less))
    expect(work(g).out).toBe(1)
    wobble(spot(p, 50))
    expect(work(g).out).toBe(50)
    wobble(spot(p, 50)) // on the grip
    expect(work(g).out).toBe(50)
  })
})

describe('one roll for them all (RO-17)', () => {
  const window = FIVE.wide
  it('each cut goes to the next order, the roll gets shorter, and a cut can be put back', () => {
    const g = stand(3, window)
    const p = planOf(window, first(3))
    const pull = (v: number): void =>
      g.drag([xAt(p.counter, 0), lane(p)], [xAt(p.counter, v), lane(p)])
    const snip = (): void => g.tap([p.act!.x + 40, p.act!.y + 20])
    expect(art(g)).toContain('Rope left on the roll80 inches')
    snip() // nothing to cut yet
    expect(work(g).cuts).toEqual([null, null, null])
    pull(18)
    expect(art(g)).toContain('Rope left on the roll80 inches')
    snip()
    expect(work(g)).toEqual(W(0, [18, null, null]))
    expect(art(g)).toContain('Rope left on the roll62 inches')
    expect(g.said()).toBe(
      'The order of 1 foot 6 inches has 18 inches. Rope left on the roll: 62 inches.',
    )
    run(0.5)
    pull(84) // there are only 62 to pull
    expect(work(g).out).toBe(62)
    g.press('10 inches less')
    g.press('10 inches less')
    g.press('1 inch less')
    g.press(/^Snip it for the order of 1 yard$/)
    expect(work(g).cuts).toEqual([18, 41, null])
    expect(g.key('Submit').node.disabled).toBe(true)
    // The piece itself, in its picture.
    const b = pieceAt(placeIn(p.pictures[1]!, first(3).orders))!
    g.tap([b.x + b.w / 2, b.y + b.h / 2])
    expect(work(g).cuts).toEqual([18, null, null])
    expect(g.said()).toBe('It is back on the roll. Rope left on the roll: 62 inches.')
    run(0.5)
    pull(36)
    snip()
    run(0.5)
    pull(26)
    snip()
    expect(g.key('Submit').node.disabled).toBe(false)
    expect(g.labels().filter((l) => l.startsWith('Put the'))).toHaveLength(3)
    // The roll is empty, and nothing can be pulled from it.
    run(0.5)
    expect(art(g)).toContain('Rope left on the roll0 inches')
    g.tap([xAt(p.counter, 30), lane(p)])
    expect(work(g).out).toBe(0)
    settle(g)
    expect(g.line()).toBe('Yes. Every rope reaches.')
    expect(markup(g).split('M-6 0l4.6 5L7 -5.4').length - 1).toBe(3)
  })
  it('a miss is shown on the order it is, each that fits has its tick, and the rule is for that one', () => {
    const g = stand(3, window, W(0, [18, 32, 30]))
    settle(g)
    expect(g.line()).toBe('Not yet. The rope for 1 yard is 4 inches short.')
    expect(markup(g).split('M-6 0l4.6 5L7 -5.4').length - 1).toBe(1)
    expect(art(g)).toContain('3 × 12 = 36 inches')
    expect(art(g)).toContain('Your rope32 inches')
    g.press('Change it')
    expect(work(g)).toEqual(W(0, [18, 32, 30]))
    expect(g.state()['unfinished']).toMatchObject({ counts: 'nothing' })
  })
})

describe('longer than the ruler (RO-18)', () => {
  const window = FIVE.wide
  it('is pulled, added and pulled again, five times at most, and never adds it up', () => {
    const g = stand(5, window)
    const p = planOf(window, first(5))
    const add = (): void => g.tap([p.act!.x + 60, p.act!.y + 20])
    g.tap([xAt(p.counter, 72), lane(p)])
    add()
    expect(work(g)).toEqual(W(0, [], [72]))
    expect(g.said()).toBe('All of your rope, in inches: 72.')
    // Nothing is on the ruler, so nothing more is to be added.
    expect(art(g)).toMatch(/All of your rope, in inches72addedon the ruler$/)
    // What is added is a rope already.
    expect(g.key('Submit').node.disabled).toBe(false)
    g.tap([xAt(p.counter, 70), lane(p)])
    add()
    expect(art(g)).toMatch(/All of your rope, in inches72added\+70addedon the ruler$/)
    expect(art(g)).not.toContain('142')
    // Each loop goes back at a tap.
    const { middle } = g.key('Take back the pull of 70 inches')
    g.tap(middle)
    expect(work(g).held).toEqual([72])
    for (let i = 0; i < 3; i++) {
      g.press('10 inches more')
      g.press('Add this pull')
    }
    expect(work(g).held).toEqual([72, 10, 10, 10])
    g.press('10 inches more')
    expect(g.key('Add this pull').node.disabled).toBe(true)
    expect(ropesOf(first(5), work(g))).toEqual([112])
    settle(g)
    expect(g.line()).toBe('Not yet. It’s 32 inches short.')
    expect(art(g)).toContain('72 + 10 + 10 + 10 + 10 = 112 inches')
    expect(art(g)).toContain('12 × 12 = 144 inches')
    // Seen from further off: all of the order is on the rule.
    expect(art(g)).toContain('100')
    g.press('Change it')
    expect(work(g)).toEqual(W(10, [], [72, 10, 10, 10]))
  })
  it('has the pull that is on the ruler on its card already, added or not', () => {
    const [on, added] = [
      stand(5, window, W(72, [], [72])),
      stand(5, window, W(0, [], [72, 72])),
    ] as const
    // In dashes until it is added, and the same rope either way.
    expect(art(on)).toMatch(/All of your rope, in inches72added\+72on the ruler$/)
    const dashes = (g: typeof on): number => markup(g).split('stroke-dasharray="7 6"').length - 1
    expect([dashes(on), dashes(added)]).toEqual([1, 1])
    for (const g of [on, added]) {
      expect(art(g)).not.toContain('144')
      expect(g.key('Submit').node.disabled).toBe(false)
      settle(g)
      expect(g.line()).toBe('Yes. 4 yards is 144 inches.')
      expect(art(g)).toContain('72 + 72 = 144 inches')
    }
  })
})
