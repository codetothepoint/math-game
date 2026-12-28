// specs/stalls/w04-garden-plots.md: the rounds, the judge, and playing (what a result shows is in garden-plots-show.test.ts).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as part from '../../src/stalls/garden-plots/open.ts'
import {
  bedsFor,
  bedsIn,
  complete,
  crowded,
  inside,
  isPrime,
  judge,
  levels,
  missing,
  nothing,
  over,
  ROUNDS,
  same,
  scatter,
  turned,
  type Bed,
  type Garden,
  type Work,
} from '../../src/stalls/garden-plots/rounds.ts'
import { GARDEN } from '../../src/stalls/garden-plots/view.ts'
import * as words from '../../src/stalls/garden-plots/words.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, OPENINGS } = words
const b = (rows: number, cols: number): Bed => ({ rows, cols })
const work = (o: Partial<Work>): Work => ({ beds: [], fence: null, on: [], shelf: [], ...o })
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: Level, o: Partial<Work> | null, id: string = ROUNDS.fixed[level]): string =>
  kept(level, id, { work: o && work(o) })
const round = (level: Level, id: string = ROUNDS.fixed[level]): Garden => {
  const r = ROUNDS.pool(level).find((g) => g.id === id)
  if (!r) throw new Error(`no round ${id}`)
  return r
}
const made = (g: Stand): Work => g.work<Work>() ?? work({})
/** The spade of a plot, in the window's pixels, and a square of that plot by its row and column, from its keys and its art. */
function plotOf(g: Stand, i = 0) {
  const svg = g.root.getElementById('art')!
  const [left = 0, top = 0, w = 1] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number)
  const scale = size[0] / w
  const px = (x: number, y: number) => [(x - left) * scale, (y - top) * scale] as const
  const spades = [...svg.querySelectorAll('g[transform]')].filter((e) =>
    e.innerHTML.includes('#ff6b4a'),
  )
  // The innermost with a place of its own.
  const own = spades.filter((e) => /^translate\(\S+ \S+\) scale/.test(e.getAttribute('transform')!))
  const [sx = 0, sy = 0] = (own[i]?.getAttribute('transform') ?? '').match(/-?[\d.]+/g)!.map(Number)
  return { spade: px(sx, sy), px, scale }
}
let size: readonly [number, number] = WINDOWS.wide
const stand = (window: readonly [number, number], text: string | null, calm = false): Stand => {
  size = window
  const g = open(part, { window, kept: text, calm })
  run(0.4)
  return g
}
/** How far apart two squares of a plot are, in pixels: from where its spade goes for a bed one bigger. */
function step(g: Stand, i = 0): number {
  const a = plotOf(g, i).spade
  g.press(new RegExp(`^${i ? '' : 'Longer rows'}`))
  run(0.6)
  const c = plotOf(g, i).spade
  g.press(/^Shorter rows/)
  run(0.6)
  return c[0] - a[0]
}

describe('the rounds (GP §4)', () => {
  it('GP-15 to GP-19, GP-23: every round keeps every promise of its level', () => {
    for (const level of LEVELS)
      for (const g of ROUNDS.pool(level)) {
        const { trays, plot, row } = g
        const beds = trays.map((n) => bedsIn(n, plot))
        const primes = trays.filter(isPrime)
        const whole = row ? trays.filter((n) => n % row === 0) : []
        const bad = [
          trays.length !== [1, 2, 3, 5, 1][level - 1],
          g.job !== (['beds', 'beds', 'beds', 'planter', 'shelf'] as const)[level - 1],
          g.fence !== (level === 3),
          trays.some((n) => n < 8 || n > (level === 4 ? 72 : level === 5 ? 40 : 36)),
          trays.some((n) => n === 7 || n === 10) || row === 5,
          level <= 3 && (plot.cols > 10 || plot.rows > 7),
          // Every number that needs a bed has one that fits its plot; level 1's plot has no room for the one long row.
          level <= 2 && beds.some((all) => all.length === 0),
          level === 1 && trays.some((n) => n <= plot.cols),
          level === 2 && (trays[0] !== trays[1] || beds.some((all) => all.length < 2)),
          level === 3 && (primes.length !== 1 || new Set(trays).size !== 3),
          level === 3 && trays.some((n) => !isPrime(n) && bedsIn(n, plot).length === 0),
          level === 3 && trays.filter((n) => n % 2 === 0).length > 1,
          level === 4 && (whole.length < 2 || whole.length > 3 || new Set(trays).size !== 5),
          level === 5 && bedsFor(trays[0]!).length < 2,
          level === 5 && trays[0]! < 12,
          level === 5 && plot.cols !== Math.max(...bedsFor(trays[0]!).map((x) => x.cols)),
          level === 5 && bedsFor(trays[0]!).some((x) => !inside(x, plot)),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${g.id}`).toBe(-1)
      }
  })

  it('starts each level with the round the spec gives', () => {
    expect(round(1).trays).toEqual([12])
    expect(round(2).trays).toEqual([24, 24])
    expect(round(3).trays).toEqual([14, 13, 15])
    expect(round(4)).toMatchObject({ row: 4, trays: [12, 18, 20, 26, 28] })
    expect(round(5).trays).toEqual([12])
  })

  it('GP-15: fewer than one round in four at level 1 can be done with 2 rows', () => {
    const two = ROUNDS.pool(1).filter((g) =>
      bedsIn(g.trays[0]!, g.plot).some((x) => x.rows === 2 || x.cols === 2),
    )
    expect(two.length).toBeGreaterThan(0)
    expect(two.length / ROUNDS.pool(1).length).toBeLessThan(0.25)
  })

  it('GP-17, GP-18: neither where the odd one out stands nor its being odd gives it away', () => {
    const where = [0, 0, 0]
    for (const g of ROUNDS.pool(3)) where[g.trays.findIndex(isPrime)]!++
    for (const n of where) expect(n).toBeGreaterThan(20)
    // With rows of an even number, some of those that leave gaps are even as well.
    for (const g of ROUNDS.pool(4))
      if (g.row % 2 === 0)
        expect(
          g.trays.some((n) => n % 2 === 0 && n % g.row !== 0),
          g.id,
        ).toBe(true)
    expect(new Set(ROUNDS.pool(4).map((g) => g.row)).size).toBe(6)
  })

  it('finds every bed for a number, each once, and none for a prime', () => {
    expect(bedsFor(12)).toEqual([b(2, 6), b(3, 4)])
    expect(bedsFor(36)).toEqual([b(2, 18), b(3, 12), b(4, 9), b(6, 6)])
    expect(bedsFor(13)).toEqual([])
    for (let n = 2; n <= 72; n++) {
      let factors = 0
      for (let d = 1; d <= n; d++) if (n % d === 0) factors++
      expect(isPrime(n), String(n)).toBe(factors === 2)
      // A square's middle one is a pair with itself.
      expect(bedsFor(n).length, String(n)).toBe(Math.ceil(factors / 2) - 1)
    }
  })
})

describe('the judge (GP §3)', () => {
  it('fits a bed with a hole for every seedling and none to spare, and not one step either side', () => {
    for (const level of [1, 2, 3] as const)
      for (const g of ROUNDS.pool(level)) {
        const n = g.trays[0]!
        for (let rows = 1; rows <= g.plot.rows; rows++)
          for (let cols = 1; cols <= g.plot.cols; cols++)
            expect(Math.sign(over(n, b(rows, cols)))).toBe(Math.sign(rows * cols - n))
      }
    const g = round(1)
    expect(judge(g, work({ beds: [b(3, 4)] }))).toMatchObject({ kind: 'fits', right: true })
    expect(judge(g, work({ beds: [b(4, 3)] }))).toMatchObject({ kind: 'fits', right: true })
    expect(judge(g, work({ beds: [b(2, 6)] }))).toMatchObject({ kind: 'fits', right: true })
    expect(judge(g, work({ beds: [b(3, 5)] }))).toMatchObject({ kind: 'empty', right: false })
    expect(judge(g, work({ beds: [b(1, 8)] }))).toMatchObject({ kind: 'left', right: false })
  })

  it('every round can be done with what it gives', () => {
    for (const level of LEVELS)
      for (const g of ROUNDS.pool(level)) {
        const lying = (n: number, i: number): Bed => {
          const x = bedsIn(n, g.plot)[level === 2 ? i : 0] ?? b(1, 1)
          return inside(x, g.plot) ? x : turned(x)
        }
        const w: Work = {
          beds: g.job === 'planter' ? [] : g.trays.map(lying),
          fence: g.fence ? g.trays.findIndex(isPrime) : null,
          on: g.row ? g.trays.map((n) => n % g.row === 0) : [],
          shelf: g.job === 'shelf' ? bedsFor(g.trays[0]!) : [],
        }
        expect(complete(g, w), g.id).toBe(true)
        expect(judge(g, w).right, g.id).toBe(true)
        expect(complete(g, nothing(g)), g.id).toBe(false)
      }
  })

  it('GP-16: a bed and the same bed turned are one bed', () => {
    const g = round(2)
    expect(same(b(3, 8), b(8, 3))).toBe(true)
    expect(same(b(3, 8), b(4, 6))).toBe(false)
    expect(judge(g, work({ beds: [b(3, 8), b(4, 6)] })).right).toBe(true)
    expect(judge(g, work({ beds: [b(4, 6), b(6, 4)] })).kind).toBe('turned')
    expect(judge(g, work({ beds: [b(4, 6), b(4, 6)] })).kind).toBe('twice')
    // One that doesn't fit comes before that.
    expect(judge(g, work({ beds: [b(3, 8), b(3, 7)] }))).toMatchObject({ kind: 'left', hero: 1 })
  })

  it('GP-17: any number goes along the fence; it is the prime one left with a plot that has no bed', () => {
    const g = round(3)
    expect(judge(g, work({ beds: [b(2, 7), b(1, 1), b(3, 5)], fence: 1 })).right).toBe(true)
    // 15 by the fence does no harm of its own, and 13 has no bed, whatever is dug for it.
    for (let rows = 1; rows <= g.plot.rows; rows++)
      for (let cols = 1; cols <= g.plot.cols; cols++)
        expect(judge(g, work({ beds: [b(2, 7), b(rows, cols), b(1, 1)], fence: 2 }))).toMatchObject(
          {
            right: false,
            hero: 1,
          },
        )
    // The prime one is what the reason is about, also when another one is off as well.
    expect(judge(g, work({ beds: [b(2, 6), b(3, 4), b(3, 5)] })).hero).toBe(1)
    expect(judge(g, work({ beds: [b(2, 6), b(1, 1), b(3, 5)], fence: 1 })).hero).toBe(0)
  })

  it('GP-18: loads every tray that fills whole rows, and no other', () => {
    const g = round(4)
    const on = (s: string) => work({ on: [...s].map((c) => c === '1') })
    expect(judge(g, on('10101'))).toMatchObject({ kind: 'full', right: true })
    expect(judge(g, on('11101'))).toMatchObject({ kind: 'gaps', hero: 1 })
    expect(judge(g, on('10100'))).toMatchObject({ kind: 'behind', hero: 4 })
    // Gaps first, though one was left behind too.
    expect(judge(g, on('00010'))).toMatchObject({ kind: 'gaps', hero: 3 })
  })

  it('GP-19: is right with every bed on the shelf, turned or not, and only then', () => {
    const g = round(5)
    const shelf = (...all: Bed[]) => work({ beds: [b(1, 1)], shelf: all })
    expect(judge(g, shelf(b(2, 6), b(4, 3))).right).toBe(true)
    expect(judge(g, shelf(b(2, 6)))).toMatchObject({ kind: 'another', right: false })
    expect(missing(g, shelf(b(6, 2)))).toEqual(b(3, 4))
    expect(judge(g, shelf(b(3, 4), b(2, 5), b(3, 5)))).toMatchObject({ kind: 'left', hero: 1 })
    expect(judge(g, shelf(b(3, 4), b(2, 6), b(3, 5)))).toMatchObject({ kind: 'empty', hero: 2 })
  })
})

describe('the trays (GP-01)', () => {
  it('every seedling is to be seen, and none stand in rows that give a bed away', () => {
    for (const n of [8, 12, 15, 16, 24, 36, 72])
      for (let seed = 1; seed < 9; seed++) {
        const [w, h] = seed % 2 ? [340, 200] : [150, 80]
        const all = scatter(n, w, h, seededRandom(seed * 991))
        expect(all).toHaveLength(n)
        const room = Math.sqrt((w * h) / n)
        for (const [x, y] of all) expect(x >= 0 && x <= w && y >= 0 && y <= h, String(n)).toBe(true)
        // None right behind another.
        expect(crowded(all, room), `${String(n)} ${String(seed)}`).toBeLessThanOrEqual(
          Math.max(2, n / 7),
        )
        // Rows would leave level gaps with nobody in them: 12 in 3 rows two of them, 36 in 6 rows five.
        const most = n < 12 ? 9 : n < 40 ? 0 : 1
        expect(levels(all, room), `${String(n)} ${String(seed)}`).toBeLessThanOrEqual(most)
      }
  })

  it('draws as many as the number says, and says the number', () => {
    const g = stand(WINDOWS.wide, at(1, null))
    const faces = (g.root.getElementById('art')?.innerHTML.match(/#b98052/g) ?? []).length
    expect(faces).toBe(12 + 1) // and the one on the label
    expect(art(g)).toContain('12')
  })
})

describe('digging (GP-02)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`the corner is dragged a row and a column at a time, back again, and tapped (${shape})`, () => {
      const g = stand(window, at(1, null))
      const u = step(g)
      expect(u).toBeGreaterThan(20)
      expect(made(g).beds).toEqual([b(1, 1)])
      expect(g.key('Submit').node.disabled).toBe(true)
      const [x, y] = plotOf(g).spade
      g.send('down', [x, y])
      const seen: string[] = []
      for (let k = 0; k <= 30; k++) {
        g.send('move', [x + (k / 30) * 3 * u, y + (k / 30) * 2 * u])
        run(0.04)
        seen.push(/\d × \d/.exec(art(g))?.[0] ?? '')
      }
      // It grows on the way, by whole rows and columns.
      expect(new Set(seen).size).toBeGreaterThanOrEqual(4)
      g.send('up', [x + 3 * u, y + 2 * u])
      run(0.6)
      expect(made(g).beds).toEqual([b(3, 4)])
      expect(g.said()).toBe('The bed has 3 rows of 4.')
      expect(art(g)).toContain('3 × 4')
      expect(g.key('Submit').node.disabled).toBe(false)
      // Taken by the spade where it stands now, and pulled back.
      const far = plotOf(g).spade
      g.drag(far, [far[0] - 2 * u, far[1] - u])
      run(0.6)
      expect(made(g).beds).toEqual([b(2, 2)])
      // Far off the plot it stops at its edge.
      const now = plotOf(g).spade
      g.drag(now, [now[0] + 3000, now[1] + 3000])
      run(0.6)
      expect(made(g).beds).toEqual([b(5, 8)])
      const end = plotOf(g).spade
      g.drag(end, [0, 0])
      run(0.6)
      expect(made(g).beds).toEqual([b(1, 1)])
      expect(g.key('Submit').node.disabled).toBe(true)
      // A tap on a square puts the corner there: this one is four along and three down.
      const one = plotOf(g).spade
      g.tap([one[0] + 2.4 * u, one[1] + 1.4 * u])
      expect(made(g).beds).toEqual([b(3, 4)])
    })

  it('shows a hole in every square of the bed, the two sides on strings, and no total (GP-03)', () => {
    const g = stand(WINDOWS.wide, at(1, { beds: [b(3, 5)] }))
    const svg = g.root.getElementById('art')!.innerHTML
    // One in each square, and one beside the math.
    expect(svg.match(/#38200f/g)).toHaveLength(15 + 1)
    const all = [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
    expect(all).toContain('3')
    expect(all).toContain('5')
    expect(all).toContain('3 × 5')
    expect(all.join(' ')).not.toContain('15')
    expect(g.said()).not.toContain('15')
  })

  it('EW-02: nothing tells a bed that fits from one that doesn’t before Submit', () => {
    const look = (x: Bed): string => {
      const g = stand(WINDOWS.wide, at(1, { beds: [x] }))
      const colors = g.root.getElementById('art')!.innerHTML.match(/#[0-9a-f]{3,6}/g) ?? []
      const said = g.said().replace(/\d+/g, 'n')
      g.game.stop()
      return [...new Set(colors)].sort().join() + said
    }
    expect(look(b(3, 4))).toBe(look(b(3, 5)))
    expect(look(b(3, 4))).toBe(look(b(3, 3)))
  })

  it('goes back to what it was when the finger is taken away', () => {
    const g = stand(WINDOWS.wide, at(1, { beds: [b(2, 3)] }))
    const [x, y] = plotOf(g).spade
    g.send('down', [x, y])
    g.send('move', [x + 160, y + 90])
    run(0.1)
    expect(art(g)).not.toContain('2 × 3')
    g.send('cancel', [x + 160, y + 90])
    run(0.3)
    expect(art(g)).toContain('2 × 3')
    expect(made(g).beds).toEqual([b(2, 3)])
  })

  it('SH-33: the keys do the same, and stop at the plot’s edges', () => {
    const g = stand(WINDOWS.square, at(2, null))
    expect(g.said()).toBe(
      `${OPENINGS[2]}. Two trays, each with 24 seedlings. Each has a plot with room for 6 rows of 9.`,
    )
    expect(g.key(/^One row fewer for the first tray/).node.disabled).toBe(true)
    g.press(/^One more row for the first tray/)
    for (let i = 0; i < 11; i++)
      if (!g.key(/^Longer rows for the first/).node.disabled) g.press(/^Longer rows for the first/)
    expect(made(g).beds).toEqual([b(2, 9), b(1, 1)])
    expect(g.said()).toBe('The bed has 2 rows of 9.')
    expect(g.key('Submit').node.disabled).toBe(true) // GP-04: the other is still one hole
    g.press(/^One more row for the second tray/)
    expect(g.key('Submit').node.disabled).toBe(false)
  })
})

describe('along the fence (GP-17)', () => {
  const tray = (g: Stand, n: number) =>
    g.key(new RegExp(`tray of ${String(n)} (along the fence|back)`)).middle
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a tray goes there by a drag or by taps, one at a time, and can be fetched back (${shape})`, () => {
      const g = stand(window, at(3, { beds: [b(2, 7), b(3, 4), b(3, 5)] }))
      // Where the strip is: from where the tray's key goes.
      g.press(NAME.toFence(round(3), 1))
      const strip = tray(g, 13)
      expect(made(g).fence).toBe(1)
      expect(g.said()).toBe('The tray of 13 goes along the fence, in one long row.')
      // Its plot is grass now: it has no keys, and no bed.
      expect(g.all(/tray of 13$/)).toHaveLength(0)
      expect(g.all(/for the tray of 13/)).toHaveLength(0)
      g.tap(strip)
      expect(made(g).fence).toBeNull()
      expect(g.said()).toBe('The tray of 13 is back at its plot.')
      expect(made(g).beds).toEqual([b(2, 7), b(3, 4), b(3, 5)]) // with the bed it had
      g.drag(tray(g, 14), strip)
      expect(made(g).fence).toBe(0)
      // Another takes its place, by taps.
      g.tap(tray(g, 15))
      expect(g.said()).toBe('The tray of 15. The fence is free for it.')
      g.tap(strip)
      expect(made(g).fence).toBe(2)
      // Dropped anywhere else it goes back where it came from.
      g.drag(tray(g, 13), [window[0] / 2, window[1] - 5])
      expect(made(g).fence).toBe(2)
      g.drag(strip, [window[0] / 2, window[1] - 5])
      expect(made(g).fence).toBeNull()
    })
})

describe('the planter (GP-18)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a tap loads a tray or takes it off, and so does a drag (${shape})`, () => {
      const g = stand(window, at(4, null))
      expect(art(g)).toContain('rows of 4')
      const load = (n: number) => g.key(`Load the tray of ${String(n)}`).middle
      const off = (n: number) => g.key(`Take the tray of ${String(n)} off`).middle
      const home = load(20)
      g.tap(load(12))
      run(0.6)
      expect(g.said()).toBe('On the planter: 12.')
      expect(g.key('Submit').node.disabled).toBe(false)
      g.drag(load(20), off(12))
      run(0.6)
      expect(made(g).on).toEqual([true, false, true, false, false])
      expect(g.said()).toBe('On the planter: 12 and 20.')
      g.drag(off(20), home)
      run(0.6)
      expect(made(g).on).toEqual([true, false, false, false, false])
      g.tap(off(12))
      run(0.6)
      expect(made(g).on.includes(true)).toBe(false)
      expect(g.said()).toBe('There is nothing on the planter.')
      expect(g.key('Submit').node.disabled).toBe(true)
      // All five have room on it, each big enough to be touched.
      for (const n of [12, 18, 20, 26, 28]) g.press(`Load the tray of ${String(n)}`)
      run(0.6)
      const all = g.all(/^Take the tray/)
      expect(all).toHaveLength(5)
      const real = all.map((k) => k.middle[0]).toSorted((p, q) => p - q)
      for (const [i, x] of real.slice(1).entries()) expect(x - real[i]!).toBeGreaterThan(40)
    })
})

describe('the shelf (GP-19)', () => {
  const dig = (g: Stand, x: Bed): void => {
    for (let i = 1; i < x.rows; i++) g.press(/^One more row/)
    for (let i = 1; i < x.cols; i++) g.press(/^Longer rows/)
  }
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a bed is planted, comes back to its own picture, and is taken off (${shape})`, () => {
      const g = stand(window, at(5, null))
      expect(art(g)).toContain('1 × 12')
      const press = g.key(/^Plant it/)
      expect(press.node.disabled).toBe(true) // one hole is no bed
      dig(g, b(3, 4))
      g.tap(press.middle)
      expect(made(g)).toMatchObject({ beds: [b(1, 1)], shelf: [b(3, 4)] })
      expect(g.said()).toBe('3 rows of 4 is on the shelf now.')
      expect(g.key('Submit').node.disabled).toBe(false)
      run(1)
      // Turned, it is the same bed.
      dig(g, b(4, 3))
      g.press(/^Plant it/)
      expect(g.said()).toBe('4 rows of 3 is on the shelf already.')
      expect(made(g)).toMatchObject({ beds: [b(1, 1)], shelf: [b(3, 4)] })
      run(1)
      // One that doesn't fit can be planted, and nothing says so.
      dig(g, b(2, 5))
      g.press(/^Plant it/)
      run(1)
      expect(made(g).shelf).toEqual([b(3, 4), b(2, 5)])
      expect(g.said()).toBe('2 rows of 5 is on the shelf now.')
      g.tap(g.key('Take 3 rows of 4 off the shelf').middle)
      expect(made(g).shelf).toEqual([b(2, 5)])
      g.press('Take 2 rows of 5 off the shelf')
      expect(g.key('Submit').node.disabled).toBe(true)
    })

  it('takes six pictures at most', () => {
    const shelf = [b(2, 2), b(2, 3), b(2, 4), b(2, 5), b(3, 3), b(3, 5)]
    const g = stand(WINDOWS.wide, at(5, { beds: [b(3, 4)], shelf }))
    expect(g.key(NAME.full).node.disabled).toBe(true)
    g.press('Take 2 rows of 2 off the shelf')
    g.press(/^Plant it/)
    expect(made(g).shelf).toHaveLength(6)
  })
})

describe('what is kept', () => {
  it('SH-08: comes back to every kind of work, and puts away what doesn’t fit the round', () => {
    const good: readonly [Level, Partial<Work>][] = [
      [1, { beds: [b(3, 5)] }],
      [2, { beds: [b(3, 8), b(2, 2)] }],
      [3, { beds: [b(2, 7), b(1, 1), b(3, 5)], fence: 1 }],
      [4, { on: [true, false, true, false, false] }],
      [5, { beds: [b(2, 2)], shelf: [b(3, 4), b(2, 5)] }],
    ]
    for (const [level, w] of good) {
      const g = stand(WINDOWS.tall, at(level, w))
      expect(made(g)).toEqual(work(w))
      g.game.stop()
    }
    const odd: readonly [Level, object][] = [
      [1, work({ beds: [b(6, 4)] })], // off the plot
      [1, work({ beds: [b(0, 4)] })],
      [1, work({ beds: [b(2.5, 4)] })],
      [1, work({ beds: [b(2, 2), b(2, 2)] })],
      [1, work({ beds: [b(2, 2)], fence: 0 })], // no fence here
      [1, work({ beds: [b(2, 2)], shelf: [b(2, 2)] })],
      [3, work({ beds: [b(1, 1), b(1, 1), b(1, 1)], fence: 3 })],
      [4, work({ on: [true] })],
      [4, { ...work({}), on: [1, 0, 0, 0, 0] }],
      [5, work({ beds: [b(1, 1)], shelf: [b(3, 4), b(4, 3)] })], // one bed twice
      [5, work({ beds: [b(1, 1)], shelf: [b(1, 1)] })],
    ]
    for (const [level, w] of odd) {
      const g = stand(WINDOWS.tall, kept(level, ROUNDS.fixed[level], { work: w }))
      expect(made(g), JSON.stringify(w)).toEqual(nothing(round(level)))
      g.game.stop()
    }
  })
})

keepsTheRules(
  'garden-plots',
  GARDEN,
  words,
  (g) => {
    for (const k of g.all(/^One more row/)) k.node.click()
    g.all(/^Load/)[0]?.node.click()
    g.all(/^Plant it/)[0]?.node.click()
    run(0.04)
  },
  { openings: OPENINGS },
)
