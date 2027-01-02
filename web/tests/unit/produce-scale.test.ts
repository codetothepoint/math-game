// specs/stalls/w04-produce-scale.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { pounds } from '../../src/stalls/produce-scale/crates.ts'
import { GOODS, goodsFor } from '../../src/stalls/produce-scale/goods.ts'
import * as part from '../../src/stalls/produce-scale/open.ts'
import {
  inOrder,
  movesFrom,
  ROUNDS,
  squashed,
  worth,
} from '../../src/stalls/produce-scale/rounds.ts'
import { SCALE } from '../../src/stalls/produce-scale/view.ts'
import * as words from '../../src/stalls/produce-scale/words.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words
const L3 = '0.8,0.08,0.75,0.5'
const L5 = '1.05,1.2,0.95,1.20,0.5'
type Work = { order: number[]; moved: boolean }
const order = (g: Stand): number[] | undefined => g.work<Work>()?.order
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: number, id: string, order: number[], moved = true) =>
  kept(level, id, { work: { order, moved } })
/** A crate's key, by its weight. */
const crate = (g: Stand, w: string) =>
  g.key(new RegExp(`(the|where) ${w.replace('.', '\\.')} (pound|is)`))

describe('the stacks (PS §4)', () => {
  const pairs = (all: readonly string[]) => all.flatMap((a) => all.map((b) => [a, b] as const))
  const after = (w: string): number => Number(w.split('.')[1])

  it('PS-03, PS-15, PS-23: keep every promise of their level', () => {
    for (const level of LEVELS)
      for (const { id, weights } of ROUNDS.pool(level)) {
        const all = weights.map(worth)
        const has = new Set(all)
        const places = weights.map((w) => w.split('.')[1]!.length)
        const longer = pairs(weights).filter(([a, b]) => a.length > b.length)
        const twins = pairs(weights).filter(([a, b]) => a < b && worth(a) === worth(b))
        const bad = [
          squashed(weights).length === 0,
          squashed(inOrder(weights)).length > 0,
          level > 3 && movesFrom(weights) < 2,
          weights.length !== [3, 4, 4, 5, 5][level - 1],
          new Set(weights).size !== weights.length,
          all.some((w) => w < 1 || w >= 200),
          weights.some((w) => !/^[01]\.\d\d?$/.test(w)),
          level === 1 && places.some((n) => n !== 1),
          level === 2 && places.some((n) => n !== 2),
          level > 2 && new Set(places).size !== 2,
          level < 5 && (twins.length > 0 || all.some((w) => w >= 100)),
          level === 5 && (twins.length !== 1 || `${twins[0]![0]}0` !== twins[0]![1]),
          level === 5 && !(all.some((w) => w > 100) && all.some((w) => w < 100)),
          // Neither "longer is more" nor "shorter is more" stacks them.
          (level === 3 || level === 4) &&
            !longer.some(([a, b]) => worth(a) < worth(b) && after(a) > after(b)),
          (level === 3 || level === 4) && !longer.some(([a, b]) => worth(a) > worth(b)),
          has.has(60) && [6, 40, 58, 64].some((w) => has.has(w)),
          has.has(50) && has.has(51),
          level === 5 &&
            squashed(
              [...weights].sort(
                (a, b) =>
                  Math.floor(worth(b) / 100) - Math.floor(worth(a) / 100) || after(b) - after(a),
              ),
            ).length === 0,
        ]
        expect(bad.indexOf(true), `${String(level)}: ${id}`).toBe(-1)
      }
  })

  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({
      1: '0.5,0.8,0.3',
      2: '0.25,0.52,0.70,0.07',
      3: L3,
      4: '0.33,0.3,0.03,0.31,0.13',
      5: L5,
    })
  })

  it('reads 1.2 and 1.20 alike, and squashes only what has something heavier on it', () => {
    expect(worth('1.2')).toBe(worth('1.20'))
    expect(worth('0.08')).toBeLessThan(worth('0.7'))
    expect(worth('1.05')).toBe(105)
    expect(squashed(['0.8', '0.08', '0.75', '0.5'])).toEqual([1])
    expect(squashed(['0.3', '0.31', '0.33'])).toEqual([0, 1])
    // One hundredth either way, and none at all.
    expect(squashed(['0.3', '0.31'])).toEqual([0])
    expect(squashed(['0.3', '0.29'])).toEqual([])
    expect(squashed(['1.2', '1.20'])).toEqual([])
    expect(squashed(['1.20', '1.2'])).toEqual([])
    expect(movesFrom(['0.5', '0.8', '0.3'])).toBe(1)
    expect(movesFrom(['0.1', '0.2', '0.3', '0.4'])).toBe(3)
  })

  it('PS-16: has something in every crate that could weigh as much, and nothing twice', () => {
    const heavy = new Set<string>()
    for (const level of LEVELS)
      for (const [i, { id, weights }] of ROUNDS.pool(level).entries()) {
        const goods = goodsFor(weights, seededRandom(i))
        const bad =
          goods.length !== weights.length ||
          new Set(goods).size !== weights.length ||
          goods.some((g, k) => g.from > worth(weights[k]!))
        expect(bad, id).toBe(false)
        goods.forEach((g, k) => {
          if (worth(weights[k]!) >= 70) heavy.add(g.name)
        })
      }
    // The small things come in heavy crates as well, so what is in one doesn't give it away.
    expect(heavy.size).toBe(GOODS.length)
  })
})

describe('the stack', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`PS-02: a crate is dragged to a place, and tapped to another (${shape})`, () => {
      const g = open(part, { window, kept: at(3, L3, [0, 1, 2, 3], false) })
      expect(g.key('Submit').node.disabled).toBe(true)
      const y = (w: string) => crate(g, w).middle
      g.drag(y('0.08'), y('0.5')) // to the top: the two over it come down
      expect(order(g)).toEqual([0, 2, 3, 1])
      expect(g.said()).toBe('From the bottom up: 0.8, 0.75, 0.5 and 0.08.')
      expect(g.key('Submit').node.disabled).toBe(false)
      run(1)
      const [x, low] = y('0.8')
      g.drag(y('0.5'), [x + 30, low + 200]) // no lower than the bottom
      expect(order(g)).toEqual([3, 0, 2, 1])
      g.tap(y('0.75'))
      expect(order(g)).toEqual([3, 0, 2, 1]) // it stands out, and waits
      expect(g.said()).toBe(NAME.held('0.75'))
      g.tap(y('0.5'))
      expect(order(g)).toEqual([2, 3, 0, 1])
      const eight = y('0.8')
      g.tap(eight)
      g.tap(eight) // and back
      expect(g.said()).toBe(NAME.left('0.8'))
      expect(order(g)).toEqual([2, 3, 0, 1])
    })

  it('PS-02: the others make room while a crate is still in the hand, and close up where it was', () => {
    const g = open(part, { kept: at(3, L3, [0, 1, 2, 3], false) })
    const foot = (i: number): number => {
      const all = [
        ...(g.root.getElementById('art')?.querySelectorAll('g[transform*="scale(1."]') ?? []),
      ]
      const it = all.find((c) => c.textContent === `${L3.split(',')[i] ?? ''}lb`)
      return Number(/translate\(\S+ (\S+)\)/.exec(it?.getAttribute('transform') ?? '')?.[1])
    }
    run(1)
    const was = [0, 1, 2, 3].map(foot)
    const [from, to] = [crate(g, '0.08').middle, crate(g, '0.5').middle]
    g.send('down', from)
    g.send('move', to)
    run(1)
    expect(foot(2)).toBeCloseTo(was[1]!, 0)
    expect(foot(3)).toBeCloseTo(was[2]!, 0)
    expect(foot(0)).toBeCloseTo(was[0]!, 0)
    expect(g.root.getElementById('art')?.innerHTML).toContain('stroke-dasharray') // where it would go
    expect(order(g)).toEqual([0, 1, 2, 3]) // not yet
    g.send('move', from)
    g.send('up', from)
    expect(order(g)).toEqual([0, 1, 2, 3])
    expect(g.key('Submit').node.disabled).toBe(true)
  })

  it('PS-02: a crate goes back when the finger is taken away from it', () => {
    const g = open(part, { kept: at(3, L3, [0, 1, 2, 3], false) })
    g.send('down', crate(g, '0.08').middle)
    g.send('move', crate(g, '0.5').middle)
    g.send('cancel', crate(g, '0.5').middle)
    run(1)
    expect(order(g)).toEqual([0, 1, 2, 3])
    g.tap([20, 120]) // the wall is no crate
    expect(g.all(/^Take/)).toHaveLength(4)
  })

  it('PS-05: the nearest crate has the finger all the way up the stack, in the lowest window too', () => {
    for (const window of [
      [568, 320],
      [640, 360],
      [600, 500],
      [320, 568],
      WINDOWS.wide,
      WINDOWS.small,
    ] as const) {
      const g = open(part, { window, kept: at(4, ROUNDS.fixed[4], [0, 1, 2, 3, 4], false) })
      const all = g.all(/^Take/).map((k) => k.middle) // from the top down
      const each = (all[4]![1] - all[0]![1]) / 4
      expect(each, String(window)).toBeGreaterThan(window[1] < 350 ? 42 : 48)
      all.forEach(([x, y], i) => {
        for (const off of [-0.42, 0, 0.42]) {
          g.tap([x, y + off * each])
          expect(g.said()).toBe(NAME.held(ROUNDS.fixed[4].split(',')[4 - i]!))
          g.tap([x, y + off * each])
        }
      })
      g.game.stop()
    }
  })

  it('SH-33: every move can be made with the crates’ own keys, which say what is where', () => {
    const g = open(part, { kept: at(3, L3, [0, 1, 2, 3], false) })
    expect(g.said()).toMatch(
      /^Stack the crates, heaviest at the bottom\. From the bottom up: 0\.8 pounds of \w+, 0\.08 pounds of \w+, 0\.75 pounds of \w+ and 0\.5 pounds of \w+\.$/,
    )
    const names = g.labels().filter((l) => l.startsWith('Take'))
    expect(names[0]).toMatch(/^Take the 0\.5 pound crate of \w+, at the top$/)
    expect(names[1]).toMatch(/^Take the 0\.75 pound crate of \w+, third from the bottom$/)
    expect(names[3]).toMatch(/^Take the 0\.8 pound crate of \w+, at the bottom$/)
    g.press(/^Take the 0\.08/)
    expect(g.labels()).toContain(NAME.back('0.08'))
    g.press(NAME.put('0.08', '0.5', 3, 4))
    expect(order(g)).toEqual([0, 2, 3, 1])
    g.press(/^Take the 0\.8 /)
    g.press(NAME.back('0.8'))
    expect(order(g)).toEqual([0, 2, 3, 1])
  })

  it('PS-04: nothing before Submit says whether the stack would stand', () => {
    for (const o of [
      [0, 2, 3, 1],
      [1, 0, 3, 2],
    ]) {
      const g = open(part, { kept: at(3, L3, o) })
      run(1)
      expect(art(g)).not.toMatch(/[<>=]/)
      expect(art(g)).not.toContain('pound')
      g.game.stop()
    }
  })
})

describe('the result (PS §3)', () => {
  it('stands when every crate is on one at least as heavy, and writes the math', () => {
    const g = open(part, { kept: at(3, L3, [0, 2, 3, 1]) })
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(
      `The stack stands. From the bottom up: 0.8, 0.75, 0.5 and 0.08. ${RESULT.right}`,
    )
    expect(art(g)).toContain('0.8>0.75>0.5>0.08')
    expect(art(g)).toContain('1 pound')
    expect(g.all(/crate/)).toHaveLength(0)
    expect(g.state()['level']).toBe(3)
  })

  it('goes flat under a heavier one, says which, and turns the sign round', () => {
    const g = open(part, { kept: at(3, L3, [0, 1, 2, 3]) })
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.squash)
    expect(g.said()).toBe(`0.08 goes flat: 0.75 is heavier, and stands on it. ${RESULT.squash}`)
    expect(art(g)).toContain('0.8>0.08<0.75>0.5')
  })

  it('PS-15: either of two that weigh the same can go on the other', () => {
    for (const [o, math] of [
      [[1, 3, 0, 2, 4], '1.2=1.20>1.05>0.95>0.5'],
      [[3, 1, 0, 2, 4], '1.20=1.2>1.05>0.95>0.5'],
    ] as const) {
      const g = open(part, { kept: at(5, L5, [...o]) })
      g.press('Submit')
      run(12)
      expect(g.line()).toBe(RESULT.right)
      expect(art(g)).toContain(math)
      expect(art(g)).toContain('2 pounds')
      g.game.stop()
    }
  })

  it('squashes every crate that has a heavier one on it, and no other', () => {
    for (const window of [WINDOWS.tall, [568, 320], [600, 500], WINDOWS.wide] as const) {
      const g = open(part, { window, kept: at(5, L5, [0, 1, 2, 3, 4]) })
      g.press('Submit')
      run(12)
      expect(g.said()).toBe(
        `1.05 goes flat: 1.2 is heavier, and stands on it. 0.95 goes flat: 1.20 is heavier, and stands on it. ${RESULT.squash}`,
      )
      expect(art(g)).toContain('1.05<1.2>0.95<1.20>0.5')
      g.game.stop()
    }
  }, 20_000)

  it('PS-10: says at both ends of the math which way round it was wanted, and that touches nothing', () => {
    const windows = [
      ...Object.values(WINDOWS),
      [844, 390],
      [667, 375],
      [568, 320],
      [600, 500],
      [320, 568],
    ] as const
    for (const window of windows)
      for (const level of LEVELS) {
        const { id, weights } = ROUNDS.pool(level).find((one) => one.id === ROUNDS.fixed[level])!
        const up = weights.map((_, i) => weights.length - 1 - i)
        const g = open(part, { window, kept: at(level, id, up) })
        g.press('Submit')
        run(1)
        g.tap([window[0] / 2, window[1] / 2])
        run(0.1)
        const node = g.root.getElementById('art')!
        const wide = Number(node.getAttribute('viewBox')!.split(' ')[2])
        const ink = inkOf(node)
        const steady = g.line() === words.RESULT.right
        expect(ink.some((t) => t.words === words.LABEL.bottom)).toBe(steady)
        const { bottom, top, low, high } = words.LABEL
        for (const name of steady ? [bottom, top] : [low, high]) {
          const [one, more] = ink.filter((t) => t.words === name)
          const where = `${String(window)} ${String(level)} ${name}`
          expect(one && !more, where).toBe(true)
          expect((one!.size / wide) * window[0], where).toBeGreaterThanOrEqual(13)
          const [x, y, w, h] = one!.spot
          for (const other of ink) {
            if (other === one) continue
            const [x1, y1, w1, h1] = other.spot
            const meet = x < x1 + w1 && x1 < x + w && y < y1 + h1 && y1 < y + h
            expect(meet, `${where}, ${other.words}`).toBe(false)
          }
        }
        g.game.stop()
      }
  }, 30_000)

  it('PS-10: a bar that is not a whole pound never looks like one', () => {
    const wide = (n: number, i: number): number => {
      const svg = pounds({ x: 0, y: 0, w: 260, h: 40 }, n, 2, 1, '#123456', false)
      return Number([...svg.matchAll(/width="([\d.]+)"[^>]*fill="#123456"/g)][i]?.[1] ?? 0)
    }
    const pound = wide(100, 0)
    expect(wide(99, 0)).toBeLessThan(pound - 4)
    expect(wide(100, 1)).toBe(0)
    expect(wide(101, 0)).toBe(pound)
    expect(wide(101, 1)).toBeGreaterThan(4)
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    const end = (calm: boolean, hurried: boolean): string => {
      const g = open(part, { calm, kept: at(3, L3, [0, 1, 2, 3]) })
      g.press('Submit')
      if (hurried) g.tap([200, 200])
      run(12)
      // What swings comes to rest within a tenth of a point of where it belongs.
      return (g.root.getElementById('art')?.innerHTML ?? '').replace(/(\d)\.\d+/g, '$1')
    }
    const slow = end(false, false)
    expect(end(false, true)).toBe(slow)
    expect(end(true, false)).toBe(slow)
  })
})

describe('what was kept (SH-08, SH-50)', () => {
  it('comes back to the same stack, with the same things in it', () => {
    const g = open(part, { kept: at(3, L3, [0, 1, 2, 3], false) })
    g.drag(crate(g, '0.08').middle, crate(g, '0.5').middle)
    const names = g.labels()
    const back = open(part, { kept: g.wrote.at(-1)! })
    expect(back.work()).toEqual({ order: [0, 2, 3, 1], moved: true })
    expect(back.labels()).toEqual(names)
    expect(back.key('Submit').node.disabled).toBe(false)
  })

  it('starts again from what can’t have been made', () => {
    for (const work of [
      { order: [0, 1, 2], moved: true },
      { order: [0, 1, 2, 2], moved: true },
      { order: [0, 1, 2, 4], moved: true },
      { order: [0, 1, 2, 3] },
      { order: 'up', moved: true },
      { tries: [4], answer: 2, order: [0, 1, 2, 3, 4] },
    ])
      expect(open(part, { kept: kept(3, L3, { work }) }).work()).toEqual({
        order: [0, 1, 2, 3],
        moved: false,
      })
    // Crates that stand elsewhere have been moved.
    const odd = open(part, { kept: at(3, L3, [1, 0, 2, 3], false) })
    expect(odd.key('Submit').node.disabled).toBe(false)
  })

  it('SH-51: starts anew for a save from the game before this one, and keeps its stars', () => {
    const g = open(part, {
      kept: kept(
        3,
        '0.8,0.08,0.75,0.9,0.7;0.75',
        { work: { tries: [4], answer: null, order: [2, 1, 0, 3, 4] }, begun: true },
        { stars: 2, climb: 2, reachedLevel4: true },
      ),
    })
    expect(g.aside).toEqual([])
    expect(g.state()).toMatchObject({ level: 1, stars: 2, climb: 0, met: [], reachedLevel4: true })
    const { id, work } = g.state()['unfinished'] as { id: string; work: Work }
    expect(id).toBe(ROUNDS.fixed[1])
    expect(work).toEqual({ order: [0, 1, 2], moved: false })
    expect(g.all(/^Take/)).toHaveLength(3)
  })
})

keepsTheRules('produce-scale', SCALE, words, (g) => {
  g.all(/^Take/)[0]?.node.click()
  g.all(/^Put/).at(-1)?.node.click()
})
