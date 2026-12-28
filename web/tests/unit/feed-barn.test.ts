// specs/stalls/w04-feed-barn.md. What every shop keeps to is in feed-barn-shop.test.ts.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BIG, SMALL } from '../../src/stalls/feed-barn/animals.ts'
import * as part from '../../src/stalls/feed-barn/open.ts'
import { plan } from '../../src/stalls/feed-barn/plan.ts'
import { REAL_ART } from '../../src/stalls/feed-barn/real.ts'
import {
  came,
  hangsOnGiven,
  MOST,
  result,
  ROUNDS,
  shown,
  sums,
  wanted,
  wayTo,
  type Dinner,
} from '../../src/stalls/feed-barn/rounds.ts'
import { FEED } from '../../src/stalls/feed-barn/view.ts'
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
type Load = [number, number]
type Work = { in: Load[] }
const on = (g: Stand) => g.work<Work>()?.in
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const svg = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const first = (level: Level): Dinner =>
  ROUNDS.pool(level).find((d) => d.id === ROUNDS.fixed[level])!
const at = (level: Level, loads: Load[]) =>
  kept(level, ROUNDS.fixed[level], { work: { in: loads }, begun: true })
/** What is right, `off` a few bales for each. */
const loads = (d: Dinner, off: readonly number[] = []): Load[] =>
  wanted(d).map((i, k) => {
    const n = d.eaters[i]!.n + (off[k] ?? 0)
    return [Math.floor(n / d.many), n % d.many]
  })
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 200])
  run(0.1)
}
const pile = (g: Stand, what: 'big' | 'one') =>
  g.key(what === 'one' ? /^(Put back: )?One bale$/ : /^(Put back: )?(A dinner|Ten bales)/)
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
function sizeOf(row: string): string {
  const [xs, ys]: [number[], number[]] = [[], []]
  for (const [, letter, all] of (row.split('Z')[0] ?? '').matchAll(/([MQVH])([-\d. ]+)/g)) {
    const at = all!.trim().split(' ').map(Number)
    if (letter === 'V') ys.push(...at)
    else if (letter === 'H') xs.push(...at)
    else at.forEach((v, i) => (i % 2 ? ys : xs).push(v))
  }
  const long = (v: number[]): string => (Math.max(...v) - Math.min(...v)).toFixed(0)
  return `${long(xs)} by ${long(ys)}`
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
                eaters[s.of]!.n > (early ? 6 : 12) ||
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
          d.pile !== (early ? 'dinner' : 'ten') || d.many !== (early ? eaters[0]!.n : 10),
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
      1: 'goat4-horse:1x3.0',
      2: 'goat5-horse-cow:1x3.0,2+3.0',
      3: 'goat8-horse-cow:1x4.0,2+14.0',
      4: 'horse24-goat-pig:0x4.1,0+6.2',
      5: 'goat6-pig-horse:1x3.0,2+12.1',
    })
    expect(LEVELS.map((l) => first(l).eaters.map((e) => e.n))).toEqual([
      [4, 12],
      [5, 15, 8],
      [8, 32, 22],
      [24, 6, 18],
      [6, 18, 30],
    ])
  })

  it('FE-16, FE-17: half have the same number twice, either sign comes first, and either end is given', () => {
    const share = (level: Level, is: (d: Dinner) => boolean): number =>
      ROUNDS.pool(level).filter(is).length / ROUNDS.pool(level).length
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
        ROUNDS.pool(2).some((d) => d.eaters.some((e) => e.who === who)),
        who,
      ).toBe(true)
  })

  it('never gives the same numbers twice running, whoever eats', () => {
    for (const level of LEVELS) {
      const last = first(level)
      const next = ROUNDS.among!(level, 0, last.id)
      expect(next.length).toBeGreaterThan(20)
      expect(next.some((d) => sums(d) === sums(last))).toBe(false)
      expect(ROUNDS.among!(level, 0, null)).toBe(ROUNDS.pool(level))
    }
  })

  it('judges one bale either side of the answer, and explains the first that didn’t come out', () => {
    expect([11, 12, 13].map((n) => came(n, 12))).toEqual(['short', 'just', 'over'])
    const d = first(2)
    expect(shown(d, [15, 8])).toBe(2)
    expect(shown(d, [14, 9])).toBe(1)
    expect(shown(d, [15, 9])).toBe(2)
  })
})

describe('serving (FE §2)', () => {
  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [568, 320] as const }))
    it(`FE-04: by drags and by taps, in and out again (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, ROUNDS.fixed[2]) })
      const d = first(2)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(pile(g, 'big').middle, along(g, 'horse', 3, d.room))
      expect(on(g)).toEqual([
        [1, 0],
        [0, 0],
      ])
      // FE-07.
      expect(g.key('Submit').node.disabled).toBe(true)
      // It stays in hand for more taps, until something else is tapped.
      g.tap(pile(g, 'one').middle)
      expect(g.said()).toBe('One bale. Whose trough?')
      g.tap(along(g, 'cow', 2, d.room))
      g.tap(along(g, 'cow', 2, d.room))
      g.tap(along(g, 'horse', 9, d.room))
      expect(on(g)).toEqual([
        [1, 1],
        [0, 2],
      ])
      expect(g.key('Submit').node.disabled).toBe(false)
      g.tap(pile(g, 'big').middle)
      g.tap(along(g, 'horse', 9, d.room))
      expect(on(g)?.[0]).toEqual([2, 1])
      g.tap(pile(g, 'big').middle) // and back on its pile
      // Tapping the last thing takes it off: here the single bale, which lies after both dinners.
      g.tap(along(g, 'horse', 10.5, d.room))
      expect(on(g)?.[0]).toEqual([2, 0])
      g.tap(along(g, 'horse', 7.5, d.room))
      expect(on(g)?.[0]).toEqual([1, 0])
      // The empty part of a trough does nothing.
      g.tap(along(g, 'horse', 20, d.room))
      expect(on(g)?.[0]).toEqual([1, 0])
      // Dragged from one to the other, and out.
      g.drag(along(g, 'horse', 2.5, d.room), along(g, 'cow', 12, d.room))
      expect(on(g)).toEqual([
        [0, 0],
        [1, 2],
      ])
      g.drag(along(g, 'cow', 6.5, d.room), pile(g, 'one').middle)
      expect(on(g)?.[1]).toEqual([1, 1])
      // Let go over nothing, it goes back.
      g.drag(pile(g, 'big').middle, pile(g, 'one').middle)
      g.drag(along(g, 'cow', 2, d.room), along(g, 'cow', 15, d.room))
      expect(on(g)).toEqual([
        [0, 0],
        [1, 1],
      ])
      g.game.stop()
    })

  it('FE-04: with something in hand every trough it could go to is marked, and any part of a row takes it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(2, ROUNDS.fixed[2]) })
    const rims = (): number => svg(g).split('stroke="#1463a8" stroke-width="4.6"').length - 1
    expect(rims()).toBe(0)
    g.tap(pile(g, 'big').middle)
    expect(rims()).toBe(2)
    const t = trough(g, 'horse')
    g.tap([t.x - 60, t.y - 10]) // the horse itself
    expect(on(g)?.[0]).toEqual([1, 0])
    g.tap([500, 380]) // the floor: it is put down
    expect(rims()).toBe(0)
    g.drag(pile(g, 'one').middle, [t.x + 100, t.y - 20]) // the sign
    expect(on(g)?.[0]).toEqual([1, 1])
  })

  it('FE-04: a trough that is full shakes its head at more, and nothing is lost', () => {
    const d = first(2)
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [4, 0],
        [0, 0],
      ]),
    })
    expect(d.room).toBe(24)
    g.tap(pile(g, 'big').middle)
    g.press(/^Put it in the horse/)
    expect(on(g)?.[0]).toEqual([4, 0])
    expect(g.said()).toBe('The horse’s trough has no room for that.')
    g.press(/^Put it in the cow/)
    expect(on(g)?.[1]).toEqual([1, 0])
    g.tap(pile(g, 'one').middle)
    for (let i = 0; i < 6; i++) g.press(/^Put it in the horse/)
    expect(on(g)?.[0]).toEqual([4, 4])
    // Out of the other one it can't come either.
    g.press(/^Put back/)
    g.drag(along(g, 'cow', 2, d.room), along(g, 'horse', 12, d.room))
    expect(on(g)).toEqual([
      [4, 4],
      [1, 0],
    ])
  })

  it('FE-05, FE-06: writes what is there as it was made, and never what it comes to', () => {
    for (const [level, put, text, not] of [
      [1, [[3, 0]], '3 × 4', '12'],
      [1, [[1, 3]], '4 + 3', '7'],
      [1, [[2, 1]], '2 × 4 + 1', '9'],
      [1, [[0, 5]], '5', '= 5'],
      [
        3,
        [
          [2, 8],
          [1, 0],
        ],
        '28',
        '2 × 10',
      ],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, put as unknown as Load[]) })
      const all = [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
      expect(all).toContain(text)
      expect(all).not.toContain(not)
      expect(art(g)).not.toMatch(/=/)
      g.game.stop()
    }
    // Each dinner has its tag and each ten its own.
    const tags = (g: Stand): number =>
      svg(g).split('#fffdf6" stroke="#2b2230" stroke-width="3.4"').length - 1
    const none = open(part, { kept: at(1, [[0, 1]]) })
    const three = open(part, { kept: at(1, [[3, 1]]) })
    expect(tags(three) - tags(none)).toBe(3)
    const tens = open(part, {
      kept: at(3, [
        [3, 1],
        [1, 1],
      ]),
    })
    expect(
      [...tens.root.querySelectorAll('#art text')].filter((t) => t.textContent === '10'),
    ).toHaveLength(3 + 4)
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
        expect(new Set(sizes).size).toBe(1)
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
      g.press(/^(A dinner|Ten bales)/)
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

  it('FE-08: a pile and an arrow show the first move, in every round, until there is one', () => {
    const blue = (g: Stand): string | null | undefined =>
      g.root.querySelector('#art path[fill="#3f97ea"]')?.parentElement?.getAttribute('transform')
    for (const level of LEVELS) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(level, ROUNDS.fixed[level]) })
      const was = blue(g)
      expect(was).toBeTruthy()
      run(0.3)
      expect(blue(g)).not.toBe(was) // it hops
      run(12)
      const still = blue(g)
      run(0.5)
      expect(blue(g)).toBe(still)
      g.press('One bale')
      expect(blue(g)).toBeUndefined()
      g.press('Put back: One bale')
      expect(blue(g)).toBeUndefined()
      g.game.stop()
    }
    // By a drag as well; not in a round they come back to; and quite still with reduce motion on.
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
    g.drag(pile(g, 'one').middle, pile(g, 'big').middle)
    expect(blue(g)).toBeUndefined()
    expect(blue(open(part, { kept: at(1, [[1, 0]]) }))).toBeUndefined()
    const calm = open(part, { calm: true, kept: kept(1, ROUNDS.fixed[1]) })
    const was = blue(calm)
    run(0.7)
    expect(blue(calm)).toBe(was)
    // Over the single bales where the nearest trough gets less than ten.
    const few = ROUNDS.pool(4).find((d) => d.eaters[2]!.n < 10)!
    const h = open(part, { window: WINDOWS.wide, kept: kept(4, few.id) })
    const x = Number(/translate\(([\d.]+)/.exec(blue(h) ?? '')?.[1])
    const [left, , wide] = h.root
      .getElementById('art')!
      .getAttribute('viewBox')!
      .split(' ')
      .map(Number)
    expect(((x - left!) * 927) / wide!).toBeCloseTo(pile(h, 'one').middle[0], 0)
  })

  it('FE-09: upright, no button covers George', () => {
    for (const window of [WINDOWS.tall, WINDOWS.small, [360, 640]] as const) {
      const g = open(part, { window, kept: at(1, [[3, 0]]) })
      settle(g)
      const again = g.key('Again')
      const keeper = g.root.getElementById('keeper')!
      const left = parseFloat(keeper.style.left)
      const [w, top] = [parseFloat(keeper.style.width), parseFloat(keeper.style.top)]
      // The frame's drawing of him is 112 of his units wide, his feet at 52 and 128 of them down (shop.ts).
      const u = w / 112
      const [x, feet] = [left + 52 * u, top + 128 * u]
      expect(x + 18 * u).toBeLessThanOrEqual(again.x) // as far as his face goes to the right
      expect(feet - 26 * u).toBeLessThanOrEqual(again.y + 1.5) // his arm, when he waves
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
            kept: kept(level, id, { work: { in: loads(d, [1, -1]) }, begun: true }),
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
      'Feed everyone just what the sign says. The goat has 5 bales. The horse gets 3 times as many as the goat. The cow gets 3 more than the goat.',
    )
    expect(g.key('The horse’s trough, empty').node.disabled).toBe(true)
    g.press('A dinner of 5 bales, like the goat’s')
    expect(g.labels()).toContain('Put back: A dinner of 5 bales, like the goat’s')
    g.press('Put it in the horse’s trough, empty')
    g.press('Put it in the horse’s trough, 1 dinner of 5')
    expect(g.said()).toBe('The horse’s trough: 2 dinners of 5.')
    g.press(/^Put back/)
    g.press('One bale')
    g.press('Put it in the horse’s trough, 2 dinners of 5')
    g.press(/^Put back/)
    g.press('Take the last off the horse’s trough, 2 dinners of 5 and 1 bale')
    expect(on(g)?.[0]).toEqual([2, 0])
    const tens = open(part, { kept: kept(3, ROUNDS.fixed[3]) })
    tens.press('Ten bales in a net')
    tens.press('Put it in the cow’s trough, empty')
    expect(tens.said()).toBe('The cow’s trough: 1 ten.')
  })

  it('EW-02: nothing looks different when a trough is right', () => {
    const look = (n: number): string => {
      const g = open(part, { window: WINDOWS.wide, kept: at(1, [[n, 0]]) })
      const heads = [...g.root.querySelectorAll('#art > g')]
        .filter((r) => r.children.length === 5)
        .map((r) => r.children[3]!.innerHTML)
        .join()
      const out = `${heads}${String(g.key('Submit').node.disabled)}`
      g.game.stop()
      return out
    }
    expect(look(2)).toBe(look(3))
    expect(look(4)).toBe(look(3))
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
      `The horse got 15 bales and is full. The cow got 8 bales and is full. ${RESULT.right}`,
    )
    expect(art(g)).toContain('5 + 3 =8')
    expect(art(g)).not.toMatch(/short|over/)
    expect(svg(g).split('>z<').length - 1).toBe(3 * 3 * 2) // three of them snore
    expect(g.played).toContain('hiccup')
    expect(g.played.filter((s) => s === 'dig').length).toBeGreaterThan(5)
  })

  it('too little: it eats its sign and George’s hat, and the next one finds the flower', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [1, 3],
        [1, 0],
      ]),
    })
    const ropes = (): number => svg(g).split(/l2 9.6|l-3 9.6/).length - 1
    g.press('Submit')
    run(12)
    expect(g.line()).toBe('Not yet. Somebody is still hungry.')
    expect(g.said()).toContain('The horse got 8 bales, 7 short. The cow got 5 bales, 3 short.')
    // The reason is about the first; its sign is there again, and the other's stays gone (FE-11).
    expect(art(g)).toContain('3 × 5 =15')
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
        [3, 0],
        [3, 0],
      ]),
    })
    g.press('Submit')
    run(12)
    expect(g.line()).toBe('Not yet. That was too much hay.')
    expect(art(g)).toContain('5 + 3 =8')
    expect(art(g)).toContain('7 over')
    expect(g.played).toContain('sneeze')
    expect(g.played).not.toContain('gulp')
    // The first of two that didn't come out has the say.
    const both = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [2, 0],
        [3, 0],
      ]),
    })
    settle(both)
    expect(both.line()).toBe(RESULT.short)
    const other = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [4, 0],
        [1, 0],
      ]),
    })
    settle(other)
    expect(other.line()).toBe(RESULT.over)
  })

  it('FE-10: the math of every kind of reason, built up from the small one or cut from the big one', () => {
    const up = ROUNDS.pool(5).find((d) => d.eaters[0]!.n > d.eaters[2]!.n)!
    for (const [level, id, off, math, what] of [
      [1, ROUNDS.fixed[1], [-5], '3 × 4 =12', '5 short'],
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
          kept: kept(level, id, { work: { in: loads(d, off) } }),
        })
        settle(g)
        expect(art(g)).toContain(math)
        expect(art(g)).toContain(what)
        if (!math) expect(art(g)).toMatch(/[÷−] \d+ =\d/)
        g.game.stop()
      }
  })

  it('FE-10: the copies are as long as the dinner they are copies of, and the player’s row ends where it ended', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[1, 3]]) })
    settle(g)
    const rows = [...g.root.querySelectorAll('#art path[d^="M"]')]
      .filter((p) => ['#5cc4b4', '#8fb7f2', '#b99be8'].includes(p.getAttribute('fill') ?? ''))
      .map((p) => p.getAttribute('d')!.split('Z').length - 1)
    expect(rows).toEqual([4, 4, 4])
    // Its own hay under them: seven, and the place of five left open.
    expect(svg(g)).toContain('stroke-dasharray="7 7"')
    const own = [...g.root.querySelectorAll('#art path[fill="#f8cd4b"]')].map(
      (p) => p.getAttribute('d')!.split('Z').length - 1,
    )
    expect(own).toContain(7)
  })

  it('SH-07: Again starts from nothing, with George’s hat on and every sign up', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[1, 0]]) })
    settle(g)
    g.press('Again')
    run(0.1)
    expect(on(g)).toEqual([[0, 0]])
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
      { in: [[1, 0]] },
      {
        in: [
          [1, 0],
          [5, 0],
        ],
      },
      {
        in: [
          [1, 0],
          [-1, 0],
        ],
      },
      {
        in: [
          [1, 0],
          [0.5, 0],
        ],
      },
      {
        in: [
          [1, 0],
          ['1', 0],
        ],
      },
      { in: [[1, 0], [1]] },
      { in: 'x' },
      { in: null },
    ]) {
      const g = open(part, { kept: kept(2, ROUNDS.fixed[2], { work: odd }) })
      expect(on(g)).toEqual([
        [0, 0],
        [0, 0],
      ])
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
    expect(NAME.now(d, 1, 0, 1)).toBe('The horse’s trough: 1 bale.')
    expect(NAME.now(d, 1, 0, 0)).toBe('The horse’s trough: empty.')
  })
})
