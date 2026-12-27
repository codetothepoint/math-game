// specs/stalls/w09-culture-room.md §10 and §11: what can be read in the Culture Room, in windows down to the smallest phone. Its
// letters are as wide here as the game's own fonts have them.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { book, type Page } from '../../src/stalls/culture-room/draw.ts'
import {
  amount,
  cells,
  clock,
  cultureOf,
  timeAt,
  written,
} from '../../src/stalls/culture-room/growth.ts'
import {
  clash,
  marksOf,
  readingsOf,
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
          const mine = ink(g).filter((t) => /million|double|akes|Shaker|crew/.test(t.words))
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
