// Garden Plots up close (specs/stalls/w04-garden-plots.md): a garden seen from above, trays of seedlings, and beds to be dug for
// them by pulling at a corner. What a result shows is in show.ts.
import { CAST } from '../../places/cogsworth/cast.js'
import { word } from '../../town-games/draw.ts'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { cap } from '../shop/look.ts'
import { bedBox, grown, holesIn, lawn, plot, spade, strings, strip, type Grid } from './garden.ts'
import { byFence } from './crossing.ts'
import { art } from './lessons.ts'
import { cornerOf, grip, planFor, type Plan } from './plan.ts'
import { parked, place, wagon } from './planter.ts'
import { PICTURES } from './real.ts'
import {
  complete,
  gathered,
  holes,
  inside,
  judge,
  lay,
  nothing,
  ONE,
  ROUNDS,
  same,
  type Bed,
  type Garden,
  type Work,
} from './rounds.ts'
import {
  board,
  card,
  cardsOn,
  doneTick,
  empty,
  growing,
  math,
  MOST,
  rowGrid,
  shelfBoard,
  shelfLabel,
  smallBed,
  tagged,
  trayAt,
} from './scene.ts'

import { makeShow, type Showing } from './show.ts'
import {
  footOf,
  LESSONS,
  LONG,
  LONG_HOW,
  resultOf,
  NAME,
  OPENING,
  openingOf,
  PLANT,
  REAL,
  times,
} from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const within = (r: Rect, a: Point, by = 0): boolean =>
  a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
const count = (x: unknown): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : null

/** What was kept, if it is something this round can have (SH-50). */
function read(was: unknown, g: Garden): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const o = was as Record<string, unknown>
  const bed = (x: unknown): Bed | null => {
    if (typeof x !== 'object' || x === null) return null
    const { rows, cols } = x as Record<string, unknown>
    const b = { rows: count(rows) ?? 0, cols: count(cols) ?? 0 }
    // A plot may stand up or lie down (GP-19): it was dug in one of the two.
    return inside(g.job === 'shelf' ? lay(b, g.plot) : b, g.plot) ? b : null
  }
  const list = (x: unknown): (Bed | null)[] | null => (Array.isArray(x) ? x.map(bed) : null)
  const whole = (x: (Bed | null)[] | null): Bed[] | null => (x?.every((b) => b !== null) ? x : null)
  const start = nothing(g)
  const beds = whole(list(o['beds']))
  const shelf = whole(list(o['shelf']))
  const fence = o['fence'] === null ? null : count(o['fence'])
  const on = Array.isArray(o['on']) ? (o['on'] as unknown[]) : null
  if (!beds || !shelf || !on || beds.length !== start.beds.length) return null
  if (on.length !== start.on.length || on.some((v) => typeof v !== 'boolean')) return null
  if (fence !== null && (!g.fence || fence >= g.trays.length)) return null
  if (shelf.length > (g.job === 'shelf' ? MOST : 0)) return null
  if (shelf.some((a, i) => holes(a) < 2 || shelf.some((b, j) => j < i && same(a, b)))) return null
  return { beds, fence, on: on as boolean[], shelf }
}

/** A finger on a bed's corner or on a tray. */
type Held =
  | {
      readonly what: 'bed'
      readonly i: number
      /** From the finger to the corner. */
      readonly dx: number
      readonly dy: number
      readonly was: Bed
      at: Point
      moved: boolean
    }
  | {
      readonly what: 'tray'
      readonly i: number
      readonly from: Rect
      start: Point
      at: Point
      moved: boolean
    }

/** How long the arrows at a spade go on asking to be pulled, in seconds. */
const CALLS = 9
/** GP-05: how long a tray and its spade go on answering a touch, in seconds. */
const ANSWER = 1.1

function make(shop: Shop): ShopGame<Garden> {
  const { stage } = shop
  const groups = (n: number, parent?: Element): SVGGElement[] =>
    Array.from({ length: n }, () => stage.group(parent))
  const [playG, showG] = groups(2) as [SVGGElement, SVGGElement]
  const [stripG, thingG] = groups(2, playG) as [SVGGElement, SVGGElement]
  /** Each plot: its soil, its bed, its tray, its number and math. The spades come over all of them. */
  const plots = groups(3, playG).map((g) => ({ g, parts: groups(4, g) }))
  const trayGs = groups(5, playG)
  const spadeGs = groups(3, playG)
  const [pressG, heldG] = groups(2, playG) as [SVGGElement, SVGGElement]
  const made = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element | undefined, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (!g || made.get(g) === key) return
    made.set(g, key)
    g.innerHTML = svg()
  }

  let round: Garden | null = null
  let work: Work = { beds: [], fence: null, on: [], shelf: [] }
  let q: Plan | null = null
  /** How far each bed has grown, on its way to the size it has. */
  let size: Bed[] = []
  let held: Held | null = null
  let picked: number | null = null
  /** Where each tray is on its way to and from the planter, from 0 to 1. */
  let ride: number[] = []
  /** A picture on its way to the shelf, or back to its own: which one, and how far. */
  let fly: { readonly to: number; readonly bed: Bed; readonly again: boolean; t: number } | null =
    null
  let called = 0
  /** GP-05: a tray that was touched, where, and how far its answer has come. */
  let nudge: { readonly i: number; readonly a: Point; t: number } | null = null
  let seed = 1
  let show: Showing | null = null
  let stale = false

  const now = (): Garden => {
    if (!round) throw new Error('no round')
    return round
  }
  const plan = (): Plan => (q ??= planFor(shop.at(), now()))
  const spot = (i: number): Plan['spots'][number] => {
    const s = plan().spots[i]
    if (!s) throw new Error('no such plot')
    return s
  }
  const bedOf = (i: number): Bed => work.beds[i] ?? ONE
  const live = (): boolean => shop.live() && round !== null && show === null

  // ── drawing ──
  /** Where the spade's grip is. */
  const corner = (i: number, b: Bed = size[i] ?? ONE): Point =>
    cornerOf(spot(i).plot, b, grip(plan(), spot(i).plot.c))
  function drawPlots(): void {
    const g = now()
    const q = plan()
    plots.forEach(({ parts: [soil, bed, tray, signs] }, i) => {
      const s = q.spots[i]
      const n = g.trays[i]
      if (!s || n === undefined || show) {
        for (const part of [soil, bed, tray, signs]) once(part, [], () => '')
        return
      }
      const { plot: p, block } = s
      const where = Object.values(p)
      const gone = work.fence === i
      once(soil, [...where, gone], () => (gone ? grown(p) : plot(p, i)))
      const b = bedOf(i)
      const { rows, cols } = size[i] ?? b
      once(bed, [...where, gone, rows, cols, b.rows, b.cols], () =>
        gone
          ? ''
          : bedBox(p, rows, cols) +
            holesIn(p, Math.min(rows, b.rows), Math.min(cols, b.cols)) +
            strings(p, b, q.size, q.off, { rows, cols }),
      )
      const up = held?.what === 'tray' && held.moved && held.i === i
      const lit = picked === i
      const r = block.tray
      const hop = nudge?.i === i && !shop.calm ? nudge : null
      once(tray, [...Object.values(r), n, seed + i, gone, up, lit, hop?.t], () => {
        if (gone || up) return empty(r, '#6fb24f')
        if (block.tag) {
          const y = hop ? Math.abs(Math.sin(hop.t * Math.PI * 2)) * (1 - hop.t) * 14 : 0
          return tagged({ ...r, y: r.y - y }, n, lit)
        }
        // They hop one after another, whoever was touched first.
        const high = (s: { x: number; y: number }): number => {
          if (!hop) return 0
          const late = Math.min(0.5, Math.hypot(s.x + r.x - hop.a.x, s.y + r.y - hop.a.y) / 700)
          return Math.sin(clamp((hop.t - late) / 0.5, 0, 1) * Math.PI) * 24
        }
        return trayAt(r, n, seed + i, { lit, up: high })
      })
      once(signs, [...Object.values(block.sign), n, gone, lit, b.rows, b.cols], () =>
        gone ? '' : (block.tag ? '' : board(block.sign, n, lit)) + math(block.math, times(b)),
      )
    })
    spadeGs.forEach((el, i) => {
      if (!q.spots[i] || show || work.fence === i) {
        once(el, [], () => '')
        return
      }
      const mine = held?.what === 'bed' && held.i === i && held.moved
      const { x, y } = mine && held ? reach(i, held.at) : corner(i)
      const wave =
        shop.calm || called > CALLS || holes(bedOf(i)) > 1
          ? 0
          : Math.max(0, Math.sin(called * 4.4)) ** 2
      // GP-05: it is the one to be pulled, and says so whoever else is touched.
      const asked = nudge?.i === i ? nudge.t : null
      const small = holes(bedOf(i)) <= 1 || asked !== null
      const out = asked === null || shop.calm ? wave : Math.abs(Math.sin(asked * Math.PI * 3))
      const lit = mine || (asked !== null && shop.calm)
      once(el, [Math.round(out * 20), lit, mine, small], () => spade(small ? out : null, lit, mine))
      const turn =
        asked === null || shop.calm ? 0 : Math.sin(asked * Math.PI * 7) * 17 * (1 - asked)
      const k = grip(q, spot(i).plot.c)
      el.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(${(k * (mine ? 1.12 : 1)).toFixed(3)})`,
      )
    })
  }
  /** Where the spade is while it is pulled: at the finger, and never off the plot. */
  function reach(i: number, a: Point): Point {
    if (held?.what !== 'bed') return a
    const g = spot(i).plot
    const off = 15 * grip(plan(), g.c)
    const [x, y] = [a.x + held.dx, a.y + held.dy]
    return {
      x: clamp(x, g.x + g.c * 0.7, g.x + (g.cols + 0.15) * g.c) + off * 0.7,
      y: clamp(y, g.y + g.c * 0.7, g.y + (g.rows + 0.15) * g.c) + off * 0.7,
    }
  }
  function drawStrip(): void {
    const g = now()
    const q = plan()
    const r = q.strip
    const over = held?.what === 'tray' && held.moved && overStrip(held.at)
    const open = picked !== null || (held?.what === 'tray' && held.moved)
    once(stripG, [show !== null, r && Object.values(r), work.fence, open, over, g.id], () => {
      if (!r || show) return ''
      if (g.job === 'shelf') return planted1(q, g.trays[0] ?? 0)
      const i = work.fence
      const n = i === null ? undefined : g.trays[i]
      if (n === undefined) {
        const row = rowGrid(r, Math.max(8, Math.floor(r.w / 46)))
        return (
          strip(r) +
          `<rect x="${String(r.x + 9)}" y="${String(r.y + 9)}" width="${String(r.w - 18)}" height="${String(r.h - 18)}" rx="9" fill="${open ? (over ? '#ffe98a' : 'rgba(255,240,170,.5)') : 'none'}" stroke="${open ? '#1463a8' : '#e2b98c'}" stroke-width="3.6" stroke-dasharray="13 11"/>` +
          longRow(r, row, open)
        )
      }
      const f = byFence(q, n)
      return strip(r) + smallBed(f.row) + holesIn(f.row, 1, n) + board(f.sign, n, true)
    })
  }
  /** Along an empty strip its name, and to both sides of that faint marks, until a tray is in hand. */
  function longRow(r: Rect, row: Grid, open: boolean): string {
    const size = Math.max(plan().least * 1.2, Math.min(r.h * 0.42, 30))
    const mid = r.x + r.w / 2
    const name = widthOf(LONG_HOW, size, 700) < r.w * 0.6 ? LONG_HOW : LONG
    const free = widthOf(name, size, 700) / 2 + size * 0.5
    const xs = Array.from({ length: row.cols }, (_, i) => row.x + (i + 0.5) * row.c)
    return (
      (open
        ? ''
        : ghosts(
            row,
            xs.filter((x) => Math.abs(x - mid) > free + row.c * 0.27),
          )) + word(mid, r.y + r.h / 2 + size * 0.35, size, name, open ? '#4a2810' : '#fff3da')
    )
  }
  const ghosts = (row: Grid, xs: readonly number[]): string =>
    xs
      .map(
        (x) =>
          `<ellipse cx="${x.toFixed(1)}" cy="${(row.y + row.c / 2 + 1).toFixed(1)}" rx="${(row.c * 0.27).toFixed(1)}" ry="${(row.c * 0.17).toFixed(1)}" fill="#8b5630"/>`,
      )
      .join('')
  /** GP-19: the one long row, planted by the fence already, its math, and a tick: this one is done. */
  function planted1(q: Plan, n: number): string {
    const { sign, row } = byFence(q, n)
    return (
      (q.strip ? strip(q.strip) : '') +
      smallBed(row) +
      growing(row, n) +
      math(sign, times({ rows: 1, cols: n })) +
      doneTick(q, sign)
    )
  }
  const overStrip = (a: Point): boolean => {
    const { strip: r } = plan()
    return r !== null && within(r, a, 26)
  }
  const overWagon = (a: Point): boolean => {
    const { planter: p, trailer: t } = plan()
    return within(p, a) || within(t, a, 14)
  }
  /** Where a tray is on the ground, and where on the trailer. */
  function trayRects(i: number): readonly [Rect, Rect] {
    const q = plan()
    const on = now()
      .trays.map((_, j) => j)
      .filter((j) => work.on[j] || j === i)
    return [q.trays[i] ?? q.planter, place(q.trailer, on.indexOf(i), on.length)]
  }
  /** Where a tray is now, whatever it is on its way to. */
  function trayNow(i: number): Rect {
    const [a, b] = trayRects(i)
    const t = ride[i] ?? 0
    const e = t * t * (3 - 2 * t)
    const mix = (k: 'x' | 'y' | 'w' | 'h'): number => a[k] + (b[k] - a[k]) * e
    return { x: mix('x'), y: mix('y') - Math.sin(e * Math.PI) * 46, w: mix('w'), h: mix('h') }
  }
  function drawPlanter(): void {
    const g = now()
    const q = plan()
    const mine = g.job === 'planter' && !show
    const lit = held?.what === 'tray' && held.moved && overWagon(held.at)
    const loaded = work.on.filter(Boolean).length
    once(
      thingG,
      [show !== null, mine, g.row, lit, loaded, ...Object.values(q.planter), g.job, shelfKey()],
      () =>
        mine
          ? // What stood on it leaves its mark on the grass.
            q.trays.map((r) => empty(r, '#6fb24f')).join('') +
            wagon(q.trailer, lit, loaded) +
            parked(q.planter, g.row, q.least)
          : g.job === 'shelf' && !show
            ? drawShelf(q)
            : '',
    )
    trayGs.forEach((el, i) => {
      const n = g.trays[i]
      const up = held?.what === 'tray' && held.moved && held.i === i
      if (!mine || n === undefined || up) {
        once(el, [], () => '')
        return
      }
      const r = trayNow(i)
      once(el, [...Object.values(r).map(Math.round), n, seed + i], () => small(r, n, seed + i))
    })
  }
  /** A tray with its number on its front. */
  function small(r: Rect, n: number, seed: number, lit = false): string {
    const h = Math.min(Math.max(plan().least * 1.5, r.h * (r.w < 150 ? 0.35 : 0.27)), 52)
    const w = Math.min(r.w * 0.76, h * 2.5)
    return (
      trayAt({ ...r, h: r.h - h + 11 }, n, seed, { lit }) +
      board({ x: r.x + (r.w - w) / 2, y: r.y + r.h - h, w, h }, n, lit)
    )
  }
  const shelfKey = (): string =>
    work.shelf.map(times).join() + (fly ? `${String(fly.to)}${fly.t.toFixed(2)}` : '')
  function drawShelf(q: Plan): string {
    const cards = cardsOn(q.shelf)
    let s = shelfBoard(q.shelf) + shelfLabel(q.shelf, work.shelf.length, q.least)
    cards.forEach((r, i) => {
      const b = work.shelf[i]
      const coming = fly?.to === i && !fly.again
      if (b && !coming) s += card(r, b, 0)
      else if (i === work.shelf.length || coming) s += empty(r)
    })
    const to = fly && cards[fly.to]
    if (fly && to) {
      const g = spot(0).plot
      const e = fly.t * fly.t * (3 - 2 * fly.t)
      const from = {
        x: g.x + (fly.bed.cols * g.c) / 2 - to.w / 2,
        y: g.y + (fly.bed.rows * g.c) / 2 - to.h / 2,
      }
      const r = {
        ...to,
        x: from.x + (to.x - from.x) * e,
        y: from.y + (to.y - from.y) * e - Math.sin(e * Math.PI) * 60,
      }
      s += card(r, fly.bed, fly.again ? fly.t : 0, fly.again)
    }
    return s
  }
  function drawPress(): void {
    const g = now()
    const q = plan()
    const on = canPlant()
    const mine = g.job === 'shelf' && !show
    once(pressG, [mine, on, ...Object.values(q.plantIt)], () => {
      if (!mine) return ''
      const r = q.plantIt
      const size = Math.min(r.h * 0.42, 34)
      return cap(
        { ...r, h: r.h - 6 },
        on ? '#f08a2c' : '#b3aa9c',
        on ? '#a9540c' : '#7d7468',
        word(r.x + r.w / 2, r.y + r.h / 2 - 3 + size * 0.36, size, PLANT, on ? '#fff' : '#5d554b'),
      )
    })
  }
  const canPlant = (): boolean => holes(bedOf(0)) > 1 && work.shelf.length < MOST && !fly
  function drawHeld(): void {
    const h = held
    if (h?.what !== 'tray' || !h.moved || show) {
      once(heldG, [], () => '')
      return
    }
    const n = now().trays[h.i] ?? 0
    const r = h.from
    once(heldG, [h.i, ...Object.values(r)], () =>
      now().job === 'planter'
        ? small(r, n, seed + h.i, true)
        : plan().spots[h.i]?.block.tag
          ? tagged(r, n, true)
          : trayAt(r, n, seed + h.i, { lit: true }),
    )
    heldG.setAttribute(
      'transform',
      `translate(${(h.at.x - h.start.x).toFixed(1)} ${(h.at.y - h.start.y - 8).toFixed(1)})`,
    )
  }
  function draw(): void {
    stale = false
    if (!round) return
    drawStrip()
    drawPlots()
    drawPlanter()
    drawPress()
    drawHeld()
    show?.draw()
  }

  // ── keys (SH-33) ──
  const bedKeys = [0, 1, 2].map((i) =>
    (
      [
        ['row', 1],
        ['row', -1],
        ['col', 1],
        ['col', -1],
      ] as const
    ).map(([way, by]) => ({
      way,
      by,
      key: stage.key('', () => {
        const b = bedOf(i)
        dig(i, { rows: b.rows + (way === 'row' ? by : 0), cols: b.cols + (way === 'col' ? by : 0) })
      }),
    })),
  )
  const trayKeys: Key[] = [0, 1, 2, 3, 4].map((i) =>
    stage.key('', () => {
      if (now().job === 'planter') load(i, !work.on[i])
      else toFence(work.fence === i ? null : i)
    }),
  )
  const plantKey = stage.key(PLANT, () => {
    plantIt()
  })
  const cardKeys: Key[] = Array.from({ length: MOST }, (_, i) =>
    stage.key('', () => {
      takeOff(i)
    }),
  )
  function placeKeys(): void {
    const g = now()
    const q = plan()
    const on = live()
    bedKeys.forEach((keys, i) => {
      const s = q.spots[i]
      for (const { way, by, key } of keys) {
        key.node.hidden = !s || !on || work.fence === i
        if (!s) continue
        const { plot: p } = s
        const b = bedOf(i)
        const [w, h] = [b.cols * p.c, b.rows * p.c]
        const e = 24 * q.dp
        if (way === 'row') key.at(p.x, p.y + (by > 0 ? h - e : -e), Math.max(w, 60), e * 2)
        else key.at(p.x + (by > 0 ? w - e : -e), p.y, e * 2, Math.max(h, 60))
        const next = way === 'row' ? b.rows + by : b.cols + by
        key.on(on && next >= 1 && next <= (way === 'row' ? p.rows : p.cols))
        key.name(`${NAME.more(g, i, way, by)}. ${NAME.bed(b)}`)
      }
    })
    trayKeys.forEach((key, i) => {
      const n = g.trays[i]
      const mine = n !== undefined && (g.fence || g.job === 'planter')
      key.node.hidden = !mine || !on
      if (!mine) return
      key.on(on)
      if (g.job === 'planter') {
        const [a, b] = trayRects(i)
        const r = work.on[i] ? b : a
        key.at(r.x, r.y, r.w, r.h)
        key.name(work.on[i] ? NAME.unload(g, i) : NAME.load(g, i))
        key.pressed(work.on[i] === true)
      } else {
        const r = work.fence === i ? byFence(q, n).sign : q.spots[i]?.block.tray
        if (r) key.at(r.x, r.y, r.w, r.h)
        key.name(work.fence === i ? NAME.fromFence(g, i) : NAME.toFence(g, i))
        key.pressed(work.fence === i)
      }
    })
    const mine = g.job === 'shelf' && on
    plantKey.node.hidden = !mine
    plantKey.at(q.plantIt.x, q.plantIt.y, q.plantIt.w, q.plantIt.h)
    plantKey.on(mine && canPlant())
    plantKey.name(work.shelf.length < MOST ? NAME.plant(bedOf(0)) : NAME.full)
    const cards = mine ? cardsOn(q.shelf) : []
    cardKeys.forEach((key, i) => {
      const [r, b] = [cards[i], work.shelf[i]]
      key.node.hidden = !r || !b
      if (!r || !b) return
      key.at(r.x, r.y, r.w, r.h)
      key.on(true)
      key.name(NAME.off(b))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
  }

  // ── moves ──
  function setBed(i: number, b: Bed): boolean {
    const was = bedOf(i)
    if (was.rows === b.rows && was.cols === b.cols) return false
    work = { ...work, beds: work.beds.map((o, j) => (j === i ? b : o)) }
    return true
  }
  const grew = (a: Bed, b: Bed): boolean => holes(b) > holes(a)
  /** GP-02: a bed gets a size of its own, by a tap or a key. */
  function dig(i: number, b: Bed): void {
    if (!live() || !inside(b, spot(i).plot)) return
    const was = bedOf(i)
    if (!setBed(i, b)) return
    shop.play(grew(was, b) ? 'dig' : 'patter')
    refresh()
    shop.changed()
    shop.say(NAME.bed(b))
    stage.wake()
  }
  /** GP-17: a tray goes along the fence, or back to its plot. */
  function toFence(i: number | null): void {
    if (!live()) return
    const g = now()
    const was = work.fence
    picked = null
    if (was === i) {
      shop.play('back')
      refresh()
      return
    }
    work = { ...work, fence: i }
    shop.play(i === null ? 'back' : 'slide')
    refresh()
    shop.changed()
    shop.say(i === null ? NAME.back(g, was ?? 0) : NAME.fenced(g, i))
  }
  /** GP-18: a tray goes on the planter, or off it. */
  function load(i: number, on: boolean): void {
    if (!live()) return
    if (work.on[i] === on) {
      shop.play('back')
      refresh()
      return
    }
    work = { ...work, on: work.on.map((v, j) => (j === i ? on : v)) }
    if (shop.calm) ride[i] = on ? 1 : 0
    shop.play(on ? 'clack' : 'back')
    refresh()
    shop.changed()
    shop.say(NAME.loaded(now(), work))
    stage.wake()
  }
  /** GP-19. */
  function plantIt(): void {
    if (!live() || !canPlant()) return
    const b = bedOf(0)
    const i = work.shelf.findIndex((s) => same(s, b))
    const to = i < 0 ? work.shelf.length : i
    if (i < 0) work = { ...work, shelf: [...work.shelf, b] }
    setBed(0, ONE)
    size[0] = ONE
    fly = shop.calm ? null : { to, bed: b, again: i >= 0, t: 0 }
    shop.play(i < 0 ? 'card' : 'wobble')
    refresh()
    shop.changed()
    shop.say(i < 0 ? NAME.shelved(b) : NAME.again(b))
    stage.wake()
  }
  function takeOff(i: number): void {
    const b = work.shelf[i]
    if (!live() || !b || fly) return
    work = { ...work, shelf: work.shelf.filter((_, j) => j !== i) }
    shop.play('back')
    refresh()
    shop.changed()
    shop.say(NAME.gone(b))
  }

  /** GP-05: whoever touches the seedlings first sees them hop, and the spade they are waiting for. */
  function answer(i: number, a: Point): void {
    nudge = { i, a, t: 0 }
    shop.play('hop')
    shop.play('wobble')
    stage.wake()
  }

  // ── the finger ──
  const squareAt = (g: Grid, a: Point): Bed => ({
    rows: clamp(Math.ceil((a.y - g.y) / g.c), 1, g.rows),
    cols: clamp(Math.ceil((a.x - g.x) / g.c), 1, g.cols),
  })
  const soilOf = (g: Grid): Rect => ({ x: g.x, y: g.y, w: g.cols * g.c, h: g.rows * g.c })
  /** The tray under a finger, and where it is drawn. */
  function trayUnder(a: Point): readonly [number, Rect] | null {
    const g = now()
    const q = plan()
    if (g.job === 'planter') {
      for (const i of g.trays.keys()) {
        const r = trayNow(i)
        if (within(r, a, 5)) return [i, r]
      }
      return null
    }
    if (!g.fence) return null
    for (const [i, n] of g.trays.entries()) {
      const s = q.spots[i]
      if (!s) continue
      if (work.fence === i) {
        // All of the strip is its own: a tap anywhere there fetches it back.
        if (q.strip && within(q.strip, a, 6))
          return [i, { ...s.block.tray, ...near2(byFence(q, n).sign, s.block.tray) }]
      } else if (within(s.block.tray, a, 4) || within(s.block.sign, a, 4)) return [i, s.block.tray]
    }
    return null
  }
  /** A tray's rectangle, its corner where another's is. */
  const near2 = (a: Rect, b: Rect): Rect => ({ x: a.x, y: a.y, w: b.w, h: b.h })
  const finger: Finger = {
    down(a) {
      held = null
      if (!live()) return
      const g = now()
      const q = plan()
      // The spade first: it lies over whatever is beside it.
      let best: { i: number; far: number } | null = null
      q.spots.forEach((_, i) => {
        if (work.fence === i) return
        const c = corner(i)
        const far = Math.hypot(a.x - c.x, a.y - c.y)
        if (far < Math.max(27 * q.dp, 34) && (!best || far < best.far)) best = { i, far }
      })
      const hit = best as { i: number } | null
      const grab = (i: number, dx: number, dy: number): void => {
        held = { what: 'bed', i, dx, dy, was: bedOf(i), at: a, moved: false }
      }
      if (hit) {
        const p = spot(hit.i).plot
        const b = bedOf(hit.i)
        grab(hit.i, p.x + b.cols * p.c - a.x, p.y + b.rows * p.c - a.y)
        return
      }
      const i = q.spots.findIndex((s, i) => work.fence !== i && within(soilOf(s.plot), a, 6))
      if (i >= 0 && g.job !== 'planter') {
        grab(i, 0, 0)
        return
      }
      const tray = trayUnder(a)
      const near1 = q.spots.findIndex(
        ({ block }, i) =>
          work.fence !== i && (within(block.tray, a, 4) || within(block.sign, a, 4)),
      )
      if (near1 >= 0) answer(near1, a)
      if (tray) held = { what: 'tray', i: tray[0], from: tray[1], start: a, at: a, moved: false }
    },
    move(a) {
      if (!held || !live()) return
      if (!held.moved) {
        held.moved = true
        picked = null
        shop.play('lift')
        shop.begun()
      }
      held.at = a
      stale = true
      if (held.what === 'tray') {
        nudge = null
        return
      }
      const p = spot(held.i).plot
      const was = bedOf(held.i)
      // A corner goes over to the next square a little past the middle of it, and comes back a little before.
      const to = (v: number, from: number, most: number): number =>
        clamp(Math.abs(v - from) < 0.6 ? from : Math.round(v), 1, most)
      const free = held.dx === 0 && held.dy === 0
      const b = free
        ? squareAt(p, a)
        : {
            rows: to((a.y + held.dy - p.y) / p.c, was.rows, p.rows),
            cols: to((a.x + held.dx - p.x) / p.c, was.cols, p.cols),
          }
      if (setBed(held.i, b)) shop.play(grew(was, b) ? 'dig' : 'patter')
    },
    up(a, far) {
      const h = held
      held = null
      if (!live()) return
      const q = plan()
      if (h?.what === 'bed') {
        if (h.moved && far) {
          const b = bedOf(h.i)
          refresh()
          if (b.rows !== h.was.rows || b.cols !== h.was.cols) shop.changed()
          shop.say(NAME.bed(b))
          stage.wake()
        } else if (within(soilOf(spot(h.i).plot), a, 6)) {
          // GP-02: the spade lies over the squares next to the corner, and a tap there is still a tap on the square.
          picked = null
          dig(h.i, squareAt(spot(h.i).plot, a))
          refresh()
        }
        return
      }
      if (h?.what === 'tray' && h.moved && far) {
        if (now().job === 'planter') {
          if (h.i in ride) ride[h.i] = overWagon(a) ? 1 : 0
          load(h.i, overWagon(a))
        } else toFence(overStrip(a) ? h.i : work.fence === h.i ? null : work.fence)
        return
      }
      if (far) return
      if (now().job === 'shelf') {
        if (within(q.plantIt, a, 6)) plantIt()
        else {
          const i = cardsOn(q.shelf).findIndex((r, i) => work.shelf[i] && within(r, a, 3))
          if (i >= 0) takeOff(i)
        }
        return
      }
      if (h?.what === 'tray') {
        if (now().job === 'planter') load(h.i, !work.on[h.i])
        else if (work.fence === h.i && picked === null) toFence(null)
        else if (picked === h.i) {
          picked = null
          shop.play('back')
          refresh()
        } else if (picked !== null && overStrip(a)) toFence(picked)
        else {
          picked = h.i
          shop.play('lift')
          shop.begun()
          shop.say(NAME.picked(now(), h.i))
          refresh()
        }
        return
      }
      if (picked !== null && overStrip(a)) toFence(picked)
    },
    cancel() {
      const h = held
      held = null
      if (!round || show) return
      if (h?.what === 'bed') setBed(h.i, h.was)
      if (h || picked !== null) {
        picked = null
        refresh()
      }
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? nothing(next)
      q = null
      held = picked = fly = nudge = null
      show = null
      showG.replaceChildren()
      size = [...work.beds]
      ride = work.on.map((v) => (v ? 1 : 0))
      called = 0
      seed = Math.floor(shop.looks()() * 1e6)
      shop.people([])
    },
    opening: () => openingOf(now()),
    foot: () => footOf(now()),
    reads: () =>
      plan().spots.flatMap(({ plot: g, block }) => [
        { x: g.x, y: g.y, w: g.cols * g.c, h: g.rows * g.c },
        block.tray,
      ]),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && complete(round, work),
    submit(): Judged {
      const g = now()
      held = picked = fly = nudge = null
      work = gathered(g, work, MOST)
      size = [...work.beds]
      const end = judge(g, work)
      show = makeShow({
        shop,
        layer: showG,
        garden: g,
        work,
        end,
        seed,
        plan,
        changed() {
          stale = true
        },
      })
      placeKeys()
      draw()
      return {
        right: end.right,
        line: resultOf(g, work, end),
        steps: show.steps,
        told: NAME.end(g, work, end),
      }
    },
    finger,
    layout() {
      held = null
      q = null
      // GP-19: a plot that stands up in this window has its bed turned with it.
      if (round?.job === 'shelf') {
        const b = lay(bedOf(0), spot(0).plot)
        if (setBed(0, b)) size[0] = b
      }
      refresh()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      if (!show) {
        size = size.map((s, i) => {
          const b = bedOf(i)
          const next = shop.calm
            ? b
            : { rows: near(s.rows, b.rows, dt, 26), cols: near(s.cols, b.cols, dt, 26) }
          if (next.rows !== s.rows || next.cols !== s.cols) going = true
          return next
        })
        ride = ride.map((t, i) => {
          const to = work.on[i] ? 1 : 0
          if (t === to) return t
          going = true
          return clamp(t + Math.sign(to - t) * dt * 3.2, 0, 1)
        })
        if (fly) {
          going = true
          fly.t = Math.min(1, fly.t + dt * (fly.again ? 1.5 : 2.2))
          if (fly.t >= 1) {
            shop.play(fly.again ? 'back' : 'peg')
            fly = null
            placeKeys()
          }
        }
        if (nudge) {
          going = true
          nudge.t += dt / ANSWER
          if (nudge.t >= 1) nudge = null
          stale = true
        }
        if (
          !shop.calm &&
          called <= CALLS &&
          size.some((s, i) => work.fence !== i && holes(s) <= 1)
        ) {
          called += dt
          going = true
        }
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      const g = round
      if (!g || held || show || g.job !== 'beds') return null
      return [corner(0, ONE), corner(0, { rows: 3, cols: 4 })]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

/** The garden behind everything: grass, and the fence at the top of it. */
const room = (l: Layout): string => lawn(l.view, l.play.y - 9)

export const GARDEN: Kind<Garden> = {
  name: 'Garden Plots',
  keeper: ['janaki', 'Janaki'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    ...REAL,
    panels: REAL.panels.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
  },
  room,
  make,
}
