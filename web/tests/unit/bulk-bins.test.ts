// specs/stalls/w04-bulk-bins.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/bulk-bins/open.ts'
import { helpings, judge, ROUNDS, served, total } from '../../src/stalls/bulk-bins/rounds.ts'
import { BINS } from '../../src/stalls/bulk-bins/view.ts'
import * as words from '../../src/stalls/bulk-bins/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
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
          level === 3 && (n < 5 || n > 9 || pounds > 7 || o.pounds !== 8),
          level === 4 && (o.kinds.length !== 2 || o.pounds !== 6),
          level === 5 && (n < 6 || n > 9 || ![5, 6, 8, 9, 10].includes(o.d) || o.pounds !== 8),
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
    it(`BB-02, BB-03: the gate is dragged, called and nudged, from mark to mark (${shape})`, () => {
      const g = open(part, { window, kept: at(0) })
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(mark(g, 0), mark(g, 10))
      expect(g.work()).toEqual({ at: 10 })
      expect(g.said()).toBe('The gate is at 2 and 2 quarters pounds.')
      g.tap(mark(g, 20)) // it comes to the finger
      expect(g.work()).toEqual({ at: 20 })
      g.send('down', mark(g, 20))
      g.send('move', mark(g, 90)) // no further than the end
      expect(g.work()).toEqual({ at: 32 })
      g.send('move', mark(g, 25.2))
      g.send('up', mark(g, 25.2))
      expect(g.work()).toEqual({ at: 25 })
      g.tap(g.key(NAME.back).middle)
      expect(g.work()).toEqual({ at: 24 })
      g.tap(g.key(NAME.on).middle)
      g.tap(g.key(NAME.on).middle)
      expect(g.work()).toEqual({ at: 26 })
      g.send('down', g.key(NAME.back).middle) // held, it goes on
      run(1)
      g.send('up', g.key(NAME.back).middle)
      const { at: now } = g.work<{ at: number }>()!
      expect(now).toBeLessThan(23)
      run(1)
      expect(g.work()).toEqual({ at: now })
    })

  it('SH-33: goes by marks and by pounds from the keys, and stops at both ends', () => {
    const g = open(part, { kept: at(0) })
    expect(g.key(NAME.back).node.disabled).toBe(true)
    for (let i = 0; i < 4; i++) g.press(NAME.onPound)
    g.press(NAME.on)
    g.press(NAME.on)
    expect(g.work()).toEqual({ at: 18 })
    expect(g.said()).toBe('The gate is at 4 and 2 quarters pounds.')
    for (let i = 0; i < 4; i++) g.press(NAME.onPound)
    expect(g.work()).toEqual({ at: 32 })
    expect(g.key(NAME.onPound).node.disabled).toBe(true)
  })

  it('BB-01: says who is waiting, for how much, and what the trough holds', () => {
    const g = open(part, { kept: at(5, '3*1/4+2*3/4', 4) })
    expect(g.said()).toMatch(
      /^Slide the gate so everyone gets enough\. 3 (hens|goats|pigs) want 1 quarter of a pound each and 2 (hens|goats|pigs) want 3 quarters of a pound each\. The trough holds 6 pounds, marked in quarters\. The gate is at 1 and 1 quarter pounds\.$/,
    )
    expect(art(g)).toContain('3×14+2×34=114')
  })

  it('BB-10: writes the total both ways when it is right, and not after a miss', () => {
    for (const [n, line, heard] of [
      [18, RESULT.right, 'Everybody is served. That is 18 quarters, 4 and 2 quarters pounds.'],
      [14, RESULT.short, '4 of 6 are served.'],
      [25, RESULT.over, 'Everybody is served. There are oats left, and the mice come.'],
    ] as const) {
      const g = open(part, { kept: at(n) })
      g.press('Submit')
      run(12)
      expect(g.line()).toBe(line)
      expect(g.said()).toBe(`${heard} ${line}`)
      if (n === 18) expect(art(g)).toContain('6×34=184=424')
      else expect(art(g)).not.toContain('184')
      expect(art(g)).toContain('94') // the totals on the way
      expect(g.all(/^Gate/)).toHaveLength(0)
    }
  })
})

keepsTheRules('bulk-bins', BINS, words, (g) => {
  g.press(NAME.on)
})
