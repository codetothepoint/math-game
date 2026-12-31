// specs/stalls/w04-fabric-shop.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { CLOTHS } from '../../src/stalls/fabric-shop/cloth.ts'
import { ANIMALS, topOf, woundTo } from '../../src/stalls/fabric-shop/customers.ts'
import * as part from '../../src/stalls/fabric-shop/open.ts'
import {
  greedy,
  judge,
  ROUNDS,
  rows,
  same,
  total,
  ways,
  type Order,
} from '../../src/stalls/fabric-shop/rounds.ts'
import { FABRIC } from '../../src/stalls/fabric-shop/view.ts'
import * as words from '../../src/stalls/fabric-shop/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { standsApart, written } from '../labels-apart.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LESSONS, RESULT, TWIN } = words

/** Every lot of scraps out of a basket, by plain counting: what the rounds are checked against. */
const lots = (o: Order): number[][] =>
  Array.from({ length: 2 ** o.scraps.length }, (_, mask) =>
    o.scraps.filter((_, i) => (mask >> i) & 1),
  )
const text = (w: readonly number[]): string => [...w].sort((a, b) => b - a).join('+')

describe('the baskets (FB §4)', () => {
  it('FB-15: keep every promise, checked one lot of scraps at a time', () => {
    const lengths: Record<number, Set<string>> = {}
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level)) {
        const at = `${String(level)}: ${o.id}`
        const made = new Set(
          lots(o)
            .filter((w) => total(w) === o.parts && w.length > 1)
            .map(text),
        )
        const alike = Math.max(...o.scraps.map((n) => o.scraps.filter((m) => m === n).length))
        const whole = o.scraps.filter((n) => n === o.yard).length
        const quick = text(greedy(o.scraps, o.parts))
        const others = [...made].filter((w) => !o.twin || w !== text(o.twin))
        const [least, most] = [
          [3, 4],
          [4, 5],
          [4, 6],
          [4, 5],
          [4, 6],
        ][level - 1] as [number, number]
        const bad = [
          others.length === 0,
          total(o.scraps) <= o.parts,
          o.scraps.includes(o.parts),
          o.scraps.some((n) => !Number.isInteger(n) || n < 1 || n > o.yard),
          alike > 3,
          o.scraps.length < least || o.scraps.length > most,
          o.board !== (level > 3 ? 2 : 1) * o.yard,
          whole !== (level > 3 ? 1 : 0),
          level > 3 && (o.parts <= o.yard || o.parts >= 2 * o.yard || ![3, 4].includes(o.yard)),
          level === 1 && (o.parts < 2 || o.parts > 4 || ![3, 4, 5, 6].includes(o.yard)),
          level === 1 && o.yard !== 3 && new Set(o.scraps).size < 2,
          (level === 2 || level === 3) &&
            (o.parts < 4 || o.parts > 7 || ![5, 6, 8].includes(o.yard)),
          level < 4 && o.parts >= o.yard,
          o.line !== (level === 1),
          level === 2 && made.has(quick),
          level === 3 && made.has(quick) && quick !== text(o.twin!),
          level === 4 && ![...made].some((w) => w.split('+').includes(String(o.yard))),
          (o.twin !== null) !== (level === 3 || level === 5),
          o.twin !== null && (!made.has(text(o.twin)) || o.twin.length < 2 || o.twin.length > 3),
          level === 5 && !o.twin!.includes(o.yard),
          level === 5 && others.some((w) => w.split('+').includes(String(o.yard))),
        ]
        expect(bad.indexOf(true), at).toBe(-1)
        expect(new Set(ways(o.scraps, o.parts).map(text)), at).toEqual(made)
        ;(lengths[level] ??= new Set()).add(`${String(o.parts)}/${String(o.yard)}`)
      }
    // Every length the level has comes up.
    expect(Object.values(lengths).map((s) => s.size)).toEqual([9, 7, 7, 5, 5])
  })

  it('go into two rows of the basket, no longer than the board, and are of at most as many lengths as there are cloths', () => {
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level)) {
        const two = rows(o.scraps, o.board)!
        expect(two, o.id).toHaveLength(2)
        expect(two.flat().sort()).toEqual(o.scraps.map((_, i) => i))
        for (const row of two) {
          expect(row.length, o.id).toBeGreaterThan(0)
          expect(total(row.map((i) => o.scraps[i]!)), o.id).toBeLessThanOrEqual(o.board)
        }
        expect(new Set(o.scraps).size, o.id).toBeLessThanOrEqual(CLOTHS.length)
      }
  })

  it('has the first rounds the spec names', () => {
    const first = LEVELS.map((l) => ROUNDS.pool(l).find((o) => o.id === ROUNDS.fixed[l])!)
    expect(first.map((o) => [o.parts, o.yard, text(o.scraps), o.twin && text(o.twin)])).toEqual([
      [3, 4, '2+1+1', null],
      [5, 6, '4+3+2+2', null],
      [5, 8, '4+3+2+1', '4+1'],
      [6, 4, '4+3+1+1', null],
      [5, 4, '4+3+2+1', '4+1'],
    ])
  })

  it('judges every lot by whole numbers, one part either side of the length', () => {
    for (const level of LEVELS)
      for (const o of ROUNDS.pool(level))
        for (const w of lots(o)) {
          const off = total(w) - o.parts
          const want =
            off < 0 ? 'short' : off > 0 ? 'long' : o.twin && same(o.twin, w) ? 'twin' : 'right'
          expect(judge(o, w), `${o.id}: ${text(w)}`).toBe(want)
          expect(judge(o, [...w].reverse())).toBe(want) // the same lengths in another order (FB-08)
        }
  })

  it('FB-23: ninths are only in the lessons', () => {
    const all = LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    expect([...all.matchAll(/\{\d+\/(\d+)\}/g)].every((m) => m[1] === '9')).toBe(true)
    for (const level of LEVELS) for (const o of ROUNDS.pool(level)) expect(o.yard).not.toBe(9)
  })
})

describe('the customers', () => {
  it('FB-01: are four, each with a name of its own', () => {
    expect(ANIMALS.map((a) => a.name)).toEqual(['giraffe', 'ostrich', 'llama', 'snake'])
  })

  it('one turn too many goes over the eyes, however thin the turns are', () => {
    for (const b of [36, 41, 54]) {
      // The eyes are drawn up to 49 over the head's own middle, which is 6 over the neck.
      expect(woundTo(6, 5, b)).toBeGreaterThan(5 * b + 20 + 6 + 49)
      expect(woundTo(5, 5, b)).toBe(5 * b + 20)
      expect(woundTo(7, 5, b) - woundTo(6, 5, b)).toBe(b)
      expect(topOf(5, b)).toBeGreaterThan(woundTo(6, 5, b))
    }
  })
})

const L2 = '5/6:4+3+2+2'
const L3 = '5/8:4+3+2+1:4+1'
/** The sum and all else on the drawing, as text. */
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const on = (g: Stand): number[] | undefined => g.work<{ on: number[] }>()?.on

describe('the table', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`FB-04: a tap sews a scrap to the end, and a tap on it puts it back (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, L2) })
      g.tap(g.key('Sew on 3 sixths').middle)
      expect(on(g)).toEqual([1])
      expect(g.said()).toBe('The scarf is 3 sixths.')
      expect(g.key('Submit').node.disabled).toBe(true) // FB-06
      g.tap(g.key('Sew on 2 sixths').middle)
      expect(on(g)!).toHaveLength(2)
      expect(g.said()).toBe('The scarf is 3 sixths and 2 sixths.')
      expect(g.key('Submit').node.disabled).toBe(false)
      run(1)
      expect(art(g)).toContain('36+26')
      expect(art(g)).not.toContain('=') // SH-03: no total
      g.tap(g.key('Take off 3 sixths').middle)
      expect(on(g)!).toHaveLength(1)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.tap(g.key('Take off 2 sixths').middle)
      expect(on(g)).toEqual([])
      expect(g.said()).toBe('The scarf has nothing on it.')
    })

    it(`FB-04: a scrap is dragged on, in between, along and off (${shape})`, () => {
      const g = open(part, { window, kept: kept(3, '7/8:4+3+3+1:4+3') })
      const hold = (name: string) => g.key(name).middle
      const into = (name: string, by: number): [number, number] => {
        const k = g.key(name)
        return [k.x + k.w * by, k.y + k.h / 2]
      }
      g.tap(hold('Sew on 4 eighths'))
      g.drag(hold('Sew on 1 eighth'), into('Take off 4 eighths', 0.98))
      expect(on(g)).toEqual([0, 3])
      run(1)
      // Between the two of them.
      g.drag(hold('Sew on 3 eighths'), into('Take off 1 eighth', 0.05))
      const mid = on(g)![1]!
      expect([1, 2]).toContain(mid)
      expect(on(g)).toEqual([0, mid, 3])
      run(1)
      // Along the scarf, to its start.
      g.drag(hold('Take off 1 eighth'), into('Take off 4 eighths', 0.02))
      expect(on(g)).toEqual([3, 0, mid])
      run(1)
      // Let go where it was, it is as it was.
      const wrote = g.wrote.length
      g.drag(hold('Take off 3 eighths'), into('Take off 3 eighths', 0.6))
      expect(on(g)).toEqual([3, 0, mid])
      expect(g.wrote.length).toBe(wrote)
      // Off, to where the scraps are.
      g.drag(hold('Take off 4 eighths'), hold('Sew on 3 eighths'))
      expect(on(g)).toEqual([3, mid])
    })
  }

  it('SH-02: a scrap that would run off the end goes back by itself, tapped or dragged', () => {
    const g = open(part, { kept: kept(2, L2, { work: { on: [0] } }) })
    const from = g.key('Sew on 3 sixths')
    g.tap(from.middle)
    expect(on(g)).toEqual([0])
    expect(g.said()).toBe('It runs off the end of the board, and goes back.')
    run(1.5)
    g.drag(from.middle, g.key('Take off 4 sixths').middle)
    expect(on(g)).toEqual([0])
    run(1.5)
    expect(g.key('Sew on 3 sixths').middle).toEqual(from.middle)
    g.press('Sew on 3 sixths')
    expect(on(g)).toEqual([0])
    // One that just fits goes on.
    g.press('Sew on 2 sixths')
    expect(on(g)!).toHaveLength(2)
  })

  it('SH-31: takes the nearest scrap to a finger that comes down beside one, and none from far away', () => {
    const g = open(part, { window: [360, 640], kept: kept(3, L3) })
    const k = g.key('Sew on 1 eighth')
    expect(k.w).toBeGreaterThanOrEqual(48)
    g.tap([k.middle[0], k.y + k.h + 6])
    expect(g.said()).toBe('The scarf is 1 eighth.')
    g.tap([180, 100])
    expect(on(g)).toEqual([3])
  })

  it('keeps a scrap’s own place in the basket while it is on the scarf', () => {
    const g = open(part, { kept: kept(2, L2) })
    const was = g.key('Sew on 3 sixths').middle
    const other = g.key('Sew on 4 sixths').middle
    g.press('Sew on 3 sixths')
    expect(g.key('Sew on 4 sixths').middle).toEqual(other)
    g.press('Take off 3 sixths')
    expect(g.key('Sew on 3 sixths').middle).toEqual(was)
  })

  it('a finger that is taken away puts what it held back', () => {
    const g = open(part, { kept: kept(2, L2) })
    const [x, y] = g.key('Sew on 3 sixths').middle
    g.send('down', [x, y])
    g.send('move', [x, y - 200])
    g.send('cancel', [x, y - 200])
    run(1)
    expect(on(g)).toEqual([])
    g.tap([x, y])
    expect(on(g)).toEqual([1])
  })

  it('SH-34: with reduce motion on, everything is where it goes at once', () => {
    const g = open(part, { calm: true, kept: kept(2, L2) })
    g.press('Sew on 3 sixths')
    const moved = [...g.root.querySelectorAll('#art g[transform]')].map((n) =>
      n.getAttribute('transform'),
    )
    run(2)
    expect(
      [...g.root.querySelectorAll('#art g[transform]')].map((n) => n.getAttribute('transform')),
    ).toEqual(moved)
  })

  it('FB-07: has the line at the length wanted at level 1, and at no other before Submit', () => {
    const line = (g: Stand): number => g.root.querySelectorAll('#art path[stroke="#c23b14"]').length
    for (const level of LEVELS) {
      const g = open(part, { kept: kept(level, ROUNDS.fixed[level]) })
      expect(line(g) > 0, String(level)).toBe(level === 1)
      expect(g.said().includes('says end here'), String(level)).toBe(level === 1)
      g.game.stop()
    }
  })

  it.each(
    [...Object.values(WINDOWS), [568, 320] as const, [360, 640] as const].map(
      (w) => [w.join(' by '), w] as const,
    ),
  )(
    'FB-07: that line says what it is, wherever it stands, and none that comes later does: %s',
    (_, window) => {
      const lengths = new Map(ROUNDS.pool(1).map((o) => [o.parts / o.yard, o.id]))
      for (const id of lengths.values()) {
        const g = open(part, { window, kept: kept(1, id, { work: { on: [1, 2] } }) })
        standsApart(g, words.NAME.end, window)
        g.press('Submit')
        run(8)
        standsApart(g, words.NAME.end, window)
        g.game.stop()
      }
      const g = open(part, { window, kept: kept(2, L2, { work: { on: [0, 1] } }) })
      g.press('Submit')
      run(8)
      expect(written(g, words.NAME.end)).toEqual([])
      g.game.stop()
    },
  )

  it('FB-03: the same length is the same cloth, and another length another', () => {
    for (let seed = 1; seed < 12; seed++) {
      const g = open(part, { kept: kept(2, L2, { seed }) })
      const cloth = [...g.root.querySelectorAll('#art > g > g[transform]')]
        .map((n) => [n.querySelector('rect')?.getAttribute('fill'), n.textContent] as const)
        .filter(([, t]) => /^[234]6$/.test(t))
      const by = new Map(cloth.map(([fill, t]) => [t, fill]))
      expect(cloth).toHaveLength(4)
      expect(new Set(by.values()).size).toBe(3)
      for (const [fill, t] of cloth) expect(by.get(t)).toBe(fill)
      g.game.stop()
    }
  })

  it('says who waits, for how much, and what there is', () => {
    const plainly = open(part, { kept: kept(2, L2, { work: { on: [1] }, begun: true }) })
    expect(plainly.said()).toMatch(
      /^Sew a scarf of just the right length\. The (giraffe|ostrich|llama|snake) needs a scarf 5 sixths of a yard long\. The board is 1 yard long, marked in sixths\. In the basket: ([24] sixths(, | and )?){3}\. The scarf is 3 sixths\.$/,
    )
    const twin = open(part, { kept: kept(5, ROUNDS.fixed[5]) })
    expect(twin.line()).toBe(TWIN)
    expect(twin.said()).toMatch(
      /needs a scarf 1 and 1 quarter of a yard long\. The other (\w+) has one on made of 4 quarters and 1 quarter\. The board is 2 yards long, marked in quarters\./,
    )
    expect(art(twin)).toContain('114yards')
    expect(art(twin)).toContain('44+14')
  })
})

describe('what happens (FB §3)', () => {
  const end = (level: number, id: string, work: number[], more = {}): Stand => {
    const g = open(part, { kept: kept(level, id, { work: { on: work } }), ...more })
    run(0.5)
    g.press('Submit')
    expect(g.all(/^(Sew on|Take off)/)).toEqual([]) // nothing can be changed any more
    run(12)
    return g
  }
  it('just right', () => {
    const g = end(2, L2, [2, 1])
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe('The scarf is 5 sixths of a yard, right up to the chin. A perfect fit.')
    expect(art(g)).toContain('26+36=56')
    expect(art(g)).not.toContain('brrr')
    expect(g.played).toContain('star')
    expect(g.state()).toMatchObject({ climb: 1 })
  })
  it('too short: the neck is cold, and what is missing is in the gap', () => {
    const g = end(2, L2, [2, 3])
    expect(g.line()).toBe(RESULT.short)
    expect(g.said()).toContain('That is 1 sixth short')
    expect(art(g)).toContain('26+26=46')
    expect(art(g)).toContain('brrr')
    expect(art(g)).toContain('16') // the gap's own length
    expect(g.state()).toMatchObject({ fall: 1 })
  })
  it('too long: over the eyes', () => {
    const g = end(2, L2, [0, 2])
    expect(g.line()).toBe(RESULT.long)
    expect(g.said()).toContain('That is 1 sixth too long, and goes over the eyes.')
    expect(art(g)).toContain('46+26=66')
    expect(g.played).toContain('thump')
    expect(g.state()).toMatchObject({ fall: 1 })
  })
  it('the twin’s, in either order: both sums, the same pieces in line', () => {
    for (const work of [
      [0, 3],
      [3, 0],
    ]) {
      const g = end(3, L3, work)
      expect(g.line()).toBe(RESULT.twin)
      expect(g.said()).toContain('made of the same lengths as the twin’s')
      expect(art(g).split('=58')).toHaveLength(4) // the player's own under the sheet, and both on it
      expect(g.state()).toMatchObject({ fall: 1 })
      g.game.stop()
    }
    expect(end(3, L3, [2, 1]).line()).toBe(RESULT.right)
  })
  it('FB-08: the twin’s lengths in any order go on as the twin’s did, and the board shows which', () => {
    const id = ROUNDS.pool(3).find((o) => o.id === '5/8:6+2+2+1+1+1:2+2+1')?.id ?? ''
    /** The two of them, by far the most there is to draw. */
    const crowd = (g: Stand): string =>
      [...(g.root.getElementById('art')?.children ?? [])]
        .map((c) => c.innerHTML)
        .reduce((a, b) => (b.length > a.length ? b : a), '')
    const asTwin = end(3, id, [1, 2, 3])
    const other = end(3, id, [1, 3, 2])
    expect(other.line()).toBe(RESULT.twin)
    expect(crowd(other).match(/rotate\(/g)?.length).toBeGreaterThan(1)
    expect(crowd(other)).toBe(crowd(asTwin))
  })
  it('FB-10, FB-16: a total of a yard or more is written both ways', () => {
    expect(art(end(4, ROUNDS.fixed[4], [0, 2, 3]))).toContain('44+14+14=64=124')
    expect(art(end(4, ROUNDS.fixed[4], [1, 2]))).toContain('34+14=44=1')
    // On a board of one yard it is only what it is.
    expect(art(end(2, L2, [0, 2]))).not.toContain('66=')
  })
  it('SH-04: a tap hurries it to the same end', () => {
    for (const work of [
      [2, 1],
      [2, 3],
      [0, 2],
    ]) {
      const slow = end(2, L2, work)
      const quick = open(part, { kept: kept(2, L2, { work: { on: work } }) })
      quick.press('Submit')
      quick.tap([200, 300]) // too soon: it was the end of the press
      expect(quick.line()).toBe('')
      run(0.7)
      quick.tap([200, 300])
      expect(quick.line()).toBe(slow.line())
      expect(art(quick)).toBe(art(slow))
      slow.game.stop()
      quick.game.stop()
    }
  })
})

describe('what was saved', () => {
  it('SH-08: comes back to the scarf as it was', () => {
    const g = open(part, { kept: kept(2, L2) })
    g.press('Sew on 2 sixths')
    g.press('Sew on 3 sixths')
    const back = open(part, { kept: g.wrote.at(-1)! })
    expect(on(back)).toEqual(on(g))
    expect(art(back)).toContain('26+36')
    expect(back.key('Submit').node.disabled).toBe(false)
  })

  it('starts a round over whose work makes no sense', () => {
    for (const work of [
      { on: 'x' },
      { on: [0, 0] },
      { on: [4] },
      { on: [-1] },
      { on: [0.5] },
      { on: [0, 1] }, // more than the board holds
      { on: [null] },
      { cuts: [2, 4] },
    ]) {
      const g = open(part, { kept: kept(2, L2, { work }) })
      expect(on(g), JSON.stringify(work)).toEqual([])
      expect(g.aside).toEqual([])
      g.game.stop()
    }
  })

  it('SH-51: from the game this shop had before, starts anew and keeps the stars', () => {
    for (const [level, id, work] of [
      [1, '3/4;;', { cuts: [1] }],
      [3, '5/8;f3;3+1+1', { cuts: [2, 4] }],
      [5, '5/6;;4+1,3+2,3+1+1,2+2+1,1+1+1+1+1', { cuts: [] }],
    ] as const) {
      const text = kept(level, id, { work }, { stars: 2, climb: 1, run: 4, lastId: '6/4;y;' })
      const g = open(part, { kept: text })
      expect(g.aside).toEqual([])
      expect(g.state()).toMatchObject({ level: 1, stars: 2, climb: 0, met: [], lastId: null })
      expect(on(g)).toEqual([])
      const now = (g.state()['unfinished'] as { id: string }).id
      expect(now).toBe(ROUNDS.fixed[1])
      g.game.stop()
    }
  })
})

keepsTheRules('fabric-shop', FABRIC, words, (g) => {
  // The two shortest scraps there are always fit.
  for (let i = 0; i < 2; i++) {
    const n = Math.min(
      ...g
        .all(/^Sew on /)
        .map((k) => Number(/\d+/.exec(k.node.getAttribute('aria-label') ?? '')?.[0])),
    )
    g.press(new RegExp(`^Sew on ${String(n)} `))
  }
})
