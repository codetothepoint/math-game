// specs/stalls/w04-fabric-shop.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/fabric-shop/open.ts'
import {
  against,
  fitting,
  inOrder,
  judge,
  pieces,
  ROUNDS,
  same,
  ways,
} from '../../src/stalls/fabric-shop/rounds.ts'
import { FABRIC } from '../../src/stalls/fabric-shop/view.ts'
import * as words from '../../src/stalls/fabric-shop/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LESSONS, RESULT } = words
const total = (w: readonly number[]): number => w.reduce((a, b) => a + b, 0)

describe('the strips (FB §4)', () => {
  it('can be broken up in as many ways as Ramanujan’s numbers say, less the one left whole', () => {
    expect([2, 3, 4, 5, 6, 7, 8].map((n) => ways(n).length)).toEqual([1, 2, 4, 6, 10, 14, 21])
    for (const n of [4, 7]) for (const w of ways(n)) expect(total(w)).toBe(n)
  })

  it('FB-15: always leave a way to go, and the judge finds each one new', () => {
    for (const level of LEVELS)
      for (const s of ROUNDS.pool(level)) {
        expect(s.wall.length, s.id).toBeLessThanOrEqual(5)
        for (const w of s.wall) {
          expect(total(w), s.id).toBe(s.parts)
          expect(against(s.card, w, s.yard), s.id).toEqual([]) // what is up kept to the card
          expect(judge(s, w).verdict).toBe('taken')
          expect(judge(s, [...w].reverse()).verdict).toBe('taken') // turned round it is the same
        }
        const left = fitting(s.parts, s.yard, s.card).filter(
          (w) => !s.wall.some((up) => same(up, w)),
        )
        expect(left.length, s.id).toBeGreaterThan(0)
        if (level === 5) expect(left, s.id).toHaveLength(1)
        for (const w of left) expect(judge(s, w).verdict).toBe('right')
        // Its sum can be made by snips.
        expect(s.parts).toBeLessThanOrEqual(7)
        expect(s.parts > s.yard).toBe(level === 4)
        if (level < 3) expect(s.card).toBeNull()
        if (level === 3) expect(s.card?.kind).toBe('flags')
      }
  })

  it('FB-04: the card turns away what doesn’t keep to it', () => {
    const s = ROUNDS.pool(3).find((r) => r.id === '5/8;f3;3+1+1')!
    expect(judge(s, [2, 3])).toEqual({ verdict: 'card', hop: [0, 1], twin: null })
    expect(judge(s, [1, 3, 1])).toEqual({ verdict: 'taken', hop: [], twin: 0 })
    expect(judge(s, [2, 1, 2]).verdict).toBe('right')
    const yard = ROUNDS.pool(4).find((r) => r.id === '6/4;y;')!
    expect(judge(yard, [3, 3]).verdict).toBe('card')
    expect(judge(yard, [1, 4, 1]).verdict).toBe('right')
    expect(against({ kind: 'longest', most: 2 }, [3, 2, 1], 5)).toEqual([0])
  })

  it('cuts into the pieces between the cuts', () => {
    expect(pieces(6, [])).toEqual([6])
    expect(pieces(6, [5, 1])).toEqual([1, 4, 1])
    expect(inOrder([1, 4, 1])).toEqual([4, 1, 1])
  })

  it('FB-23: ninths are only in the lessons', () => {
    const text = LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    expect([...text.matchAll(/\{\d+\/(\d+)\}/g)].every((m) => m[1] === '9')).toBe(true)
    for (const level of LEVELS) for (const s of ROUNDS.pool(level)) expect(s.yard).not.toBe(9)
  })
})

describe('the cutting table', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`FB-02: a tap snips and pins back, a swipe only snips (${shape})`, () => {
      const g = open(part, { window, kept: kept(3, '5/8;f3;3+1+1') })
      const line = (n: number) => g.all(/^(Snip|Pin it back) after /)[n - 1]!
      g.tap(line(2).middle)
      expect(g.work()).toEqual({ cuts: [2] })
      expect(g.said()).toBe('Now it is 2 eighths and 3 eighths.')
      run(1)
      expect(g.key('Submit').node.disabled).toBe(false)
      const { x, y, h, w } = line(4)
      g.drag([x + w / 2 - 6, y - 20], [x + w / 2 + 4, y + h + 20])
      expect(g.work()).toEqual({ cuts: [2, 4] })
      run(1)
      g.drag([line(4).middle[0], y - 20], [line(4).middle[0], y + h + 20])
      expect(g.work()).toEqual({ cuts: [2, 4] }) // cut already
      g.tap(line(2).middle)
      expect(g.work()).toEqual({ cuts: [4] })
      g.tap(line(4).middle)
      expect(g.said()).toBe('It is all in one piece again.')
      expect(g.key('Submit').node.disabled).toBe(true)
      // Every line can be told from the next by a finger.
      const xs = g.all(/^Snip after /).map((k) => k.middle[0])
      for (const [i, at] of xs.slice(1).entries()) expect(at - xs[i]!).toBeGreaterThanOrEqual(44)
    })

  it('FB-03, FB-10: writes the sum as it is cut, and counts it up along the strip at the end', () => {
    const g = open(part, { kept: kept(3, '5/8;f3;3+1+1', { work: { cuts: [2, 3] } }) })
    const art = (): string => g.root.getElementById('art')?.textContent ?? ''
    expect(g.said()).toBe(
      'Cut the cloth a brand new way. A strip 5 eighths of a yard long. The card says: 3 flags. On the wall: 3 eighths, 1 eighth and 1 eighth.',
    )
    expect(art()).toContain('58=28+18+28')
    g.press('Submit')
    run(8)
    expect(g.line()).toBe(RESULT.right)
    expect(art()).toContain('12345')
    expect(g.played).toContain('star')
  })

  it('says when it is on the wall already, or not what the card says', () => {
    const taken = open(part, { kept: kept(3, '5/8;f3;3+1+1', { work: { cuts: [1, 4] } }) })
    taken.press('Submit')
    run(8)
    expect(taken.line()).toBe(RESULT.taken)
    const card = open(part, { kept: kept(3, '5/8;f3;3+1+1', { work: { cuts: [1] } }) })
    card.press('Submit')
    run(8)
    expect(card.line()).toBe(RESULT.card)
    expect(card.state()).toMatchObject({ fall: 1 })
  })
})

keepsTheRules('fabric-shop', FABRIC, words, (g) => {
  g.press(/^Snip after 1 /)
})
