// specs/stalls/w04-juice-stand.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/juice-stand/open.ts'
import { answer, holds, judge, most, ROUNDS } from '../../src/stalls/juice-stand/rounds.ts'
import { JUICES } from '../../src/stalls/juice-stand/view.ts'
import * as words from '../../src/stalls/juice-stand/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { standsApart, written } from '../labels-apart.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LABEL, LESSONS, LET_OUT, NAME, OPENING, RESULT } = words

describe('the orders (JC §4)', () => {
  it('JC-15: can each be made with one cup, and one amount alone is right', () => {
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level)) {
        const n = answer(o)
        const there = holds(o, 0)
        const pours = Array.from({ length: most(o) }, (_, i) => i + 1)
        const bad = [
          n < 1 || n > o.jug,
          pours.filter((p) => judge(o, p).verdict === 'right').join() !== String(n),
          level <= 3 && [...o.have, o.want].includes(n),
          o.have.some((h) => h < 1),
          o.have.length !== (level === 2 || level === 5 ? 2 : 1),
          level < 3 && o.want > o.jug,
          level === 3 && o.want <= o.jug,
          level < 4 && o.way !== 'in',
          level === 4 && (o.way !== 'out' || there <= o.jug || o.want >= o.jug),
          level === 5 && Math.max(there, o.want) <= o.jug,
          o.want > 13,
          o.jug === 12, // JC-21: twelfths are only in the lessons
        ]
        expect(bad.indexOf(true), `${String(level)}: ${o.id}`).toBe(-1)
      }
    expect(new Set(ROUNDS.pool(5).map((o) => o.way)).size).toBe(2)
    const text = LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    expect([...text.matchAll(/\{\d+\/(\d+)\}/g)].every((m) => m[1] === '12')).toBe(true)
  })

  it('JC §3: a little short is one or two parts', () => {
    const o = ROUNDS.pool(2).find((r) => r.id === '1+1+_=8/8')!
    expect([1, 3, 4, 5, 6, 7].map((n) => judge(o, n).verdict)).toEqual([
      'short',
      'short',
      'little',
      'little',
      'right',
      'over',
    ])
  })
})

describe('the jugs', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`JC-02, JC-03: a tap pours one part, holding pours on, the clay jug tips it back (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, '1+4+_=7/8') })
      const at = g.key(NAME.pour).middle
      expect(g.line()).toBe(OPENING)
      g.tap(at)
      expect(g.work()).toEqual({ poured: 1 })
      expect(g.said()).toBe('Poured 1 eighth.')
      run(1)
      expect(g.work()).toEqual({ poured: 1 })
      g.send('down', at)
      run(1.1)
      g.send('up', at)
      expect(g.work()).toEqual({ poured: 4 })
      run(1)
      expect(g.work()).toEqual({ poured: 4 })
      g.send('down', at)
      run(3) // never past empty
      g.send('up', at)
      expect(g.work()).toEqual({ poured: 8 })
      g.tap(g.key(NAME.undo).middle)
      expect(g.work()).toEqual({ poured: 0 })
      expect(g.key('Submit').node.disabled).toBe(true)
    })

  it('keeps the clay jug shut: what is in it is only on the slip', () => {
    const g = open(part, { kept: kept(2, '1+4+_=7/8') })
    const art = (): string => g.root.getElementById('art')?.textContent ?? ''
    expect(art()).toBe('1 cup18+48in the jug+you pour=78the orderjug')
    expect(g.said()).toBe(
      'Pour until the order is right. In the clay jug: 1 eighth and 4 eighths. The order is 7 eighths of a cup in all.',
    )
    g.press(NAME.pour)
    expect(art()).toBe('1 cup18+48in the jug+18you pour=78the orderjug')
  })

  it('JC-04, JC-20: lets out through the tap when there is too much', () => {
    const g = open(part, { kept: kept(4, '10-_=7/8') })
    expect(g.line()).toBe(LET_OUT)
    for (let i = 0; i < 3; i++) {
      g.tap(g.key(NAME.let).middle)
      run(0.6)
    }
    expect(g.said()).toBe('Let out 3 eighths.')
    expect(g.work()).toEqual({ poured: 3 })
    g.press('Submit')
    run(8)
    expect(g.line()).toBe(RESULT.right)
    expect(g.played).toContain('star')
  })

  it('JC-04: too little let out is too much left in the jug, and says so', () => {
    const g = open(part, { kept: kept(4, '10-_=7/8', { work: { poured: 1 } }) })
    g.press('Submit')
    run(8)
    expect(g.line()).toBe(RESULT.stayed)
    expect(g.played).toContain('wobble')
  })

  it.each(
    [...Object.values(WINDOWS), [568, 320] as const, [360, 640] as const].map(
      (w) => [w.join(' by '), w] as const,
    ),
  )(
    'JC-01: says what each part of the order is, and how much the measuring cup holds: %s',
    (_, window) => {
      for (const [level, id, poured] of [
        [1, '1+_=3/4', 0],
        [2, '1+4+_=7/8', 1],
        [2, '2+5+_=10/10', 0],
        [3, '7+_=13/8', 4],
        [4, '13-_=7/8', 2],
        [5, '5+6-_=7/8', 2],
      ] as const) {
        const g = open(part, { window, kept: kept(level, id, { work: { poured } }) })
        const out = level > 3
        const names: string[] = out
          ? [LABEL.cupsIn, LABEL.let, LABEL.cupsWanted]
          : [LABEL.have, LABEL.pour, LABEL.want]
        if (!out) names.push(LABEL.whole)
        for (const name of names) standsApart(g, name, window)
        expect(written(g, out ? LABEL.pour : LABEL.let)).toEqual([])
        if (poured) {
          g.press('Submit')
          run(8)
          for (const name of names) standsApart(g, name, window)
        }
        g.game.stop()
      }
    },
  )

  it('the straw of a full glass is clear of what the slip says', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320] as const, [360, 640] as const]) {
      const g = open(part, { window, kept: kept(2, '1+4+_=7/8', { work: { poured: 2 } }) })
      g.press('Submit')
      run(8)
      const art = g.root.getElementById('art')!
      const straw = [...art.querySelectorAll('path')]
        .map((e) => /^M([\d.]+) ([\d.]+)l([\d.]+) -([\d.]+)l18 -8$/.exec(e.getAttribute('d') ?? ''))
        .find((m) => m !== null)!
      const [x, y, , up] = straw.slice(1).map(Number) as [number, number, number, number]
      const slip = [...art.querySelectorAll('rect')].find(
        (r) => r.getAttribute('fill') === '#fffaf0' && Number(r.getAttribute('width')) > 400,
      )!
      const at = (name: string): number => Number(slip.getAttribute(name))
      if (x + 40 > at('x') && x < at('x') + at('width'))
        expect(y - up - 14, String(window)).toBeGreaterThan(at('y') + at('height'))
      g.game.stop()
    }
  })

  it('JC-10: outlines every part that is missing or too many, and keeps them clear of the slip', () => {
    for (const window of Object.values(WINDOWS))
      for (const [id, level, poured, off] of [
        ['1+1+_=8/8', 2, 1, 5],
        ['1+1+_=4/8', 2, 8, 6],
        ['1+_=3/4', 1, 4, 2],
      ] as const) {
        const g = open(part, { window, kept: kept(level, id, { work: { poured } }) })
        g.press('Submit')
        run(8)
        const art = g.root.getElementById('art')!
        const parts = [...art.querySelectorAll('rect[stroke="#c23b14"]')]
        expect(parts).toHaveLength(off)
        const tops = parts.map((r) => Number(r.getAttribute('y')))
        const slip = [...art.querySelectorAll('rect')].find(
          (r) => r.getAttribute('fill') === '#fffaf0' && Number(r.getAttribute('width')) > 400,
        )!
        expect(Math.min(...tops)).toBeGreaterThan(
          Number(slip.getAttribute('y')) + Number(slip.getAttribute('height')),
        )
      }
  })

  it('says short, a little short and over', () => {
    for (const [poured, line] of [
      [1, RESULT.short],
      [4, RESULT.little],
      [7, RESULT.over],
    ] as const) {
      const g = open(part, { kept: kept(2, '1+1+_=8/8', { work: { poured } }) })
      g.press('Submit')
      run(8)
      expect(g.line()).toBe(line)
    }
  })
})

keepsTheRules('juice-stand', JUICES, words, (g) => {
  g.press(/^(Pour|Let) one part /)
})
