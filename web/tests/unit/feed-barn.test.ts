// specs/stalls/w04-feed-barn.md. What every shop keeps to is in feed-barn-shop.test.ts.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BIG, SMALL } from '../../src/stalls/feed-barn/animals.ts'
import * as part from '../../src/stalls/feed-barn/open.ts'
import { plan, stack } from '../../src/stalls/feed-barn/plan.ts'
import { REAL_ART } from '../../src/stalls/feed-barn/real.ts'
import {
  bundlesOf,
  came,
  hangsOnGiven,
  MOST,
  result,
  repeated,
  ROUNDS,
  shown,
  sums,
  wanted,
  wayTo,
  type Dinner,
} from '../../src/stalls/feed-barn/rounds.ts'
import { FEED } from '../../src/stalls/feed-barn/view.ts'
import { STRING } from '../../src/stalls/feed-barn/hay.ts'
import * as words from '../../src/stalls/feed-barn/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Layout } from '../../src/stalls/shop/kind.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import { told } from '../../src/stalls/shop/story.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { footOf, NAME, REAL, RESULT } = words
const SPEC = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-feed-barn.md'),
  'utf8',
)
type Load = number[]
type Work = { troughs: Load[] }
const on = (g: Stand) => g.work<Work>()?.troughs
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const svg = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const first = (level: Level): Dinner =>
  ROUNDS.pool(level).find((d) => d.id === ROUNDS.fixed[level])!
const at = (level: Level, loads: Load[]) =>
  kept(level, ROUNDS.fixed[level], { work: { troughs: loads }, begun: true })
/** So many bales, with as few bundles as will do. */
const inBundles = (n: number, d: Dinner): Load => {
  const out: Load = []
  for (const size of bundlesOf(d).toReversed()) for (; n >= size; n -= size) out.push(size)
  return out
}
/** What is right, `off` a few bales for each. */
const loads = (d: Dinner, off: readonly number[] = []): Load[] =>
  wanted(d).map((i, k) => inBundles(d.eaters[i]!.n + (off[k] ?? 0), d))
type Along = readonly [from: readonly [number, number], to: readonly [number, number]]
/** How far a point is from a key to its left or right; one in another row is far away. */
const gapTo = (
  k: { x: number; y: number; w: number; h: number },
  [x, y]: readonly [number, number],
): number => (y < k.y || y > k.y + k.h ? 999 : Math.max(k.x - x, x - k.x - k.w, 0))
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 200])
  run(0.1)
}
const LABEL: Readonly<Record<number, string>> = {
  1: 'One bale',
  2: 'A bundle of 2 bales',
  3: 'A bundle of 3 bales',
  4: 'A bundle of 4 bales',
  5: 'A bundle of 5 bales',
  10: 'Ten bales in a net',
}
const bundle = (g: Stand, n: number) => g.key(new RegExp(`^(Put back: )?${LABEL[n]!}$`))
/** Where the shop has the window's things, and what is in the window's own pixels. */
const viewOf = (g: Stand): readonly [left: number, top: number, units: number] => {
  const [left, top, wide] = g.root
    .getElementById('art')!
    .getAttribute('viewBox')!
    .split(' ')
    .map(Number)
  return [left!, top!, wide! / g.root.host.getBoundingClientRect().width]
}
const trough = (g: Stand, who: string) =>
  g.key(new RegExp(`the ${who}’s trough|^The ${who}’s trough`))
/** A point on a trough so many bales along from its start. */
const along = (g: Stand, who: string, bales: number, room: number): readonly [number, number] => {
  const t = trough(g, who)
  const units = Number(g.root.getElementById('art')?.getAttribute('viewBox')?.split(' ')[2])
  const dp = units / g.root.host.getBoundingClientRect().width
  return [t.x + 12 / dp + ((t.w - 24 / dp) * bales) / room, t.y + t.h / 2]
}

/** How wide and how high the first bale of a row is drawn. */
function sizeOf(row: string): readonly [w: number, h: number] {
  const [xs, ys]: [number[], number[]] = [[], []]
  for (const [, letter, all] of (row.split('Z')[0] ?? '').matchAll(/([MQVH])([-\d. ]+)/g)) {
    const at = all!.trim().split(' ').map(Number)
    if (letter === 'V') ys.push(...at)
    else if (letter === 'H') xs.push(...at)
    else at.forEach((v, i) => (i % 2 ? ys : xs).push(v))
  }
  const long = (v: number[]): number => Math.max(...v) - Math.min(...v)
  return [long(xs), long(ys)]
}
/** The window as the frame gives it to a shop. */
function layouts(window: readonly [number, number]): Layout {
  let at: Layout | undefined
  const g = open(
    {
      open: (box, host) =>
        openShop(box, host, {
          ...FEED,
          room: (now) => {
            at = now
            return ''
          },
        }),
    },
    { window },
  )
  g.game.stop()
  if (!at) throw new Error('no window')
  return at
}

describe('the rounds (FE §4)', () => {
  it('FE-15 to FE-17, FE-23: every round keeps every promise of its level', () => {
    for (const level of LEVELS)
      for (const d of ROUNDS.pool(level)) {
        const { eaters, signs } = d
        const early = level < 3
        const names = eaters.map((e) => e.who)
        const rank = (i: number): number =>
          SMALL.includes(names[i]!) ? SMALL.indexOf(names[i]!) : SMALL.length
        const most = Math.max(...eaters.map((e) => e.n))
        const bad = [
          eaters.length !== (level === 1 ? 2 : 3),
          new Set(names).size !== names.length,
          eaters.filter((e) => e.given).length !== 1 || !eaters[0]!.given,
          signs.length !== eaters.length - 1,
          // Exact, by both ways of saying it.
          signs.some((s) => result(eaters[s.of]!.n, s.by, s.n) !== eaters[s.on]!.n),
          // The other way to read it never comes to the same.
          signs.some((s) => eaters[s.of]!.n * s.n === eaters[s.of]!.n + s.n),
          signs.some((s) => eaters[s.on]!.n / s.n === eaters[s.on]!.n - s.n),
          signs.some((s) => eaters[s.of]!.n === 7),
          signs.some(
            (s) =>
              s.by === 'times' &&
              (eaters[s.of]!.n < (early ? 3 : 4) ||
                eaters[s.of]!.n > (early ? 9 : 12) ||
                s.n < 2 ||
                s.n > (early ? 5 : 6)),
          ),
          most > (early ? 30 : MOST),
          d.room < most * 1.1 || d.room > 46,
          eaters.some((a, i) => eaters.some((b, j) => rank(i) > rank(j) && a.n <= b.n)),
          new Set(eaters.map((e) => e.n)).size !== eaters.length,
          level > 1 &&
            signs
              .map((s) => s.by)
              .toSorted()
              .join() !== 'more,times',
          level === 1 && signs[0]!.by !== 'times',
          bundlesOf(d).join() !== (early ? '1,2,3,4,5' : '1,2,3,4,5,10'),
          eaters.some((e) => e.n < 3),
          signs.some((s) => s.by === 'more' && (s.n < 2 || s.n > (early ? 9 : 20))),
          level < 4 && signs.some((s) => s.of !== 0 || !SMALL.includes(names[0]!)),
          level < 4 && names.slice(1).some((n) => !BIG.includes(n)),
          level === 4 && (signs.some((s) => s.on !== 0) || !BIG.includes(names[0]!)),
          level === 5 && signs.some((s) => Math.abs(s.on - s.of) !== 1),
          // Each is worked out from one over it.
          wanted(d).some((i) => wayTo(d, i).from >= i),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${d.id}`).toBe(-1)
      }
  })

  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({
      1: 'goat6-horse:1x3.0',
      2: 'goat6-horse-cow:1x3.0,2+3.0',
      3: 'goat8-horse-cow:1x4.0,2+14.0',
      4: 'horse24-goat-pig:0x4.1,0+6.2',
      5: 'goat6-pig-horse:1x3.0,2+12.1',
    })
    expect(LEVELS.map((l) => first(l).eaters.map((e) => e.n))).toEqual([
      [6, 18],
      [6, 18, 9],
      [8, 32, 22],
      [24, 6, 18],
      [6, 18, 30],
    ])
  })

  it('FE-15: mostly no bundle is just the size of the dinner that “times” brings again, whatever came before', () => {
    for (const level of [1, 2, 3, 5] as const) {
      const ready = (d: Dinner): boolean => bundlesOf(d).includes(repeated(d))
      expect(ready(first(level)), String(level)).toBe(false)
      for (const last of [null, ...ROUNDS.pool(level).map((d) => d.id)]) {
        const next = ROUNDS.among!(level, 0, last)
        const some = next.filter((d) => !ready(d)).length
        expect(some / next.length, `${String(level)}: ${String(last)}`).toBeGreaterThanOrEqual(
          3 / 4,
        )
      }
      // Every size there may be does come.
      const sizes = ROUNDS.among!(level, 0, null).map(repeated)
      expect([...new Set(sizes)].toSorted((a, b) => a - b)).toEqual(
        level < 3 ? [3, 4, 5, 6, 8, 9] : [4, 5, 6, 8, 9, 10, 11, 12],
      )
    }
    expect(repeated(first(5))).toBe(6)
    expect(ROUNDS.pool(4).every((d) => wanted(d).some((i) => d.eaters[i]!.n === repeated(d)))).toBe(
      true,
    )
  })

  it('FE-16, FE-17: half have the same number twice, either sign comes first, and either end is given', () => {
    const share = (level: Level, is: (d: Dinner) => boolean): number =>
      ROUNDS.among!(level, 0, null).filter(is).length / ROUNDS.among!(level, 0, null).length
    const about = (v: number): void => {
      expect(v).toBeGreaterThan(0.36)
      expect(v).toBeLessThan(0.64)
    }
    about(share(2, (d) => d.signs[0]!.n === d.signs[1]!.n))
    for (const level of [2, 3, 4, 5] as const)
      about(share(level, (d) => d.signs[0]!.by === 'times'))
    about(share(5, (d) => d.eaters[0]!.n > d.eaters[2]!.n))
    for (const who of [...SMALL, ...BIG])
      expect(
        ROUNDS.among!(2, 0, null).some((d) => d.eaters.some((e) => e.who === who)),
        who,
      ).toBe(true)
  })

  it('never gives the same numbers twice running, whoever eats', () => {
    for (const level of LEVELS) {
      const last = first(level)
      const next = ROUNDS.among!(level, 0, last.id)
      expect(next.length).toBeGreaterThan(20)
      expect(next.some((d) => sums(d) === sums(last))).toBe(false)
      expect(ROUNDS.among!(level, 0, null).every((d) => ROUNDS.pool(level).includes(d))).toBe(true)
    }
  })

  it('judges one bale either side of the answer, and explains the first that didn’t come out', () => {
    expect([11, 12, 13].map((n) => came(n, 12))).toEqual(['short', 'just', 'over'])
    const d = first(2)
    expect(shown(d, [18, 9])).toBe(2)
    expect(shown(d, [17, 8])).toBe(1)
    expect(shown(d, [18, 8])).toBe(2)
  })
})

describe('serving (FE §2)', () => {
  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [568, 320] as const }))
    it(`FE-04: by drags and by taps, in and out again (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, ROUNDS.fixed[2]) })
      const d = first(2)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(bundle(g, 5).middle, along(g, 'horse', 3, d.room))
      expect(on(g)).toEqual([[5], []])
      // FE-07.
      expect(g.key('Submit').node.disabled).toBe(true)
      // It stays in hand for more taps, until something else is tapped.
      g.tap(bundle(g, 1).middle)
      expect(g.said()).toBe('One bale. Whose trough?')
      g.tap(along(g, 'cow', 2, d.room))
      g.tap(along(g, 'cow', 2, d.room))
      g.tap(along(g, 'horse', 9, d.room))
      expect(on(g)).toEqual([
        [5, 1],
        [1, 1],
      ])
      expect(g.key('Submit').node.disabled).toBe(false)
      g.tap(bundle(g, 4).middle)
      g.tap(along(g, 'horse', 9, d.room))
      // What comes lands at the end of the row.
      expect(on(g)?.[0]).toEqual([5, 1, 4])
      g.tap(bundle(g, 4).middle) // and back in its place
      // Tapping the last thing takes all of it off.
      g.tap(along(g, 'horse', 8, d.room))
      expect(on(g)?.[0]).toEqual([5, 1])
      // One bale is as much as a finger wide there.
      g.tap(along(g, 'horse', 5.5, d.room))
      expect(on(g)?.[0]).toEqual([5])
      // The empty part of a trough does nothing.
      g.tap(along(g, 'horse', 20, d.room))
      expect(on(g)?.[0]).toEqual([5])
      // Dragged from one to the other, and out.
      g.drag(along(g, 'horse', 2.5, d.room), along(g, 'cow', 12, d.room))
      expect(on(g)).toEqual([[], [1, 1, 5]])
      g.drag(along(g, 'cow', 4.5, d.room), bundle(g, 1).middle)
      expect(on(g)?.[1]).toEqual([1, 1])
      // Let go over nothing, it goes back.
      g.drag(bundle(g, 5).middle, bundle(g, 1).middle)
      g.drag(along(g, 'cow', 1.5, d.room), along(g, 'cow', 15, d.room))
      expect(on(g)).toEqual([[], [1, 1]])
      g.game.stop()
    })

  it('FE-04, FE-08: a finger that goes the way the hint shows puts a bundle in the trough, in every window', () => {
    for (const window of [...Object.values(WINDOWS), [360, 640], [568, 320]] as const)
      for (const level of LEVELS) {
        const what = `${String(window)} ${String(level)}`
        // With reduce motion on, the hand's whole way is drawn as an arrow.
        const text = kept(level, ROUNDS.fixed[level], {}, { met: [] })
        const g = open(part, { window, calm: true, kept: text })
        const way = /^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)/
          .exec(g.root.querySelector('#ghost path')!.getAttribute('d')!)!
          .slice(1)
          .map(Number)
        const [from, to] = [way.slice(0, 2), way.slice(2)] as unknown as Along
        const all = bundlesOf(first(level))
        const far = all.map((n) => gapTo(bundle(g, n), from))
        // It starts just between two of them: that is the smaller.
        const taken = all[far.findIndex((v) => v < Math.min(...far) + 1)]
        g.drag(from, to)
        expect(on(g)!.at(-1), what).toEqual([taken])
        // A tap there takes the same one in hand.
        g.press(/^Take the last/)
        g.tap(from)
        g.tap(to)
        expect(on(g)!.at(-1), what).toEqual([taken])
        g.game.stop()
      }
  })

  it('FE-04: between two bundles the nearer one is taken, or the smaller, and no trough or button loses anything', () => {
    for (const window of [...Object.values(WINDOWS), [360, 640]] as const)
      for (const level of LEVELS) {
        const what = `${String(window)} ${String(level)}`
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const all = bundlesOf(first(level)).map((n) => ({ n, ...bundle(g, n) }))
        const others = [...g.all(/trough, empty$/), ...g.all(/^(Submit|Learn how|For real\?)$/)]
        expect(others.length).toBeGreaterThan(3)
        all.slice(1).forEach((b, i) => {
          const a = all[i]!
          if (b.y !== a.y) return
          const [from, to] = [a.x + a.w, b.x]
          const y = a.y + a.h / 2
          for (const [x, n] of [
            [from + (to - from) * 0.3, a.n],
            [(from + to) / 2, a.n],
            [from + (to - from) * 0.7, b.n],
          ] as const) {
            g.tap([x, y])
            expect(
              g.labels().filter((l) => l.startsWith('Put back')),
              what,
            ).toEqual([`Put back: ${LABEL[n]!}`])
            g.tap([x, y])
          }
          for (const k of others)
            expect(
              k.x + k.w <= from || k.x >= to || k.y + k.h <= a.y || k.y >= a.y + a.h,
              `${what} ${k.node.getAttribute('aria-label')!}`,
            ).toBe(true)
        })
        g.game.stop()
      }
  })

  it('FE-04: whatever is dragged out from among others leaves the rest in their order, and tens lie first', () => {
    const d = first(3)
    const g = open(part, { window: WINDOWS.wide, kept: kept(3, d.id) })
    for (const n of [3, 10, 1, 4, 10]) g.drag(bundle(g, n).middle, along(g, 'horse', 30, d.room))
    expect(on(g)?.[0]).toEqual([10, 10, 3, 1, 4])
    g.drag(along(g, 'horse', 21.5, d.room), along(g, 'cow', 30, d.room))
    expect(on(g)).toEqual([[10, 10, 1, 4], [3]])
    g.drag(along(g, 'horse', 5, d.room), along(g, 'cow', 30, d.room))
    expect(on(g)).toEqual([
      [10, 1, 4],
      [10, 3],
    ])
    // So a ten always ends at a notch: they are drawn from the left, one after another.
    const nets = [...g.root.querySelectorAll('#art path[stroke="#164f42"]')]
    expect(nets.length).toBe(2 + 1) // and the one to serve from
  })

  it('FE-04: with something in hand every trough that is to be filled is marked, and any part of a row takes it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(2, ROUNDS.fixed[2]) })
    const rims = (): number => svg(g).split('stroke="#1463a8" stroke-width="4.6"').length - 1
    expect(rims()).toBe(0)
    g.tap(bundle(g, 5).middle)
    expect(rims()).toBe(2)
    const t = trough(g, 'horse')
    g.tap([t.x - 60, t.y - 10]) // the horse itself
    expect(on(g)?.[0]).toEqual([5])
    g.tap([740, 325]) // the wall: it is put down
    expect(rims()).toBe(0)
    g.drag(bundle(g, 1).middle, [t.x + 100, t.y - 20]) // the sign
    expect(on(g)?.[0]).toEqual([5, 1])
    // Which one has no room for it, the lines don't tell.
    for (let i = 0; i < 3; i++) g.drag(bundle(g, 5).middle, [t.x + 100, t.y - 20])
    g.tap(bundle(g, 5).middle)
    expect(6 + 3 * 5 + 5).toBeGreaterThan(first(2).room)
    expect(on(g)?.[0]).toEqual([5, 1, 5, 5, 5])
    expect(rims()).toBe(2)
  })

  it('FE-04: a trough that is full shakes its head at more, and nothing is lost', () => {
    const d = first(2)
    const g = open(part, { window: WINDOWS.wide, kept: at(2, [[5, 5, 5, 5], []]) })
    expect(d.room).toBe(24)
    g.tap(bundle(g, 5).middle)
    g.press(/^Put it in the horse/)
    expect(on(g)).toEqual([[5, 5, 5, 5], []])
    expect(g.said()).toBe('The horse’s trough has no room for that.')
    g.press(/^Put it in the cow/)
    expect(on(g)).toEqual([[5, 5, 5, 5], [5]])
    g.tap(bundle(g, 3).middle)
    g.press(/^Put it in the horse/)
    g.press(/^Put it in the horse/)
    expect(on(g)?.[0]).toEqual([5, 5, 5, 5, 3])
    // Out of the other one it can't come either.
    g.press(/^Put back/)
    g.drag(along(g, 'cow', 2, d.room), along(g, 'horse', 12, d.room))
    expect(on(g)).toEqual([[5, 5, 5, 5, 3], [5]])
  })

  it('FE-03: no bundle’s tag touches the next one’s, in any window', () => {
    for (const window of [...Object.values(WINDOWS), [360, 640], [568, 320]] as const)
      for (const level of [1, 3] as const) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const tags = [...g.root.querySelectorAll('#art > g > rect')]
          .filter((r) => r.parentElement!.lastElementChild!.tagName === 'text')
          .map((r) => ['x', 'y', 'width'].map((a) => Number(r.getAttribute(a))))
        expect(tags).toHaveLength(bundlesOf(first(level)).length)
        for (const [i, a] of tags.entries())
          for (const b of tags.slice(i + 1))
            // 4.4 is how thick the line round each is.
            if (a[1] === b[1]) expect(b[0]! - a[0]! - a[2]!, String(window)).toBeGreaterThan(4.4)
        g.game.stop()
      }
  })

  it('FE-06: writes how many bales are there, and nothing else', () => {
    for (const [level, put, text] of [
      [1, [[4, 4, 4]], '12'],
      [1, [[1, 1, 1, 1, 1]], '5'],
      [3, [[10, 10, 5, 3], [10]], '28'],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, put as unknown as Load[]) })
      expect([...g.root.querySelectorAll('#art text')].map((t) => t.textContent)).toContain(text)
      expect(art(g)).not.toMatch(/[=×+]/)
      g.game.stop()
    }
  })

  it('FE-05: each bundle in a trough has its own string from end to end, and what was given has none', () => {
    const load = [5, 5, 1, 2, 3, 1]
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, [load]) })
      const [given, own] = [...g.root.querySelectorAll('#art > g')]
        .filter((r) => r.children.length === 5 && r.children[1]!.innerHTML !== '')
        .map((r) => [...r.children[1]!.querySelectorAll('path')])
      const strings = (all: Element[]): [number, number, string][] =>
        all.flatMap((p) => {
          const it = /^M([\d.]+) [\d.]+h([\d.]+)$/.exec(p.getAttribute('d')!)
          const ink = p.getAttribute('stroke')!
          return it && Object.values(STRING).includes(ink)
            ? [[Number(it[1]), Number(it[2]), ink]]
            : []
        })
      expect(strings(given!)).toEqual([])
      const all = strings(own!)
      expect(all.map(([, , ink]) => ink)).toEqual(load.map((n) => STRING[n]))
      // None runs into the next: their ends are seen, however narrow the bales are.
      all.forEach(([x, w], i) => {
        const next = all[i + 1]
        if (next) expect(next[0] - x - w).toBeGreaterThan(4)
      })
      g.game.stop()
    }
    // A size is told by its string, too.
    expect(new Set(Object.values(STRING)).size).toBe(6)
  })

  it('FE-03: a bundle has as many bales as its tag says, and one on the tag, in rows of which each is no longer than the one under it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(3, ROUNDS.fixed[3]) })
    const all = [...g.root.querySelectorAll('#art > g')].filter(
      (r) => r.children.length > 0 && r.lastElementChild!.tagName === 'text',
    )
    expect(
      all.map((r) => [
        r.lastElementChild!.textContent,
        [...r.querySelectorAll('path[fill="#f8cd4b"]')]
          .map((p) => p.getAttribute('d')!.split('Z').length - 1)
          .reduce((a, b) => a + b),
      ]),
      // And the one beside its number, which says what it counts.
    ).toEqual([1, 2, 3, 4, 5, 10].map((n) => [String(n), n + 1]))
    for (const n of [1, 2, 3, 4, 5, 10]) {
      expect(stack(n).reduce((a, b) => a + b)).toBe(n)
      expect(stack(n).toSorted((a, b) => b - a)).toEqual(stack(n))
    }
  })

  it('FE-03: no bundle is made for the round: they are the same in every round of a level', () => {
    for (const level of LEVELS) {
      const g = open(part, { kept: kept(level, ROUNDS.pool(level).at(-1)!.id) })
      expect(g.labels().filter((l) => /^(One bale|A bundle|Ten bales|A dinner)/.test(l))).toEqual(
        level < 3 ? [1, 2, 3, 4, 5].map((n) => LABEL[n]) : Object.values(LABEL),
      )
      g.game.stop()
    }
  })

  it('FE-03, FE-09: every bundle has 48 px of its own, clear of the others, of the troughs, of Submit and of George', () => {
    for (const window of [...Object.values(WINDOWS), [360, 640]] as const)
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const what = `${String(window)} ${String(level)}`
        const all = bundlesOf(first(level)).map((n) => bundle(g, n))
        const [, , units] = viewOf(g)
        const apart = (a: (typeof all)[number], b: (typeof all)[number], by: number): boolean =>
          a.x + a.w + by <= b.x ||
          b.x + b.w + by <= a.x ||
          a.y + a.h + by <= b.y ||
          b.y + b.h + by <= a.y
        all.forEach((b, i) => {
          expect(Math.min(b.w, b.h), what).toBeGreaterThanOrEqual(48)
          expect(b.x, what).toBeGreaterThanOrEqual(0)
          expect(b.x + b.w, what).toBeLessThanOrEqual(window[0])
          expect(b.y + b.h, what).toBeLessThanOrEqual(window[1])
          expect(apart(b, g.key('Submit'), 4), what).toBe(true)
          for (const c of all.slice(i + 1))
            expect(apart(b, c, window[1] === 640 ? 3 : 7), what).toBe(true)
          for (const e of first(level).eaters.slice(1))
            expect(b.y, what).toBeGreaterThan(trough(g, e.who).y + 24)
        })
        // George, as the frame draws him (see FE-09 below): his hat is 36 of his units to either side, and 112 up.
        const keeper = g.root.getElementById('keeper')!.style
        const u = parseFloat(keeper.width) / 112
        const [mid, feet] = [parseFloat(keeper.left) + 52 * u, parseFloat(keeper.top) + 128 * u]
        for (const b of all)
          expect(b.x >= mid + 36 * u || b.y + b.h <= feet - 112 * u, `${what} George`).toBe(true)
        // The number is easy to read.
        const tags = [...g.root.querySelectorAll('#art > g > text:last-child')]
        expect(tags.length).toBe(all.length)
        for (const t of tags)
          expect(Number(t.getAttribute('font-size')) / units).toBeGreaterThan(20)
        g.game.stop()
      }
  })

  it('FE-01, FE-02: every trough’s hay starts on one line, one size for all, and no sign says the number', () => {
    for (const level of LEVELS)
      for (const window of Object.values(WINDOWS)) {
        const d = first(level)
        const g = open(part, { window, kept: at(level, loads(d)) })
        // The hay of a trough is in the second part of its row; the dark line round it is one path.
        const rows = [...g.root.querySelectorAll('#art > g')]
          .filter((r) => r.children.length === 5 && r.children[1]!.innerHTML !== '')
          .map((r) =>
            [...r.children[1]!.querySelectorAll('path[fill="#f8cd4b"]')].map((p) =>
              p.getAttribute('d')!,
            ),
          )
        expect(rows).toHaveLength(d.eaters.length)
        const starts = rows.map((r) =>
          Math.min(...r.map((p) => Number(/^M(-?[\d.]+)/.exec(p)![1]))),
        )
        const sizes = rows.map((r) => sizeOf(r[0]!))
        expect(new Set(starts).size, String(window)).toBe(1)
        for (const k of [0, 1] as const)
          for (const size of sizes) expect(Math.abs(size[k] - sizes[0]![k])).toBeLessThan(0.3)
        // As many bales are drawn as there are.
        rows.forEach((r, i) => {
          expect(r.join('').split('Z').length - 1).toBe(d.eaters[i]!.n)
        })
        const says = art(g)
        for (const s of d.signs) expect(says).toContain(`${String(s.n)} ${s.by}`)
        g.game.stop()
      }
  })

  it('FE-01: an empty trough has a `?` where the given one has its number, until something is put in it', () => {
    for (const level of LEVELS) {
      const d = first(level)
      const g = open(part, { window: WINDOWS.wide, kept: kept(level, d.id) })
      const asks = (): Element[] =>
        [...g.root.querySelectorAll('#art text')].filter((t) => t.textContent === '?')
      expect(asks()).toHaveLength(wanted(d).length)
      // Before the sign, in the same column as the given number.
      const given = [...g.root.querySelectorAll('#art text')].find(
        (t) => t.textContent === String(d.eaters[0]!.n),
      )!
      for (const t of asks()) expect(t.getAttribute('x')).toBe(given.getAttribute('x'))
      g.press('One bale')
      g.press(/^Put it in/)
      run(0.3)
      expect(asks()).toHaveLength(wanted(d).length - 1)
      g.press(/^Put back/)
      g.press(/^Take the last/)
      expect(asks()).toHaveLength(wanted(d).length)
      g.game.stop()
    }
  })

  it('FE-02: a sign over the bigger dinner is a whole sentence with a plain subject', () => {
    const says = (level: Level, id: string): string[] => {
      const d = ROUNDS.pool(level).find((r) => r.id === id)!
      return d.signs.map((s) => words.signSays(d, s).filter(Boolean).join(' '))
    }
    expect(says(1, ROUNDS.fixed[1])).toEqual(['3 times as many as the goat'])
    expect(says(4, ROUNDS.fixed[4])).toEqual([
      '24 is 4 times as many as the goat',
      '24 is 6 more than the pig',
    ])
    expect(says(5, ROUNDS.fixed[5])).toEqual([
      '3 times as many as the goat',
      '12 more than the pig',
    ])
    let down = 0
    for (const d of ROUNDS.pool(5))
      if (d.eaters[0]!.n > d.eaters[2]!.n) {
        down++
        const [a, b] = d.signs.map((s) => words.signSays(d, s)[0])
        expect(a).toBe(`${String(d.eaters[0]!.n)} is`)
        expect(b).toBe(`The ${d.eaters[1]!.who} gets`)
      }
    expect(down).toBeGreaterThan(50)
    // It is what the sign on the screen says, and what is told.
    const g = open(part, { window: WINDOWS.wide, kept: kept(4, ROUNDS.fixed[4]) })
    expect(art(g)).toContain('24 is4 times')
    expect(g.said()).toBe(
      'Use the signs to feed the others. The horse has 24 bales. 24 is 4 times as many as the goat. 24 is 6 more than the pig.',
    )
  })

  it('FE-20: the opening line is another one where a sign hangs over the given trough', () => {
    expect(ROUNDS.pool(4).every(hangsOnGiven)).toBe(true)
    expect([1, 2, 3].some((l) => ROUNDS.pool(l as Level).some(hangsOnGiven))).toBe(false)
    for (const d of [first(5), ROUNDS.pool(5).find(hangsOnGiven)!]) {
      const g = open(part, { kept: kept(5, d.id) })
      expect(g.line()).toBe(hangsOnGiven(d) ? words.BACKWARDS : words.OPENING)
      g.game.stop()
    }
  })

  it('FE-08: a wave along the bundles and an arrow show the first move, in every round, until there is one', () => {
    const blue = (g: Stand): string | null | undefined =>
      g.root.querySelector('#art path[fill="#3f97ea"]')?.parentElement?.getAttribute('transform')
    const hops = (g: Stand): number[] =>
      [...g.root.querySelectorAll('#art > g')]
        .filter((r) => r.lastElementChild?.tagName === 'text')
        .map((r) => -Number(/translate\(0 ([-\d.]+)\)/.exec(r.getAttribute('transform')!)![1]))
    for (const level of LEVELS) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(level, ROUNDS.fixed[level]) })
      const was = blue(g)
      expect(was).toBeTruthy()
      // One after another along the row, and all of them the same: it picks out none.
      const most = hops(g).map(() => [0, 0])
      for (let t = 0; t < 2; t += 0.02) {
        run(0.02)
        hops(g).forEach((up, i) => {
          if (up > most[i]![0]!) most[i] = [up, t]
        })
      }
      expect(Math.min(...most.map(([up]) => up!))).toBeGreaterThan(10)
      const when = most.map(([, t]) => t!)
      expect(when).toEqual(when.toSorted((a, b) => a - b))
      expect(new Set(when).size).toBe(when.length)
      expect(blue(g)).not.toBe(was)
      run(12)
      const still = blue(g)
      expect(Math.max(...hops(g))).toBeCloseTo(0)
      run(0.5)
      expect(blue(g)).toBe(still)
      g.press('One bale')
      expect(blue(g)).toBeUndefined()
      expect(Math.max(...hops(g))).toBeCloseTo(0)
      g.press('Put back: One bale')
      expect(blue(g)).toBeUndefined()
      g.game.stop()
    }
    // By a drag as well; not in a round they come back to; and quite still with reduce motion on.
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
    g.drag(bundle(g, 1).middle, bundle(g, 5).middle)
    expect(blue(g)).toBeUndefined()
    expect(blue(open(part, { kept: at(1, [[1]]) }))).toBeUndefined()
    const calm = open(part, { calm: true, kept: kept(1, ROUNDS.fixed[1]) })
    const was = blue(calm)
    run(0.7)
    expect(blue(calm)).toBe(was)
    expect(Math.max(...hops(calm))).toBeCloseTo(0)
  })

  it('FE-08: the arrow comes up between two bundles near the middle of the row, into the nearest empty trough', () => {
    for (const window of Object.values(WINDOWS))
      for (const level of LEVELS) {
        const g = open(part, { window, calm: true, kept: kept(level, ROUNDS.fixed[level]) })
        const [left, top, units] = viewOf(g)
        const [x, y] = /translate\(([-\d.]+) ([-\d.]+)\)/
          .exec(
            g.root
              .querySelector('#art path[fill="#3f97ea"]')!
              .parentElement!.getAttribute('transform')!,
          )!
          .slice(1)
          .map(Number)
        const tip = [(x! - left) / units, (y! - top) / units] as const
        const all = bundlesOf(first(level)).map((n) => bundle(g, n))
        const upper = all.filter((b) => b.y < all[0]!.y + 10)
        for (const b of upper) expect(tip[0] > b.x && tip[0] < b.x + b.w).toBe(false)
        const before = upper.filter((b) => b.x < tip[0]).length
        expect(Math.abs(before - upper.length / 2), String(window)).toBeLessThanOrEqual(1)
        const lowest = trough(g, first(level).eaters.at(-1)!.who)
        expect(tip[1]).toBeGreaterThan(lowest.y)
        expect(tip[1]).toBeLessThan(lowest.y + lowest.h)
        g.game.stop()
      }
  })

  it('FE-09: upright, no button covers George', () => {
    for (const window of [WINDOWS.tall, WINDOWS.small, [360, 640]] as const) {
      const g = open(part, { window, kept: at(1, [[5, 5, 2]]) })
      settle(g)
      const again = g.key('Again')
      const keeper = g.root.getElementById('keeper')!
      const left = parseFloat(keeper.style.left)
      const [w, top] = [parseFloat(keeper.style.width), parseFloat(keeper.style.top)]
      // The frame's drawing of him is 112 of his units wide, his feet at 52 and 128 of them down (shop.ts).
      const u = w / 112
      const [x, feet] = [left + 52 * u, top + 128 * u]
      expect(x + 18 * u).toBeLessThanOrEqual(again.x) // as far as his face goes to the right
      expect(feet - 33 * u).toBeLessThanOrEqual(again.y + 1.5) // his arm, when he waves
      expect(feet).toBeLessThanOrEqual(window[1])
      g.game.stop()
    }
  })

  it('SH-31, FE-15: in every window and round the signs are in it, and a bale is wide enough to tell from the next', () => {
    for (const window of [...Object.values(WINDOWS), [360, 640]] as const) {
      const at = layouts(window)
      for (const level of LEVELS)
        for (const d of ROUNDS.pool(level)) {
          const q = plan(at, d, [])
          expect(q.bale.w / q.dp, d.id).toBeGreaterThan(7)
          for (const r of q.rows.flatMap((row) => [row.tag, ...row.signs.map((s) => s.at)]))
            expect(r.x + r.w, `${String(window)} ${d.id}`).toBeLessThan(at.view.right)
        }
    }
  }, 30_000)

  it('SH-31: the letters are never too small to read, and nothing hangs out of the window', () => {
    const long = ROUNDS.pool(4).find(
      (d) => d.eaters[0]!.n === MOST && d.eaters.some((e) => e.who === 'donkey'),
    )!
    for (const window of [...Object.values(WINDOWS), [360, 640], [568, 320]] as const)
      for (const [level, id] of [
        ...LEVELS.map((l) => [l, ROUNDS.fixed[l]] as const),
        [4, long.id],
      ] as const) {
        const d = ROUNDS.pool(level).find((r) => r.id === id)!
        for (const done of [false, true]) {
          const g = open(part, {
            window,
            kept: kept(level, id, { work: { troughs: loads(d, [1, -1]) }, begun: true }),
          })
          if (done) settle(g)
          const node = g.root.getElementById('art')!
          const [left, , wide] = node.getAttribute('viewBox')!.split(' ').map(Number)
          const units = wide! / window[0]
          for (const t of node.querySelectorAll('text')) {
            if (t.textContent === 'z') continue
            const what = `${String(window)} ${id} ${t.textContent}`
            expect(Number(t.getAttribute('font-size')) / units, what).toBeGreaterThan(12.9)
            if (t.closest('[transform]')) continue
            const mid = t.getAttribute('text-anchor') === 'middle' ? 0.5 : 0
            const w = t.textContent.length * Number(t.getAttribute('font-size')) * 0.5
            expect(Number(t.getAttribute('x')) - w * mid, what).toBeGreaterThan(left!)
            expect(Number(t.getAttribute('x')) + w * (1 - mid), what).toBeLessThan(left! + wide!)
          }
          g.game.stop()
        }
      }
  }, 30_000)

  it('SH-33: every move can be made with the keys, which say what is where', () => {
    const g = open(part, { kept: kept(2, ROUNDS.fixed[2]) })
    expect(g.said()).toBe(
      'Feed everyone just what the sign says. The goat has 6 bales. The horse gets 3 times as many as the goat. The cow gets 3 more than the goat.',
    )
    expect(g.key('The horse’s trough, empty').node.disabled).toBe(true)
    g.press('A bundle of 5 bales')
    expect(g.said()).toBe('A bundle of 5 bales. Whose trough?')
    expect(g.labels()).toContain('Put back: A bundle of 5 bales')
    g.press('Put it in the horse’s trough, empty')
    g.press('Put it in the horse’s trough, 5 bales')
    expect(g.said()).toBe('The horse’s trough: 10 bales: 5 and 5.')
    g.press(/^Put back/)
    g.press('One bale')
    g.press('Put it in the horse’s trough, 10 bales: 5 and 5')
    g.press(/^Put back/)
    g.press('Take the last off the horse’s trough, 11 bales: 5, 5 and 1')
    expect(on(g)?.[0]).toEqual([5, 5])
    const tens = open(part, { kept: kept(3, ROUNDS.fixed[3]) })
    tens.press('Ten bales in a net')
    tens.press('Put it in the cow’s trough, empty')
    expect(tens.said()).toBe('The cow’s trough: 10 bales.')
  })

  it('EW-02: nothing looks different when a trough is right', () => {
    const look = (n: number): string => {
      const g = open(part, {
        window: WINDOWS.wide,
        kept: at(1, [[5, 5, 5, n - 15]]),
      })
      const heads = [...g.root.querySelectorAll('#art > g')]
        .filter((r) => r.children.length === 5)
        .map((r) => r.children[3]!.innerHTML)
        .join()
      const out = `${heads}${String(g.key('Submit').node.disabled)}`
      g.game.stop()
      return out
    }
    expect(first(1).eaters[1]!.n).toBe(18)
    expect(look(17)).toBe(look(18))
    expect(look(19)).toBe(look(18))
  })
})

describe('the result (FE §3)', () => {
  it('everyone just full: a tick for each as it comes, all asleep, and the last one explained', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, loads(first(2))) })
    g.press('Submit')
    const ticks = (): number => svg(g).split('fill="#2f9e44"').length - 1
    const seen = Array.from({ length: 16 }, () => (run(0.5), ticks()))
    expect(seen[0]).toBe(0)
    expect(seen).toContain(1) // PT-04: one after another
    expect(seen.at(-1)).toBe(2)
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(
      `The horse got 18 bales and is full. The cow got 9 bales and is full. ${RESULT.right}`,
    )
    expect(art(g)).toContain('6 + 3 =9')
    expect(art(g)).not.toMatch(/short|over/)
    expect(svg(g).split('>z<').length - 1).toBe(3 * 3 * 2) // three of them snore
    expect(g.played).toContain('hiccup')
    expect(g.played.filter((s) => s === 'dig').length).toBeGreaterThan(5)
  })

  it('too little: it eats its sign and George’s hat, and the next one finds the flower', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [5, 4, 2],
        [5, 1],
      ]),
    })
    const ropes = (): number => svg(g).split(/l2 9.6|l-3 9.6/).length - 1
    g.press('Submit')
    run(12)
    expect(g.line()).toBe('Not yet. Somebody is still hungry.')
    expect(g.said()).toContain('The horse got 11 bales, 7 short. The cow got 6 bales, 3 short.')
    // The reason is about the first; its sign is there again, and the other's stays gone (FE-11).
    expect(art(g)).toContain('3 × 6 =18')
    expect(art(g)).toContain('7 short')
    expect(art(g)).toContain('3 times')
    expect(art(g)).not.toContain('3 more')
    expect(ropes()).toBeGreaterThan(0)
    expect(g.played.filter((s) => s === 'gulp')).toHaveLength(4)
    expect(g.played.filter((s) => s === 'flap')).toHaveLength(2)
  })

  it('a hungry one pulls down the sign that is about it, also from over another trough', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, loads(first(4), [0, -4])) })
    g.press('Submit')
    run(5)
    const says = (): string[] => [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
    expect(says().some((t) => t === '4 times')).toBe(true)
    expect(says().some((t) => t === '6 more')).toBe(false)
    run(8)
    expect(says().some((t) => t === '6 more')).toBe(true) // again, to explain it
  })

  it('too much: it is buried up to its ears, sneezes, and the line says so', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [5, 5, 5, 3],
        [5, 5, 5, 1],
      ]),
    })
    g.press('Submit')
    run(12)
    expect(g.line()).toBe('Not yet. That was too much hay.')
    expect(art(g)).toContain('6 + 3 =9')
    expect(art(g)).toContain('7 over')
    expect(g.played).toContain('sneeze')
    expect(g.played).not.toContain('gulp')
    // The first of two that didn't come out has the say.
    const both = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [5, 5],
        [5, 5, 5],
      ]),
    })
    settle(both)
    expect(both.line()).toBe(RESULT.short)
    const other = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [[5, 5, 5, 5], [5]]),
    })
    settle(other)
    expect(other.line()).toBe(RESULT.over)
  })

  it('FE-10: the math of every kind of reason, built up from the small one or cut from the big one', () => {
    const up = ROUNDS.pool(5).find((d) => d.eaters[0]!.n > d.eaters[2]!.n)!
    for (const [level, id, off, math, what] of [
      [1, ROUNDS.fixed[1], [-5], '3 × 6 =18', '5 short'],
      [3, ROUNDS.fixed[3], [0, 2], '8 + 14 =22', '2 over'],
      [4, ROUNDS.fixed[4], [1], '24 ÷ 4 =6', '1 over'],
      [4, ROUNDS.fixed[4], [0, -2], '24 − 6 =18', '2 short'],
      [5, ROUNDS.fixed[5], [0, -1], '18 + 12 =30', '1 short'],
      [5, up.id, [2], '', '2 over'],
    ] as const)
      for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall]) {
        const d = ROUNDS.pool(level).find((r) => r.id === id)!
        const g = open(part, {
          window,
          kept: kept(level, id, { work: { troughs: loads(d, off) } }),
        })
        settle(g)
        expect(art(g)).toContain(math)
        expect(art(g)).toContain(what)
        if (!math) expect(art(g)).toMatch(/[÷−] \d+ =\d/)
        g.game.stop()
      }
  })

  it('FE-10: the copies are as long as the dinner they are copies of, and the player’s row ends where it ended', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[4, 3]]) })
    settle(g)
    const rows = [...g.root.querySelectorAll('#art path[d^="M"]')]
      .filter((p) => ['#5cc4b4', '#8fb7f2', '#b99be8'].includes(p.getAttribute('fill') ?? ''))
      .map((p) => p.getAttribute('d')!.split('Z').length - 1)
    expect(rows).toEqual([6, 6, 6])
    // Its own hay under them: seven, and the place of eleven left open.
    expect(svg(g)).toContain('stroke-dasharray="7 7"')
    const own = [...g.root.querySelectorAll('#art path[fill="#f8cd4b"]')].map(
      (p) => p.getAttribute('d')!.split('Z').length - 1,
    )
    expect(own).toContain(7)
  })

  it('FE-11: whoever else went short or had too much has it beside its count, clear of the sign and of the math', () => {
    for (const [level, off, says] of [
      [2, [-8, -4], 'too few'],
      [2, [-8, 9], 'too many'],
      [3, [2, 9], 'too many'],
      [4, [0, 2], ''],
      [4, [9, 2], 'too many'],
      [5, [-3, 5], 'too many'],
      [5, [0, -3], ''],
      [2, [0, 0], ''],
    ] as const)
      for (const window of [...Object.values(WINDOWS), [568, 320]] as const) {
        const d = first(level)
        const g = open(part, { window, kept: at(level, loads(d, off)) })
        settle(g)
        const what = `${String(window)} ${String(level)} ${String(off)}`
        const texts = [...g.root.querySelectorAll('#art text')]
        const it = texts.filter((t) => /^too (few|many)$/.test(t.textContent))
        expect(
          it.map((t) => t.textContent),
          what,
        ).toEqual(says ? [says] : [])
        for (const t of it) {
          const pill = t.previousElementSibling!
          const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((a) =>
            Number(pill.getAttribute(a)),
          )
          expect(pill.tagName, what).toBe('rect')
          for (const r of g.root.querySelectorAll(
            '#art rect[fill="#fffaf0"], #art rect[fill="#e8f3ff"]',
          )) {
            if (r === pill || r.closest('[transform], clipPath')) continue
            const [x2, y2, w2, h2] = ['x', 'y', 'width', 'height'].map((a) =>
              Number(r.getAttribute(a)),
            )
            expect(
              x2! >= x! + w! + 2 || x2! + w2! + 2 <= x! || y2! >= y! + h! || y2! + h2! <= y!,
              what,
            ).toBe(true)
          }
        }
        g.game.stop()
      }
  }, 20_000)

  it('SH-07: Again starts from nothing, with George’s hat on and every sign up', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[4]]) })
    settle(g)
    g.press('Again')
    run(0.1)
    expect(on(g)).toEqual([[]])
    expect(art(g)).toContain('3 times')
    expect(art(g)).not.toMatch(/short|=/)
  })

  it('is over soon, however it went', () => {
    for (const [level, off] of [
      [2, [0, 0]],
      [2, [-1, -1]],
      [5, [-3, 4]],
      [3, [2, 2]],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, loads(first(level), off)) })
      g.press('Submit')
      let t = 0
      for (; !g.labels().includes('Next') && t < 20; t += 0.1) run(0.1)
      expect(t).toBeGreaterThan(3)
      expect(t).toBeLessThan(10)
      g.game.stop()
    }
  }, 20_000)

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const off of [
      [0, 0],
      [-2, 3],
    ]) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, window: WINDOWS.wide, kept: at(2, loads(first(2), off)) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([500, 200])
        } else run(11)
        run(0.1)
        const out = [g.line(), art(g)].join('|')
        g.game.stop()
        return out
      }
      const slow = end(false, false)
      expect(end(false, true)).toBe(slow)
      expect(end(true, false)).toBe(slow)
    }
  }, 20_000)
})

describe('what is kept, and what is told', () => {
  it('SH-08: puts away what doesn’t fit the round', () => {
    for (const odd of [
      { troughs: [[1]] },
      { troughs: [[1], [5, 5, 5, 5, 5]] }, // more than there is room for
      { troughs: [[1], [-1]] },
      { troughs: [[1], [0]] },
      { troughs: [[1], [0.5]] },
      { troughs: [[1], ['1']] },
      { troughs: [[1], [6]] },
      { troughs: [[1], [10]] }, // no tens at this level
      { troughs: [[1], 1] },
      { troughs: 'x' },
      { troughs: null },
    ]) {
      const g = open(part, { kept: kept(2, ROUNDS.fixed[2], { work: odd }) })
      expect(on(g), JSON.stringify(odd)).toEqual([[], []])
      expect(g.all(/trough, empty$/)).toHaveLength(2)
      g.press('One bale')
      g.press(/^Put it in the horse/)
      expect(on(g)).toEqual([[1], []])
      g.game.stop()
    }
    // Tens come first, however it was kept.
    const g = open(part, { kept: at(3, [[3, 10], [1]]) })
    g.press('One bale')
    g.press(/^Put it in the cow/)
    expect(on(g)).toEqual([
      [10, 3],
      [1, 1],
    ])
  })

  it('SH-08: a round left in the build before, with its dinners and bales, is still that round, its troughs empty', () => {
    for (const [level, id, was] of [
      [1, 'goat4-horse:1x3.0', [[2, 1]]],
      [
        2,
        'goat5-horse-cow:1x3.0,2+3.0',
        [
          [3, 0],
          [1, 3],
        ],
      ],
      [
        3,
        'goat8-horse-cow:1x4.0,2+14.0',
        [
          [3, 2],
          [0, 5],
        ],
      ],
      [
        5,
        'goat6-pig-horse:1x3.0,2+12.1',
        [
          [1, 8],
          [0, 0],
        ],
      ],
    ] as const) {
      const text = kept(level, id, { work: { in: was }, begun: true })
      const g = open(part, { window: WINDOWS.wide, kept: text })
      expect(g.aside).toEqual([])
      expect(g.all(/trough, empty$/)).toHaveLength(was.length)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.press('A bundle of 2 bales')
      g.press(/^Put it in/)
      expect(g.state()).toMatchObject({ level, unfinished: { level, id } })
      expect(on(g)).toEqual(was.map((_, k) => (k === 0 ? [2] : [])))
      g.game.stop()
    }
    expect(ROUNDS.pool(2)[159]!.id).toBe('donkey3-horse-cow:1x4.0,2+3.0')
    // Not only the first ones: the last that each level had then, and one from the middle.
    for (const [level, ...ids] of [
      [1, 'donkey6-ox:1x5.0', 'sheep6-horse:1x2.0'],
      [2, 'donkey3-horse-cow:1x4.0,2+3.0', 'sheep5-ox-cow:1x5.0,2+5.0'],
      [3, 'donkey10-ox-horse:1+10.0,2x3.0', 'pig5-ox-horse:1+4.0,2x5.0'],
      [4, 'horse24-pig-goat:0+11.1,0x3.2', 'ox15-donkey-goat:0+7.1,0x3.2'],
      [5, 'goat10-donkey-cow:1x3.0,2+2.1', 'sheep10-pig-horse:1x3.0,2+3.1'],
    ] as const)
      expect(ROUNDS.pool(level).map((d) => d.id)).toEqual(expect.arrayContaining([...ids]))
  })

  it('FE-08: a round begun whose troughs can’t be read back opens like a new one, with its line and the hand', () => {
    const none = { level: 1, id: ROUNDS.fixed[1], begun: true }
    for (const work of [{ in: [[2, 1]] }, { troughs: [[6]] }, 'x', null]) {
      const text = kept(1, ROUNDS.fixed[1], { work, begun: true }, { met: [] })
      const g = open(part, { kept: text })
      const seen = (id: string): boolean => g.root.getElementById(id)!.style.opacity !== '0'
      expect(g.line(), JSON.stringify(work)).toBe(words.OPENING)
      expect(seen('line')).toBe(true)
      expect(g.root.querySelector('#ghost path')).toBeTruthy()
      expect(g.state()).toMatchObject({ unfinished: { ...none, begun: false } })
      g.press('One bale')
      run(0.1)
      expect(g.root.querySelector('#ghost path')).toBeNull()
      expect(seen('line')).toBe(true)
      g.game.stop()
    }
    // One that can be read goes on where it was, also with nothing in it.
    for (const load of [[2], []]) {
      const g = open(part, { kept: at(1, [load]) })
      expect(g.root.querySelector('#ghost path')).toBeNull()
      expect(g.state()).toMatchObject({ unfinished: none })
      g.game.stop()
    }
  })

  it('EW-04, TS-57: For real? has the spec’s words, a picture for each part, and the round’s own number at its foot', () => {
    expect(SPEC).toContain(`"${spoken(REAL.foot).replaceAll('’', "'")}"`)
    expect(REAL_ART).toHaveLength(REAL.panels.length)
    const page = FEED.story!
    page.panels.forEach((p, i) => {
      expect(p.art).toBe(REAL_ART[i])
      expect(p.art).not.toMatch(/NaN|undefined|<text/)
    })
    // An armful, one bale, and four times as many.
    const bales = REAL_ART.map(
      (a) =>
        [...a.matchAll(/<path d="([^"]*)"[^>]*fill="#f8cd4b"/g)].filter((m) => /Q.*Z$/.test(m[1]!))
          .length,
    )
    expect([bales[1], bales[2]]).toEqual([1, 4])
    for (const level of LEVELS)
      for (const d of [first(level), ROUNDS.pool(level).at(-1)!]) {
        const g = open(part, { window: WINDOWS.wide, kept: kept(level, d.id) })
        g.press('For real?')
        const n = d.signs.find((s) => s.by === 'times')!.n
        expect(g.said()).toBe(told({ ...page, foot: footOf(n) }))
        expect(g.said()).toContain(
          `${String(n)} times the horse, ${String(n)} times the hay, just like on your sign.`,
        )
        g.game.stop()
      }
  })

  it('SH-21: no round measures anything against the lesson’s 7', () => {
    const text = words.LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    expect(text).toContain('7 berries')
    for (const level of LEVELS)
      for (const d of ROUNDS.pool(level))
        expect(d.signs.every((s) => d.eaters[s.of]!.n !== 7)).toBe(true)
  })

  it('names what is in a trough', () => {
    const d = first(1)
    expect(NAME.now(d, 1, [1])).toBe('The horse’s trough: 1 bale.')
    expect(NAME.now(d, 1, [])).toBe('The horse’s trough: empty.')
  })
})
