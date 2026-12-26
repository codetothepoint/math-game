// specs/stalls/w04-produce-scale.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/produce-scale/open.ts'
import { inOrder, judge, ROUNDS, worth, type Rack } from '../../src/stalls/produce-scale/rounds.ts'
import { SCALE } from '../../src/stalls/produce-scale/view.ts'
import * as words from '../../src/stalls/produce-scale/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words
const L3 = '0.8,0.08,0.75,0.9,0.7;0.75'
type Work = { tries: number[]; answer: number | null; order: number[] }
const fresh = (n: number): number[] => Array.from({ length: n }, (_, i) => i)

/** Trying the middle one of what is left each time, as the lesson says: the answer it comes to. */
function byTheMiddle(r: Rack): number {
  let left = inOrder(r)
  for (let t = 0; t < r.tries && left.length > 1; t++) {
    const mid = Math.floor(left.length / 2)
    const v = judge(r, left[mid]!)
    if (v === 'right') return left[mid]!
    left = v === 'light' ? left.slice(mid + 1) : left.slice(0, mid)
  }
  expect(left).toHaveLength(1)
  return left[0]!
}

describe('the racks (PS §4)', () => {
  it('PS-15, PS-23: the tries are always enough, no two weights are the same, and none is a lesson', () => {
    for (const level of LEVELS)
      for (const r of ROUNDS.pool(level)) {
        const all = r.weights.map(worth)
        const has = new Set(all)
        const long = r.weights.map((w) => w.split('.')[1]!.length)
        const bad = [
          byTheMiddle(r) !== r.answer,
          has.size !== all.length,
          r.weights.length !== [3, 5, 5, 7, 7][level - 1],
          r.tries !== (level === 1 ? 1 : 2),
          has.has(60) && [40, 58, 64].some((w) => has.has(w)),
          level === 1 && long.some((n) => n !== 1),
          level === 2 && long.some((n) => n !== 2),
          level > 2 && new Set(long).size !== 2,
          level === 5
            ? !all.some((w) => w > 100) || !all.some((w) => w < 100)
            : all.some((w) => w >= 100),
          // A longer number that is smaller than a shorter one.
          level > 2 &&
            !r.weights.some((a) =>
              r.weights.some((b) => a.length > b.length && worth(a) < worth(b)),
            ),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${r.id}`).toBe(-1)
      }
  })

  it('has the answer anywhere on the rack, and anywhere in size', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      const n = pool[0]!.weights.length
      const [at, size] = [new Array<number>(n).fill(0), new Array<number>(n).fill(0)]
      for (const r of pool) {
        at[r.answer]!++
        size[inOrder(r).indexOf(r.answer)]!++
      }
      for (const count of [...at, ...size])
        expect(count / pool.length, String(level)).toBeGreaterThan(0.4 / n)
    }
  })

  it('reads 0.5 and 0.50 alike, and 0.08 as less than 0.7', () => {
    expect(worth('0.5')).toBe(worth('0.50'))
    expect(worth('0.08')).toBeLessThan(worth('0.7'))
    expect(worth('1.05')).toBe(105)
  })
})

describe('the balance', () => {
  const slate = (g: ReturnType<typeof open>): string =>
    [...(g.root.getElementById('art')?.children[1]?.querySelectorAll('text') ?? [])]
      .map((t) => t.textContent)
      .join(' ')

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`PS-02 to PS-05: weights go to the pan, the slate and each other's places (${shape})`, () => {
      const g = open(part, { window, kept: kept(3, L3) })
      const at = (w: string) => g.key(new RegExp(`^(Try |Answer )?${w} pounds$`)).middle
      const line = () => g.key(/^The answer/).middle
      g.drag(at('0.8'), at('0.08')) // they change places
      expect(g.work<Work>()).toEqual({ tries: [], answer: null, order: [1, 0, 2, 3, 4] })
      g.tap(at('0.7')) // onto the pan
      expect(g.work<Work>()?.tries).toEqual([4])
      expect(g.said()).toMatch(/^0\.7 is lighter than the /)
      run(4)
      expect(slate(g)).toContain('0.7 <')
      const nine = at('0.9')
      g.drag(nine, [nine[0], nine[1] + 30]) // let go nowhere: back
      expect(g.work<Work>()?.tries).toEqual([4])
      g.drag(at('0.9'), line()) // an answer before the tries are used up
      expect(g.work<Work>()).toMatchObject({ tries: [4], answer: 3 })
      g.tap(at('0.8')) // another in its place
      expect(g.work<Work>()?.answer).toBe(0)
      g.tap(line()) // and back
      expect(g.work<Work>()?.answer).toBeNull()
      expect(g.key('Submit').node.disabled).toBe(true)
      g.tap(at('0.8'))
      expect(g.work<Work>()).toMatchObject({ tries: [4, 0], answer: null })
      run(4)
      expect(slate(g)).toContain('0.8 >')
      g.tap(at('0.75')) // the tries are used up: a tap answers
      expect(g.work<Work>()).toMatchObject({ tries: [4, 0], answer: 2 })
      g.press('Submit')
      run(8)
      expect(g.line()).toBe(RESULT.right)
      expect(slate(g)).toContain('0.7 < 0.75 < 0.8')
    })

  it('PS-04: a try that balances is the answer, and nothing more is asked', () => {
    const g = open(part, { kept: kept(3, L3) })
    g.press(NAME.try('0.75'))
    expect(g.work()).toEqual({ tries: [2], answer: 2, order: fresh(5) })
    expect(g.said()).toMatch(/^0\.75 balances the .+\. The answer: 0\.75\.$/)
    expect(g.all(/pounds/).every((k) => k.node.disabled)).toBe(true)
    expect(g.key('Submit').node.disabled).toBe(false)
    g.press('Submit') // while the beam still swings
    run(8)
    expect(g.line()).toBe(RESULT.right)
  })

  it('PS-10: says too light and too heavy, and where the thing belongs, at an end of the rack too', () => {
    for (const [id, answer, line, why] of [
      [L3, 1, RESULT.light, '0.7 < 0.75 < 0.8'],
      [L3, 3, RESULT.heavy, '0.7 < 0.75 < 0.8'],
      [ROUNDS.fixed[1], 0, RESULT.light, '0.5 < 0.8'],
    ] as const) {
      const n = id === L3 ? 5 : 3
      const g = open(part, {
        kept: kept(id === L3 ? 3 : 1, id, { work: { tries: [], answer, order: fresh(n) } }),
      })
      g.press('Submit')
      run(8)
      expect(g.line()).toBe(line)
      expect(slate(g)).toContain(why)
      expect(g.said()).toMatch(/Lightest to heaviest, the .+ is 0\./)
    }
  })

  it('SH-33: the slate can be asked for by a key, and what was tried is told again on coming back', () => {
    const g = open(part, {
      kept: kept(3, L3, { work: { tries: [4], answer: null, order: [2, 1, 0, 3, 4] } }),
    })
    expect(g.said()).toMatch(
      /^Find the weight that balances\. On the pan: the .+\. On the rack: 0\.75, 0\.08, 0\.8, 0\.9 and 0\.7\. One try left\. 0\.7 is lighter than the .+\.$/,
    )
    g.press(NAME.slate)
    g.press(NAME.answer('0.8'))
    expect(g.work<Work>()?.answer).toBe(0)
    g.press(NAME.slateHas('0.8'))
    g.press(NAME.slate)
    g.press(NAME.slateNext) // thought better of it
    g.press(NAME.try('0.8'))
    expect(g.work<Work>()?.tries).toEqual([4, 0])
  })

  it('PS-03: a weight dropped on a line for a try is a try, and the pan takes one after an answer too', () => {
    const g = open(part, { kept: kept(3, L3) })
    const line = g.key(NAME.slate)
    g.drag(g.key(NAME.try('0.9')).middle, [line.middle[0], line.y - 20])
    expect(g.work<Work>()).toMatchObject({ tries: [3], answer: null })
    g.drag(g.key(NAME.try('0.8')).middle, line.middle)
    expect(g.work<Work>()).toMatchObject({ tries: [3], answer: 0 })
    g.drag(g.key(/0\.7 pounds/).middle, [line.middle[0], line.y - 20])
    expect(g.work<Work>()).toMatchObject({ tries: [3, 4], answer: null })
  })

  it('PS-01: what is on the pan could weigh that much', () => {
    const light = ROUNDS.pool(4).find((r) => Number(r.weights[r.answer]) < 0.1)
    expect(light).toBeDefined()
    for (const [id, tiny] of [
      [light?.id ?? '', true],
      [ROUNDS.fixed[4], false],
    ] as const)
      for (let seed = 0; seed < 12; seed++) {
        const g = open(part, { kept: kept(4, id, { seed }) })
        const it = /On the pan: the (.+?)\. On/.exec(g.said())?.[1] ?? ''
        expect(it, g.said()).not.toBe('')
        expect(['strawberry', 'mushroom'].includes(it), `${id}: ${it}`).toBe(tiny)
        g.game.stop()
      }
  })

  it('starts again from what can’t have happened', () => {
    for (const work of [
      { tries: [0, 0], answer: null, order: fresh(5) },
      { tries: [2], answer: null, order: fresh(5) },
      { tries: [2, 1], answer: 2, order: fresh(5) },
      { tries: [], answer: 9, order: fresh(5) },
      { tries: [0, 1, 3], answer: null, order: fresh(5) },
      { tries: [], answer: null, order: [0, 1, 2] },
    ])
      expect(open(part, { kept: kept(3, L3, { work }) }).work()).toEqual({
        tries: [],
        answer: null,
        order: fresh(5),
      })
  })
})

keepsTheRules('produce-scale', SCALE, words, (g) => {
  for (let i = 0; i < 4 && g.key('Submit').node.disabled; i++)
    g.all(/^(Try|Answer) /)
      .find((k) => !k.node.disabled)
      ?.node.click()
})
