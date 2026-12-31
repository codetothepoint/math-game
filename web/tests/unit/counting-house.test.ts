// specs/stalls/w04-counting-house.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { reason, terms, wideOf } from '../../src/stalls/counting-house/chart.ts'
import * as part from '../../src/stalls/counting-house/open.ts'
import { pile, slot, stacksOf, stepOf } from '../../src/stalls/counting-house/piles.ts'
import { plan } from '../../src/stalls/counting-house/plan.ts'
import {
  fewest,
  judge,
  lifts,
  ROOM,
  ROUNDS,
  total,
  tradable,
  type Loads,
  type Order,
} from '../../src/stalls/counting-house/rounds.ts'
import { HOUSE, pause } from '../../src/stalls/counting-house/view.ts'
import * as words from '../../src/stalls/counting-house/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Layout } from '../../src/stalls/shop/kind.ts'
import { openShop as openWith } from '../../src/stalls/shop/shop.ts'
import { comma, SIZES, span, WORTH, type Size } from '../../src/stalls/shop/tens.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { clear, labels } from '../labels.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LABEL, NAME, RESULT } = words
const L3 = '1230, no hundreds'
const L4 = '3 hundreds, 14 tens, 5 ones'
const L5 = '10 x 132'
const round = (level: 1 | 2 | 3 | 4 | 5, id: string): Order => {
  const r = ROUNDS.pool(level).find((o) => o.id === id)
  if (!r) throw new Error(`no round ${id}`)
  return r
}
type Work = { aboard: number[] }
/** What is aboard, from single crates up. */
const aboard = (g: Stand): number[] | undefined => g.work<Work>()?.aboard
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: number, id: string, loads: readonly number[]) =>
  kept(level, id, { work: { aboard: loads } })
/** Where a finger goes for a load on the quay, and for what is in its hold. */
const quay = (g: Stand, s: Size) => g.key(NAME.lift(s)).middle
const hold = (g: Stand, s: Size) => g.key(NAME.back10(s)).middle

describe('the rounds (CH §4)', () => {
  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({ 1: '243', 2: '2034', 3: L3, 4: L4, 5: L5 })
    expect(round(1, '243').target).toBe(243)
    expect(round(2, '2034').target).toBe(2034)
    expect(round(3, L3)).toMatchObject({ target: 1230, broken: 2 })
    expect(round(4, L4)).toMatchObject({ target: 445, broken: null })
    expect(round(5, L5)).toMatchObject({ target: 1320, small: 132, broken: null })
  })

  it('CH-15 to CH-18, CH-23: keep every promise of their level', () => {
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level)) {
        const digits = String(o.target)
        const best = fewest(o.target, o.broken)
        const zeros = digits.split('0').length - 1
        const bad = [
          total(best) !== o.target,
          best.some((n, s) => n > (ROOM[s] ?? 0)),
          o.broken !== null && best[o.broken] > 0,
          o.target >= 10_000 || o.target < 1,
          lifts(best) > 60 || Math.max(...best) > 50,
          level < 3 && lifts(best) > 16,
          o.target === 236 || o.target === 2360,
          o.broken === 0,
          level === 1 && (digits.length !== 3 || zeros > 0),
          level === 2 && (digits.length !== 4 || zeros < 1 || zeros > 2),
          level === 3 && (digits.length !== 4 || o.broken === null || Math.max(...best) < 10),
          // A hook that wouldn't have been used isn't missed.
          o.broken !== null && fewest(o.target, null)[o.broken] === 0,
          (level === 1 || level === 2 || level === 4) && o.broken !== null,
          (o.list !== undefined) !== (level === 4),
          (o.small !== undefined) !== (level === 5),
          level === 4 && o.target >= 5000,
          level === 4 && !(o.list ?? []).some(([n]) => n >= 10),
          level === 4 &&
            (o.list ?? []).reduce((sum, [n, s]) => sum + n * WORTH[s]!, 0) !== o.target,
          level === 5 && (o.small ?? 0) * 10 !== o.target,
        ]
        expect(bad.indexOf(true), `${String(level)}: ${o.id}`).toBe(-1)
      }
    // CH-15: a hold of more than thirty is for fewer than one in three.
    const long = ROUNDS.pool(3).filter((o) => Math.max(...fewest(o.target, o.broken)) > 30)
    expect(long.length).toBeLessThan(ROUNDS.pool(3).length / 3)
    expect(long.length).toBeGreaterThan(5)
    // Every hook breaks sometimes, and some lists don't go from the biggest down.
    for (const level of [3, 5] as const)
      expect(new Set(ROUNDS.pool(level).map((o) => o.broken)).size).toBe(level === 3 ? 3 : 4)
    const down = ROUNDS.pool(4).filter((o) => {
      const sizes = (o.list ?? []).map(([, s]) => s)
      return sizes.every((s, i) => i === 0 || s < (sizes[i - 1] ?? 9))
    })
    expect(down.length).toBeGreaterThan(5)
    expect(down.length).toBeLessThan(ROUNDS.pool(4).length / 2)
  })

  it('the biggest that still fits is the fewest there can be', () => {
    // Every way to make a number, for numbers small enough to go through.
    const least = (target: number, broken: Size | null): number => {
      const sizes = SIZES.filter((s) => s !== broken)
      const count = (left: number, i: number): number => {
        const worth = WORTH[sizes[i] ?? 0] ?? 1
        if (i === sizes.length - 1) return left
        let best = Infinity
        for (let n = 0; n * worth <= left; n++)
          best = Math.min(best, n + count(left - n * worth, i + 1))
        return best
      }
      return count(target, 0)
    }
    for (const n of [7, 10, 99, 100, 243, 305, 1230])
      for (const broken of [null, 1, 2, 3] as const)
        expect(lifts(fewest(n, broken)), `${String(n)} ${String(broken)}`).toBe(least(n, broken))
  })

  it('the judge agrees with the sum, one crate either side', () => {
    const o = round(1, '243')
    expect(judge(o, [3, 4, 2, 0])).toBe('right')
    expect(judge(o, [2, 4, 2, 0])).toBe('few')
    expect(judge(o, [4, 4, 2, 0])).toBe('many')
    expect(judge(o, [13, 3, 2, 0])).toBe('tide')
    expect(judge(o, [3, 24, 0, 0])).toBe('tide')
    const b = round(3, L3)
    expect(judge(b, [0, 23, 0, 1])).toBe('right')
    expect(judge(b, [10, 22, 0, 1])).toBe('tide')
    expect(judge(b, [9, 22, 0, 1])).toBe('few')
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level).filter((_, i) => i % 7 === 0)) {
        const [ones, ...rest] = fewest(o.target, o.broken)
        expect(judge(o, [ones, ...rest] as unknown as Loads)).toBe('right')
        expect(judge(o, [ones + 1, ...rest] as unknown as Loads)).toBe('many')
        if (ones) expect(judge(o, [ones - 1, ...rest] as unknown as Loads)).toBe('few')
      }
  })

  it('CH-10: where the lifts weren’t the fewest there is always a ten that one bigger load could have carried', () => {
    for (const o of [
      round(1, '243'),
      round(3, L3),
      round(5, L5),
      ...ROUNDS.pool(3).filter((_, i) => i % 211 === 0),
    ])
      for (let t = 0; t <= 9; t++)
        for (let h = 0; h <= ROOM[2]; h++)
          for (let d = 0; d <= ROOM[1]; d++) {
            const ones = o.target - t * 1000 - h * 100 - d * 10
            if (ones < 0 || ones > ROOM[0]) continue
            const loads: Loads = [ones, d, h, t]
            if (o.broken !== null && loads[o.broken] > 0) continue
            if (tradable(o, loads).length > 0 !== (judge(o, loads) === 'tide'))
              expect.fail(`${o.id}: ${String(loads)}`)
          }
  })
})

describe('the crane (CH-02)', () => {
  it('is quick, takes a breath at every ten, and can be stopped there', () => {
    let t = 0.34
    const when: number[] = []
    for (let n = 1; n <= 42; n++) {
      when.push(t)
      t += pause(n, n)
    }
    expect(when[41]).toBeLessThan(6.8)
    expect(when[9]).toBeLessThan(2)
    for (const ten of [10, 20, 30, 40]) {
      expect(when[ten]! - when[ten - 1]!).toBeGreaterThan(0.44)
      expect(when[ten + 1]! - when[ten]!).toBeGreaterThan(0.15)
    }
    // The same on the way back.
    expect(pause(40, 12, true)).toBeGreaterThanOrEqual(0.45)
    expect(pause(39, 12, true)).toBeGreaterThan(0.15)
    expect(pause(35, 12, true)).toBeLessThan(0.1)
  })

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`lifts once for a tap or a drag, goes on while it is held, and takes back the same way (${shape})`, () => {
      const g = open(part, { window, kept: at(1, '243', [0, 0, 0, 0]) })
      g.tap(quay(g, 2))
      expect(aboard(g)).toEqual([0, 0, 1, 0])
      expect(g.said()).toBe('Aboard: a layer of 100. 1 lift.')
      g.drag(quay(g, 2), hold(g, 1)) // it goes into its own hold wherever it is let go
      expect(aboard(g)).toEqual([0, 0, 2, 0])
      g.drag(quay(g, 2), quay(g, 0)) // not on the ship: back to its place
      expect(aboard(g)).toEqual([0, 0, 2, 0])
      g.send('down', quay(g, 1))
      run(2.4)
      g.send('up', quay(g, 1))
      run(0.04)
      const n = aboard(g)![1]!
      expect(n).toBeGreaterThan(8)
      run(2)
      expect(aboard(g)).toEqual([0, n, 2, 0]) // it stops when it is let go
      expect(g.said()).toBe(NAME.aboard([0, n, 2, 0]))
      g.tap(hold(g, 1))
      expect(aboard(g)![1]).toBe(n - 1)
      g.send('down', hold(g, 1))
      run(6)
      g.send('up', hold(g, 1))
      expect(aboard(g)).toEqual([0, 0, 2, 0]) // and no further than nothing
      g.drag(hold(g, 2), quay(g, 0)) // off the ship
      expect(aboard(g)).toEqual([0, 0, 1, 0])
      g.drag(hold(g, 2), hold(g, 0)) // still on it
      run(1)
      expect(aboard(g)).toEqual([0, 0, 1, 0])
      expect(art(g)).not.toMatch(/NaN|undefined/)
    })

  it('a thumb that rolls is still holding', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, '243', [0, 0, 0, 0]) })
    const [x, y] = quay(g, 1)
    g.send('down', [x, y])
    g.send('move', [x + 11, y - 9])
    run(1)
    g.send('move', [x + 40, y - 60]) // the crane is going: only letting go stops it
    run(0.5)
    g.send('up', [x + 40, y - 60])
    expect(aboard(g)![1]).toBeGreaterThan(3)
  })

  it('one that is taken back while it is still on its way up turns round', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, '243', [0, 0, 0, 0]) })
    g.tap(quay(g, 2))
    run(0.1)
    g.tap(hold(g, 2))
    expect(aboard(g)).toEqual([0, 0, 0, 0])
    run(1)
    expect(g.key('Submit').node.disabled).toBe(true)
    g.tap(quay(g, 2))
    run(1)
    expect(aboard(g)).toEqual([0, 0, 1, 0])
  })

  it('the wall of the sky, the water and a broken hook’s load lift nothing', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(3, L3, [0, 0, 0, 0]) })
    expect(g.key(NAME.lift(2)).node.disabled).toBe(true)
    expect(g.said()).toContain(NAME.broken(2))
    expect(g.said()).toContain('The ship wants 1,230 crates.')
    const still = art(g) + (g.root.getElementById('art')?.innerHTML ?? '')
    const shown = (): string => art(g) + (g.root.getElementById('art')?.innerHTML ?? '')
    g.tap([460, 30])
    g.tap([880, 200])
    run(1)
    expect(shown()).toBe(still)
    // CH-05: whoever tries the broken one is answered, and it comes to rest.
    for (const on of [quay(g, 2), hold(g, 2)]) {
      g.played.length = 0
      g.tap(on)
      run(0.1)
      expect(g.said().trim()).toBe(NAME.broken(2))
      expect(g.played).toEqual(['back'])
      expect(shown()).not.toBe(still)
      run(1.5)
      expect(shown()).toBe(still)
    }
    expect(aboard(g)).toEqual([0, 0, 0, 0])
  })

  it('CH-06: has room for so many and no more', () => {
    const g = open(part, { kept: at(1, '243', [98, 0, 0, 9]) })
    expect(g.key(NAME.lift(3)).node.disabled).toBe(true)
    g.tap(quay(g, 3))
    expect(aboard(g)).toEqual([98, 0, 0, 9])
    g.send('down', quay(g, 0))
    run(3)
    expect(g.said()).toBe(NAME.full(0))
    g.send('up', quay(g, 0))
    expect(aboard(g)).toEqual([99, 0, 0, 9])
  })

  it('CH-02: says that a load can be held after four taps, until one was', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, '243', [0, 0, 0, 0]) })
    for (let i = 0; i < 3; i++) g.tap(quay(g, 1))
    expect(art(g)).not.toContain(LABEL.hold)
    g.tap(quay(g, 1))
    expect(art(g)).toContain(LABEL.hold)
    g.send('down', quay(g, 1))
    run(1)
    g.send('up', quay(g, 1))
    for (let i = 0; i < 5; i++) g.tap(quay(g, 0))
    expect(art(g)).not.toContain(LABEL.hold)
  })

  it('CH-02: a red −1 says which hold can be taken from, and works where it is', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, '243', [2, 0, 1, 0]) })
      const signs = [...g.root.querySelectorAll('#art text')].filter(
        (t) => t.textContent === LABEL.off,
      )
      // Biggest first, as the holds are.
      expect(signs.map((t) => t.getAttribute('fill') === '#fff')).toEqual([
        false,
        true,
        false,
        true,
      ])
      // A finger on the button itself.
      const { x, y, w } = g.key(NAME.back(2))
      g.tap([x + w * 0.25, y + g.key(NAME.back(2)).h - 14])
      expect(aboard(g), String(window)).toEqual([2, 0, 0, 0])
      g.game.stop()
    }
  })

  it('SH-34: with reduce motion on a lift is there at once, and nothing hops', () => {
    const g = open(part, { calm: true, kept: at(1, '243', [0, 0, 0, 0]) })
    g.tap(quay(g, 2))
    const html = g.root.getElementById('art')?.innerHTML
    run(1)
    expect(g.root.getElementById('art')?.innerHTML).toBe(html)
  })

  it('a second finger, a drag out of the window and a window that turns leave nothing half done', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, '243', [0, 0, 0, 0]) })
    const second = { pointerId: 2, isPrimary: false }
    g.send('down', quay(g, 1))
    g.send('down', quay(g, 2), 'art', second)
    g.send('up', quay(g, 2), 'art', second)
    g.send('up', quay(g, 1))
    run(1)
    expect(aboard(g)).toEqual([0, 1, 0, 0])
    g.send('down', quay(g, 2))
    g.send('move', [-40, -60])
    g.send('up', [-40, -60])
    run(1)
    expect(aboard(g)).toEqual([0, 1, 0, 0])
    g.send('down', quay(g, 2))
    g.send('move', hold(g, 2))
    globalThis.dispatchEvent(new Event('resize'))
    g.send('move', hold(g, 1))
    g.send('up', hold(g, 1))
    run(2)
    expect(aboard(g)).toEqual([0, 1, 0, 0])
    for (let i = 0; i < 12; i++) {
      g.send('down', quay(g, 0))
      g.send('up', quay(g, 0))
    }
    run(1)
    expect(aboard(g)).toEqual([12, 1, 0, 0])
    expect(art(g)).toContain('1 × 10 + 12 × 1')
  })

  it('SH-33: every lift can be made with keys, one or ten at a time', () => {
    const g = open(part, { kept: at(3, L3, [0, 0, 0, 0]) })
    g.press('Lift a block of 1,000')
    g.press('Lift 10 rows of 10')
    g.press('Lift 10 rows of 10')
    for (let i = 0; i < 4; i++) g.press('Lift a row of 10')
    g.press('Take back a row of 10')
    expect(aboard(g)).toEqual([0, 23, 0, 1])
    expect(g.said()).toBe('Aboard: a block of 1,000 and 23 rows of 10. 24 lifts.')
    g.press('Take back 10 rows of 10')
    expect(aboard(g)).toEqual([0, 13, 0, 1])
    expect(g.key(NAME.back(0)).node.disabled).toBe(true)
    expect(g.key(NAME.back10(3)).node.disabled).toBe(true)
  })

  it('CH-04, CH-16, CH-17: nothing before Submit gives the total, or says whether it is right', () => {
    const cases: [number, string, number[], string][] = [
      [3, L3, [0, 23, 0, 1], '1,230'],
      [4, L4, [5, 4, 4, 0], '445'],
      [5, L5, [0, 2, 3, 1], '1,320'],
    ]
    for (const [level, id, loads, sum] of cases) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, id, loads) })
      run(1)
      expect(art(g)).not.toContain('=')
      const written = [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
      expect(written.filter((t) => t?.includes(sum))).toHaveLength(level === 3 ? 1 : 0) // only where the flag says it
      expect(art(g)).toContain(terms(loads as unknown as Loads).join(' + '))
      expect(art(g)).toContain(words.liftsOf(lifts(loads as unknown as Loads)))
      expect(g.root.getElementById('art')?.innerHTML).not.toContain('#2f9e44') // no tick
      g.game.stop()
    }
  })

  it('CH-20: says at level 5 that it wants ten times what the yellow boat has', () => {
    const g = open(part, { kept: at(5, L5, [0, 0, 0, 0]) })
    expect(g.line()).toBe('Ten times the yellow boat, in fewest lifts')
    expect(g.said()).toBe(
      'Ten times the yellow boat, in fewest lifts. The yellow boat took 132 crates. The ship wants 10 times as many.',
    )
    expect(art(g)).toContain('132')
    const four = open(part, { kept: at(4, L4, [0, 0, 0, 0]) })
    expect(four.said()).toContain('The ship wants 3 hundreds, 14 tens and 5 ones of crates.')
  })
})

/** How the shop is laid out in a window. */
function layoutOf(window: readonly [number, number]): Layout {
  let got: Layout | null = null
  const spy = { ...HOUSE, room: (l: Layout) => ((got = l), '') }
  open({ open: (box, host) => openWith(box, host, spy) }, { window }).game.stop()
  if (!got) throw new Error('no layout')
  return got
}

describe('what things are called (TS-61)', () => {
  const windows = [...Object.values(WINDOWS), [568, 320], [640, 360]] as const

  it('CH-05: the boards over a hold say which loads can’t be lifted, inside that hold', () => {
    const cases: [string, Size, string][] = [[L3, 2, 'hundreds']]
    for (const s of [1, 3] as const) {
      const o = ROUNDS.pool(3).find((r) => r.broken === s)!
      cases.push([o.id, s, s === 1 ? 'tens' : 'thousands'])
    }
    for (const window of windows) {
      const l = layoutOf(window)
      const p = plan(l)
      const x = (v: number): number => (v - l.view.left) / l.view.dp
      const y = (v: number): number => (v - l.view.top) / l.view.dp
      for (const [id, s, name] of cases) {
        const g = open(part, { window, kept: at(3, id, [0, 0, 0, 0]) })
        const r = p.hold(s)
        const inside = labels(g, l).filter(
          (w) => w.x > x(r.x) && w.x + w.w < x(r.x + r.w) && w.y > y(r.y) && w.y + w.h < y(p.floor),
        )
        // In a hold too narrow for the word it is the number on the load's own tag.
        const tight = (window[0] === 568 && s > 1) || (window[0] === 360 && s === 3)
        const tag = tight ? comma(WORTH[s]!) : name
        const says = inside.map((w) => w.words)
        expect(says.join(' '), String(window)).toBe(`no ${tag}`)
        for (const words of says) {
          // The tag on the quay has the number too.
          clear(g, l, words, tight && words !== 'no' ? 2 : 1)
        }
        g.game.stop()
      }
      const g = open(part, { window, kept: at(1, '243', [0, 0, 0, 0]) })
      expect(art(g)).not.toMatch(/\bno /)
      g.game.stop()
    }
  })

  it('CH-17: the flag names the yellow boat, and the boat says what its number counts', () => {
    const id = ROUNDS.pool(5).toSorted((a, b) => (b.small ?? 0) - (a.small ?? 0))[0]!.id
    for (const window of windows) {
      const l = layoutOf(window)
      for (const round of [L5, id]) {
        const g = open(part, { window, kept: at(5, round, [0, 0, 0, 0]) })
        for (const line of LABEL.times) clear(g, l, line)
        const took = ROUNDS.pool(5).find((o) => o.id === round)?.small ?? 0
        clear(g, l, `${String(took)} crates`)
        g.game.stop()
      }
    }
  })

  it('CH-10: the card says that the number is all it got, clear of its digits', () => {
    for (const window of windows) {
      const l = layoutOf(window)
      for (const [level, id, loads] of [
        [1, '243', [13, 3, 2, 0]],
        [2, '2034', [99, 99, 9, 9]],
        [5, L5, [2, 3, 1, 0]],
      ] as const) {
        const g = open(part, { window, calm: true, kept: at(level, id, loads) })
        g.press('Submit')
        run(6)
        clear(g, l, LABEL.got)
        clear(g, l, LABEL.wants)
        g.game.stop()
      }
    }
  })
})

describe('where things are', () => {
  const layouts = (): [string, Layout][] =>
    [
      ...Object.entries(WINDOWS),
      ['tiny', [360, 640]],
      ['short', [640, 360]],
      ['low', [568, 320]],
    ].map(([name, window]) => [name as string, layoutOf(window as [number, number])])

  it('CH-01, CH-03: everything aboard lies in its own hold, and every load on the quay', () => {
    for (const [name, l] of layouts()) {
      const p = plan(l)
      for (const s of SIZES) {
        const r = p.hold(s)
        for (const n of [1, 9, 10, 42, 70, 99].filter((v) => v <= ROOM[s])) {
          const many = stepOf(stacksOf(s, n))
          for (let i = 0; i < n; i++) {
            const q = slot(p, s, i, many)
            const { w, h } = span(s, q.u)
            const what = `${name}: ${String(s)}, ${String(i)} of ${String(n)}`
            expect(q.x, what).toBeGreaterThan(r.x - 1)
            expect(q.x + w, what).toBeLessThan(r.x + r.w + 1)
            expect(q.y - h, what).toBeGreaterThan(r.y - 14)
            expect(q.y, what).toBeLessThan(r.y + r.h)
          }
        }
        const { x, y, u, cell } = p.spot(s)
        const { w, h } = span(s, u)
        const { play, view } = l
        expect(x - w / 2, name).toBeGreaterThan(cell.x - 1)
        expect(x + w / 2, name).toBeLessThan(cell.x + cell.w + 1)
        expect(y - h, name).toBeGreaterThan(p.water - 8) // the numbers on the ship stay in view
        expect(y + p.tag, name).toBeLessThan(play.y + play.h + 6)
        expect(cell.w / view.dp, name).toBeGreaterThanOrEqual(48)
        expect(cell.h / view.dp, name).toBeGreaterThanOrEqual(46)
        if (l.shape === 'wide') expect(cell.x + cell.w, name).toBeLessThan(l.corner.x + 1)
      }
      expect(p.board.y).toBeGreaterThanOrEqual(l.play.y)
      expect(wideOf('9 × 1,000 + 99 × 100', p.note)).toBeLessThan(p.board.w)
    }
  })

  it('SH-31: every letter is at least 13 dp, at play and on the card', () => {
    const works: [number, string, number[]][] = [
      [2, '2034', [99, 99, 99, 9]],
      [3, L3, [10, 22, 0, 1]],
      [4, L4, [5, 4, 4, 0]],
      [5, L5, [0, 2, 3, 1]],
      [5, L5, [10, 1, 3, 1]],
    ]
    for (const window of [
      WINDOWS.wide,
      WINDOWS.square,
      WINDOWS.tall,
      [568, 320],
      [360, 640],
    ] as const)
      for (const [level, id, loads] of works) {
        const g = open(part, { window, calm: true, kept: at(level, id, loads) })
        const all = g.root.getElementById('art')
        const dp = Number(all?.getAttribute('viewBox')?.split(' ')[2]) / window[0]
        const small = (out: boolean): string[] =>
          [...(all?.querySelectorAll('text') ?? [])]
            // The ship itself is further out when it is over. Its number is on the card.
            .filter((t) => !(out && all?.children[1]?.contains(t)))
            .filter((t) => !t.closest('[opacity="0.00"]'))
            .filter((t) => Number(t.getAttribute('font-size')) / dp < 12.9)
            .map((t) => `${window.join('x')} ${id}: ${t.textContent}`)
        expect(small(false)).toEqual([])
        g.press('Submit')
        run(0.5)
        expect(small(true)).toEqual([])
        g.game.stop()
      }
  })

  it('CH-03: a full ten is drawn as one of the next size', () => {
    const [, l] = layouts()[0]!
    const p = plan(l)
    const still = { from: 1, to: 1, t: 1 }
    const count = (s: Size, n: number): number =>
      pile(p, s, n, still).split('fill="#f2cb92"').length - 1
    expect(count(0, 9)).toBe(9)
    expect(count(0, 10)).toBe(1)
    expect(count(1, 42)).toBe(6)
    expect(count(2, 10)).toBe(1)
    expect(count(2, 9)).toBe(9)
    // They fill the floor from the front: the first of them stands on it.
    expect(slot(p, 1, 0).y).toBeCloseTo(p.floor - 5)
    expect(slot(p, 1, 9).y).toBeLessThan(slot(p, 1, 0).y)
  })
})

describe('the result (CH §3)', () => {
  const ends: [number, string, number[], keyof typeof RESULT, string[]][] = [
    [1, '243', [3, 4, 2, 0], 'right', ['2 × 100 + 4 × 10 + 3 × 1 = 243', '2 + 4 + 3 = 9 lifts']],
    [
      1,
      '243',
      [13, 3, 2, 0],
      'tide',
      ['2 × 100 + 3 × 10 + 13 × 1 = 243', '10 ones = 1 ten', '18 lifts. 9 would do.'],
    ],
    [1, '243', [2, 4, 2, 0], 'few', ['= 242', '1 short']],
    [2, '2034', [4, 3, 0, 3], 'many', ['3 × 1,000 + 3 × 10 + 4 × 1 = 3,034', '1,000 too many']],
    [
      3,
      L3,
      [0, 23, 0, 1],
      'right',
      ['1 × 1,000 + 23 × 10 = 1,230', '2 hundreds = 20 tens', '1 + 23 = 24 lifts'],
    ],
    [4, L4, [5, 4, 4, 0], 'right', ['14 tens = 1 hundred and 4 tens', '4 + 4 + 5 = 13 lifts']],
    [4, L4, [5, 14, 3, 0], 'tide', ['10 tens = 1 hundred', '22 lifts. 13 would do.']],
    [5, L5, [0, 2, 3, 1], 'right', ['10 × 132 = 1,320', 'Yellow boat']],
    [5, L5, [2, 3, 1, 0], 'few', ['1,188 short', '10 × 132 = 1,320']],
  ]
  for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall])
    for (const [level, id, loads, end, lines] of ends)
      it(`${id} with ${loads.join()}: ${end} (${window.join('x')})`, () => {
        // All of it in one window. In the others only its end, which is the same (SH-34).
        const calm = window !== WINDOWS.wide
        const g = open(part, { window, calm, kept: at(level, id, loads) })
        g.press('Submit')
        run(calm ? 6 : 8)
        expect(g.line()).toBe(RESULT[end])
        for (const l of lines) expect(art(g)).toContain(l)
        // PT-04: the number has its tick wherever it is right, and only there.
        const ticks = (g.root.getElementById('art')?.innerHTML ?? '').split('#2f9e44').length - 1
        expect(ticks > 0).toBe(end === 'right' || end === 'tide')
        const sum = total(loads as unknown as Loads)
        expect(g.said()).toContain(
          `${words.liftsOf(lifts(loads as unknown as Loads))}. The ship wanted`,
        )
        expect(g.said()).toContain(sum > 999 ? `${String(sum)[0] ?? ''},` : String(sum))
        expect(g.all(/^(Lift|Take back)/)).toHaveLength(0)
      })

  it('says what to trade: the size with the most to spare, never up to a broken hook', () => {
    const o = round(3, L3)
    expect(reason(o, [10, 22, 0, 1], 'tide')).toMatchObject({ pic: [0, 1] })
    expect(tradable(o, [0, 23, 0, 1])).toEqual([])
    expect(reason(round(1, '243'), [13, 23, 0, 0], 'tide').lines.map(([t]) => t)).toEqual([
      '36 lifts. 9 would do.',
      '10 tens = 1 hundred',
    ])
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const loads of [
      [3, 4, 2, 0],
      [13, 3, 2, 0],
      [1, 0, 2, 0],
      [9, 9, 2, 0],
    ]) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, window: WINDOWS.wide, kept: at(1, '243', loads) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([500, 200])
        } else run(12)
        const html = g.root.getElementById('art')?.innerHTML ?? ''
        g.game.stop()
        return html
      }
      const whole = end(false, false)
      expect(end(false, true)).toBe(whole)
      expect(end(true, false)).toBe(whole)
    }
  })

  it('with reduce motion on, holding still counts', () => {
    const g = open(part, { calm: true, kept: at(3, L3, [0, 0, 0, 0]) })
    g.send('down', quay(g, 1))
    run(2)
    g.send('up', quay(g, 1))
    expect(aboard(g)![1]).toBeGreaterThan(8)
  })

  it('Submit in the middle of a hold counts what has left the quay', () => {
    const g = open(part, { kept: at(1, '243', [3, 0, 2, 0]) })
    g.send('down', quay(g, 1))
    run(1)
    const n = aboard(g)![1]!
    g.press('Submit')
    run(12)
    expect(n).toBeGreaterThan(1)
    expect(g.said()).toContain(`${String(n)} rows of 10`)
  })
})

describe('coming back', () => {
  it('SH-08, SH-50: finds the same loads, and starts afresh from work that can’t be', () => {
    const g = open(part, { kept: at(3, L3, [4, 23, 0, 1]) })
    expect(aboard(g)).toEqual([4, 23, 0, 1])
    expect(art(g)).toContain('1 × 1,000 + 23 × 10 + 4 × 1')
    for (const odd of [
      [4, 23, 1, 1], // on a broken hook
      [100, 0, 0, 0],
      [0, 0, 0, 10],
      [-1, 0, 0, 0],
      [0.5, 0, 0, 0],
      [0, 0, 0],
      ['1', 0, 0, 0],
    ]) {
      const back = open(part, { kept: kept(3, L3, { work: { aboard: odd } }) })
      expect(aboard(back), String(odd)).toEqual([0, 0, 0, 0])
      back.game.stop()
    }
  })

  it('what was in the hand goes back when the game is left', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, '243', [0, 0, 1, 0]) })
    g.send('down', quay(g, 1))
    g.send('move', hold(g, 1))
    g.game.rest()
    run(1)
    expect(aboard(g)).toEqual([0, 0, 1, 0])
  })
})

keepsTheRules('counting-house', HOUSE, words, (g) => {
  g.press(
    g.labels().includes(NAME.lift(3)) && !g.key(NAME.lift(3)).node.disabled
      ? NAME.lift(3)
      : NAME.lift(2),
  )
  g.press(NAME.lift(0))
})
