// specs/stalls/w04-bulk-bins.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/bulk-bins/open.ts'
import { helpings, judge, ROUNDS, served, total } from '../../src/stalls/bulk-bins/rounds.ts'
import { BINS } from '../../src/stalls/bulk-bins/view.ts'
import * as words from '../../src/stalls/bulk-bins/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { standsApart } from '../labels-apart.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words

describe('the orders (BB §4)', () => {
  it('BB-15, BB-23: always fit the trough, never at its end, and are never in sevenths', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      for (const o of pool) {
        const pounds = total(o) / o.d
        const n = helpings(o).length
        const bad = [
          pounds >= o.pounds,
          o.d === 7 || o.d < 2 || o.d > 10,
          o.kinds.some((k) => k.n < 1 || k.n >= o.d),
          o.kinds.length > 1 && o.kinds[0]!.n === o.kinds[1]!.n,
          level === 1 && (n < 3 || n > 8 || o.kinds[0]!.n !== 1 || pounds >= 3 || o.pounds > 3),
          level === 2 && (n < 3 || n > 5 || o.kinds[0]!.n < 2 || pounds >= 4 || o.pounds !== 4),
          level === 3 && (n < 6 || n > 9 || pounds > 7 || o.pounds !== 8),
          level === 4 && (o.kinds.length !== 2 || o.pounds !== 6),
          level === 5 && (n < 6 || n > 9 || ![6, 8, 9, 10].includes(o.d) || o.pounds !== 8),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${o.id}`).toBe(-1)
      }
      if (level > 2)
        expect(pool.filter((o) => total(o) % o.d === 0).length / pool.length).toBeLessThanOrEqual(
          0.2,
        )
    }
  })

  it('serves first come, first served', () => {
    const o = ROUNDS.pool(3).find((x) => x.id === '6*3/4')!
    expect(judge(o, 18)).toBe('right')
    expect(served(o, 18)).toEqual([3, 3, 3, 3, 3, 3])
    expect(judge(o, 14)).toBe('short')
    expect(served(o, 14)).toEqual([3, 3, 3, 3, 2, 0])
    expect(judge(o, 20)).toBe('over')
    expect(served(o, 20)).toEqual([3, 3, 3, 3, 3, 3])
  })
})

describe('the trough', () => {
  const L3 = '6*3/4'
  const at = (n: number, id = L3, level = 3) => kept(level, id, { work: { at: n } })
  const art = (g: ReturnType<typeof open>): string =>
    g.root.getElementById('art')?.textContent ?? ''
  /** Where so many marks along the trough is on the screen. */
  const mark = (g: ReturnType<typeof open>, n: number, all = 32): [number, number] => {
    const [a, b] = [g.key(NAME.backPound), g.key(NAME.onPound)]
    return [a.x + ((b.x + b.w - a.x) * n) / all, a.y + a.h / 2]
  }

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`BB-02, BB-03: the gate is dragged and called from mark to mark (${shape})`, () => {
      const g = open(part, { window, kept: at(0) })
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(mark(g, 0), mark(g, 10))
      expect(g.work()).toEqual({ at: 10 })
      expect(g.said()).toBe('The gate is at 2 pounds and 2 quarters.')
      g.tap(mark(g, 20)) // it comes to the finger
      expect(g.work()).toEqual({ at: 20 })
      g.send('down', mark(g, 20))
      g.send('move', mark(g, 90)) // no further than the end
      expect(g.work()).toEqual({ at: 32 })
      g.send('move', mark(g, 25.2))
      g.send('up', mark(g, 25.2))
      expect(g.work()).toEqual({ at: 25 })
    })

  it('BB-03: has no buttons to count the answer out with: nothing outside the trough moves the gate', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(20) })
      const trough = g.key(NAME.backPound)
      let taps = 0
      for (let y = 70; y < window[1] - 4; y += 11)
        for (let x = 6; x < window[0]; x += 19) {
          const low = y > trough.y - 90 && y < trough.y + trough.h + 58
          const corner = x > window[0] - 175 && y > window[1] - 80
          if (low || corner) continue
          g.tap([x, y])
          taps++
        }
      expect(taps, String(window)).toBeGreaterThan(100)
      expect(g.work()).toEqual({ at: 20 })
      g.game.stop()
    }
  })

  it('BB-03: a gate that rested on a mark stays there when the finger slips as it lifts, and only then', () => {
    const g = open(part, { kept: at(0) })
    const slide = (rest: number, then: number, wait: number): number => {
      const now = g.work<{ at: number }>()!.at
      g.send('down', mark(g, now))
      g.send('move', mark(g, rest - 6))
      g.send('move', mark(g, rest))
      run(0.5)
      g.send('move', mark(g, then))
      run(wait)
      g.send('up', mark(g, then))
      return g.work<{ at: number }>()!.at
    }
    expect(slide(18, 18.6, 0.04)).toBe(18)
    expect(slide(18, 17.4, 0.04)).toBe(18)
    expect(slide(18, 18.6, 0.4)).toBe(19) // meant
    expect(slide(19, 20, 0.04)).toBe(20) // a whole mark is no slip, however quick
    expect(slide(20, 23, 0.04)).toBe(23)
    expect(g.said()).toBe('The gate is at 5 pounds and 3 quarters.')
  })

  it('BB-03: can be put on any mark where they are closer than a finger can tell', () => {
    // Eighty marks in a small phone's trough: a mark is under 4 dp.
    const g = open(part, { window: WINDOWS.small, kept: kept(5, '8*4/10', { work: { at: 31 } }) })
    const now = (): number => g.work<{ at: number }>()!.at
    g.tap(mark(g, 32, 80))
    expect(now()).toBe(32)
    // A slow finger goes through them one by one.
    const [x, y] = mark(g, 32, 80)
    const seen = new Set<number>()
    g.send('down', [x, y - 60])
    for (let i = 1; i <= 40; i++) {
      g.send('move', [x + i, y - 60])
      run(0.04)
      seen.add(now())
    }
    g.send('up', [x + 40, y - 60])
    expect([...seen]).toEqual(Array.from({ length: seen.size }, (_, i) => 32 + i))
    expect(now()).toBeGreaterThan(35)
    expect(now()).toBeLessThan(38)
    // A quick one keeps up with itself.
    const before = now()
    g.send('down', [x, y - 60])
    for (let i = 1; i <= 10; i++) {
      g.send('move', [x - i * 12, y - 60])
      run(0.02)
    }
    g.send('up', [x - 120, y - 60])
    expect(before - now()).toBeGreaterThan(24)
  })

  it('BB-03: turns when the finger does, though it went out slowly and came back quickly', () => {
    const g = open(part, { window: WINDOWS.small, kept: kept(5, '8*4/10', { work: { at: 0 } }) })
    const [x, y] = mark(g, 0, 80)
    const go = (from: number, to: number, speed: number): void => {
      const steps = Math.ceil(Math.abs(to - from) / speed / 0.02)
      for (let i = 1; i <= steps; i++) {
        g.send('move', [x + from + ((to - from) * i) / steps, y - 60])
        run(0.02)
      }
    }
    g.send('down', [x, y - 60])
    go(0, 90, 60)
    go(90, 0, 600)
    expect(g.work()).toEqual({ at: 0 })
    run(0.3)
    go(0, 30, 60)
    g.send('up', [x + 30, y - 60])
    expect(g.work<{ at: number }>()!.at).toBeGreaterThan(1)
  })

  it('SH-33: goes by marks and by pounds from the keys, and stops at both ends', () => {
    const g = open(part, { kept: at(0) })
    expect(g.key(NAME.back).node.disabled).toBe(true)
    for (let i = 0; i < 4; i++) g.press(NAME.onPound)
    g.press(NAME.on)
    g.press(NAME.on)
    expect(g.work()).toEqual({ at: 18 })
    expect(g.said()).toBe('The gate is at 4 pounds and 2 quarters.')
    for (let i = 0; i < 4; i++) g.press(NAME.onPound)
    expect(g.work()).toEqual({ at: 32 })
    expect(g.key(NAME.onPound).node.disabled).toBe(true)
  })

  it('BB-01: says who is waiting, for how much, and what the trough holds', () => {
    const g = open(part, { kept: at(5, '3*1/4+2*3/4', 4) })
    expect(g.said()).toMatch(
      /^Slide the gate\. Just enough oats for everyone\. 3 (hens|goats|pigs) want 1 quarter of a pound each and 2 (hens|goats|pigs) want 3 quarters of a pound each\. The trough holds 6 pounds, marked in quarters\. The gate is at 1 pound and 1 quarter\.$/,
    )
    expect(art(g)).toContain('3×14+2×34=114')
  })

  it('BB-03: a tap on the trough close to the gate brings it there too, and one on the gate leaves it', () => {
    const g = open(part, { window: WINDOWS.tall ?? [412, 780], kept: at(20) })
    g.tap(mark(g, 22))
    expect(g.work()).toEqual({ at: 22 })
    g.tap(mark(g, 22.2))
    expect(g.work()).toEqual({ at: 22 })
  })

  it('BB-10: a total under a pound is only written one way', () => {
    const g = open(part, { kept: kept(1, '3*1/5', { work: { at: 3 } }) })
    g.press('Submit')
    run(12)
    expect(g.said()).toBe(`Everybody is served. That is 3 fifths of a pound. ${RESULT.right}`)
    expect(art(g)).toContain('3×15=35')
    expect(art(g)).not.toContain('35=35')
  })

  for (const [n, word] of [
    [62, 'pound short'],
    [64, 'pound left'],
    [53, 'pound short'],
    [74, 'pounds left'],
  ] as const)
    it(`BB-10: says how much it was, and of what: ${word} at ${String(n)}`, () => {
      const g = open(part, { kept: kept(5, '9*7/10', { work: { at: n } }) })
      g.press('Submit')
      run(8.5)
      const much = { 62: '110', 64: '110', 53: '1', 74: '1110' }[n]
      expect(art(g)).toContain(much + word.replace(' ', ''))
    })

  for (const [id, n] of [
    ['8*1/3', 1],
    ['5*1/4', 1],
    ['3*1/6', 11],
  ] as const)
    it(`BB-10: how much was short or left is always written inside the trough: ${id} at ${String(n)}`, () => {
      const g = open(part, { window: [360, 640], kept: kept(1, id, { work: { at: n } }) })
      g.press('Submit')
      run(8)
      const word = [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])].find((e) =>
        /^(short|left)$/.test(e.textContent),
      )
      expect(word).toBeDefined()
      const x = Number(word?.getAttribute('x'))
      expect(x).toBeGreaterThan(60)
      expect(x).toBeLessThan(600)
    })

  it('BB-02, BB-10: the ruler says pounds, and so does what was short or left, clear of everything', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320] as const])
      for (const [level, id, n, word] of [
        [1, '5*1/4', 2, 'pound'],
        [3, '6*3/4', 10, 'pounds'],
        [5, '9*7/10', 76, 'pounds'],
        [5, '9*7/10', 1, 'pounds'],
      ] as const) {
        const g = open(part, { window, kept: at(0, id, level) })
        standsApart(g, 'pounds', window)
        g.game.stop()
        const then = open(part, { window, kept: at(n, id, level) })
        standsApart(then, 'pounds', window)
        then.press('Submit')
        run(9)
        standsApart(then, 'pounds', window, { times: word === 'pounds' ? 2 : 1 })
        if (word === 'pound') standsApart(then, 'pound', window)
        standsApart(then, n === 76 ? 'left' : 'short', window)
        then.game.stop()
      }
  })

  it('SH-33: a key that goes dead hands the keyboard on', () => {
    const g = open(part, { kept: at(1) })
    const back = g.key(NAME.back).node
    back.focus()
    g.press(NAME.back)
    expect(back.disabled).toBe(true)
    const now = g.root.activeElement as HTMLButtonElement
    expect(now.disabled).toBe(false)
    expect(now.getAttribute('aria-label') ?? now.textContent).toBe(NAME.onPound)
    // A key still held down presses nothing there until it is let go.
    const key = (repeat: boolean): boolean =>
      now.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          repeat,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      )
    expect(key(true)).toBe(false)
    expect(key(false)).toBe(true)
    expect(key(true)).toBe(true)
  })

  for (const [n, line, heard] of [
    [18, RESULT.right, 'Everybody is served. That is 18 quarters, 4 pounds and 2 quarters.'],
    [14, RESULT.short, '4 of 6 are served. It is 1 pound short.'],
    [
      25,
      RESULT.over,
      'Everybody is served. There is 1 pound and 3 quarters left, and the mice come.',
    ],
  ] as const)
    it(`BB-10: writes the total both ways when it is right, and not after a miss: ${line}`, () => {
      const g = open(part, { kept: at(n) })
      g.press('Submit')
      run(8.5)
      expect(g.line()).toBe(line)
      expect(g.said()).toBe(`${heard} ${line}`)
      if (n === 18) expect(art(g)).toContain('6×34=184=424')
      else expect(art(g)).not.toContain('184')
      expect(art(g)).toContain('64') // the totals on the way
      expect(g.all(/^Gate/)).toHaveLength(0)
    })
})

keepsTheRules('bulk-bins', BINS, words, (g) => {
  g.press(NAME.on)
})
