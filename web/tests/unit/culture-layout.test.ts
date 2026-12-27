// specs/stalls/w09-culture-room.md §10 and §11: what can be read in the Culture Room, in windows down to the smallest phone. Its
// letters are as wide here as the game's own fonts have them.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { book, type Page } from '../../src/stalls/culture-room/draw.ts'
import {
  amount,
  cells,
  clock,
  cultureOf,
  judge,
  timeAt,
  written,
} from '../../src/stalls/culture-room/growth.ts'
import {
  bracketSpot,
  clash,
  lastOf,
  makesWay,
  marksOf,
  readingsOf,
  richSpot,
  twicesOf,
  yesterdayOf,
  type Named,
  type Spot,
} from '../../src/stalls/culture-room/names.ts'
import * as part from '../../src/stalls/culture-room/open.ts'
import { glassOf, planOf, type Glass } from '../../src/stalls/culture-room/plan.ts'
import { ROUNDS, type Night } from '../../src/stalls/culture-room/rounds.ts'
import { fresh } from '../../src/stalls/culture-room/work.ts'
import { BLUE, GOLD, ROSE } from '../../src/stalls/culture-room/skin.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { answer, first, settings, viewOf, type Size } from '../culture-stand.ts'
import { kept, open, run, setUp, tidy, type Stand } from '../shop-stand.ts'

/** How wide each letter is in Fredoka and in Kalam, in hundredths of its size. */
const { wideOf, realContext } = vi.hoisted(() => {
  const letters = ' !(),-.0123456789:?=×−≈°ABCLNOPRSTUWYabcdefghijklmnopqrstuvwxyzñé’'
  const print =
    '24 25 36 36 22 40 22 57 38 57 57 55 49 52 52 54 52 22 48 45 49 54 54 38 71 61 63 57 67 72 60 60 54 64 68 95 64 56 55 50 55 54 42 55 56 25 23 51 31 79 57 56 54 54 43 46 43 57 58 74 54 58 55 57 54 22'
  const hand =
    '39 48 48 53 26 53 24 51 30 58 55 55 51 54 47 59 51 25 61 67 43 60 76 42 63 62 62 55 63 62 55 60 55 54 60 79 56 51 57 49 54 49 44 48 56 26 26 49 27 82 55 46 54 52 36 47 45 49 42 71 47 52 48 55 45 35'
  const table = (s: string) => new Map(s.split(' ').map((w, i) => [letters[i], Number(w) / 100]))
  const [a, b] = [table(print), table(hand)]
  const wideOf = (words: string, size: number, byHand: boolean): number =>
    [...words].reduce((sum, c) => sum + ((byHand ? b : a).get(c) ?? 0.6) * size, 0)
  // Read once, when the drawing's own ruler is made.
  const realContext = HTMLCanvasElement.prototype.getContext
  let font = ''
  HTMLCanvasElement.prototype.getContext = (() => ({
    set font(f: string) {
      font = f
    },
    measureText: (t: string) => ({
      width: wideOf(t, parseFloat(/([\d.]+)px/.exec(font)?.[1] ?? '16'), font.includes('Kalam')),
    }),
  })) as unknown as typeof realContext
  return { wideOf, realContext }
})
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = realContext
})
beforeEach(setUp)
afterEach(tidy)

const PHONES: readonly Size[] = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 664],
  [393, 740],
  [360, 740],
  [344, 882],
  [400, 860],
  [412, 915],
  [480, 480],
  [600, 500],
  [720, 720],
  [740, 760],
  [830, 830],
  [568, 320],
  [640, 360],
  [667, 375],
  [740, 360],
  [799, 370],
  [800, 360],
  [927, 400],
  [1200, 560],
  [2100, 980],
]
const glassIn = (size: Size, n: Night): Glass => glassOf(planOf(viewOf(size), shapeOf(...size)), n)

// ── what is written, and where ──
interface Ink {
  readonly words: string
  readonly fill: string
  readonly size: number
  /** From the foot of a letter to the top of a big one. */
  readonly spot: Spot
}
function inkOf(from: Element): Ink[] {
  const out: Ink[] = []
  const walk = (el: Element, x0: number, y0: number, k0: number, seen: number): void => {
    for (const c of el.children) {
      const t = c.getAttribute('transform') ?? ''
      // The words up the side of the glass.
      if (t.includes('rotate') || c.getAttribute('aria-hidden')) continue
      const [, dx = 0, dy = 0] = (/translate\(([-\d.]+) ([-\d.]+)\)/.exec(t) ?? []).map(Number)
      const k = k0 * Number(/scale\(([\d.]+)\)/.exec(t)?.[1] ?? 1)
      const [x, y] = [x0 + dx * k0, y0 + dy * k0]
      const shows = seen * Number(c.getAttribute('opacity') ?? 1)
      if (c.tagName.toLowerCase() !== 'text') {
        walk(c, x, y, k, shows)
        continue
      }
      const num = (a: string): number => Number(c.getAttribute(a)) * k
      const words = c.textContent
      const size = num('font-size')
      const w = wideOf(words, size, (c.getAttribute('font-family') ?? '').includes('Kalam'))
      const at = c.getAttribute('text-anchor')
      const left = x + num('x') - (at === 'middle' ? w / 2 : at === 'end' ? w : 0)
      if (shows > 0.5)
        out.push({
          words,
          size,
          fill: c.getAttribute('fill') ?? '',
          spot: [left, y + num('y') - size * 0.71, w, size * 0.71],
        })
    }
  }
  walk(from, 0, 0, 1, 1)
  return out
}
const ink = (g: Stand): Ink[] => {
  const art = g.root.getElementById('art')
  if (!art) throw new Error('nothing drawn')
  return inkOf(art)
}
/** Words that touch each other; a letter's own disc, and an amount under its own pill, are as they should be. */
function touching(all: readonly Ink[]): string[] {
  const out: string[] = []
  all.forEach((a, i) => {
    for (const b of all.slice(i + 1)) {
      if (/^[AB]$/.test(a.words) || /^[AB]$/.test(b.words)) continue
      if (a.words === b.words && Math.abs(a.spot[1] - b.spot[1]) < 2) continue
      const [x, y, w, h] = b.spot
      if (clash(a.spot, [x, y + 1, w, h - 2])) out.push(`${a.words} on ${b.words}`)
    }
  })
  return out
}
const within = ([x, y, w, h]: Spot, r: Rect): boolean =>
  x >= r.x - 0.5 && y >= r.y - 0.5 && x + w <= r.x + r.w + 0.5 && y + h <= r.y + r.h + 0.5

const some = (level: Level, many: number): Night[] => {
  const pool = ROUNDS.pool(level)
  return [
    first(level),
    ...Array.from({ length: many }, (_, i) => pool[(i * 37 + 5) % pool.length]),
  ].filter((n) => n !== undefined)
}
const start = (n: Night, work: object, window: Size): Stand =>
  open(part, { window, calm: true, kept: kept(n.level, n.id, { work: { ...fresh(n), ...work } }) })
const submit = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([200, 150])
  run(0.1)
}
/** So many notches later, or halvings more, than what is right. */
const off = (n: Night, by: number) => {
  const { at, rung } = answer(n)
  const to = (v: number, most: number): number => Math.max(0, Math.min(most, v))
  return n.ladder
    ? { at, rung: to(rung + by, n.ladder.rungs - 1) }
    : { at: at.map((k, i) => to(k + (i ? -by : by), n.crewAt)), rung }
}

describe('what the player has to know is there to read (CR-55, CR-56)', () => {
  for (const window of PHONES)
    it(`in a window of ${window.join(' by ')}`, () => {
      const p = planOf(viewOf(window), shapeOf(...window))
      const home = p.label ?? p.order
      for (const level of LEVELS)
        for (const n of some(level, 2)) {
          const g = start(n, {}, window)
          const all = ink(g).filter((t) => within(t.spot, home))
          const said = all.map((t) => t.words).join('|')
          const set = fresh(n)
          n.cultures.forEach((c, i) => {
            expect(said).toContain(`${written(amount(n, i, set))} million`)
            const minutes = level === 3 ? '?' : String(c.double * n.notch)
            expect(said).toMatch(
              new RegExp(`doubles( in|( \\|?|\\|)?every) ${minutes === '?' ? '\\?' : minutes}`),
            )
            if (c.wait)
              expect(said).toMatch(new RegExp(`akes up in ${String(c.wait * n.notch)} min`))
          })
          if (n.ladder) expect(said).toContain(`Shaker free from ${clock(timeAt(n, 0))}`)
          // None of it runs over the edge of what it is on, or is too small to read (CR-57).
          const mine = ink(g).filter((t) => /million|double|akes|Shaker|[Cc]rew/.test(t.words))
          expect(mine.length).toBeGreaterThan(3)
          for (const t of mine) {
            const on = [p.order, home, p.wall, p.book].some((r) => within(t.spot, r))
            expect(on, `${t.words} at ${n.id}`).toBe(true)
            expect(t.size).toBeGreaterThanOrEqual(13.99)
          }
          g.game.stop()
        }
    })
})

describe('nothing that is written touches anything else that is', () => {
  for (const window of PHONES)
    it(`in a window of ${window.join(' by ')}`, () => {
      const bad: string[] = []
      for (const level of LEVELS)
        some(level, 1).forEach((n, i) => {
          const marks = n.cultures.map((c) =>
            [1, 2, 3]
              .map((k) => ({ notch: n.crewAt - k * c.double, value: n.need / 2 ** k }))
              .filter((m) => m.notch >= 0),
          )
          for (const by of i ? [1, -2] : [0, -1]) {
            const g = start(n, { ...off(n, by), marks }, window)
            const look = (when: string): void => {
              bad.push(...touching(ink(g)).map((t) => `${when}, ${n.id}: ${t}`))
            }
            look('before')
            submit(g)
            look('after')
            if (by) {
              g.press('Again')
              look('again')
            }
            g.game.stop()
          }
        })
      expect(bad).toEqual([])
    })
})

describe('the numbers on the glass', () => {
  const spots = (all: readonly (Named | null)[]): Spot[] => all.flatMap((n) => (n ? [n.spot] : []))
  const clear = (all: readonly Spot[]): boolean =>
    all.every((a, i) => all.slice(i + 1).every((b) => !clash(a, b, 2)))

  it('CR-36: yesterday’s are all there, and never touch, nor does a mark’s number touch them', () => {
    const bad: string[] = []
    for (const window of PHONES)
      for (const n of ROUNDS.pool(3)) {
        const g = glassIn(window, n)
        const y = yesterdayOf(g, n)
        if (!y) throw new Error(n.id)
        const all = spots([...y.numbers, y.title])
        const { double } = cultureOf(n, 0)
        const marks = Array.from({ length: n.crewAt }, (_, k) => k)
          .filter((k) => (n.crewAt - k) % double === 0)
          .map((k) => {
            const v = Math.max(n.need / 64, n.need / 2 ** ((n.crewAt - k) / double))
            return { i: 0, x: g.x(k), y: g.y(v), words: written(v), held: false }
          })
        const theirs = spots(marksOf(g, n, marks, [[]]))
        if (all.length !== y.numbers.length + 1 || !clear([...all, ...theirs]))
          bad.push(`${window.join(' by ')}: ${n.id}`)
      }
    expect(bad).toEqual([])
  })

  it('CR-37, CR-47: at level 4 the higher of what the two came to is the upper number', () => {
    const bad: string[] = []
    for (const window of PHONES)
      ROUNDS.pool(4).forEach((n, k) => {
        const g = glassIn(window, n)
        settings(n).forEach((set, j) => {
          // A good many ways of setting each.
          if ((j + k) % (k ? 151 : 3)) return
          const [a, b] = [0, 1].map((i) => cells(n, i, set, n.crewAt)) as [number, number]
          const { ends } = readingsOf(g, n, set)
          const [p, q] = ends
          const id = `${window.join(' by ')}: ${n.id} at ${set.at.join()}`
          if (p && !q && p.i === null) return
          if (!p || !q || p.i !== (a > b ? 0 : 1) || q.i === p.i) bad.push(id)
          else if (p.spot[1] + p.size / 2 >= q.spot[1] + q.size / 2 || !clear([p.spot, q.spot]))
            bad.push(id)
        })
      })
    expect(bad.slice(0, 9)).toEqual([])
  })

  it('CR-47: what it came to is always on the glass, whatever the round and the window', () => {
    const bad: string[] = []
    for (const window of [...PHONES, [280, 653]] as const)
      for (const n of LEVELS.flatMap((l) => (l === 4 ? [] : some(l, 9)))) {
        const g = glassIn(window, n)
        for (const set of settings(n)) {
          const { ends } = readingsOf(g, n, set)
          const id = `${window.join(' by ')}: ${n.id} at ${set.at.join()}, ${String(set.rung)}`
          if (ends.length !== 1 || !within(ends[0]?.spot ?? [0, 0, 0, 0], g.box)) bad.push(id)
        }
      }
    expect(bad.slice(0, 9)).toEqual([])
  })

  it('CR-47: each of the two is in its own curve’s color', () => {
    for (const window of [
      [360, 640],
      [927, 400],
      [1200, 560],
    ] as const) {
      const g = start(first(4), { at: [2, 4], rung: 0 }, window)
      submit(g)
      const colors = (words: string) =>
        ink(g)
          .filter((t) => t.words === words && t.size > 15.9)
          .map((t) => t.fill)
      expect(colors('1,510')).toEqual([BLUE])
      expect(colors('400')).toContain(ROSE)
      g.game.stop()
    }
  })

  it('CR-37, CR-40: at level 4 a number is on neither curve and nearer no dot than its own', () => {
    const bad: string[] = []
    const far = ([x, y, w, h]: Spot, px: number, py: number): number =>
      Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h))
    let shown = 0
    for (const window of PHONES)
      ROUNDS.pool(4).forEach((n, k) => {
        if (k % 3) return
        const g = glassIn(window, n)
        const id = `${window.join(' by ')}: ${n.id}`
        const all = settings(n)
        for (const set of [answer(n), all[(k * 7) % all.length] ?? answer(n)]) {
          const { numbers } = readingsOf(g, n, set)
          numbers.forEach((mine, i) => {
            for (const [notch, it] of mine) {
              shown++
              const own = far(it.spot, g.x(notch), g.y(cells(n, i, set, notch)))
              n.cultures.forEach((_, j) => {
                const from = set.at[j] ?? 0
                for (let t = from; t <= n.crewAt; t += 1 / 16)
                  if (far(it.spot, g.x(t), g.y(cells(n, j, set, t))) === 0) bad.push(`${id} line`)
                if (j !== i)
                  for (let t = from; t <= n.crewAt; t++)
                    if (far(it.spot, g.x(t), g.y(cells(n, j, set, t))) <= own) bad.push(`${id} dot`)
              })
            }
          })
        }
        // And the same for the player's marks, two lots of them.
        const marks = n.cultures.flatMap((c, i) =>
          [1, 2, 3]
            .map((q) => ({ notch: n.crewAt - q * c.double, v: n.need / 2 ** q }))
            .filter((m) => m.notch >= 0)
            .map((m) => ({ i, x: g.x(m.notch), y: g.y(m.v), words: written(m.v), held: false })),
        )
        const lines = n.cultures.map((_, i) => marks.filter((m) => m.i === i))
        marksOf(g, n, marks, lines).forEach((it, q) => {
          const m = marks[q]
          if (!it || !m) return
          for (const o of marks)
            if (o.i !== m.i && far(it.spot, o.x, o.y) <= (it.stem ? 0 : far(it.spot, m.x, m.y)))
              bad.push(`${id} mark`)
        })
      })
    expect(shown).toBeGreaterThan(1000)
    expect(bad.slice(0, 9)).toEqual([])
  })
})

it('CR-04: the whole rule is on the page, however low the page is, and so is what the food did', () => {
  const rule: Page = {
    start: '12.5',
    minutes: '180',
    wait: null,
    double: '30',
    legend: ['minutes growing', 'minutes to double'],
    mine: 'minutes',
    at: '10:00',
    sum: { text: '3,200', about: false, seen: 1 },
    but: 'about 1,510',
    letter: '',
    tint: '#fff',
  }
  const bad: string[] = []
  for (let h = 62; h <= 110; h += 4)
    for (const w of [240, 304, 336, 420, 520])
      for (const more of [{}, { wait: '60' }, { but: null }, { sum: null, but: null }]) {
        const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        box.innerHTML = book({ x: 0, y: 0, w, h }, { ...rule, ...more })
        const page = { x: 8, y: 7, w: w - 16, h: h - 14 }
        const all = inkOf(box)
        for (const t of all)
          if (!within(t.spot, page))
            bad.push(`${t.words} off a page of ${String(w)} by ${String(h)}`)
        bad.push(...touching(all).map((t) => `${t} on a page of ${String(w)} by ${String(h)}`))
      }
  expect(bad).toEqual([])
})

it('CR-02: the time under the flask covers no part of another', () => {
  for (const window of [
    [280, 653],
    [320, 568],
    [667, 375],
    [600, 500],
    [1200, 560],
  ] as const)
    for (const n of [first(1), ...some(5, 4)]) {
      const g = start(n, {}, window)
      for (let k = n.crewAt; k >= 0; k--) {
        const times = ink(g).filter((t) => /^\d+:\d\d$/.test(t.words))
        const own = times.find((t) => t.words === clock(timeAt(n, k)) && t.fill === GOLD)
        if (!own) throw new Error(`no ${clock(timeAt(n, k))}`)
        const row = times.filter((t) => Math.abs(t.spot[1] - own.spot[1]) < 3 && t !== own)
        // The pill round it: nearly half its letters' height again on either side.
        const [x, y, w, h] = own.spot
        const pill: Spot = [x - own.size * 0.475, y, w + own.size * 0.95, h]
        for (const t of row)
          expect(clash(pill, t.spot), `${t.words} at ${window.join(' by ')}`).toBe(false)
        g.key(/when it starts$/).node.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
        )
        run(0.04)
      }
      g.game.stop()
    }
})

// ── in every window that is looked at one by one ──
const SEEN: readonly Size[] = [
  [2100, 980],
  [927, 400],
  [667, 375],
  [891, 924],
  [400, 860],
  [412, 915],
  [360, 640],
]
interface Dot {
  readonly x: number
  readonly y: number
}
/** From a number's edge to a dot, and from its middle. */
const edge = ([x, y, w, h]: Spot, p: Dot): number =>
  Math.hypot(Math.max(x - p.x, 0, p.x - x - w), Math.max(y - p.y, 0, p.y - y - h))
const middle = ([x, y, w, h]: Spot, p: Dot): number => Math.hypot(x + w / 2 - p.x, y + h / 2 - p.y)
const nearest = (it: Spot, own: Dot, others: readonly Dot[]): boolean =>
  others.every((d) => edge(it, d) > edge(it, own) && middle(it, d) > middle(it, own))
const spotted = (g: Glass, i: number, at: number, v: number): Dot & { i: number } => ({
  i,
  x: g.x(at),
  y: g.y(v),
})
/** What somebody plots who halves back from the bracket all the way. */
const plotted = (g: Glass, n: Night) =>
  n.cultures.flatMap((c, i) =>
    Array.from({ length: Math.floor(n.crewAt / c.double) }, (_, k) => ({
      ...spotted(g, i, n.crewAt - (k + 1) * c.double, n.need / 2 ** (k + 1)),
      words: written(n.need / 2 ** (k + 1)),
      held: false,
    })),
  )

describe('CR-47: no number is nearer another dot than its own, nor on the bracket', () => {
  for (const window of SEEN)
    it(`in a window of ${window.join(' by ')}`, () => {
      const bad: string[] = []
      let shown = 0
      for (const level of LEVELS)
        ROUNDS.pool(level).forEach((n, k) => {
          const g = glassIn(window, n)
          // The bracket as it is drawn: its arms, and half the thickness of its line.
          const arm = Math.max(10, Math.min(15, g.box.h / 18)) * 1.05 + 2.1
          const [left, top] = [g.x(n.crewAt) - arm, g.y((n.need * 9) / 8) - 2]
          const bracket: Spot = [left, top, 2 * arm, (n.need / 4) * g.u + 4]
          settings(n).forEach((set, j) => {
            // At level 4 there are a hundred ways to set each.
            if (level === 4 && (j + k) % 29) return
            const dots = n.cultures.map((_, i) =>
              Array.from({ length: n.crewAt + 1 }, (_1, t) => t)
                .filter((t) => t >= (set.at[i] ?? 0))
                .map((t) => ({ t, ...spotted(g, i, t, cells(n, i, set, t)) })),
            )
            const id = `${n.id} at ${set.at.join()}, ${String(set.rung)}`
            const { numbers, ends } = readingsOf(g, n, set)
            numbers.forEach((mine, i) => {
              for (const [t, it] of mine) {
                shown++
                const own = dots[i]?.find((d) => d.t === t)
                if (
                  !own ||
                  !nearest(
                    it.spot,
                    own,
                    dots.flat().filter((d) => d !== own),
                  )
                )
                  bad.push(`${it.words}: ${id}`)
              }
            })
            // What a flask came to is always there, so it is the nearest, or a line leads from it to its dot.
            for (const e of ends) {
              const own = dots[e.i ?? 0]?.at(-1)
              if (!own) throw new Error(id)
              const others = dots.flat().filter((d) => Math.hypot(d.x - own.x, d.y - own.y) > 0.5)
              if (clash(e.spot, bracket, 3)) bad.push(`${e.words} by the bracket: ${id}`)
              const to = e.tie?.[1]
              if (to ? to.x !== own.x || to.y !== own.y : !nearest(e.spot, own, others))
                bad.push(`${e.words}: ${id}`)
            }
          })
          // Yesterday's, and the player's own, but for a dot that a mark lies on.
          const y = yesterdayOf(g, n)
          y?.numbers.forEach((it, i) => {
            const own = y.dots[i]
            if (
              it &&
              own &&
              !nearest(
                it.spot,
                own,
                y.dots.filter((d) => d !== own),
              )
            )
              bad.push(`${it.words} of yesterday: ${n.id}`)
          })
          const marks = plotted(g, n)
          const lines = n.cultures.map((_, i) => marks.filter((m) => m.i === i))
          marksOf(g, n, marks, lines).forEach((it, q) => {
            const own = marks[q]
            if (!it || !own) return
            const old = (y?.dots ?? []).filter((d) => Math.hypot(d.x - own.x, d.y - own.y) > 12)
            if (!nearest(it.spot, own, [...marks.filter((m) => m !== own), ...old]))
              bad.push(`${it.words} plotted: ${n.id}`)
          })
        })
      expect(shown).toBeGreaterThan(9000)
      expect(bad.slice(0, 9)).toEqual([])
    })
})

describe('CR-36: yesterday’s numbers can be read whatever is plotted', () => {
  it('stand on top of every mark, line and flask', () => {
    for (const window of SEEN)
      for (const n of some(3, 3)) {
        const { double } = cultureOf(n, 0)
        const marks = [1, 2, 3, 4]
          .map((k) => ({ notch: n.crewAt - k * double, value: n.need / 2 ** k }))
          .filter((m) => m.notch >= 0)
        const g = start(n, { at: [n.crewAt - 1], marks: [marks] }, window)
        const all = [...(g.root.getElementById('art')?.querySelectorAll('*') ?? [])]
        const said = [...(n.yesterday?.readings.map(String) ?? []), 'Yesterday']
        const pale = all.filter(
          (el) => el.getAttribute('fill') === '#a9d3dc' && el.tagName.toLowerCase() === 'text',
        )
        expect(pale.map((el) => el.textContent).sort()).toEqual(said.sort())
        const dash = all.findLastIndex((el) => el.getAttribute('stroke-dasharray') === '3 7')
        const dot = all.findLastIndex(
          (el) => el.tagName.toLowerCase() === 'ellipse' && el.getAttribute('rx') === '7',
        )
        expect(Math.min(dash, dot)).toBeGreaterThan(0)
        const flask = all.findIndex((el) => el.id === 'flask0')
        for (const el of pale) expect(all.indexOf(el)).toBeGreaterThan(Math.max(dash, dot, flask))
        g.game.stop()
      }
  })

  it('and in a wide or a square window no mark that halves back lies under one', () => {
    const bad: string[] = []
    for (const window of [SEEN[0], SEEN[1], SEEN[3]] as readonly Size[])
      for (const n of ROUNDS.pool(3)) {
        const g = glassIn(window, n)
        const y = yesterdayOf(g, n)
        for (const it of [...(y?.numbers ?? []), y?.title])
          if (!it || plotted(g, n).some((m) => edge(it.spot, m) < 6.9)) bad.push(n.id)
      }
    expect(bad.slice(0, 9)).toEqual([])
  })
})

describe('CR-50: each of the two amounts says whose it is', () => {
  for (const window of SEEN)
    it(`in a window of ${window.join(' by ')}`, () => {
      const p = planOf(viewOf(window), shapeOf(...window))
      for (const level of LEVELS)
        for (const n of some(level, 3)) {
          const g = start(n, {}, window)
          const on = (r: Rect) => ink(g).filter((t) => within(t.spot, r))
          const said = on(p.order)
            .map((t) => t.words)
            .join(' ')
          expect(said).toContain(
            `needs ${written(n.need)} million per mL${level === 4 ? ' each' : ''}`,
          )
          const its = on(p.label ?? p.order)
            .map((t) => t.words)
            .join(' ')
          const v = `${written(amount(n, 0, fresh(n)))} million`
          if (level === 1 || level === 3)
            expect([
              its.includes(`The flask: ${v} per mL`),
              its.includes(`The flask, asleep: ${v} per mL`),
              its.includes(`In the flask: ${v}`),
            ]).toContain(true)
          g.game.stop()
        }
    })
})

describe('CR-04: the page is laid out once for a round', () => {
  for (const window of SEEN)
    it(`in a window of ${window.join(' by ')}`, () => {
      const { book: page } = planOf(viewOf(window), shapeOf(...window))
      for (const level of LEVELS)
        for (const n of some(level, 2)) {
          const looks = new Set<string>()
          const look = (g: Stand): readonly Ink[] => {
            const all = ink(g).filter((t) => within(t.spot, page))
            const times = all.find((t) => t.words === '×')
            const beside = all.some((t) => t.words === 'minutes to double')
            const ran = all.some((t) => t.words === 'food ran low:')
            looks.add(`${times?.size.toFixed(1) ?? '?'} ${String(beside || ran)}`)
            return all
          }
          // Every notch, or every amount, one after the other.
          const g1 = start(n, n.ladder ? { rung: 0 } : {}, window)
          n.cultures.forEach((c, i) => {
            const name = n.ladder
              ? /how much/
              : n.cultures[1]
                ? `Flask ${'AB'[i] ?? ''}: when it starts`
                : /when it starts$/
            const last = n.ladder ? n.ladder.rungs - 1 : n.crewAt
            for (let k = 0; k <= last; k++) {
              const all = look(g1)
              // What it has been warm for is called that wherever the words are there at all.
              const over = all.find((t) => /^minutes (growing|warm)$/.test(t.words))
              if (over && c.wait) expect(over.words === 'minutes warm').toBe(k >= c.wait)
              const key = n.ladder ? 'ArrowDown' : 'ArrowLeft'
              g1.key(name).node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
              run(0.04)
            }
          })
          g1.game.stop()
          const g = start(n, off(n, -2), window)
          submit(g)
          look(g)
          g.game.stop()
          expect([...looks], n.id).toHaveLength(1)
        }
    })
})

describe('the last try and the words on the hatching', () => {
  it('CR-11: Again shows what every flask came to that missed, whatever is plotted', () => {
    const bad: string[] = []
    for (const window of SEEN)
      ROUNDS.pool(4).forEach((n, k) => {
        const g = glassIn(window, n)
        settings(n).forEach((set, j) => {
          if ((j + k) % 23) return
          const there = lastOf(g, n, set)
          n.cultures.forEach((_, i) => {
            const whose = there.some((e) => e.i === i || e.i === null)
            if (judge(n, i, set) !== 'right' && !whose) bad.push(`${window.join(' by ')}: ${n.id}`)
          })
          if (there.some((e) => clash(e.spot, bracketSpot(g, n), 3))) bad.push(`${n.id}: bracket`)
          // The flasks still stand where they were, each with a dot for what it holds.
          const held = n.cultures.map((_, i) => {
            const at = set.at[i] ?? 0
            return spotted(g, i, at, cells(n, i, set, at))
          })
          for (const e of there) {
            const own =
              e.tie?.[1] ?? spotted(g, e.i ?? 0, n.crewAt, cells(n, e.i ?? 0, set, n.crewAt))
            const others = held.filter((d) => Math.hypot(d.x - own.x, d.y - own.y) > 0.5)
            if (!e.tie && !nearest(e.spot, own, others))
              bad.push(`${e.words} on a flask’s dot: ${n.id}`)
          }
        })
      })
    expect(bad.slice(0, 9)).toEqual([])
    for (const window of SEEN) {
      const n = first(4)
      const marks = [[{ notch: 7, value: 400 }], [{ notch: 6, value: 400 }]]
      const g = start(n, { at: [4, 4], marks }, window)
      submit(g)
      g.press('Again')
      expect(
        ink(g).filter((t) => t.words === '400' && t.fill === ROSE),
        window.join(' by '),
      ).toHaveLength(1)
      g.game.stop()
    }
  })

  it('CR-57: “food runs low up here” makes way for a curve, tonight’s or the last try’s', () => {
    let away = 0
    for (const window of SEEN)
      for (const level of LEVELS)
        for (const n of some(level, 9)) {
          const g = glassIn(window, n)
          const words = richSpot(g)
          settings(n).forEach((set, j) => {
            if (level === 4 && j % 11) return
            const over = n.cultures.some((_, i) =>
              Array.from({ length: 600 }, (_1, k) => (n.crewAt * k) / 600)
                .filter((t) => t >= (set.at[i] ?? 0))
                .some((t) => edge(words, spotted(g, i, t, cells(n, i, set, t))) === 0),
            )
            if (!over) return
            away++
            expect(makesWay(g, n, set, null, []), n.id).toBe(true)
            expect(makesWay(g, n, null, set, []), n.id).toBe(true)
          })
          expect(makesWay(g, n, null, null, [])).toBe(false)
        }
    expect(away).toBeGreaterThan(20)
    // As it is drawn: level 2's first round with the most in the flask, in a narrow window.
    const g = start(first(2), { rung: 0 }, [360, 640])
    const there = () => ink(g).some((t) => t.words === 'food runs low up here')
    expect(there()).toBe(true)
    submit(g)
    expect(there()).toBe(false)
    g.press('Again')
    expect(there()).toBe(false)
    g.game.stop()
  })

  it('CR-47: a round that is right shows ×2 at least once, but at level 4', () => {
    const bad: string[] = []
    for (const window of [...SEEN, [320, 568], [568, 320]] as readonly Size[])
      for (const level of [1, 2, 3, 5] as const) {
        for (const n of ROUNDS.pool(level)) {
          const g = glassIn(window, n)
          const set = answer(n)
          const called = readingsOf(g, n, set)
          const all = twicesOf(g, n, set, called).filter((t) => t !== null)
          const near = [bracketSpot(g, n), ...called.ends.map((e) => e.spot)]
          if (!all.length || all.some((t) => near.some((o) => clash(t, o))))
            bad.push(`${window.join(' by ')}: ${n.id}`)
        }
        const g = start(first(level), answer(first(level)), window)
        submit(g)
        expect(ink(g).filter((t) => t.words === '×2').length).toBeGreaterThan(0)
        g.game.stop()
      }
    expect(bad.slice(0, 9)).toEqual([])
  })
})
