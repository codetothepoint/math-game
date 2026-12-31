// specs/stalls/w04-pizza-counter.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { compare, equals, frac } from '../../src/stalls/bakery/logic/fraction.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/pizza-counter/open.ts'
import {
  common,
  cuts,
  cutTo,
  judge,
  ROUNDS,
  trueSign,
} from '../../src/stalls/pizza-counter/rounds.ts'
import { PIZZA } from '../../src/stalls/pizza-counter/view.ts'
import * as words from '../../src/stalls/pizza-counter/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LESSONS, RESULT } = words
const all = LEVELS.flatMap((l) => ROUNDS.pool(l))
/** Every order of a list. */
const orders = <T>(list: readonly T[]): T[][] =>
  list.length < 2
    ? [[...list]]
    : list.flatMap((x, i) => orders(list.filter((_, j) => j !== i)).map((r) => [x, ...r]))

describe('the pizzas (PZ §4)', () => {
  it('can be handed out rightly in one way only, twins aside, and the judge knows it', () => {
    for (const r of all) {
      const good = orders(r.right).filter((o) => judge(r, o).verdict === 'right')
      expect(good.length, r.id).toBe(r.signs.includes('=') ? 2 : 1)
      for (const o of good)
        for (const [i, f] of o.entries()) expect(equals(f, r.right[i]!)).toBe(true)
    }
  })

  it('PZ-15: are the same amount only for twins, and never a whole pizza', () => {
    for (const r of all) {
      for (const f of r.right) expect(compare(f, frac(1))).toBeLessThan(0)
      const same = r.right.slice(1).map((f, i) => equals(f, r.right[i]!))
      expect(same).toEqual(r.signs.map((s) => s === '='))
    }
  })

  it('get harder: the first level is seen at a glance, and the last are at most a sixth apart', () => {
    for (const r of ROUNDS.pool(1)) {
      const [a, b] = r.right as [(typeof r.right)[0], (typeof r.right)[0]]
      expect(a.d === b.d || a.n === b.n).toBe(true)
      expect(r.loose).toBe(false)
    }
    for (const r of ROUNDS.pool(2)) expect(equals(r.right[1]!, frac(1, 2))).toBe(true)
    for (const r of ROUNDS.pool(3)) {
      const [a, b] = r.right as [(typeof r.right)[0], (typeof r.right)[0]]
      expect(a.d !== b.d && (a.d % b.d === 0 || b.d % a.d === 0)).toBe(true)
    }
    for (const r of ROUNDS.pool(4)) expect(r.signs).toHaveLength(2)
    for (const r of ROUNDS.pool(5))
      for (const [i, f] of r.right.slice(1).entries()) {
        const before = r.right[i]!
        expect(6 * (f.n * before.d - before.n * f.d)).toBeLessThanOrEqual(f.d * before.d)
      }
  })

  it('PZ-04: are cut smaller without ever changing how much there is, down to twenty-fourths', () => {
    for (const f of all.flatMap((r) => r.right)) {
      expect(cuts(f)[0]).toBe(1)
      for (const k of cuts(f)) {
        expect(equals(cutTo(f, k), f)).toBe(true)
        expect(f.d * k).toBeLessThanOrEqual(24)
        expect(24 % (f.d * k)).toBe(0) // so any two can be cut to match
      }
    }
    for (const r of all) expect(common(r.right), r.id).toBeLessThanOrEqual(24)
    expect(trueSign(frac(5, 8), frac(2, 3))).toBe('<')
    expect(trueSign(frac(3, 4), frac(9, 12))).toBe('=')
  })

  it('PZ-10: leaves hungry whoever got less than they should', () => {
    const [low, half, high] = [frac(3, 8), frac(1, 2), frac(3, 4)]
    const line = { id: '', right: [low, half, high], signs: ['<', '<'], loose: true } as const
    expect(judge(line, [low, high, half])).toEqual({ verdict: 'hungry', hungry: [2], stuffed: [1] })
    expect(judge(line, [high, half, low])).toEqual({
      verdict: 'hungry',
      hungry: [1, 2],
      stuffed: [0],
    })
    const twins = { ...line, right: [half, frac(4, 8), high], signs: ['=', '<'] } as const
    expect(judge(twins, [half, high, frac(4, 8)])).toEqual({
      verdict: 'twins',
      hungry: [0, 2],
      stuffed: [1],
    })
    const low2 = { ...line, right: [low, half, frac(4, 8)], signs: ['<', '='] } as const
    expect(judge(low2, [low, half, frac(4, 8)]).verdict).toBe('right')
    expect(judge({ ...twins, right: [half, frac(4, 8)], signs: ['='] }, [low, half])).toEqual({
      verdict: 'twins',
      hungry: [0],
      stuffed: [1],
    })
  })

  it('PZ-23: the lessons are in fifths, tenths and twentieths, and no round is', () => {
    const lesson = LESSONS.flat().flatMap((p) =>
      [...p.text.matchAll(/\{\d+\/(\d+)\}/g)].map((m) => Number(m[1])),
    )
    expect(new Set(lesson)).toEqual(new Set([5, 10]))
    for (const f of all.flatMap((r) => r.right)) expect(f.d % 5).not.toBe(0)
  })
})

describe('the counter', () => {
  const pizza = (f: string): RegExp => new RegExp(`^Pizza, ${f}, `)
  const LINE = '3/8<1/2<3/4'
  const PLACE = /, (the least hungry|hungrier|the hungriest)/
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`PZ-03: takes a pizza by a drag or by two taps, and swaps (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, LINE) })
      const spot = (name: RegExp) => g.key(name).middle
      const places = g.all(PLACE)
      expect(places.map((p) => p.node.getAttribute('aria-label'))).toEqual([
        expect.stringMatching(/^\w+, the least hungry: no pizza yet$/),
        expect.stringMatching(/^\w+, hungrier: no pizza yet$/),
        expect.stringMatching(/^\w+, the hungriest: no pizza yet$/),
      ])
      // A tap on the pizza, then on the place: under the customer's face.
      const under = (i: number): readonly [number, number] => {
        const p = g.all(PLACE)[i]!
        return [p.middle[0], p.y + p.h + p.w * 0.55]
      }
      g.tap(spot(pizza('3 quarters')))
      g.tap(under(0))
      expect(g.work()).toMatchObject({ on: [null, null, 0] })
      g.drag(spot(pizza('1 half')), under(0))
      expect(g.work()).toMatchObject({ on: [null, 0, null] }) // swapped back to where the half came from
      g.drag(spot(pizza('3 quarters')), under(1))
      g.drag(spot(pizza('3 eighths')), under(2))
      expect(g.work()).toMatchObject({ on: [2, 0, 1] })
      // Dropped where nobody stands, it goes home.
      g.drag(spot(pizza('3 eighths')), [spot(pizza('3 eighths'))[0], window[1] - 30])
      expect(g.work()).toMatchObject({ on: [null, 0, 1] })
      expect(g.key('Submit').node.disabled).toBe(true)
    })

  it('PZ-04: the cutter goes round, and the number follows', () => {
    const g = open(part, { kept: kept(3, '5/8<3/4') })
    const cutter = /^Cut the slices smaller: (3|6|9|18) (quarters|eighths|twelfths|twenty-fourths)$/
    const heard: string[] = []
    for (let i = 0; i < 4; i++) {
      g.tap(g.key(cutter).middle)
      heard.push(g.said())
      run(0.5)
    }
    expect(heard).toEqual(
      ['6 eighths', '9 twelfths', '18 twenty-fourths', '3 quarters'].map(
        (f) => `Now it is ${f}. The same amount of pizza.`,
      ),
    )
    expect(g.work()).toMatchObject({ cut: [1, 1], on: [null, null] })
  })

  it('says who is happy and who isn’t, and why, in true signs', () => {
    const right = open(part, {
      kept: kept(5, '5/8<2/3<3/4', { work: { on: [0, 1, 2], cut: [1, 1, 1] } }),
    })
    right.press('Submit')
    run(8)
    expect(right.line()).toBe(RESULT.right)
    expect(right.root.getElementById('art')?.textContent).toContain('15')
    expect(right.root.getElementById('art')?.textContent).toContain('24')
    expect(right.state()).toMatchObject({ climb: 1, stars: 1 })
    const miss = open(part, {
      kept: kept(5, '5/8<2/3<3/4', { work: { on: [1, 0, 2], cut: [3, 1, 1] } }),
    })
    miss.press('Submit')
    run(8)
    expect(miss.line()).toBe(RESULT.hungry)
    expect(miss.said()).toMatch(/^\w+ is still hungry\. Not yet/)
    expect(miss.state()).toMatchObject({ fall: 1 })
    expect(miss.root.getElementById('art')?.textContent).toContain('>')
    const twins = open(part, {
      kept: kept(4, '1/2=4/8<3/4', { work: { on: [0, 2, 1], cut: [1, 1, 1] } }),
    })
    twins.press('Submit')
    run(8)
    expect(twins.line()).toBe(RESULT.twins)
  })

  it('PZ-02, TS-10: neither where the pizzas lie nor the order of the keys gives the answer away', () => {
    for (const [level, id] of [
      [1, '3/8<5/8'],
      [5, '5/8<2/3<3/4'],
    ] as const) {
      const lie = new Set<string>()
      for (let seed = 0; seed < 40; seed++) {
        const g = open(part, { window: WINDOWS.wide, kept: kept(level, id, { seed }) })
        const keys = g.all(/^Pizza, /)
        const names = keys.map((k) => k.node.getAttribute('aria-label'))
        expect([...keys].sort((a, b) => a.x - b.x).map((k) => k.node)).toEqual(
          keys.map((k) => k.node),
        )
        lie.add(names.join())
        g.game.stop()
      }
      expect(lie.size).toBe(level === 1 ? 2 : 6)
    }
  })

  it('SH-01: the hand takes the most pizza to the hungriest', () => {
    const g = open(part, { window: WINDOWS.square })
    const [pie, place] = [g.key(pizza('3 quarters')), g.key(/the hungriest/)]
    const where = (): [number, number] => {
      const [, x, y] = /translate\(([\d.]+) ([\d.]+)\)/.exec(
        g.root.getElementById('ghost')!.innerHTML,
      )!
      return [Number(x), Number(y)]
    }
    run(1.4)
    const from = where()
    expect(Math.abs(from[0] - pie.middle[0])).toBeLessThan(20)
    run(1.6)
    expect(Math.abs(where()[0] - place.middle[0])).toBeLessThan(20)
  })

  it('PZ-04: the cutter is seen every time, on each pizza it was pressed for, and the number follows it', () => {
    const g = open(part, { kept: kept(3, '5/8<3/4') })
    const wheels = (): number =>
      (g.root.getElementById('art')?.innerHTML.match(/scale\(1\.25\)/g) ?? []).length
    const [a, b] = [/^Cut the slices smaller: (3|6|9|18) /, /^Cut the slices smaller: (5|15) /]
    for (let i = 0; i < 4; i++) {
      g.press(a)
      run(0.2)
      expect(wheels(), String(i)).toBe(1)
      run(1)
      expect(wheels()).toBe(0)
    }
    g.press(a)
    run(0.2)
    g.press(b)
    run(0.1)
    expect(wheels()).toBe(2)
    // Pressed again before it is done, it goes straight on to the next cut.
    g.press(a)
    expect(g.work()).toMatchObject({ cut: expect.arrayContaining([3]) as unknown })
    run(1)
    expect(wheels()).toBe(0)
    const art = g.root.getElementById('art')?.textContent ?? ''
    expect(art).toContain('912')
    expect(art).toContain('1524')
  })

  it('PZ-11: at the end the cutter goes over every pizza that isn’t in slices of that size yet, and it says so', () => {
    const g = open(part, {
      kept: kept(5, '5/8<2/3<3/4', { work: { on: [0, 1, 2], cut: [3, 1, 1] } }),
    })
    g.press('Submit')
    const seen = new Set<number>()
    for (let i = 0; i < 80; i++) {
      run(0.1)
      const html = g.root.getElementById('art')?.innerHTML ?? ''
      seen.add((html.match(/scale\(1\.25\)/g) ?? []).length)
      if (seen.has(2)) break
      expect(html).not.toContain(words.MATCHED[0])
    }
    expect([...seen]).toEqual([0, 2]) // the first was cut to match already
    run(3)
    expect(g.root.getElementById('art')?.textContent).toContain(words.MATCHED.join(' '))
    // With reduce motion on nothing rolls, and it ends the same.
    const calm = open(part, { calm: true, kept: kept(3, '5/8<3/4') })
    calm.press(/^Cut the slices smaller: 3 /)
    expect(calm.root.getElementById('art')?.textContent).toContain('68')
  })

  it('PZ-11: what the player has cut to match already stays as it is, and the sign is clear of the buttons', () => {
    const g = open(part, {
      window: [568, 320],
      kept: kept(1, '1/4<3/4', { work: { on: [0, 1], cut: [2, 2] } }),
    })
    g.press('Submit')
    for (let i = 0; i < 80; i++) {
      run(0.1)
      expect(g.root.getElementById('art')?.innerHTML).not.toContain('scale(1.25)')
    }
    const art = g.root.getElementById('art')
    expect(art?.textContent).toContain('28')
    expect(art?.textContent).toContain('68')
    const said = [...(art?.querySelectorAll('text') ?? [])].find(
      (t) => t.textContent === words.MATCHED[1],
    )
    const view = (art?.getAttribute('viewBox') ?? '').split(' ').map(Number)
    const size = Number(said?.getAttribute('font-size'))
    const end = Number(said?.getAttribute('x')) + size * 4.4
    expect(((end - view[0]!) / view[2]!) * 568).toBeLessThan(g.key('Again').x)
  })

  /** The words of the scene in the window's own pixels. */
  const written = (g: Stand, window: readonly [number, number]) => {
    const art = g.root.getElementById('art')!
    const [l, t, w, h] = art.getAttribute('viewBox')!.split(' ').map(Number) as [
      number,
      number,
      number,
      number,
    ]
    return inkOf(art).map((ink) => {
      const [x, y, wide, high] = ink.spot
      const [kx, ky] = [window[0] / w, window[1] / h]
      return {
        words: ink.words,
        size: ink.size * ky,
        spot: [(x - l) * kx, (y - t) * ky, wide * kx, high * ky] as const,
      }
    })
  }
  type Box = readonly [x: number, y: number, w: number, h: number]
  const touch = ([x, y, w, h]: Box, [a, b, c, d]: Box): boolean =>
    x < a + c && a < x + w && y < b + d && b < y + h
  for (const window of [...Object.values(WINDOWS), [568, 320] as const])
    it(`PZ-01, PZ-04: the twins’ sign and the cutter buttons’ names touch nothing (${window.join('×')})`, () => {
      const g = open(part, { window, kept: kept(4, '1/2=4/8<3/4') })
      expect(g.line()).toBe(words.TWIN_OPENING)
      const all = written(g, window)
      const cuts = all.filter((t) => t.words === words.CUT)
      const twins = all.filter((t) => t.words === words.TWINS)
      expect([cuts.length, twins.length]).toEqual([3, 1])
      for (const it of [...cuts, ...twins]) {
        expect(it.size).toBeGreaterThanOrEqual(13)
        for (const other of all)
          if (other !== it)
            expect(touch(it.spot, other.spot), `${it.words}, ${other.words}`).toBe(false)
      }
      const buttons = g.all(/^Cut the slices smaller/)
      for (const { spot } of cuts)
        expect(
          buttons.some(
            (b) =>
              spot[0] >= b.x &&
              spot[1] >= b.y &&
              spot[0] + spot[2] <= b.x + b.w &&
              spot[1] + spot[3] <= b.y + b.h,
          ),
        ).toBe(true)
      const [a, b] = g.all(PLACE)
      const middle = twins[0]!.spot[0] + twins[0]!.spot[2] / 2
      expect(middle).toBeGreaterThan(a!.middle[0])
      expect(middle).toBeLessThan(b!.middle[0])
      // Nobody is a twin on another level.
      const other = open(part, { window, kept: kept(2, LINE) })
      expect(other.line()).toBe(words.OPENING)
      expect(written(other, window).map((t) => t.words)).not.toContain(words.TWINS)
    })

  it('PZ-04: a press that slides off the cutter cuts nothing', () => {
    const g = open(part, { kept: kept(3, '5/8<3/4') })
    const [x, y] = g.key(/^Cut the slices smaller: 3 quarters/).middle
    g.drag([x, y], [x + 60, y + 90])
    expect(g.work()).toMatchObject({ cut: [1, 1] })
  })

  it('SH-02: dragging one pizza lets go of another that was lifted', () => {
    const g = open(part, { kept: kept(2, LINE) })
    g.tap(g.key(pizza('3 quarters')).middle)
    expect(g.key(pizza('3 quarters')).node.getAttribute('aria-pressed')).toBe('true')
    const half = g.key(pizza('1 half')).middle
    g.drag(half, [half[0], half[1] - 60])
    expect(g.key(pizza('3 quarters')).node.getAttribute('aria-pressed')).toBe('false')
  })

  it('PZ-10: says it of twins too, and calls them twins', () => {
    const g = open(part, {
      kept: kept(4, '1/2=4/8<3/4', { work: { on: [0, 1, 2], cut: [1, 1, 1] } }),
    })
    expect(g.all(PLACE).map((p) => p.node.getAttribute('aria-label'))).toEqual([
      expect.stringMatching(/^(\w+), the least hungry, wants the same as their twin: 1 half$/),
      expect.stringMatching(
        /^(\w+)’s twin, the least hungry, wants the same as their twin: 4 eighths$/,
      ),
      expect.stringMatching(/^\w+, the hungriest: 3 quarters$/),
    ])
  })

  it('EQ-08: a pizza in hand goes back when the game is left, and a lifted one is let go', () => {
    const g = open(part, { kept: kept(2, LINE) })
    const from = g.key(pizza('1 half')).middle
    g.send('down', from)
    g.send('move', [from[0] + 20, from[1] - 60])
    g.game.rest()
    run(1)
    const [x, y] = g.key(pizza('1 half')).middle
    expect(Math.hypot(x - from[0], y - from[1])).toBeLessThan(1)
    expect(g.work()).toMatchObject({ on: [null, null, null] })
  })
})

keepsTheRules(
  'pizza-counter',
  PIZZA,
  words,
  (g) => {
    while (g.all(/^Pizza, .* waiting$/).length > 0) {
      g.press(/^Pizza, .* waiting$/)
      g.press(/no pizza yet$/)
    }
  },
  { openings: { 4: words.TWIN_OPENING } },
)
