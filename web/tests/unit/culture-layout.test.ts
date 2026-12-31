// specs/stalls/w09-culture-room.md §10 and §11: what can be read in the Culture Room, in windows down to the smallest phone. Its
// letters are as wide here as the game's own fonts have them.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { richWords, sum, typeOf, type Sum } from '../../src/stalls/culture-room/draw.ts'
import {
  amount,
  cells,
  clock,
  cultureOf,
  judge,
  reading,
  rulesOf,
  timeAt,
  written,
  type Setting,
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
import { glassOf, planOf, RAIL, type Glass } from '../../src/stalls/culture-room/plan.ts'
import { ROUNDS, type Night } from '../../src/stalls/culture-room/rounds.ts'
import { SIGN } from '../../src/stalls/culture-room/words.ts'
import { fresh } from '../../src/stalls/culture-room/work.ts'
import {
  BLUE,
  DOUBLE,
  GOLD,
  MINUTES,
  PALE,
  ROSE,
  START,
  WAKE,
} from '../../src/stalls/culture-room/skin.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { LABEL, shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import {
  ALL,
  answer,
  first,
  NONE,
  NOTCHED,
  PHONES,
  settings,
  sumOf,
  viewOf,
  type Size,
} from '../culture-stand.ts'
import {
  inkOf,
  wideOf,
  kept,
  open,
  run,
  setUpHollow,
  tidy,
  type Ink,
  type Stand,
} from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const glassIn = (size: Size, n: Night): Glass => glassOf(planOf(viewOf(size), shapeOf(...size)), n)

/** The windows that are looked at one by one. */
const SEEN: readonly Size[] = [
  [2100, 980],
  [927, 400],
  [667, 375],
  [891, 924],
  [400, 860],
  [412, 915],
  [360, 640],
]

// ── what is written, and where ──
const layer = (g: Stand, id: string): Element => {
  const found = g.root.getElementById(id)
  if (!found) throw new Error('nothing drawn')
  return found
}
const ink = (g: Stand): Ink[] => inkOf(layer(g, 'art'))
/** What takes the room of some words: the chip or the pill that they are on, or they themselves. */
const roomOf = (t: Ink): Spot => t.on?.spot ?? t.spot
/** Words that touch each other; a letter's own disc, and an amount under its own pill, are as they should be. */
function touching(all: readonly Ink[]): string[] {
  const out: string[] = []
  all.forEach((a, i) => {
    for (const b of all.slice(i + 1)) {
      if (/^[AB]$/.test(a.words) || /^[AB]$/.test(b.words)) continue
      if (a.words === b.words && Math.abs(a.spot[1] - b.spot[1]) < 2) continue
      const [x, y, w, h] = roomOf(b)
      if (clash(roomOf(a), [x, y + 1, w, h - 2])) out.push(`${a.words} on ${b.words}`)
    }
  })
  return out
}
/** Each fault once, with how often it was seen, at its worst how much, and where first. */
class Faults {
  readonly #all = new Map<string, { many: number; most: number; first: string }>()
  add(what: string, where: string, much = 0): void {
    const was = this.#all.get(what)
    this.#all.set(what, {
      many: (was?.many ?? 0) + 1,
      most: Math.max(was?.most ?? 0, much),
      first: was?.first ?? where,
    })
  }
  list(): string[] {
    return [...this.#all].map(
      ([what, { many, most, first }]) =>
        `${what}${most ? ` by ${most.toFixed(1)}` : ''}, ${String(many)} times, first: ${first}`,
    )
  }
}
/** How far over the edge of something a spot goes. */
const over = ([x, y, w, h]: Spot, r: Rect): number =>
  Math.max(r.x - x, r.y - y, x + w - r.x - r.w, y + h - r.y - r.h)
const within = ([x, y, w, h]: Spot, r: Rect): boolean =>
  x >= r.x - 0.5 && y >= r.y - 0.5 && x + w <= r.x + r.w + 0.5 && y + h <= r.y + r.h + 0.5

const some = (level: Level, many: number): Night[] => {
  const pool = ROUNDS.pool(level)
  return [
    first(level),
    ...Array.from({ length: many }, (_, i) => pool[(i * 37 + 5) % pool.length]),
  ].filter((n) => n !== undefined)
}
const WITH_NOTCHES: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]
const start = (n: Night, work: object, window: Size, safe: Edges = NONE): Stand =>
  open(part, {
    window,
    safe,
    calm: true,
    kept: kept(n.level, n.id, { work: { ...fresh(n), ...work } }),
  })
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
    : { at: at.map((k, i) => to(k + (i ? -by : by), n.dueAt)), rung }
}

/** The boxes of a layer that are drawn with corners of this size. */
const boxes = (from: Element, rx: string): Rect[] =>
  [...from.querySelectorAll('rect')]
    .filter((b) => b.getAttribute('rx') === rx)
    .map((b) => {
      const [x = 0, y = 0, w = 0, h = 0] = ['x', 'y', 'width', 'height'].map((a) =>
        Number(b.getAttribute(a)),
      )
      return { x, y, w, h }
    })
/** The layer with what is known about the flasks on it. */
const factsIn = (g: Stand): Element => {
  const found = [...layer(g, 'art').children].find((c) =>
    inkOf(c).some((t) => t.words.includes('doubles every')),
  )
  if (!found) throw new Error('nothing known')
  return found
}

describe('CR-50, CR-55, CR-56: what the player has to know is there to read', () => {
  for (const window of PHONES)
    it(`in a window of ${window.join(' by ')}`, () => {
      const { dp } = viewOf(window)
      const p = planOf(viewOf(window), shapeOf(...window))
      const bad = new Faults()
      for (const level of LEVELS)
        for (const n of some(level, 2)) {
          const g = start(n, {}, window)
          const facts = factsIn(g)
          const tags = boxes(facts, '8')
          // On a tag beside each flask where the glass has the room, and else in rows under the times.
          const { facts: rows } = glassOf(p, n)
          expect(tags).toHaveLength(rows ? 0 : n.cultures.length)
          if (rows) expect(p.wall.w < 500 || p.wall.h < 300, 'no room for a tag').toBe(true)
          const mine = inkOf(facts)
          n.cultures.forEach((c, i) => {
            // On a low glass they are about the flask last touched, which the equation is about too.
            if (rows?.one && i) return
            const tag = tags[i]
            const own = tag ? mine.filter((t) => within(t.spot, tag)) : mine
            const chips = own.filter((t) => t.on).map((t) => t.words)
            const said = own.map((t) => t.words).join(' ')
            const twice = level === 3 ? '?' : String(c.double * n.notch)
            expect(chips).toContain(written(amount(n, i, fresh(n))))
            expect(chips).toContain(twice)
            expect(said).toContain(
              `${written(amount(n, i, fresh(n)))} ${n.ladder ? `million at ${clock(timeAt(n, 0))}` : 'million to start'}`,
            )
            expect(said.replaceAll(' ', '')).toContain(`doublesevery${twice}min`)
            if (c.wait)
              expect(said.replaceAll(' ', '')).toContain(`wakesupin${String(c.wait * n.notch)}min`)
          })
          // None of it runs over the edge of what it is on, and a tag covers nothing that is written on the glass.
          for (const t of mine)
            if (![...(tags.length ? tags : [p.wall])].some((b) => within(roomOf(t), b)))
              bad.add(`${t.words} is off its place`, n.id)
          for (const [i, tag] of tags.entries()) {
            const { x, y, w, h } = tag
            if (!within([x, y, w, h], p.wall))
              bad.add(`tag ${String(i)} is off the glass`, n.id, over([x, y, w, h], p.wall))
            for (const t of ink(g))
              if (!within(t.spot, tag) && clash(roomOf(t), [x, y, w, h]))
                bad.add(`level ${String(level)}: tag ${String(i)} on ${t.words}`, n.id)
          }
          // CR-57: all that is written in the room can be read.
          for (const t of ink(g))
            if (t.size / dp < 13.99)
              bad.add(`${t.words} only ${(t.size / dp).toFixed(1)} high`, n.id)
          g.game.stop()
        }
      expect(bad.list()).toEqual([])
    })
})

describe('CR-01, CR-23, CR-37: what the amounts are, and whose the time on the sign is', () => {
  for (const window of ALL)
    it(`in a window of ${window.join(' by ')}`, () => {
      for (const level of LEVELS) {
        const n = first(level)
        const g = start(n, { ...off(n, 1) }, window)
        const g1 = glassIn(window, n)
        const look = (): void => {
          const all = ink(g)
          expect(touching(all)).toEqual([])
          const up = all.filter((t) => t.spot[0] + t.spot[2] < g1.left && t.spot[1] < g1.y(n.need))
          const side = up.filter((t) => t.spot[0] > g1.box.x).map((t) => t.words)
          // In two rows over what is needed, or on a low glass as much as goes there.
          const low = g1.y(n.need) - g1.y(g1.max)
          expect(side.filter((t) => /^[a-z]/.test(t))).toEqual(
            low > 40 ? ['million', 'cells'] : low > 32 ? ['million'] : [],
          )
          const rail = up.find((t) => t.words === 'million cells')
          expect(!!rail).toBe(level === 2)
          // Over the drop, wherever that is held.
          if (rail && g1.ladder)
            expect(rail.spot[1] + rail.spot[3]).toBeLessThan(g1.ladder.top - 16.5 * 1.12)
          const [own] = [...layer(g, 'art').querySelectorAll('text')].filter(
            (t) => /^\d+:\d\d$/.test(t.textContent) && t.getAttribute('fill') === GOLD,
          )
          expect(own?.previousElementSibling?.textContent).toBe(level === 4 ? 'A' : '')
        }
        look()
        submit(g)
        look()
        g.game.stop()
      }
    })
})

describe('nothing that is written touches anything else that is', () => {
  for (const window of PHONES)
    it(`in a window of ${window.join(' by ')}`, () => {
      const bad = new Faults()
      for (const level of LEVELS)
        some(level, 1).forEach((n, i) => {
          const marks = n.cultures.map((c) =>
            [1, 2, 3]
              .map((k) => ({ notch: n.dueAt - k * c.double, value: n.need / 2 ** k }))
              .filter((m) => m.notch >= 0),
          )
          for (const by of i ? [1, -2] : [0, -1]) {
            const g = start(n, { ...off(n, by), marks }, window)
            const look = (when: string): void => {
              for (const t of touching(ink(g)))
                bad.add(`level ${String(level)} ${when}: ${t}`, n.id)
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
      expect(bad.list()).toEqual([])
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
        const marks = Array.from({ length: n.dueAt }, (_, k) => k)
          .filter((k) => (n.dueAt - k) % double === 0)
          .map((k) => {
            const v = Math.max(n.need / 64, n.need / 2 ** ((n.dueAt - k) / double))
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
          const [a, b] = [0, 1].map((i) => cells(n, i, set, n.dueAt)) as [number, number]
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
                for (let t = from; t <= n.dueAt; t += 1 / 16)
                  if (far(it.spot, g.x(t), g.y(cells(n, j, set, t))) === 0) bad.push(`${id} line`)
                if (j !== i)
                  for (let t = from; t <= n.dueAt; t++)
                    if (far(it.spot, g.x(t), g.y(cells(n, j, set, t))) <= own) bad.push(`${id} dot`)
              })
            }
          })
        }
        // And the same for the player's marks, two lots of them.
        const marks = n.cultures.flatMap((c, i) =>
          [1, 2, 3]
            .map((q) => ({ notch: n.dueAt - q * c.double, v: n.need / 2 ** q }))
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

// ── the equation (CR-04) ──
interface Part {
  readonly name: string
  readonly spot: Spot
}
interface Looks {
  readonly faults: string[]
  /** Where each thing is that may not jump. */
  readonly still: string
}
const numbersIn = (d: string): number[] => [...d.matchAll(/-?[\d.]+/g)].map((m) => Number(m[0]))
const num = (el: Element, a: string): number => Number(el.getAttribute(a))
/** Letters that hang under the line take room there too. */
const hung = (t: Ink): Spot => {
  const [x, y, w, h] = t.spot
  return t.on?.spot ?? [x, y, w, h + (/[gjpqy,]/.test(t.words) ? t.size * 0.2 : 0)]
}
/** Everything that is asked of the equation on its card, however it stands. */
function looksOf(from: Element, card: Rect & { readonly tall: boolean }): Looks {
  const faults: string[] = []
  const all = inkOf(from)
  const one = (what: string, is: (t: Ink) => boolean): Ink => {
    const found = all.filter(is)
    if (found.length !== 1) faults.push(`${String(found.length)} of ${what}`)
    const [it] = found
    if (!it) throw new Error(`no ${what} in ${all.map((t) => t.words).join('|')}`)
    return it
  }
  const two = one('the 2', (t) => t.words === '2' && !t.on)
  const times = one('the ×', (t) => t.words === '×')
  const start = one('what is there at the start', (t) => t.on?.fill === START)
  const minutes = one('the minutes', (t) => t.on?.fill === MINUTES)
  const double = one('the minutes to double', (t) => t.on?.fill === DOUBLE)
  // The goal in dashes or in gold, or what a miss came to, with what is needed small under it.
  const missed = all.some((t) => t.words === 'you need')
  // TS-58: a miss never stands there without it. Where the rule doesn't hold (≠) the goal is still there itself.
  if (missed !== all.some((t) => t.on?.fill === '#fff'))
    faults.push('a miss without what is needed')
  if (missed && all.filter((t) => t.on?.fill === GOLD).length !== 1)
    faults.push('what is needed is not in gold')
  const result = one('what it comes to', (t) =>
    ['#fff3d6', '#fff', ...(missed ? [] : [GOLD])].includes(t.on?.fill ?? ''),
  )
  const waits = all.filter((t) => t.on?.fill === WAKE)

  // The round brackets are one path of two bent lines.
  const shows = (el: Element): boolean => {
    for (let e: Element | null = el; e && e !== from; e = e.parentElement)
      if (Number(e.getAttribute('opacity') ?? 1) <= 0.5) return false
    return true
  }
  const paths = [...from.querySelectorAll('path')]
    .filter(shows)
    .map((el) => ({ d: el.getAttribute('d') ?? '', half: num(el, 'stroke-width') / 2 }))
  const round = paths.filter(({ d }) => /^(M[-\d. ]+Q[-\d. ]+){2}$/.test(d))
  if (round.length !== 1) faults.push(`${String(round.length)} pairs of brackets`)
  const [pair] = round
  if (!pair) throw new Error('no brackets')
  const { half } = pair
  const sides = pair.d
    .split('M')
    .slice(1)
    .map((d) => {
      const [x = 0, top = 0, to = 0, , , foot = 0] = numbersIn(d)
      const bend = (x + to) / 2
      const [left, right] = [Math.min(x, bend) - half, Math.max(x, bend) + half]
      return {
        opens: to < x,
        spot: [left, top - half, right - left, foot - top + 2 * half] as Spot,
      }
    })
  const [open1, close1] = sides
  if (!open1?.opens || close1?.opens !== false) throw new Error('brackets the wrong way round')
  const power = [minutes, ...waits, double]
  const end = ([x, , w]: Spot): number => x + w
  const foot = ([, y, , h]: Spot): number => y + h
  // Every number of the exponent is between them, and they are as high as it is.
  for (const t of power) {
    const [x, y] = roomOf(t)
    if (x < end(open1.spot) || end(roomOf(t)) > close1.spot[0])
      faults.push(`${t.words} is not in the brackets`)
    if (y < open1.spot[1] || foot(roomOf(t)) > foot(open1.spot))
      faults.push(`${t.words} is higher or lower than the brackets`)
  }
  // The owner's own: they end clearly over the middle of the "2".
  const middle1 = two.spot[1] + two.spot[3] / 2
  const lowest = Math.max(foot(open1.spot), foot(close1.spot), foot(roomOf(double)) + 1)
  const lift = (middle1 - lowest) / two.size
  if (lift < 0.1) faults.push(`the exponent ends ${lift.toFixed(3)} over the middle of the 2`)

  const line = paths.find(({ d }) => /^M[-\d.]+ [-\d.]+H[-\d.]+$/.test(d))
  if (!line) throw new Error('no line between the minutes')
  const [lx = 0, ly = 0, lx1 = 0] = numbersIn(line.d)
  // ≈ is drawn, where there is no =.
  const waves = paths.find(({ d }) => /^M\S+ \S+q[^M]+M\S+ \S+q[^M]+$/.test(d))
  const equals = all.filter((t) => t.words === '=')
  if (equals.length + (waves ? 1 : 0) !== 1) faults.push('not one sign')
  let sign: Spot = equals[0]?.spot ?? [0, 0, 0, 0]
  if (waves) {
    const [x = 0, y = 0, , up = 0, long = 0] = numbersIn(waves.d)
    const y2 = numbersIn(waves.d.split('M')[2] ?? '')[1] ?? 0
    sign = [x - waves.half, y + up / 2 - waves.half, 2 * long + 2 * waves.half, 0]
    sign = [sign[0], sign[1], sign[2], y2 - up / 2 + waves.half - sign[1]]
  }
  const disc = [...from.querySelectorAll('ellipse')].map((el): Part => {
    const [x, y, rx] = [num(el, 'cx'), num(el, 'cy'), num(el, 'rx') + 1]
    return { name: 'the letter', spot: [x - rx, y - rx, 2 * rx, 2 * rx] }
  })
  const parts: Part[] = [
    ...all
      .filter((t) => !/^[AB]$/.test(t.words) && t.words !== '=')
      .map((t) => ({ name: t.words, spot: hung(t) })),
    { name: 'the sign', spot: sign },
    { name: '(', spot: open1.spot },
    { name: ')', spot: close1.spot },
    {
      name: 'the line',
      spot: [lx - line.half, ly - line.half, lx1 - lx + 2 * line.half, 2 * line.half],
    },
    ...disc,
  ]
  const inner = { x: card.x + 2.5, y: card.y + 2.5, w: card.w - 5, h: card.h - 5 }
  parts.forEach((a, i) => {
    if (!within(a.spot, inner)) faults.push(`${a.name} is off the card`)
    for (const b of parts.slice(i + 1))
      if (clash(a.spot, b.spot)) faults.push(`${a.name} on ${b.name}`)
  })
  for (const t of all) if (t.size < 13.99) faults.push(`${t.words} only ${t.size.toFixed(1)} high`)
  // It reads from left to right; beside the glass what it comes to is a row of its own.
  const row: Spot[] = [roomOf(start), times.spot, two.spot, open1.spot, close1.spot]
  if (!card.tall) row.push(sign)
  row.push(...(card.tall ? [] : [roomOf(result)]))
  row.slice(1).forEach((b, i) => {
    if (end(row[i] ?? b) > b[0] + 0.5)
      faults.push(`part ${String(i + 2)} is not after the one before`)
  })
  if (card.tall && (end(sign) > roomOf(result)[0] || sign[1] < foot(two.spot)))
    faults.push('what it comes to is not in a row under it')
  const still = [times, two].map((t) => [...t.spot.slice(0, 2), t.size].map((v) => v.toFixed(1)))
  return {
    faults,
    still: [...still, open1.spot[0].toFixed(1), close1.spot[0].toFixed(1)].join(' '),
  }
}
/** Rounds whose equation takes the most room: in its numbers, and in what it comes to from the first notch. */
function widest(level: Level): Night[] {
  const long = (words: string): number => wideOf(words, 1)
  const by = (how: (n: Night) => number): Night =>
    ROUNDS.pool(level).reduce((a, b) => (how(b) > how(a) ? b : a))
  const rules = (n: Night) => rulesOf(n)
  return [
    first(level),
    by(
      (n) =>
        Math.max(
          ...rules(n).map((r) =>
            long(`${written(r.start)}${String(r.minutes)}${String(r.wait ?? '')}`),
          ),
        ) + long(written(n.need)),
    ),
    by((n) => Math.max(...rules(n).map((r) => long(reading(r.sum).text)))),
  ]
}

describe('CR-04: the brackets stand round the exponent, well over the middle of the 2, and all of it is on its card and stays where it is', () => {
  for (const [window, safe] of WITH_NOTCHES)
    it(`in a window of ${window.join(' by ')}${safe === NONE ? '' : ', less its edges'}`, () => {
      const card = planOf(viewOf(window, safe), shapeOf(...window)).sum
      const slow = safe !== NONE || SEEN.some((w) => w.join() === window.join())
      const bad = new Faults()
      for (const level of LEVELS)
        for (const n of new Set(widest(level))) {
          const g = start(n, {}, window, safe)
          const places = new Set<string>()
          const names = new Set<string>()
          const look = (when: string): void => {
            const { faults, still } = looksOf(sumOf(g), card)
            for (const it of faults) bad.add(`level ${String(level)} ${when}: ${it}`, n.id)
            places.add(still)
            // What the numbers are called is there all along, or not at all; but the food's own words may take the place of one.
            if (when.startsWith('at'))
              names.add(
                inkOf(sumOf(g))
                  .filter((t) => /^minutes/.test(t.words))
                  .map((t) => t.words)
                  .join(),
              )
          }
          // Where every round starts, and what comes of that.
          look('at 0')
          submit(g)
          look('after 0')
          g.press('Again')
          // Then every notch of each flask, or every amount, and what comes of the last.
          const last = n.ladder ? n.ladder.rungs - 1 : n.dueAt
          n.cultures.forEach((_, i) => {
            const { node } = g.key(
              n.ladder
                ? /how much/
                : n.cultures[1]
                  ? `Flask ${'AB'[i] ?? ''}: when it starts`
                  : /when it starts$/,
            )
            for (let k = 1; k <= last; k++) {
              node.dispatchEvent(
                new KeyboardEvent('keydown', {
                  key: n.ladder ? 'ArrowDown' : 'ArrowRight',
                  bubbles: true,
                }),
              )
              // Each of them in the windows that are looked at one by one, and some in the others.
              if (!slow && k % 3 && k < last) continue
              run(0.02)
              look(`at ${String(k)}`)
              // And of one that is as near as it can be.
              if (slow && n === first(level) && n.cultures.length === 1 && k === last - 5) {
                submit(g)
                look(`after ${String(k)}`)
                g.press('Again')
              }
            }
          })
          submit(g)
          look('after the last')
          g.game.stop()
          // It is laid out once for a round, so that nothing jumps.
          if (places.size > 1) bad.add(`level ${String(level)}: it moves`, n.id)
          if (names.size > 1) bad.add(`level ${String(level)}: its words come and go`, n.id)
        }
      expect(bad.list()).toEqual([])
    })
})

it('CR-04: so it is in every window in between, whatever the round can come to', () => {
  const at = '10:00'
  const base = { at, got: 0, not: false, but: null, comes: null, letter: '', tint: '#8fd0d8' }
  const rules: Sum[] = [
    {
      ...base,
      start: '6.25',
      holds: 'million at 10:00',
      minutes: '270',
      wait: null,
      double: '90',
      need: '1,600',
    },
    {
      ...base,
      start: '400',
      holds: 'million to start',
      minutes: '270',
      wait: '90',
      double: '60',
      need: '1,600',
    },
    {
      ...base,
      start: '12.5',
      holds: 'million to start',
      minutes: '240',
      wait: null,
      double: '?',
      need: '320',
      letter: 'B',
    },
  ]
  const bad = new Faults()
  let seen = 0
  for (let w = 320; w <= 1240; w += 46)
    for (let h = 320; h <= 1000; h += 40) {
      if (w * h < 320 * 568) continue
      const window: Size = [w, h]
      const card = planOf(viewOf(window), shapeOf(...window)).sum
      rules.forEach((it) => {
        const type = typeOf(card, [it], at)
        for (const more of [
          {},
          {
            comes: { text: '204,800', about: false, seen: 1 },
            but: SIGN.low('about 3,200'),
          },
          { comes: { text: '1,510', about: true, seen: 1 }, but: SIGN.low('1,280') },
          {
            comes: { text: it.start, about: false, seen: 1 },
            not: true,
            but: SIGN.asleep(it.start),
          },
        ]) {
          const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          box.innerHTML = sum(card, { ...it, ...more }, type)
          seen++
          for (const fault of looksOf(box, card).faults)
            bad.add(
              fault,
              `${window.join(' by ')} with ${it.minutes}${it.wait ? ` − ${it.wait}` : ''} over ${it.double}`,
            )
        }
      })
    }
  expect(seen).toBeGreaterThan(2000)
  expect(bad.list()).toEqual([])
})

describe('CR-01: the glass has what is needed in gold, and how many up its side', () => {
  for (const window of ALL)
    it(`in a window of ${window.join(' by ')}`, () => {
      for (const level of LEVELS)
        for (const n of some(level, 0)) {
          const g = start(n, {}, window)
          const g1 = glassIn(window, n)
          const f = (v: number): string => String(Math.round(v * 10) / 10)
          const side = ink(g).filter((t) => t.spot[0] + t.spot[2] < g1.left && !t.on)
          // Nothing, half of it and all of it, each at its own height.
          for (const [part, fill] of [
            [0, PALE],
            [0.5, PALE],
            [1, GOLD],
          ] as const) {
            const it = side.filter(
              (t) =>
                t.words === written(n.need * part) &&
                Math.abs(t.spot[1] + t.spot[3] / 2 - g1.y(n.need * part)) < 1.5,
            )
            expect(
              it.map((t) => t.fill),
              `${String(part)} of ${n.id}`,
            ).toEqual([fill])
          }
          // The dashed line at what is needed, the upright one at when they are due, and a dot where they meet.
          const gold = [...layer(g, 'art').querySelectorAll('[stroke], [fill]')].filter((el) =>
            [el.getAttribute('stroke'), el.getAttribute('fill')].includes(GOLD),
          )
          const [right, high] = [f(g1.x(n.dueAt)), f(g1.y(n.need))]
          const line = gold.find((el) => el.getAttribute('d') === `M${f(g1.left)} ${high}H${right}`)
          expect(line?.getAttribute('stroke-dasharray')).toBeTruthy()
          expect(
            gold.some(
              (el) => el.getAttribute('d') === `M${right} ${f(g1.y(g1.max))}V${f(g1.axis)}`,
            ),
          ).toBe(true)
          const dots = gold.filter((el) => el.tagName.toLowerCase() === 'ellipse')
          expect(dots.map((el) => [el.getAttribute('cx'), el.getAttribute('cy')])).toEqual([
            [right, high],
          ])
          // The hatching begins an eighth over that, and stays on the graph.
          const hatched = layer(g, 'art').querySelector('#rich rect')
          const foot = Number(hatched?.getAttribute('y')) + Number(hatched?.getAttribute('height'))
          expect(foot).toBeCloseTo(g1.y((n.need * 9) / 8), 0)
          g.game.stop()
        }
    })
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
      for (let k = 0; k <= n.dueAt; k++) {
        const times = ink(g).filter((t) => /^\d+:\d\d$/.test(t.words))
        const own = times.find((t) => t.words === clock(timeAt(n, k)) && t.fill === GOLD)
        if (!own) throw new Error(`no ${clock(timeAt(n, k))}`)
        const row = times.filter((t) => Math.abs(t.spot[1] - own.spot[1]) < 3 && t !== own)
        // With the pill that is round it.
        expect(own.on?.spot[2]).toBeCloseTo(own.spot[2] + own.size * 0.95, 0)
        for (const t of row)
          expect(clash(roomOf(own), t.spot), `${t.words} at ${window.join(' by ')}`).toBe(false)
        g.key(/when it starts$/).node.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
        )
        run(0.04)
      }
      g.game.stop()
    }
})

describe('CR-04, CR-02: the bar says how long it has, as fully as there is room for', () => {
  for (const window of ALL)
    it(`in a window of ${window.join(' by ')}`, () => {
      const p = planOf(viewOf(window), shapeOf(...window))
      const bad = new Faults()
      for (const level of LEVELS)
        for (const n of some(level, 0)) {
          const g1 = glassOf(p, n)
          const g = start(n, {}, window)
          for (let k = 0; k <= (n.ladder ? 0 : n.dueAt); k++) {
            const id = `${n.id} at ${String(k)}`
            const minutes = String((n.dueAt - k) * n.notch)
            const all = ink(g)
            const bars = all.filter(
              (t) =>
                t.on?.fill === MINUTES &&
                g1.rails.some((y) => t.spot[1] > y - 4 && t.spot[1] < y + RAIL),
            )
            if (bars.length !== n.cultures.length)
              bad.add(`level ${String(level)}: ${String(bars.length)} bars`, id)
            for (const t of bars) {
              const ways = SIGN.bar((n.dueAt - k) * n.notch, clock(n.due))
              if (!ways.includes(t.words) || !t.words.startsWith(minutes))
                bad.add(`level ${String(level)}: it says ${t.words}`, id)
              const [x, y, w, h] = roomOf(t)
              // On the glass's own width, and beside the flask, not under it.
              if (!within([x, y, w, h], { ...g1.box, h: p.wall.h }))
                bad.add(`level ${String(level)}: off the glass`, id)
              const half = 33 * g1.flask
              if (clash([x, y, w, h], [g1.x(k) - half, y, 2 * half, h]))
                bad.add(`level ${String(level)}: flask on ${t.words}`, id)
              // Nothing longer would have gone between the flask and when they are due.
              const room = g1.right - g1.x(k) - 34 * g1.flask - 3
              const next = ways[ways.indexOf(t.words) - 1]
              if (next && wideOf(next, t.size) + t.size * 0.8 < room - 3)
                bad.add(`level ${String(level)}: ${t.words} where ${next} would go`, id)
            }
            for (const it of touching(all)) bad.add(`level ${String(level)}: ${it}`, id)
            for (const key of g.all(/when it starts$/))
              key.node.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
              )
            run(0.04)
          }
          g.game.stop()
        }
      expect(bad.list()).toEqual([])
    })
})

// ── each number and its dot ──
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
    Array.from({ length: Math.floor(n.dueAt / c.double) }, (_, k) => ({
      ...spotted(g, i, n.dueAt - (k + 1) * c.double, n.need / 2 ** (k + 1)),
      words: written(n.need / 2 ** (k + 1)),
      held: false,
    })),
  )

describe('CR-47: no number is nearer another dot than its own, nor on what is needed', () => {
  for (const window of SEEN)
    it(`in a window of ${window.join(' by ')}`, () => {
      const bad: string[] = []
      let shown = 0
      for (const level of LEVELS)
        ROUNDS.pool(level).forEach((n, k) => {
          const g = glassIn(window, n)
          // The room that is kept round what is needed.
          const arm = Math.max(10, Math.min(15, g.box.h / 18)) * 1.05 + 2.1
          const [left, top] = [g.x(n.dueAt) - arm, g.y((n.need * 9) / 8) - 2]
          const bracket: Spot = [left, top, 2 * arm, (n.need / 4) * g.u + 4]
          settings(n).forEach((set, j) => {
            // At level 4 there are a hundred ways to set each.
            if (level === 4 && (j + k) % 29) return
            const dots = n.cultures.map((_, i) =>
              Array.from({ length: n.dueAt + 1 }, (_1, t) => t)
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
              // On the narrowest phones a thin line may be what says whose it is.
              !(it.stem && window[0] <= 360) &&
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
          .map((k) => ({ notch: n.dueAt - k * double, value: n.need / 2 ** k }))
          .filter((m) => m.notch >= 0)
        const g = start(n, { at: [n.dueAt - 1], marks: [marks] }, window)
        const all = [...(g.root.getElementById('art')?.querySelectorAll('*') ?? [])]
        const said = [...(n.yesterday?.readings.map(String) ?? []), 'same cells, yesterday']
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

describe('CR-45, CR-46: the goal, what is asked and the result fit on their card', () => {
  /** So that every kind of result is read, the longest ones too. */
  const ENDS: Readonly<Record<Level, readonly (readonly number[])[]>> = {
    1: [[0], [6], [4]],
    2: [[0], [4], [3]],
    3: [[0], [6]],
    4: [
      [4, 2],
      [4, 0],
      [0, 0],
      [5, 1],
      [3, 3],
      [2, 2],
    ],
    5: [[0], [7]],
  }
  for (const [window, safe] of WITH_NOTCHES)
    it(`in a window of ${window.join(' by ')}${safe === NONE ? '' : ', less its edges'}`, () => {
      const v = viewOf(window, safe)
      const p = planOf(v, shapeOf(...window))
      // In the window's own pixels, as the frame draws it.
      const px = (b: Rect): Rect => ({
        x: (b.x - v.left) / v.dp,
        y: (b.y - v.top) / v.dp,
        w: b.w / v.dp,
        h: b.h / v.dp,
      })
      const [card, say] = [px(p.board), px(p.say)]
      const { x, y, r: r1 } = p.board.face
      const face = px({ x: x - r1, y: y - r1, w: 2 * r1, h: 2 * r1 })
      const bad = new Faults()
      for (const level of LEVELS) {
        for (const n of some(level, 1)) {
          const ends = n === first(level) ? ENDS[level] : [n.cultures.map(() => 0)]
          for (const end of ends) {
            const g = start(
              n,
              n.ladder ? { at: [0], rung: end[0] ?? 0 } : { at: end },
              window,
              safe,
            )
            const look = (when: string): void => {
              const all = [...inkOf(layer(g, 'goal')), ...inkOf(layer(g, 'line'))]
              const id = `${n.id} at ${end.join()} ${when}`
              if (!all.length) bad.add('nothing there', id)
              for (const t of all) {
                if (!within(roomOf(t), card) || !within(hung(t), card))
                  bad.add(
                    `${t.words} is off the card`,
                    id,
                    Math.max(over(roomOf(t), card), over(hung(t), card)),
                  )
                if (!within(t.spot, say))
                  bad.add(`${t.words} is past the room for it`, id, over(t.spot, say))
                if (clash(roomOf(t), [face.x, face.y, face.w, face.h]))
                  bad.add(`${t.words} on her face`, id)
                if (t.size < 13.99) bad.add(`${t.words} only ${t.size.toFixed(1)} high`, id)
                for (const key of g.all(/^(Learn how|For real\?|Submit|Next|Again)$/))
                  if (clash(roomOf(t), [key.x, key.y, key.w, key.h]))
                    bad.add(`${t.words} under ${key.node.getAttribute('aria-label') ?? ''}`, id)
              }
              for (const it of touching(all)) bad.add(it, id)
            }
            look('before')
            submit(g)
            look('after')
            g.game.stop()
          }
        }
      }
      expect(bad.list()).toEqual([])
    })
})

describe('CR-57: what each button says fits on it', () => {
  for (const window of ALL)
    it(`in a window of ${window.join(' by ')}`, () => {
      const v = viewOf(window)
      const p = planOf(v, shapeOf(...window))
      const bad = new Faults()
      const g = start(first(1), {}, window)
      const look = (names: readonly string[]): void => {
        const all = inkOf(layer(g, 'ui'))
        for (const [name, b] of Object.entries({ ...p.buttons, forReal: p.forReal })) {
          const says = LABEL[name as keyof typeof LABEL]
          if (!names.includes(says)) continue
          const it = all.find((t) => t.words === says)
          if (!it) {
            bad.add(`${says} is not there`, '')
            continue
          }
          const on = { x: b.x / v.dp, y: b.y / v.dp, w: b.w / v.dp, h: b.h / v.dp }
          // Its edge is 1.3 thick on the inside.
          const past = over(it.spot, on) + 3
          if (past > 0) bad.add(`${says} is past its button`, `${it.size.toFixed(1)} high`, past)
          if (it.size < 13.99) bad.add(`${says} only ${it.size.toFixed(1)} high`, '')
        }
      }
      look([LABEL.submit, LABEL.learnHow, LABEL.forReal])
      submit(g)
      look([LABEL.again, LABEL.next, LABEL.learnHow, LABEL.forReal])
      g.game.stop()
      expect(bad.list()).toEqual([])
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
              e.tie?.[1] ?? spotted(g, e.i ?? 0, n.dueAt, cells(n, e.i ?? 0, set, n.dueAt))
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

  it('CR-57: “too many” makes way for a curve, tonight’s or the last try’s', () => {
    let away = 0
    const cases: { window: Size; n: Night; set: Setting }[] = []
    for (const window of SEEN)
      for (const level of LEVELS)
        for (const n of some(level, 9)) {
          const g = glassIn(window, n)
          const words = richSpot(g)
          // As many of its words as there is room for.
          const fits = SIGN.rich.filter((t) => wideOf(t, 14) <= g.right - g.left - 12)
          expect(richWords(g)).toBe(fits[0] ?? '')
          settings(n).forEach((set, j) => {
            if (level === 4 && j % 11) return
            const over = n.cultures.some((_, i) =>
              Array.from({ length: 600 }, (_1, k) => (n.dueAt * k) / 600)
                .filter((t) => t >= (set.at[i] ?? 0))
                .some((t) => edge(words, spotted(g, i, t, cells(n, i, set, t))) === 0),
            )
            if (!over) return
            away++
            if (level < 3 && !cases.some((c) => c.window === window)) cases.push({ window, n, set })
            expect(makesWay(g, n, set, null, []), n.id).toBe(true)
            expect(makesWay(g, n, null, set, []), n.id).toBe(true)
          })
          expect(makesWay(g, n, null, null, [])).toBe(false)
        }
    expect(away).toBeGreaterThan(20)
    // And so it is drawn.
    expect(cases.length).toBeGreaterThan(3)
    for (const { window, n, set } of cases) {
      const g = start(n, set, window)
      const says = richWords(glassIn(window, n))
      const there = () => ink(g).some((t) => t.words === says)
      expect(there(), window.join(' by ')).toBe(true)
      submit(g)
      expect(there(), window.join(' by ')).toBe(false)
      g.press('Again')
      expect(there(), window.join(' by ')).toBe(false)
      g.game.stop()
    }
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
