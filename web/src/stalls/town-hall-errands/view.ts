// The Harvest Festival up close (specs/stalls/w04-town-hall-errands.md): who is coming, a purse of coins, a market and a lawn.
// The player buys and invites until everybody will have a seat and enough pie, and then everybody comes.
import { CAST } from '../../places/cogsworth/cast.js'
import { box } from '../../town-games/draw.ts'
import type { Finger, Key, Point } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { BROWN, EDGE, loadArt, wareArt, words } from './art.ts'
import { loadCard, purseCard, shelfCard, wareCard, tagOf as tagsOf, whoCard } from './cards.ts'
import { at } from './folk.ts'
import { gates, lawnArt } from './gates.ts'
import { room } from './hall.ts'
import { boxOf, nearest, place, TAG, thingsOf, type Placed, type Thing } from './lawn.ts'
import { art } from './lessons.ts'
import { plan, spots, type Plan as Spots1, type Spots } from './plan.ts'
import { PICTURES } from './real.ts'
import { costOf, isRight, judge, NOTHING, ROUNDS, type Festival, type Plan } from './rounds.ts'
import {
  CANT,
  CHANGE,
  footOf,
  LABEL,
  LESSONS,
  NAME,
  OPENING,
  openingOf,
  REAL,
  RESULT,
  wareName,
} from './words.ts'

/** The lawn has room for so many things, and so many loads of guests. */
export const MOST = { things: 22, loads: 9 } as const
const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)

/** What was kept of a round, where it is something that can have been made in it. */
export function read(work: unknown, f: Festival): Plan | null {
  if (typeof work !== 'object' || work === null) return null
  const { buy, ask } = work as { buy?: unknown; ask?: unknown }
  const counts = (x: unknown, n: number): x is number[] =>
    Array.isArray(x) && x.length === n && x.every((v) => Number.isInteger(v) && v >= 0)
  if (!counts(buy, NOTHING.buy.length) || !counts(ask, NOTHING.ask.length)) return null
  const p = { buy, ask }
  const fits =
    costOf(f, p) <= f.purse &&
    buy.every((n, i) => n === 0 || (f.job !== 'invite' && f.wares[i] !== undefined)) &&
    ask.every((n, i) => n <= (f.loads[i]?.wait ?? 0)) &&
    thingsOf(f, p).length <= MOST.things &&
    sum(ask) <= MOST.loads
  return fits ? p : null
}

/** What a finger holds: something from the market, a load of guests, or something that is on the lawn already. */
type Held = { readonly from: Thing; readonly back: boolean; at: Point; moved: boolean }

function make(shop: Shop): ShopGame<Festival> {
  const { stage } = shop
  const playG = stage.group()
  const layer = (): SVGGElement => stage.group(playG)
  const [grassG, goodsG, cardsG, noteG, heldG] = [
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
  ] as const
  const show = gates(shop, stage.group())

  let round: Festival | null = null
  let made: Plan = NOTHING
  let ended = false
  /** What was submitted, where it wasn't right: it is there to be changed (HF-23). */
  let missed: Plan | null = null
  let held: Held | null = null
  /** Why something couldn't be done, and for how long it is still to be read. */
  let note = { text: '', left: 0 }
  /** What was put there last, and how long ago: it grows into its place. */
  let fresh = { i: -1, t: 1 }
  let on: Placed[] = []

  const now = (): Festival => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (): Spots1 => plan(shop.at(), now().job)
  const places = (): Spots =>
    spots(
      p(),
      // A table is as wide as its chairs, and a pie isn't.
      now().wares.map((w) => (w.need === 'pie' ? 7.5 : Math.max(7, w.size + 3.5))),
      now().loads.length,
    )
  const left = (): number => now().purse - costOf(now(), made)
  const waits = (i: number): number => (now().loads[i]?.wait ?? 0) - (made.ask[i] ?? 0)
  const can = (): boolean => shop.live() && round !== null && !ended

  // ── drawing ──
  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  const artOf = (t: Thing): string => {
    const f = now()
    const [w, l] = [f.wares[t.ware ?? -1], f.loads[t.load ?? -1]]
    return w ? wareArt(w).svg : l ? loadArt(l, (t.load ?? 0) * 4).svg : ''
  }
  function tagOf(q: Placed): string {
    const w = now().wares[q.ware ?? -1]
    if (!q.tag || !w) return ''
    // Where nothing is for sale it says how much there is of it.
    const text = now().job === 'invite' ? wareName(w) : LABEL.here
    const size = Math.min(26, Math.max(17, p().small / q.k))
    const wide = widthOf(text, size, 700) + 16
    const y = -q.h + TAG - 4
    return (
      box(-wide / 2, y - size * 0.95, wide, size * 1.3, 8, { fill: '#fff', ink: EDGE, w: 2.4 }) +
      words(0, y, size, text, BROWN, 'middle')
    )
  }
  function drawGoods(): void {
    on = place(now(), thingsOf(now(), made), p().lawn)
    put(
      goodsG,
      on
        .map((q, i) => {
          const away = held?.back && held.moved && i === heldAt
          const k = q.k * (i === fresh.i ? 0.6 + 0.4 * Math.min(1, fresh.t) : 1)
          return `<g opacity="${away ? '.3' : '1'}">${at(q.x, q.y, artOf(q) + tagOf(q), k)}</g>`
        })
        .join(''),
    )
  }
  let heldAt = -1
  function drawNote(): void {
    const { lawn, small, dp } = p()
    const empty = on.length === 0 && !held?.moved
    const text = note.text || (empty ? (now().job === 'both' ? LABEL.bothHere : LABEL.buyHere) : '')
    if (!text) {
      put(noteG, '')
      return
    }
    const size = Math.min(
      small * 1.1,
      ((lawn.w - 50) * small) / Math.max(1, widthOf(text, small, 700)),
    )
    const [w, h] = [widthOf(text, size, 700) + 32, size * 1.7]
    const y = note.text ? lawn.y + lawn.h - h - 8 * dp : lawn.y + (lawn.h - h) / 2
    const x = lawn.x + lawn.w / 2
    put(
      noteG,
      box(x - w / 2, y, w, h, 12, {
        fill: note.text ? NOTED.fill : '#fffdf6',
        ink: note.text ? NOTED.ink : '#6aa84f',
        w: 3,
      }) + words(x, y + size * 1.2, size, text, BROWN, 'middle'),
    )
  }
  function drawHeld(): void {
    const h = held?.moved ? held : null
    heldG.style.display = h ? '' : 'none'
    if (!h) return
    put(heldG, artOf(h.from))
    const k = Math.max(0.5, on[0]?.k ?? 0.8)
    heldG.setAttribute(
      'transform',
      `translate(${h.at.x.toFixed(1)} ${(h.at.y + 34 * k).toFixed(1)}) scale(${k.toFixed(3)})`,
    )
  }
  function draw(): void {
    if (!round || ended) return
    const f = round
    const l = p()
    const s = places()
    const letters = tagsOf(f.wares, s.wares, l)
    put(grassG, lawnArt(l.lawn))
    drawGoods()
    put(
      cardsG,
      whoCard(f, l) +
        purseCard(left(), f.purse, l) +
        shelfCard(f, l) +
        s.wares
          .map((r, i) => {
            const w = f.wares[i]
            return w ? wareCard(w, r, letters, w.cost <= left()) : ''
          })
          .join('') +
        s.loads
          .map((r, i) => {
            const load = f.loads[i]
            return load ? loadCard(load, i, waits(i), r, l) : ''
          })
          .join(''),
    )
    drawNote()
    drawHeld()
    placeKeys()
    stage.wake()
  }

  // ── keys ──
  const buyKeys: Key[] = NOTHING.buy.map((_, i) =>
    stage.key('', () => {
      add({ ware: i, own: true })
    }),
  )
  const askKeys: Key[] = NOTHING.ask.map((_, i) =>
    stage.key('', () => {
      add({ load: i, own: true })
    }),
  )
  const backKeys: Key[] = Array.from({ length: MOST.things }, (_, i) =>
    stage.key('', () => {
      const q = on.filter((t) => t.own)[i]
      if (q) takeBack(q)
    }),
  )
  function placeKeys(): void {
    const f = now()
    const live = can()
    const s = live ? places() : { wares: [], loads: [] }
    const set = (key: Key, r: Rect | undefined, name: string): void => {
      key.node.hidden = !r
      key.on(r !== undefined)
      if (!r) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(name)
    }
    buyKeys.forEach((key, i) => {
      const w = f.wares[i]
      set(key, w && s.wares[i], w ? NAME.buy(w) : '')
    })
    askKeys.forEach((key, i) => {
      const l = f.loads[i]
      set(key, l && s.loads[i], l ? NAME.invite(l) : '')
    })
    const own = live ? on.filter((q) => q.own) : []
    backKeys.forEach((key, i) => {
      const q = own[i]
      set(key, q && boxOf(q), q ? nameBack(q) : '')
    })
  }
  function nameBack(t: Thing): string {
    const [w, l] = [now().wares[t.ware ?? -1], now().loads[t.load ?? -1]]
    return w ? NAME.back(w) : l ? NAME.home(l) : ''
  }

  // ── moves ──
  function tell(text: string): void {
    note = { text, left: text ? 3 : 0 }
    drawNote()
    stage.wake()
  }
  /** It can't be done, and why. */
  function no(text: string): void {
    shop.play('creak')
    tell(text)
    shop.say(text)
  }
  function set(next: Plan): void {
    made = next
    note = { text: '', left: 0 }
    draw()
    shop.changed()
    shop.say(NAME.holds(now(), made))
  }
  const plus = (all: readonly number[], i: number | undefined, by: number): number[] =>
    all.map((n, j) => (j === i ? n + by : n))
  function add(t: Thing): void {
    if (!can()) return
    const f = now()
    const [w, l] = [f.wares[t.ware ?? -1], f.loads[t.load ?? -1]]
    if (!w && !l) return
    shop.begun()
    if (w && w.cost > left()) return no(CANT.dear(w.cost, left()))
    if (l && waits(t.load ?? 0) < 1) return no(CANT.coming)
    if (on.length >= MOST.things || (l && sum(made.ask) >= MOST.loads)) return no(CANT.room)
    const next = { buy: plus(made.buy, t.ware, 1), ask: plus(made.ask, t.load, 1) }
    const all = thingsOf(f, next)
    fresh = {
      i: all.findLastIndex((q) => q.own && q.ware === t.ware && q.load === t.load),
      t: shop.calm ? 1 : 0,
    }
    if (w) {
      shop.play('coin')
      shop.play(w.need === 'pie' ? 'cake' : 'thump')
    } else shop.play('patter')
    set(next)
  }
  function takeBack(t: Thing): void {
    if (!can()) return
    if (!t.own) {
      no(CANT.stays)
      return
    }
    fresh = { i: -1, t: 1 }
    shop.play('back')
    set({ buy: plus(made.buy, t.ware, -1), ask: plus(made.ask, t.load, -1) })
  }
  const inside = (r: Rect, a: Point, by = 0): boolean =>
    a.x >= r.x - by && a.x <= r.x + r.w + by && a.y >= r.y - by && a.y <= r.y + r.h + by
  const finger: Finger = {
    down(a) {
      held = null
      if (!can()) return
      const s = places()
      const ware = s.wares.findIndex((r) => inside(r, a, 4))
      const load = s.loads.findIndex((r) => inside(r, a, 4))
      if (ware >= 0) held = { from: { ware, own: true }, back: false, at: a, moved: false }
      else if (load >= 0) held = { from: { load, own: true }, back: false, at: a, moved: false }
      else {
        const q = nearest(on, a, 14 * p().dp)
        if (q) {
          held = { from: q, back: true, at: a, moved: false }
          heldAt = on.indexOf(q)
        }
      }
    },
    move(a) {
      // What was there already doesn't move.
      if (!held?.from.own) return
      const starts = !held.moved
      held = { ...held, at: a, moved: true }
      if (starts) {
        shop.play('lift')
        shop.begun()
        note = { text: '', left: 0 }
        drawGoods()
        drawNote()
      }
      drawHeld()
    },
    up(a, far) {
      const h = held
      held = null
      if (!can() || !h) {
        drawHeld()
        return
      }
      const over = inside(p().lawn, a, 10 * p().dp)
      if (!h.moved) {
        // What a drag leaves when the window changes under it is no tap.
        if (far && h.from.own) return
        if (h.back) takeBack(h.from)
        else add(h.from)
        return
      }
      if (h.back && !over) takeBack(h.from)
      else if (!h.back && over) add(h.from)
      else shop.play('back')
      draw()
    },
    cancel() {
      if (!held) return
      held = null
      draw()
    },
  }

  return {
    begin(next, was) {
      round = next
      made = read(was, next) ?? NOTHING
      ended = false
      missed = held = null
      note = { text: '', left: 0 }
      fresh = { i: -1, t: 1 }
      show.clear()
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () =>
      round
        ? [NAME.story(round), sum(made.buy) + sum(made.ask) ? NAME.holds(round, made) : '']
            .filter(Boolean)
            .join(' ')
        : '',
    work: () => made,
    // Somebody has to come, and something has to be done for them.
    ready: () => round !== null && (round.job === 'shop' ? sum(made.buy) : sum(made.ask)) > 0,
    again: () => missed,
    submit(): Judged {
      const f = now()
      const how = judge(f, made)
      held = null
      ended = true
      missed = isRight(how) ? null : made
      // Its things have done their work: the gates draw what is left of them.
      for (const g of [grassG, goodsG, cardsG, noteG]) put(g, '')
      drawHeld()
      const steps = show.steps(f, made)
      placeKeys()
      return {
        right: isRight(how),
        line: RESULT[how],
        steps,
        told: NAME.end(f, made),
        ...(isRight(how) ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      if (ended) {
        placeKeys()
        show.draw()
      } else draw()
    },
    frame(dt) {
      if (!round || ended) return false
      let more = false
      if (fresh.t < 1) {
        fresh = { ...fresh, t: Math.min(1, fresh.t + dt * 7) }
        drawGoods()
        more = true
      }
      if (note.left > 0) {
        note = note.left > dt ? { ...note, left: note.left - dt } : { text: '', left: 0 }
        if (!note.left) drawNote()
        more = true
      }
      return more
    },
    hint() {
      if (!round || held || thingsOf(round, made).some((t) => t.own)) return null
      const s = places()
      const r = s.wares[0] ?? s.loads[0]
      const { lawn } = p()
      if (!r) return null
      return [
        { x: r.x + r.w / 2, y: r.y + r.h * 0.35 },
        { x: lawn.x + lawn.w / 2, y: lawn.y + lawn.h * 0.7 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}
const NOTED = { fill: '#ffe9d2', ink: '#d2741c' } as const

export const FESTIVAL: Kind<Festival> = {
  name: 'Harvest Festival',
  keeper: ['maryam', 'Maryam'],
  cast: CAST,
  opening: OPENING,
  stays: true,
  reads: (f, work) => read(work, f) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    title: REAL.title,
    panels: REAL.cards.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })),
    foot: REAL.foot,
  },
  room,
  make,
}
