// What is seen of Town Hall Errands before Submit: its cards, its lawn and its pad (specs/stalls/w04-town-hall-errands.md §2).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Layout, Rect } from '../../src/stalls/shop/kind.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import { cardArt } from '../../src/stalls/town-hall-errands/cards.ts'
import * as part from '../../src/stalls/town-hall-errands/open.ts'
import { lettersOf, lines, pressesOf, type Open } from '../../src/stalls/town-hall-errands/pad.ts'
import { picture, wantedPic } from '../../src/stalls/town-hall-errands/pictures.ts'
import { lineOf, mostLines, plan } from '../../src/stalls/town-hall-errands/plan.ts'
import { rightOf, ROUNDS, type Errand, type Op } from '../../src/stalls/town-hall-errands/rounds.ts'
import { lotsOf, sceneOf, SHOWN } from '../../src/stalls/town-hall-errands/stand.ts'
import {
  bringIn,
  choose,
  NOTHING,
  pickOne,
  rowsOf,
  totalOf,
  type Row,
  type Work,
} from '../../src/stalls/town-hall-errands/tally.ts'
import { ERRANDS } from '../../src/stalls/town-hall-errands/view.ts'
import { HERE, jobOf } from '../../src/stalls/town-hall-errands/words.ts'
import { backKey, cardKey, first, needed, solve } from '../errand-hands.ts'
import {
  kept,
  letters,
  open,
  run,
  setUp,
  tidy,
  wideOf,
  WINDOWS,
  type Stand,
} from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const drawing = (svg: string): Element => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  g.innerHTML = svg
  return g
}
const some = (level: Level, fits: (e: Errand) => boolean): Errand => {
  const e = ROUNDS.pool(level).find(fits)
  if (!e) throw new Error('no such round')
  return e
}
const ALL = LEVELS.flatMap((l) => ROUNDS.pool(l))
/** One errand of every sort: what is wanted, how they come, and how many cards there are. */
const SORTS = [
  ...new Map(
    ALL.map((e) => [[e.kind, e.ask, e.cards.map((c) => c.what).join()].join(' '), e]),
  ).values(),
]
/** The window as the frame gives it to the shop. */
function layoutOf(window: readonly [number, number]): Layout {
  let at: Layout | null = null
  const spy = {
    open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) =>
      openShop(box, host, {
        ...ERRANDS,
        room: (l) => {
          at = l
          return ''
        },
      }),
  }
  open(spy, { window }).game.stop()
  if (!at) throw new Error('no window')
  return at
}
/** Brings in the cards in an order, with the first signs that a list has for the lines. */
function made(e: Errand, order: readonly number[], ops: readonly Op[]): Work {
  let w = NOTHING
  let i = 0
  for (const card of order) {
    w = bringIn(e, w, card)
    for (let r = rowsOf(e, w).at(-1); r?.goes === null; r = rowsOf(e, w).at(-1)) {
      const op = ops[i++ % ops.length] ?? '+'
      w = r.op ? pickOne(e, w, r, 'more') : choose(e, w, r, op)
      if (i > 30) return w
    }
  }
  return w
}
const apart = (a: Rect, b: Rect): boolean =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5
const within = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by

describe('the pictures (TE-02, TE-09)', () => {
  it('every card of every round has as many drawn on it as its numbers say', () => {
    const seen = new Set<string>()
    for (const e of ALL)
      for (const c of e.cards) {
        const key = [c.n, c.each, c.what, e.kind, e.come.way].join()
        if (seen.has(key)) continue
        seen.add(key)
        const p = picture(e, c, { w: 150, h: 77 })
        expect(p.svg.split('data-one').length - 1, key).toBe(c.n * (c.each ?? 1))
        expect(p.svg).not.toMatch(/NaN|undefined|Infinity/)
        expect(Math.min(p.w, p.h)).toBeGreaterThan(10)
      }
  })

  it('a card says its numbers bigger than its words, and each at the start of a row', () => {
    const wide = letters()
    for (const e of SORTS)
      for (const c of e.cards) {
        const g = drawing(cardArt(e, c, { x: 0, y: 0, w: 160, h: 170 }, 1.4, 'here'))
        const numbers = [...g.querySelectorAll('tspan')]
        expect(numbers.map((t) => t.textContent)).toEqual(
          c.each === null ? [String(c.n)] : [String(c.n), String(c.each)],
        )
        for (const t of numbers)
          expect(Number(t.getAttribute('font-size'))).toBeGreaterThan(
            1.2 * Number(t.parentElement!.getAttribute('font-size')),
          )
        for (const t of g.querySelectorAll('text'))
          expect(wideOf(t.textContent, Number(t.getAttribute('font-size')))).toBeLessThan(160)
      }
    wide()
  })

  it('the pad’s head shows one of a thing with as many places as it has, and the pig’s dish is empty', () => {
    for (const level of [2, 3, 4, 5] as const)
      for (const e of ROUNDS.pool(level)) {
        const drawn = drawing(wantedPic(e).svg).querySelectorAll('[data-one]')
        expect(drawn.length, e.id).toBe(e.ask === 'left' || e.kind === 'wagons' ? 0 : e.size)
        // It is never a number that could be the answer.
        expect(drawn.length).not.toBe(rightOf(e))
        if (e.ask === 'left') expect(wantedPic(e).svg).not.toMatch(/#f58a2c|#e8423a/)
      }
  })
})

describe('the lawn (TE-03, TE-04, TE-08 to TE-10)', () => {
  const at = layoutOfLater()
  /** Everybody who stands there: in the total, and in a ring. */
  const count = (e: Errand, w: Work) => {
    const { lawn, dp } = plan(at(), e)
    const s = sceneOf(e, lotsOf(e, w), lawn, dp)
    const rings = s.rings.map((r) =>
      s.folk.filter((o) => o.x > r.x && o.x < r.x + r.w && o.y > r.y && o.y < r.y + r.h + 1),
    )
    return { ...s, waits: rings.map((r) => r.length), stands: s.folk.length - rings.flat().length }
  }

  it('TE-09: has as many as the total, after every line of every sort of errand, right or not', () => {
    const PICTURES = ['size', 'songs', 'flags', 'kites', 'fewer']
    for (const e of SORTS)
      for (const ops of [['x', '+'], ['+', '-', 'x'], ['x', '/', '+'], ['-', '/'], ['x']] as const)
        for (const order of [needed(e), [...needed(e)].reverse(), e.cards.map((_, i) => i)]) {
          const w = made(e, order, ops)
          for (let k = 1; k <= w.in.length; k++) {
            const now = { in: w.in.slice(0, k) }
            const total = totalOf(e, now)
            if (total === null) continue
            const s = count(e, now)
            const last = rowsOf(e, now).at(-1)!
            expect(s.rings).toHaveLength(0)
            const alone = e.cards[now.in[0]!.card]!
            if (k === 1 && PICTURES.includes(alone.what)) {
              expect(s.props).toHaveLength(1)
              continue
            }
            // What was shared out stands there as it came out, whatever was picked of it.
            const all = last.op === '/' ? last.a : total
            expect(s.folk.length + (s.more?.n ?? 0), `${e.id} ${JSON.stringify(now)}`).toBe(all)
            expect(s.folk.length).toBe(Math.min(all, s.folk.length))
            if (last.op !== '/') expect(s.folk.length).toBe(Math.min(SHOWN, all))
            expect(new Set(s.folk.map((o) => o.name)).size).toBe(s.folk.length)
          }
        }
  })

  it('TE-04, TE-09: whoever’s line is open waits in a ring, and each card that waits for it too', () => {
    const e = first(5)
    let w = bringIn(e, NOTHING, 0)
    // The first card has the lawn to itself: five wagons with everybody in them.
    expect(count(e, w)).toMatchObject({ stands: 40, rings: [] })
    expect(count(e, w).props).toHaveLength(5)
    expect(count(e, w).folk.every((o) => o.pose === 'sit')).toBe(true)
    w = bringIn(e, w, 1)
    expect(count(e, w)).toMatchObject({ stands: 40, waits: [6] })
    w = choose(e, w, rowsOf(e, w)[0]!, 'x')
    expect(count(e, w)).toMatchObject({ stands: 40, waits: [6] })
    // The wagons are empty and gone.
    expect(count(e, w).props).toHaveLength(0)
    w = bringIn(e, w, 2)
    expect(count(e, w).waits).toHaveLength(2)
    w = choose(e, w, rowsOf(e, w)[1]!, '+')
    expect(count(e, w)).toMatchObject({ stands: 46 })
    w = choose(e, w, rowsOf(e, w)[2]!, '/')
    // TE-08: eleven tables stand full, and two people stand beside them.
    const s = count(e, w)
    expect(s.props).toHaveLength(11)
    expect(s.folk.filter((o) => o.pose === 'sit')).toHaveLength(44)
    expect(s.folk.filter((o) => o.pose === 'stand')).toHaveLength(2)
    expect(count(e, pickOne(e, w, rowsOf(e, w)[2]!, 'more')).folk).toEqual(s.folk)
  })

  it('TE-10: a mistake stands there as it is: 4 wagons + 6 is a crowd of 10', () => {
    const e = first(1)
    const w = made(e, [0], ['+'])
    expect(count(e, w)).toMatchObject({ stands: 10, props: [], more: null })
  })

  it('TE-09: more than sixty are on a sign, and the few left over of many are there to be seen', () => {
    const e = first(1)
    // 24 × 3 = 72.
    expect(count(e, made(e, [0, 1], ['x']))).toMatchObject({ stands: 60, more: { n: 12 } })
    const f = first(5)
    let w = made(f, [0, 1], ['x']) // 240
    expect(totalOf(f, w)).toBe(240)
    w = choose(f, w, rowsOf(f, w).at(-1)!, '+')
    expect(totalOf(f, w)).toBe(46)
    const g = first(4)
    const many = made(g, [0, 1], ['x']) // 42 × 8 = 336
    expect(count(g, many)).toMatchObject({ stands: 60, more: { n: 276 } })
  })

  it('TE-03: they are the same ones in the crowd as they were on their wagons', () => {
    const e = first(1)
    const on = count(e, bringIn(e, NOTHING, 0)).folk.map((o) => [o.name, o.who])
    expect(count(e, made(e, [0], ['x'])).folk.map((o) => [o.name, o.who])).toEqual(on)
    expect(
      count(e, made(e, [0, 1], ['x', '+']))
        .folk.slice(0, 24)
        .map((o) => [o.name, o.who]),
    ).toEqual(on)
  })

  it('TE-03, TE-04: they get there in about a second, and at once with reduce motion on', () => {
    const e = first(1)
    const spots = (g: Stand): string =>
      [...(g.root.querySelector('#art > g > g')?.querySelectorAll('g[transform]') ?? [])]
        .map((n) => n.getAttribute('transform'))
        .join()
    const moved = (calm: boolean): boolean => {
      const g = open(part, { window: WINDOWS.wide, calm, kept: kept(1, e.id) })
      const went = [cardKey(e, 0), 'Times', cardKey(e, 1), 'Plus', backKey(e, 0)].map((name) => {
        g.press(name)
        const was = spots(g)
        run(1.2)
        const is = spots(g)
        run(1)
        expect(spots(g)).toBe(is)
        return was !== is
      })
      expect(new Set(went).size).toBe(1)
      g.game.stop()
      return went[0] === true
    }
    expect(moved(false)).toBe(true)
    expect(moved(true)).toBe(false)
  })
})
/** The wide window's layout, worked out once and only when it is asked for. */
function layoutOfLater(): () => Layout {
  let at: Layout | null = null
  return () => (at ??= layoutOf(WINDOWS.wide))
}

describe('what is where (SH-30, SH-31)', () => {
  const ORDERS = (e: Errand): number[][] => {
    const all = e.cards.map((_, i) => i)
    const group = e.cards.findIndex((c) => c.each !== null)
    // The longest tally there is: what comes in groups isn't the first card.
    return [
      all,
      [...all].reverse(),
      [...all.filter((i) => i !== group), ...(group < 0 ? [] : [group])],
    ]
  }

  it('nothing lies on anything else, for every sort of errand, however long its tally', () => {
    for (const window of [...Object.values(WINDOWS), [667, 375]] as const) {
      const l = layoutOf(window)
      const { play, corner, view } = l
      for (const e of SORTS) {
        const { cards, lawn, pad, dp } = plan(l, e)
        const name = `${String(window)} ${e.id}`
        const parts = [...cards, lawn, pad.all]
        for (const [i, a] of parts.entries()) {
          expect(within(a, play), name).toBe(true)
          for (const b of parts.slice(i + 1)) expect(apart(a, b), name).toBe(true)
        }
        for (const a of cards) expect(Math.min(a.w, a.h) / view.dp, name).toBeGreaterThanOrEqual(48)
        if (l.shape === 'wide') expect(apart(pad.all, corner), name).toBe(true)
        for (const order of ORDERS(e)) {
          const rows = rowsOf(e, made(e, order, ['x', '/', '+']))
          expect(rows.length).toBeLessThanOrEqual(mostLines(e))
          expect(lineOf(pad, rows.length, true) / view.dp, name).toBeGreaterThan(16.9)
          const outs = rows.flatMap((r, i): Open[] =>
            r.part === 'only'
              ? []
              : [
                  { i, show: 'signs' },
                  ...(r.out?.rest && r.part === 'op' ? [{ i, show: 'three' } as const] : []),
                ],
          )
          for (const out of outs) {
            const all = pressesOf(pad, rows, out, dp)
            const buttons = all.filter((q) => q.what !== 'line')
            for (const [i, q] of all.entries()) {
              expect(within(q.at, pad.all), `${name} ${JSON.stringify(q)}`).toBe(true)
              for (const z of all.slice(i + 1)) expect(apart(q.at, z.at), name).toBe(true)
            }
            for (const q of buttons)
              expect(Math.min(q.at.w, q.at.h) / view.dp, name).toBeGreaterThanOrEqual(48)
          }
        }
      }
    }
  })

  it('everybody on the lawn is on it, whole, and nobody in a ring is in another’s', () => {
    for (const window of [...Object.values(WINDOWS), [667, 375]] as const) {
      const l = layoutOf(window)
      for (const e of SORTS)
        for (const [ops, open] of [
          [['x', '+'], 0],
          [['x', '/'], 0],
          [['x', '+'], 1],
          [['x', '+'], 2],
        ] as const) {
          const all = e.cards.map((_, i) => i)
          let w = made(e, open ? all.slice(0, -open) : all, ops)
          for (const i of all) w = bringIn(e, w, i)
          const { lawn, dp } = plan(l, e)
          const s = sceneOf(e, lotsOf(e, w), lawn, dp)
          // The first card of all has the lawn to itself, and what holds them waits for those that came after it.
          const size = e.cards.findIndex((c) => c.what === 'size')
          const waits = open > 0 && size >= 0 && size < all.length - open ? 1 : 0
          expect(s.rings).toHaveLength(open - (open === all.length ? 1 : 0) + waits)
          for (const o of s.folk) {
            const high = (e.kind === 'crates' || e.kind === 'pies' ? 26 : 62) * o.k
            expect(
              within({ x: o.x - 9 * o.k, y: o.y - high, w: 18 * o.k, h: high }, lawn),
              `${String(window)} ${e.id} ${JSON.stringify(o)}`,
            ).toBe(true)
            expect(o.k).toBeGreaterThan(0.1)
          }
          s.rings.forEach((r, i) => {
            expect(within(r, lawn)).toBe(true)
            for (const z of s.rings.slice(i + 1)) expect(apart(r, z)).toBe(true)
            const main = s.folk.filter((o) => o.x < r.x)
            expect(main.every((o) => o.x + 10 * o.k <= r.x + 6)).toBe(true)
          })
          if (s.more) expect(within(s.more.at, lawn)).toBe(true)
        }
    }
  })

  it('TE-04: a tally’s lines are as big as the shortest one’s wherever the pad has the room', () => {
    for (const window of Object.values(WINDOWS)) {
      const l = layoutOf(window)
      for (const e of SORTS) {
        const { pad, dp } = plan(l, e)
        const name = `${String(window)} ${e.id}`
        const short = lineOf(pad, 2, true)
        for (let n = 1; n <= mostLines(e); n++)
          for (const open of [true, false]) {
            const h = lineOf(pad, n, open)
            const used = h * n + (open ? pad.panel : 0)
            expect(used, name).toBeLessThanOrEqual(pad.tally.h + 0.5)
            // Either that big, or nothing is left under it.
            expect(Math.min(short - h, pad.tally.h - used), name).toBeLessThan(0.5)
          }
        // In a square window every tally is, and in a tall one so is any of up to four lines once it is done.
        const size = (n: number, open: boolean): number => lettersOf(pad, n, open, dp)
        if (l.shape === 'square') expect(size(mostLines(e), true), name).toBe(size(2, true))
        if (l.shape === 'tall')
          expect(size(Math.min(4, mostLines(e)), false), name).toBe(size(2, true))
      }
    }
  })

  it('SH-31, TE-08: the longest tally can be read, with a number that went on, inside the pad in every window', () => {
    const e = some(5, (r) => r.spare !== null)
    const l = [...Object.values(WINDOWS), [667, 375]] as const
    for (const window of l) {
      const { pad, dp } = plan(layoutOf(window), e)
      const unit = layoutOf(window).view.dp
      const row = { k: 1, part: 'op', a: 999, b: 2, op: '/', keep: 'more', goes: 500 } as const
      const all: Row[] = Array.from({ length: mostLines(e) }, () => ({
        ...row,
        out: { n: 499, rest: 1 },
      }))
      const texts = [
        ...drawing(lines(e, pad, all, { i: 0, show: 'signs' }, 0, dp)).querySelectorAll('text'),
      ]
      expect(texts.filter((t) => t.textContent === '500')).toHaveLength(all.length - 1)
      for (const t of texts) {
        const size = Number(t.getAttribute('font-size'))
        expect(size / unit, `${String(window)} ${t.textContent}`).toBeGreaterThanOrEqual(13)
        const wide = wideOf(t.textContent, size) / (t.getAttribute('text-anchor') ? 2 : 1)
        expect(Number(t.getAttribute('x')) + wide).toBeLessThan(pad.all.x + pad.all.w)
      }
    }
  })

  it('SH-31: no letters are too small, at any time', () => {
    for (const window of Object.values(WINDOWS))
      for (const [level, e] of [
        [1, first(1)],
        [4, first(4)],
        [5, some(5, (r) => r.spare !== null && r.kind === 'crates')],
        [5, some(5, (r) => r.then?.op === '-' && r.kind === 'wagons' && r.spare !== null)],
      ] as const) {
        const g = open(part, { window, kept: kept(level, e.id) })
        const small = (): void => {
          const svg = g.root.getElementById('art')!
          const units = Number(svg.getAttribute('viewBox')?.split(' ')[2]) / window[0]
          for (const t of svg.querySelectorAll('text')) {
            // Things are drawn at a size of their own, and then made to fit.
            let k = 1
            for (let n: Element | null = t; n && n !== svg; n = n.parentElement)
              k *= Number(/scale\((-?[\d.]+)/.exec(n.getAttribute('transform') ?? '')?.[1] ?? 1)
            const size = (Number(t.getAttribute('font-size')) * k) / units
            expect(size, `${String(window)} ${e.id} ${t.textContent}`).toBeGreaterThan(12.9)
          }
        }
        small()
        // The longest tally there is, from the last card on.
        g.press(cardKey(e, e.cards.length - 1))
        run(0.6)
        small()
        g.press(backKey(e, e.cards.length - 1))
        solve(g, e)
        run(1.2)
        small()
        g.press('Submit')
        run(0.7)
        g.tap([window[0] / 2, window[1] / 2])
        run(0.1)
        small()
        g.game.stop()
      }
  }, 20_000)

  it('TE-01, TE-07: the pad has the job and an empty number, and says who it is for until somebody comes', () => {
    for (const e of [first(1), first(4), some(5, (r) => r.kind === 'pies' && r.ask === 'full')]) {
      const level = LEVELS.find((l) => ROUNDS.pool(l).includes(e))!
      const g = open(part, { window: WINDOWS.tall, kept: kept(level, e.id) })
      const flat = (t: string): string => t.replaceAll(' ', '')
      const [verb, thing, who] = jobOf(e)
      for (const t of [verb, thing, who, '?']) expect(flat(art(g))).toContain(flat(t))
      solve(g, e)
      expect(flat(art(g))).not.toContain(flat(who))
      expect(flat(art(g))).not.toContain('?')
      g.game.stop()
    }
  })

  it('TE-20: every empty lawn says where they go, and only the first round ever has an arrow to it', () => {
    const arrow = (g: Stand): boolean => markup(g).includes('fill="#2f7ec4" stroke="#0d4475"')
    const g = open(part, { window: WINDOWS.wide })
    run(0.3)
    expect(art(g)).toContain(HERE)
    expect(arrow(g)).toBe(true)
    // The hand goes from the first card to the lawn.
    expect(g.root.getElementById('ghost')?.innerHTML).not.toBe('')
    g.press(cardKey(first(1), 0))
    expect(art(g)).not.toContain(HERE)
    expect(arrow(g)).toBe(false)
    g.press(backKey(first(1), 0))
    run(0.3)
    expect(art(g)).toContain(HERE)
    expect(arrow(g)).toBe(false)
    // With reduce motion on the hand rests on the card's picture, clear of its words, and there is still only that arrow.
    for (const window of [...Object.values(WINDOWS), [667, 375]] as const) {
      const still = open(part, { window, calm: true })
      run(0.3)
      expect(arrow(still)).toBe(true)
      const ghost = still.root.getElementById('ghost')!
      expect(ghost.querySelectorAll(':scope > path')).toHaveLength(0)
      const [x = 0, y = 0] = [
        .../translate\(([-\d.]+) ([-\d.]+)\)/.exec(ghost.innerHTML)!.slice(1),
      ].map(Number)
      const card = still.key(cardKey(first(1), 0))
      const words = drawing(
        cardArt(first(1), first(1).cards[0]!, { x: 0, y: 0, w: card.w, h: card.h }, 1, 'here'),
      ).querySelector('text')!
      const top = card.y + Number(words.getAttribute('y')) - Number(words.getAttribute('font-size'))
      expect(x).toBeGreaterThan(card.x)
      expect(x).toBeLessThan(card.x + card.w)
      // Its finger is 20 over where it is put, and its wrist 32 under it, a little smaller.
      expect(y - 20.5 * 0.95).toBeGreaterThanOrEqual(card.y)
      expect(y + 32 * 0.95, String(window)).toBeLessThan(top + 4)
      still.game.stop()
    }
    const later = open(part, { window: WINDOWS.wide, kept: kept(1, first(1).id) })
    run(0.3)
    expect(art(later)).toContain(HERE)
    expect(arrow(later)).toBe(false)
  })
})
