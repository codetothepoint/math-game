// The Coin Counter up close (specs/stalls/w04-coin-counter.md): a brass prize machine with a price and a dollar tray, ten by ten,
// and a purse with only so many dimes and pennies in it.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { coin, frac, move, sign, TERM, wall } from '../shop/look.ts'
import { art } from './lessons.ts'
import { PRIZES } from './prizes.ts'
import { judge, ROUNDS, worth, type Coins, type Price } from './rounds.ts'
import { LESSONS, NAME, OPENING, RESULT } from './words.ts'

type Sort = 'dimes' | 'pennies'
const SORTS: readonly Sort[] = ['dimes', 'pennies']
const NAMES: Readonly<Record<Sort, 'dime' | 'penny'>> = { dimes: 'dime', pennies: 'penny' }
/** Held, the pennies go in one after another (CC-02), in seconds: the first wait is longer. */
const HOLD = 0.36
const NEXT = 0.13
/** Between two trays, where there are two. */
const GAP = 16
/** How wide its words are, and the sum on the strip, in letters' sizes. */
const [PAID, DOLLAR, SUM] = [5.3, 2.55, 10.6]

/** Where everything is. `many` is how many dollar trays the machine has: two when the price is over a dollar. */
function plan(at: Layout, many: number) {
  const { play, corner, shape, view } = at
  const tall = shape === 'tall'
  const wide = shape === 'wide'
  const part = wide ? 0.64 : 0.61
  const shelf: Rect = tall
    ? { x: play.x + 4, y: play.y + 6, w: play.w - 8, h: 82 }
    : { x: play.x + play.w * part, y: play.y + 8, w: play.w * (1 - part) - 8, h: 92 }
  // In a short tall window the purse gives the machine its room: each heap's mark is beside it, not over it.
  const low = tall && play.h < 900
  const deep = low ? 196 : 250
  const machine: Rect = tall
    ? { x: play.x + 6, y: shelf.y + shelf.h + 8, w: play.w - 12, h: play.h - shelf.h - 50 - deep }
    : {
        x: play.x + (wide ? 12 : 4),
        y: play.y + 8,
        w: play.w * part - 30,
        h: play.h - (wide ? 24 : 34),
      }
  const purse: Rect = tall
    ? { x: play.x + 6, y: machine.y + machine.h + 22, w: play.w - 12, h: deep }
    : {
        x: shelf.x,
        y: shelf.y + shelf.h + 26,
        w: shelf.w,
        h: (wide ? corner.y - 8 : play.y + play.h - 26) - shelf.y - shelf.h - 26,
      }
  // Inside the machine: the price, the dollar tray, the strip that writes what is in it, the crank and the way out for a prize.
  // The tray gets whichever arrangement makes it biggest.
  const m: Rect = {
    x: machine.x + 22,
    y: machine.y + 22,
    w: machine.w - 44,
    h: machine.h - 40,
  }
  /** The letters over a tray, and the room they take. */
  const label = Math.max(21, 13.2 * view.dp)
  const [priceH, stripH, name] = [78, 62, label + 6]
  const col = 128
  const across = (w: number): number => (w - GAP * (many - 1)) / many
  // Sideways the strip is beside the price, not at the bottom, where Again would cover it.
  const mid = wide ? Math.min(m.h, corner.y - m.y) - priceH - 12 : m.h - priceH - stripH - 24
  const [beside, over, column] = [
    Math.min(across(m.w - col - 16), mid - name),
    Math.min(across(m.w), mid - name - 84),
    wide ? Math.min(across(m.w - 254), m.h - name) : 0,
  ]
  const side = Math.max(beside, over, column)
  const trays = side * many + GAP * (many - 1)
  let price: Rect = { x: m.x, y: m.y, w: m.w, h: priceH }
  let strip: Rect = { x: m.x, y: m.y + m.h - stripH, w: m.w, h: stripH }
  if (wide) {
    price = { ...price, w: m.w * 0.46 }
    strip = { x: m.x + m.w * 0.46 + 10, y: m.y + 5, w: m.w * 0.54 - 10, h: 68 }
  }
  // CC-04: what the strip is for is written at its start where that leaves the sum room enough, and over it elsewhere.
  const paid = label * PAID + 20
  const above = (w: number): boolean => (w - paid) / SUM < 14 * view.dp
  let tray: Rect
  let works: Rect
  if (side === column) {
    tray = { x: m.x, y: m.y + name + (m.h - name - side) / 2, w: trays, h: side }
    const x = m.x + trays + 18
    const w = m.x + m.w - x
    price = { x, y: m.y, w, h: 128 }
    strip = { x, y: m.y + 134 + (above(w) ? name : 8), w, h: 66 }
    works = { x, y: strip.y + strip.h + 12, w, h: m.y + m.h - strip.y - strip.h - 12 }
  } else if (side === beside) {
    const room = m.w - col - 16
    tray = {
      x: m.x + (room - trays) / 2,
      y: price.y + priceH + 12 + name + (mid - name - side) / 2,
      w: trays,
      h: side,
    }
    works = { x: m.x + room + 16, y: price.y + priceH + 12, w: col, h: mid }
  } else {
    const spare = mid - name - 84 - side
    tray = { x: m.x + (m.w - trays) / 2, y: price.y + priceH + 12 + name, w: trays, h: side }
    works = { x: m.x, y: tray.y + side + 12 + spare / 2, w: m.w, h: 72 }
  }
  if (side !== column && above(strip.w)) strip = { ...strip, y: m.y + 24, h: 58 }
  // The crank, and the door a prize comes out of: one over the other, or side by side.
  const flat = works.w > works.h * 1.6
  const crank: Point = flat
    ? { x: works.x + works.w - 70, y: works.y + works.h / 2 }
    : { x: works.x + works.w / 2, y: works.y + Math.max(74, (works.h - 74) * 0.5) }
  const out: Rect = flat
    ? { x: works.x, y: works.y + (works.h - 66) / 2, w: works.w - 190, h: 66 }
    : { x: works.x, y: works.y + works.h - 68, w: works.w, h: 66 }
  // The purse's two heaps, side by side where it is wide enough.
  const inner: Rect = { x: purse.x + 20, y: purse.y + 24, w: purse.w - 40, h: purse.h - 42 }
  const unit = Math.max(19, 13.2 * view.dp)
  const under = !tall || low
  const mark = under
    ? { w: Math.max(62, unit * DOLLAR + 15), h: unit + 61 }
    : { w: unit * DOLLAR + 90, h: 64 }
  /** How far a mark that is beside its heap leans out over the purse's side. */
  const lean = Math.max(0, mark.w - 58) * 0.6
  const heap = (s: Sort): Rect =>
    tall
      ? {
          x: inner.x + (s === 'dimes' ? 0 : inner.w * 0.42) + (low ? mark.w - 2 : 0),
          y: inner.y + (low ? 0 : 58),
          w: inner.w * (s === 'dimes' ? 0.38 : 0.57) - (low ? mark.w - 2 : 0),
          h: inner.h - (low ? 0 : 58),
        }
      : {
          x: inner.x + mark.w - lean,
          y: inner.y + (s === 'dimes' ? 0 : inner.h * 0.44),
          w: inner.w - mark.w + lean,
          h: inner.h * (s === 'dimes' ? 0.4 : 0.56),
        }
  /** CC-01: the mark each sort of coin has, on a tab in the purse: over its heap, or beside it. */
  const tab = (s: Sort): Rect => {
    const h = heap(s)
    const y = h.y + (h.h - mark.h) / 2
    if (low) return { ...mark, x: h.x - mark.w - 6, y }
    return tall
      ? { ...mark, x: h.x + (h.w - mark.w) / 2, y: inner.y - 14 }
      : { ...mark, x: h.x - mark.w - 8, y }
  }
  const u = side / 10
  /** CC-02: column `i` of the trays, ten to a dollar. */
  const column10 = (i: number): Rect => ({
    x: tray.x + Math.floor(i / 10) * (side + GAP) + (i % 10) * u,
    y: tray.y,
    w: u,
    h: side,
  })
  /** The square of hundredth `i`: up each column from the bottom, and on to the next. */
  const square = (i: number): Rect => {
    const c = column10(Math.floor(i / 10))
    return { x: c.x, y: c.y + side - ((i % 10) + 1) * u, w: u, h: u }
  }
  return {
    tab,
    unit,
    under,
    above: above(strip.w),
    paid,
    shelf,
    machine,
    price,
    out,
    strip,
    tray,
    side,
    u,
    label,
    column: column10,
    square,
    purse,
    heap,
    crank,
    flat,
    floor: wide ? view.bottom - 40 : purse.y + purse.h + 10,
  }
}
type Plan = ReturnType<typeof plan>

function room(at: Layout): string {
  const { view, shape } = at
  const p = plan(at, 1)
  const floor = shape === 'wide' ? view.bottom - 56 : p.floor - 40
  const s = p.shelf
  return (
    wall(view, floor, {
      wall: '#9fd6d2',
      stripe: '#b4e2dd',
      panel: '#f4d9a8',
      groove: '#d7b276',
      floor: '#a9714a',
    }) + box(s.x, s.y + s.h - 14, s.w, 14, 5, { fill: '#c9874a', ink: '#6e3c17' })
  )
}

/** Where coin `i` of a heap lies: dimes in rows of six, pennies in rows of ten. */
function spot(r: Rect, s: Sort, i: number, most: number): Point & { readonly r: number } {
  const row = s === 'pennies' ? 10 : r.w > r.h * 2 ? 6 : 4
  const rows = Math.max(s === 'dimes' ? 2 : 3, Math.ceil(most / row))
  const size = Math.min(r.w / (row * 2.06), r.h / (rows * 1.86 + 0.3), s === 'dimes' ? 30 : 22)
  const line = Math.floor(i / row)
  return {
    x: r.x + r.w / 2 + ((i % row) - (row - 1) / 2) * size * 2.06 + (line % 2 ? 2.5 : -2.5),
    y: r.y + r.h / 2 + (line - (rows - 1) / 2) * size * 1.86,
    r: size,
  }
}
/** A coin that is one: a dime has a milled edge and a torch, a penny a smooth edge and a shield. */
function minted(x: number, y: number, r: number, s: Sort): string {
  const dime = s === 'dimes'
  const ink = dime ? '#5d6f80' : '#8a4a22'
  const mark = dime
    ? path(
        `M${f1(x)} ${f1(y - r * 0.12)}V${f1(y + r * 0.42)}M${f1(x - r * 0.3)} ${f1(y + r * 0.34)}q${f1(-r * 0.12)} ${f1(-r * 0.42)} ${f1(r * 0.1)} ${f1(-r * 0.62)}M${f1(x + r * 0.3)} ${f1(y + r * 0.34)}q${f1(r * 0.12)} ${f1(-r * 0.42)} ${f1(-r * 0.1)} ${f1(-r * 0.62)}`,
        { ink, w: Math.max(1.6, r * 0.1) },
      ) + oval(x, y - r * 0.3, r * 0.1, r * 0.17, { fill: ink, w: 0 })
    : path(
        `M${f1(x - r * 0.3)} ${f1(y - r * 0.36)}h${f1(r * 0.6)}v${f1(r * 0.36)}q${f1(-r * 0.04)} ${f1(r * 0.3)} ${f1(-r * 0.3)} ${f1(r * 0.44)}q${f1(-r * 0.26)} ${f1(-r * 0.14)} ${f1(-r * 0.3)} ${f1(-r * 0.44)}ZM${f1(x - r * 0.3)} ${f1(y - r * 0.12)}h${f1(r * 0.6)}`,
        { ink, w: Math.max(1.5, r * 0.09) },
      )
  return (
    coin(x, y, r, NAMES[s], false) +
    (dime && r > 12
      ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.9)}" fill="none" stroke="#6b7d8e" stroke-width="${f1(r * 0.1)}" stroke-dasharray="${f1(r * 0.05)} ${f1(r * 0.17)}"/>`
      : '') +
    (r > 12 ? mark : '') +
    path(
      `M${f1(x - r * 0.52)} ${f1(y - r * 0.3)}q${f1(r * 0.12)} ${f1(-r * 0.22)} ${f1(r * 0.34)} ${f1(-r * 0.3)}`,
      {
        ink: 'rgba(255,255,255,.8)',
        w: Math.max(1.6, r * 0.1),
      },
    )
  )
}
const f1 = (v: number): string => v.toFixed(1)
/** CC-02: a dime in the tray covers a whole column: the coin, and the ten squares it is worth. `grow` is how far it has spread. */
function laidDime(c: Rect, grow = 1): string {
  const h = c.h * grow
  const [x, y] = [c.x + c.w / 2, c.y + c.h / 2]
  let ticks = ''
  for (let i = 1; i < 10; i++) {
    const ty = c.y + (c.h * i) / 10
    if (Math.abs(ty - y) < h / 2 - 3) ticks += `M${f1(c.x + 4)} ${f1(ty)}h${f1(c.w - 8)}`
  }
  return (
    box(c.x + 1.6, y - h / 2 + 1.6, c.w - 3.2, Math.max(1, h - 3.2), Math.min(7, c.w * 0.25), {
      fill: '#cfdae4',
      ink: '#5d6f80',
      w: 2.4,
    }) +
    path(ticks, { ink: '#9fb0bf', w: 1.8 }) +
    minted(x, y, c.w * 0.45, 'dimes')
  )
}

function read(work: unknown, p: Price): Coins | null {
  if (typeof work !== 'object' || work === null) return null
  const { dimes, pennies } = work as { dimes?: unknown; pennies?: unknown }
  const ok = (n: unknown, most: number): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= most
  return ok(dimes, p.all.dimes) && ok(pennies, p.all.pennies) ? { dimes, pennies } : null
}

function make(shop: Shop): ShopGame<Price> {
  const { stage } = shop
  const [machineG, trayG, stripG, purseG, prizeG, flyG] = Array.from({ length: 6 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Price | null = null
  let paid: Coins = { dimes: 0, pennies: 0 }
  let end: ReturnType<typeof judge> | null = null
  /** CC-11: the shelf, for as long as the shop is open. */
  const shelf: number[] = []
  let prize = 0
  let held: { sort: Sort; at: Point; wait: number; moved: boolean; poured: boolean } | null = null
  let flights: { sort: Sort; from: Point; r: number; t: number; i: number }[] = []
  // What the result shows.
  let turn = 0
  let shake = 0
  let ball = 0
  let popped = 0
  let shelved = false
  let cough = 0
  let why = 0
  /** The pennies start where the dimes end, and slide along when that moves. */
  let edge = 0
  const p = (): Plan => plan(shop.at(), (round?.price ?? 0) > 100 ? 2 : 1)
  const left = (s: Sort): number => (round ? round.all[s] - paid[s] : 0)
  const give = Object.fromEntries(
    SORTS.map((s) => [s, stage.key(s === 'dimes' ? NAME.dime : NAME.penny, () => put(s))]),
  ) as Record<Sort, ReturnType<typeof stage.key>>
  const take = Object.fromEntries(
    SORTS.map((s) => [s, stage.key(s === 'dimes' ? NAME.dimeBack : NAME.pennyBack, () => back(s))]),
  ) as Record<Sort, ReturnType<typeof stage.key>>

  /** Whether what is in the machine isn't what was in it at the start. */
  const pays = (): boolean =>
    !!round && (paid.dimes !== round.start.dimes || paid.pennies !== round.start.pennies)

  function drawMachine(): void {
    const at = p()
    const m = at.machine
    if (!round) return
    const dx = shake ? Math.sin(shake * 40) * 5 * (1 - shake) : 0
    const bulbs = Array.from({ length: Math.floor(m.w / 40) }, (_, i) =>
      oval(m.x + 30 + (i * (m.w - 60)) / (Math.floor(m.w / 40) - 1), m.y + 8, 5.5, 5.5, {
        fill: (i + Math.floor(turn * 9)) % 2 ? '#fff3b0' : '#ffd23f',
        ink: '#8a5a12',
        w: 2.5,
      }),
    ).join('')
    const c = at.price
    const d = at.out
    const k = at.crank
    const stacked = c.h > 100
    // The price, with what it is a part of: as big as the board lets it be, and never too small to read (SH-31).
    const said = Math.max(13.2 * shop.at().view.dp, Math.min(29, (c.w - 100) / 5.4))
    const from = c.x + Math.max(6, (c.w - 80 - said * 5.4) / 2)
    const price = stacked
      ? frac(c.x + c.w / 2, c.y + 47, [round.price, 100], 38, '#fff3c4') +
        sign(c.x + c.w / 2, c.y + 105, 'of a dollar', 26, '#fff3c4')
      : frac(from + 34, c.y + c.h / 2, [round.price, 100], 34, '#fff3c4') +
        sign(from + 80 + said * 2.7, c.y + c.h / 2, 'of a dollar', said, '#fff3c4')
    const arm = at.flat ? 44 : 56
    // CC-05: the lever pays, and its red knob is dull until it can, as Submit is.
    const able = pays()
    const tag = Math.max(13.2 * shop.at().view.dp, 21)
    const [tagX, tagY] = at.flat ? [k.x - 32 - tag * 0.9, k.y] : [k.x, k.y + 28 + tag * 0.6]
    machineG.innerHTML = `<g transform="translate(${dx.toFixed(1)} 0)">${
      box(m.x + 14, m.y + m.h - 6, 44, 22, 6, { fill: '#8a5a12', ink: '#4f3208' }) +
      box(m.x + m.w - 58, m.y + m.h - 6, 44, 22, 6, { fill: '#8a5a12', ink: '#4f3208' }) +
      box(m.x, m.y, m.w, m.h, 26, { fill: '#e8b64c', ink: '#6b4409', w: 6 }) +
      bulbs +
      box(c.x, c.y, c.w, c.h, 16, { fill: '#2c4a57', ink: '#14262f', w: 5 }) +
      price +
      oval(k.x, k.y, 25, 25, { fill: '#c78f2a', ink: '#6b4409', w: 5 }) +
      `<g transform="rotate(${((at.flat ? 62 : 0) + turn * 720).toFixed(0)} ${String(k.x)} ${String(k.y)})">${path(`M${String(k.x)} ${String(k.y)}V${String(k.y - arm)}`, { ink: '#4f3208', w: 15 })}${path(`M${String(k.x)} ${String(k.y)}V${String(k.y - arm)}`, { ink: '#f0c868', w: 7 })}${oval(k.x, k.y - arm - 4, 14, 14, { fill: able ? '#e0564a' : '#cf9a8c', ink: '#6e1a12', w: 4.5 })}</g>` +
      sign(tagX, tagY, NAME.lever, tag, able ? '#4f3208' : '#8a5f1c') +
      oval(k.x, k.y, 9, 9, { fill: '#f0c868', ink: '#6b4409', w: 3.5 }) +
      box(d.x, d.y, d.w, d.h, 14, { fill: '#6b4409', ink: '#3d2605', w: 5 }) +
      oval(d.x + d.w / 2, d.y + d.h / 2 - 2, Math.min(42, d.w * 0.34), 24, {
        fill: '#2d1b03',
        w: 0,
      }) +
      path(`M${String(d.x + 10)} ${String(d.y + d.h - 9)}H${String(d.x + d.w - 10)}`, {
        ink: '#c78f2a',
        w: 8,
      })
    }</g>`
  }
  /** CC-02: the dollar as ten by ten. A dime covers a column, a penny a square, and the pennies come after the dimes. */
  function drawTray(): void {
    const at = p()
    const { u, side } = at
    if (!round) return
    const many = round.price > 100 ? 2 : 1
    const flying = (s: Sort): number => flights.filter((f) => f.sort === s).length
    const lift = cough ? Math.sin(cough * Math.PI) * 14 : 0
    let html = ''
    for (let t = 0; t < many; t++) {
      const x = at.column(t * 10).x
      html +=
        sign(x + side / 2, at.tray.y - 5 - at.label * 0.48, NAME.dollar, at.label, '#6b4409') +
        box(x - 3, at.tray.y - 3, side + 6, side + 6, 8, { fill: '#fffdf6', ink: '#6b4409', w: 5 })
      let [thin, thick] = ['', '']
      for (let i = 1; i < 10; i++) {
        thin += `M${f1(x)} ${f1(at.tray.y + i * u)}h${f1(side)}`
        thick += `M${f1(x + i * u)} ${f1(at.tray.y)}v${f1(side)}`
      }
      html +=
        path(thin, { ink: 'rgba(60,60,90,.2)', w: 1.5 }) +
        path(thick, { ink: 'rgba(60,60,90,.38)', w: 2.2 })
    }
    // More than the trays hold is only ever a coin or two on its way back out.
    const room = many * 100
    for (let i = 0; i < Math.min(paid.dimes - flying('dimes'), many * 10); i++) {
      const c = at.column(i)
      html += laidDime({ ...c, y: c.y - lift * (0.5 + (i % 3) * 0.3) })
    }
    const from = edge * 10
    for (let i = 0; i < paid.pennies - flying('pennies'); i++) {
      if (from + i >= room) break
      const q = pennyAt(at, i)
      html += minted(q.x, q.y - lift * (0.6 + (i % 4) * 0.25), u * 0.46, 'pennies')
    }
    if (why > 0) html += `<g opacity="${why.toFixed(2)}">${asked(at)}</g>`
    trayG.innerHTML = html
    // The keys lie over what they take back.
    const live = shop.live()
    const [d, n] = [Math.min(paid.dimes, many * 10), Math.max(1, Math.ceil(paid.pennies / 10))]
    const span = (a: number, b: number): Rect => {
      const [l, r] = [at.column(a), at.column(Math.min(many * 10, b) - 1)]
      return { x: l.x, y: l.y, w: Math.max(u, r.x + r.w - l.x), h: side }
    }
    const [one, two] = [span(0, Math.max(1, d)), span(Math.min(d, many * 10 - 1), d + n)]
    take.dimes.at(one.x, one.y, one.w, one.h)
    take.pennies.at(two.x, two.y, two.w, two.h)
    for (const s of SORTS) take[s].on(live && paid[s] > 0)
  }
  /** Where penny `i` of the ones in the tray lies: between two columns while they slide along. */
  function pennyAt(at: Plan, i: number): Point {
    const c = Math.floor(edge)
    const [a, b] = [at.square(c * 10 + i), at.square((c + 1) * 10 + i)]
    return { x: lerp(a.x, b.x, edge - c) + at.u / 2, y: a.y + at.u / 2 }
  }
  /** CC-10: the price's line, round the squares it asks for. */
  function asked(at: Plan): string {
    const now = round
    if (!now) return ''
    const { u, side } = at
    let html = ''
    for (let t = 0; t * 100 < now.price; t++) {
      const n = Math.min(100, now.price - t * 100)
      const [tens, ones] = [Math.floor(n / 10), n % 10]
      const x = at.column(t * 10).x
      const [top, b] = [at.tray.y, at.tray.y + side]
      const d = `M${f1(x)} ${f1(b)}V${f1(tens ? top : b - ones * u)}h${f1(Math.max(tens, 1) * u)}${tens && ones ? `V${f1(b - ones * u)}h${f1(u)}` : ''}V${f1(b)}Z`
      // Never so thick that it hides the small coins it goes round.
      const thick = Math.min(6, u * 0.22)
      html += path(d, { ink: '#fffdf6', w: thick * 1.8 }) + path(d, { ink: TERM, w: thick })
    }
    return html
  }
  /** CC-04: what is in it, and at the end the sum in hundredths. */
  function drawStrip(): void {
    const at = p()
    const s = at.strip
    // Its name is at its start, or over it.
    const start = at.above ? 0 : at.paid
    const [x, y] = [s.x + (s.w + start) / 2, s.y + s.h / 2 + 1]
    const parts: string[] = []
    const size = Math.min(29, (s.w - start) / SUM, s.h / 2.14)
    const term = (k: number, n: number, d: number): void => {
      parts.push(frac(x + k * size, y, [n, d], size, '#1463a8'))
    }
    const mark = (k: number, t: string): void => {
      parts.push(sign(x + k * size, y, t, size))
    }
    if (why > 0) {
      term(-3.9, paid.dimes * 10, 100)
      mark(-2, '+')
      term(-0.2, paid.pennies, 100)
      mark(1.7, '=')
      term(3.7, worth(paid), 100)
    } else if (paid.dimes && paid.pennies) {
      term(-1.7, paid.dimes, 10)
      mark(0, '+')
      term(1.9, paid.pennies, 100)
    } else if (paid.dimes) term(0, paid.dimes, 10)
    else if (paid.pennies) term(0, paid.pennies, 100)
    const wave = Array.from({ length: Math.floor(s.w / 14) }, (_, i) =>
      i % 2 ? 'l7 -6l7 6' : 'l7 -6l7 6',
    ).join('')
    stripG.innerHTML =
      path(
        `M${String(s.x)} ${String(s.y)}H${String(s.x + s.w)}V${String(s.y + s.h)}H${String(s.x)}Z`,
        { fill: '#fffaf0', ink: '#8a5426', w: 4 },
      ) +
      path(`M${String(s.x)} ${String(s.y + 5)}${wave}`, { ink: '#e6d3b0', w: 2.5 }) +
      sign(
        s.x + (at.above ? s.w / 2 : at.paid / 2),
        at.above ? s.y - 5 - at.label * 0.48 : y,
        NAME.strip,
        at.label,
        '#6b4409',
      ) +
      parts.join('')
  }
  function drawPurse(): void {
    const at = p()
    const r = at.purse
    if (!round) return
    let html =
      path(
        `M${String(r.x + 10)} ${String(r.y + 14)}Q${String(r.x - 12)} ${String(r.y + r.h)} ${String(r.x + 34)} ${String(r.y + r.h)}H${String(r.x + r.w - 34)}Q${String(r.x + r.w + 12)} ${String(r.y + r.h)} ${String(r.x + r.w - 10)} ${String(r.y + 14)}Z`,
        { fill: '#8d4f86', ink: '#43203f', w: 6 },
      ) +
      path(
        `M${String(r.x + 22)} ${String(r.y + 24)}Q${String(r.x + 6)} ${String(r.y + r.h - 12)} ${String(r.x + 42)} ${String(r.y + r.h - 12)}H${String(r.x + r.w - 42)}Q${String(r.x + r.w - 6)} ${String(r.y + r.h - 12)} ${String(r.x + r.w - 22)} ${String(r.y + 24)}Z`,
        { fill: '#6d3a67', w: 0 },
      ) +
      box(r.x, r.y, r.w, 18, 9, { fill: '#e8b64c', ink: '#6b4409', w: 5 }) +
      oval(r.x + r.w / 2 - 10, r.y - 7, 9, 9, { fill: '#f8dc93', ink: '#6b4409', w: 4 }) +
      oval(r.x + r.w / 2 + 10, r.y - 7, 9, 9, { fill: '#f8dc93', ink: '#6b4409', w: 4 })
    for (const s of SORTS) {
      const h = at.heap(s)
      const lifted = held?.sort === s && held.moved ? 1 : 0
      for (let i = 0; i < left(s) - lifted; i++) {
        const c = spot(h, s, i, round.all[s])
        html += minted(c.x, c.y, c.r * 0.97, s)
      }
      const b = at.tab(s)
      html +=
        box(b.x, b.y, b.w, b.h, 10, { fill: '#fffaf0', ink: '#43203f', w: 4 }) +
        (at.under
          ? frac(b.x + b.w / 2, b.y + 30, [1, s === 'dimes' ? 10 : 100], 24) +
            sign(b.x + b.w / 2, b.y + 59 + at.unit * 0.42, NAME.part, at.unit)
          : frac(b.x + 37, b.y + b.h / 2, [1, s === 'dimes' ? 10 : 100], 24) +
            sign(b.x + b.w - 11 - (at.unit * DOLLAR) / 2, b.y + b.h / 2, NAME.part, at.unit))
    }
    purseG.innerHTML = html
    for (const s of SORTS) {
      const h = at.heap(s)
      give[s].at(h.x, h.y, h.w, h.h)
      give[s].on(shop.live() && left(s) > 0)
    }
  }
  const capsule = (x: number, y: number, r: number, look: string): string =>
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${look}${oval(0, 0, r, r, { ink: INK, w: 5 })}</g>`
  function drawPrizes(): void {
    const at = p()
    const s = at.shelf
    const n = 5
    const k = Math.min(0.82, (s.h - 14) / 100, s.w / n / 108)
    let html = shelf
      .slice(-n)
      .map((i, j, all) =>
        shelved || j < all.length - 1 || end !== 'right'
          ? move(
              s.x + (s.w * (j + 0.5)) / n,
              s.y + s.h - 14 - 47 * k,
              PRIZES[i]?.art ?? '',
              ` scale(${k.toFixed(3)})`,
            )
          : '',
      )
      .join('')
    // CC-11: a place is kept for each prize still to come.
    const have = Math.min(n, shelf.length) - (end === 'right' && !shelved ? 1 : 0)
    for (let j = have; j < n; j++) {
      const x = s.x + (s.w * (j + 0.5)) / n
      html += `<g opacity=".5">${
        oval(x, s.y + s.h - 14 - 27, 21, 21, {
          fill: '#f3fbfa',
          ink: '#4a8f8a',
          w: 3,
          more: 'stroke-dasharray="7 7"',
        }) + sign(x, s.y + s.h - 14 - 27, '?', 25, '#3f7f7a')
      }</g>`
    }
    const d = at.out
    if (end && ball > 0 && popped === 0) {
      const r = 25
      const mouth: Point = { x: d.x + d.w / 2 - Math.min(20, d.w * 0.1), y: d.y + 28 }
      const turned = end === 'right' ? ball * 360 : 0
      const x =
        end === 'right'
          ? lerp(mouth.x, d.x + d.w * 0.6, ease(ball))
          : mouth.x + Math.sin(Math.min(1, ball) * Math.PI) * Math.min(60, d.w * 0.25)
      const top = end === 'right' ? ['#ff7a6b', '#ffffff'] : ['#5b9bd5', '#ffffff']
      html += capsule(
        x,
        mouth.y + 2,
        r,
        `<g transform="rotate(${turned.toFixed(0)})"><path d="M${String(-r)} 0A${String(r)} ${String(r)} 0 0 1 ${String(r)} 0Z" fill="${top[0] ?? ''}"/><path d="M${String(-r)} 0A${String(r)} ${String(r)} 0 0 0 ${String(r)} 0Z" fill="${top[1] ?? ''}"/><path d="M${String(-r)} 0H${String(r)}" stroke="${INK}" stroke-width="4"/>${end === 'right' ? '' : oval(-7, -5, 4.5, 6, { fill: INK, w: 0 }) + oval(9, -5, 4.5, 6, { fill: INK, w: 0 }) + path('M-4 11h9', { w: 3.5 })}</g>`,
      )
    }
    if (end === 'right' && popped > 0 && !shelved) {
      // It pops open over the machine, for a good look before it goes on the shelf.
      const from: Point = { x: d.x + d.w * 0.6, y: d.y + 30 }
      const mid: Point = { x: at.tray.x + at.tray.w / 2, y: at.tray.y + at.side * 0.5 }
      const g = ease(Math.min(1, popped * 2.2))
      const rays = Array.from(
        { length: 12 },
        (_, i) =>
          `<path d="M0 -${String(96 + (i % 2) * 14)}L-13 -70H13Z" fill="${i % 2 ? '#fff3b0' : '#ffd23f'}" transform="rotate(${String(i * 30 + popped * 40)})"/>`,
      ).join('')
      html += `<g transform="translate(${lerp(from.x, mid.x, g).toFixed(1)} ${lerp(from.y, mid.y, g).toFixed(1)}) scale(${(0.3 + g * 1.15).toFixed(3)})">${rays}${oval(0, 0, 68, 68, { fill: '#fffaf0', ink: '#8a5a12', w: 5 })}${PRIZES[prize]?.art ?? ''}</g>`
    }
    prizeG.innerHTML = html
  }
  function drawFlights(): void {
    const at = p()
    let html = flights
      .map((f) => {
        const c = f.sort === 'dimes' ? at.column(f.i) : null
        const to: Point = c ? { x: c.x + c.w / 2, y: c.y + c.h / 2 } : pennyAt(at, f.i)
        const k = ease(Math.min(1, f.t / 0.7))
        // A dime lands in the middle of its column and spreads over all of it.
        if (c && f.t > 0.7) return laidDime(c, Math.max(0.12, (f.t - 0.7) / 0.3))
        return minted(
          lerp(f.from.x, to.x, k),
          lerp(f.from.y, to.y, k) - Math.sin(k * Math.PI) * 60,
          lerp(f.r, at.u * 0.46, k),
          f.sort,
        )
      })
      .join('')
    if (held?.moved) {
      const s = spot(at.heap(held.sort), held.sort, 0, round?.all[held.sort] ?? 1)
      html += minted(held.at.x, held.at.y - 14, Math.max(s.r, 20) * 1.15, held.sort)
    }
    if (cough > 0 && cough < 1) {
      // Coins fly out at the top.
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.42
        const far = cough * 190
        html += minted(
          at.tray.x + at.tray.w / 2 + Math.cos(a) * far,
          at.tray.y + 40 + Math.sin(a) * far + cough * cough * 210,
          17,
          i % 3 ? 'pennies' : 'dimes',
        )
      }
    }
    flyG.innerHTML = html
  }
  function draw(): void {
    drawMachine()
    drawTray()
    drawStrip()
    drawPurse()
    drawPrizes()
    drawFlights()
    shop.people([])
  }

  const purse = (): string =>
    [NAME.dimes(left('dimes')), NAME.pennies(left('pennies'))].join(' and ')
  const inside = (): string => NAME.inside(NAME.dimes(paid.dimes), NAME.pennies(paid.pennies))
  function put(s: Sort, from?: Point): boolean {
    if (!shop.live() || left(s) < 1 || !round) return false
    const at = spot(p().heap(s), s, left(s) - 1, round.all[s])
    const i = paid[s]
    paid = { ...paid, [s]: i + 1 }
    slide()
    if (!shop.calm) {
      flights.push({ sort: s, from: from ?? at, r: at.r, t: from ? 0.35 : 0, i })
      stage.wake()
    }
    shop.play(s === 'dimes' ? 'dime' : 'coin')
    changed()
    return true
  }
  /** The pennies go to where the dimes end now. */
  function slide(): void {
    if (shop.calm || paid.pennies === 0) edge = paid.dimes
    else stage.wake()
  }
  /** CC-03: which sort lies there: dimes up to where they end, pennies after them, and then nothing. */
  function lies(q: Point): Sort | null {
    const at = p()
    const reach = 24 * shop.at().view.dp
    if (q.y < at.tray.y - 12 || q.y > at.tray.y + at.side + 12 || worth(paid) === 0) return null
    // An empty square has nothing to give back.
    const all = at.column(paid.dimes + Math.ceil(paid.pennies / 10) - 1)
    if (q.x < at.tray.x - reach || q.x > all.x + all.w + reach) return null
    if (!paid.dimes || !paid.pennies) return paid.dimes ? 'dimes' : 'pennies'
    const last = at.column(paid.dimes - 1)
    return q.x < last.x + last.w ? 'dimes' : 'pennies'
  }
  function back(s: Sort): void {
    if (!shop.live() || paid[s] < 1) return
    flights = flights.filter((f) => f.sort !== s)
    paid = { ...paid, [s]: paid[s] - 1 }
    slide()
    shop.play('clack')
    changed()
  }
  function changed(): void {
    drawTray()
    drawStrip()
    drawMachine()
    drawPurse()
    drawFlights()
    shop.changed()
    if (round) shop.say(NAME.now(inside(), round.price, purse()))
  }
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  let tapped: Sort | null = null
  /** CC-05: the finger is on the lever. */
  let pulls: Point | null = null
  /** The lever and its word, with room for a finger. */
  const lever = (q: Point): boolean => {
    const { crank: k, flat } = p()
    const { dp } = shop.at().view
    const arm = flat ? 44 : 56
    const r: Rect = flat
      ? { x: k.x - 76, y: k.y - 40, w: arm + 96, h: 80 }
      : { x: k.x - 25, y: k.y - arm - 20, w: 50, h: arm + 78 }
    return within(r, q, Math.max(6, (48 * dp - Math.min(r.w, r.h)) / 2))
  }
  const finger: Finger = {
    down(q) {
      held = tapped = null
      pulls = null
      if (!shop.live()) return
      const at = p()
      for (const s of SORTS) {
        if (within(at.heap(s), q, 6) && left(s) > 0)
          held = { sort: s, at: q, wait: HOLD, moved: false, poured: false }
      }
      if (!held) tapped = lies(q)
      pulls = !held && !tapped && lever(q) ? q : null
      if (held) stage.wake()
    },
    move(q, start) {
      if (!held || held.poured) return
      held.at = q
      if (!held.moved && Math.hypot(q.x - start.x, q.y - start.y) > 14) {
        held.moved = true
        shop.play('lift')
        shop.begun()
        drawPurse()
      }
      if (held.moved) drawFlights()
    },
    up(q, far) {
      const h = held
      held = null
      if (h?.moved) {
        const at = p()
        if (within(at.machine, q, 20)) put(h.sort, { x: q.x, y: q.y - 14 })
        else {
          shop.play('back')
          drawPurse()
          drawFlights()
        }
      } else if (h && !h.poured) put(h.sort)
      else if (tapped && !far) back(tapped)
      // A tap or a pull down; up or to the side lets go of it. Like Submit, it does nothing until something is in.
      else if (
        pulls &&
        (!far || q.y - pulls.y > Math.max(16 * shop.at().view.dp, Math.abs(q.x - pulls.x)))
      )
        shop.submit()
      tapped = null
      pulls = null
    },
    cancel() {
      held = tapped = null
      pulls = null
      drawPurse()
      drawFlights()
    },
  }

  return {
    begin(next, work) {
      round = next
      paid = read(work, next) ?? next.start
      const random = shop.looks()
      do prize = Math.floor(random() * PRIZES.length)
      while (prize === shelf.at(-1))
      end = held = tapped = null
      flights = []
      turn = shake = ball = popped = cough = why = 0
      edge = paid.dimes
      shelved = false
    },
    reads: () => [p().tray],
    told: () => {
      const r = round
      if (!r) return ''
      return NAME.price(r.price, purse(), worth(paid) > 0 ? inside() : null)
    },
    work: () => paid,
    ready: pays,
    submit(): Judged {
      const r = round
      if (!r) throw new Error('no round')
      const verdict = judge(r, paid)
      end = verdict
      held = null
      flights = []
      edge = paid.dimes
      drawTray()
      drawPurse()
      drawFlights()
      const steps: Step[] = [
        {
          at: 0.05,
          for: 0.9,
          sound: () => {
            shop.play('windup')
          },
          show: (t) => {
            turn = ease(t)
            shake = t < 1 ? t : 0
            drawMachine()
          },
        },
      ]
      let t = 1
      if (verdict === 'right') {
        shelf.push(prize)
        steps.push(
          {
            at: t,
            for: 0.7,
            sound: () => {
              shop.play('slide')
            },
            show: (k) => {
              ball = Math.max(0.01, k)
              drawPrizes()
            },
          },
          {
            at: t + 0.75,
            for: 1.5,
            sound: () => {
              shop.play('pop')
            },
            show: (k) => {
              popped = Math.max(0.01, k)
              drawPrizes()
            },
          },
          {
            at: t + 0.95,
            sound: () => {
              shop.play('star')
            },
          },
          {
            at: t + 2.35,
            show: () => {
              shelved = true
              drawPrizes()
            },
          },
        )
        t += 2.4
      } else if (verdict === 'short') {
        steps.push({
          at: t,
          for: 1.3,
          sound: () => {
            shop.play('wobble')
          },
          show: (k) => {
            ball = k < 1 ? Math.max(0.01, k) : 0
            drawPrizes()
          },
        })
        t += 1.35
      } else {
        steps.push({
          at: t,
          for: 1.1,
          sound: () => {
            shop.play('hiccup')
          },
          show: (k) => {
            cough = k < 1 ? Math.max(0.01, k) : 0
            shake = k < 1 ? k : 0
            drawMachine()
            drawTray()
            drawFlights()
          },
        })
        t += 1.15
      }
      steps.push({
        at: t,
        for: 0.8,
        sound: () => {
          shop.play('slide')
        },
        show: (k) => {
          why = Math.max(0.01, k)
          drawTray()
          drawStrip()
        },
      })
      return {
        right: verdict === 'right',
        line: RESULT[verdict],
        steps,
        told:
          NAME.paid(worth(paid)) +
          (verdict === 'right' ? ` ${NAME.won(PRIZES[prize]?.name ?? '')}` : ''),
      }
    },
    finger,
    layout: draw,
    frame(dt) {
      if (held?.sort === 'pennies' && !held.moved && shop.live()) {
        held.wait -= dt
        if (held.wait <= 0) {
          held.wait += NEXT
          held.poured = true
          if (!put(held.sort)) held = null
        }
      }
      if (flights.length) {
        for (const f of flights) f.t += dt * 3.2
        flights = flights.filter((f) => f.t < 1)
        drawTray()
        drawFlights()
      }
      if (edge !== paid.dimes && shop.live()) {
        edge = near(edge, paid.dimes, dt, 14)
        if (Math.abs(edge - paid.dimes) < 0.02) edge = paid.dimes
        drawTray()
        if (flights.length) drawFlights()
      }
      return flights.length > 0 || edge !== paid.dimes || (held?.sort === 'pennies' && !held.moved)
    },
    hint() {
      const r = round
      if (!r || held || worth(paid) > 0) return null
      const at = p()
      const c = spot(at.heap('dimes'), 'dimes', left('dimes') - 1, r.all.dimes)
      return [
        { x: c.x, y: c.y },
        { x: at.column(2).x, y: at.tray.y + at.side / 2 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const COINS: Kind<Price> = {
  name: 'Coin Counter',
  keeper: ['coins', 'Marjorie'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
