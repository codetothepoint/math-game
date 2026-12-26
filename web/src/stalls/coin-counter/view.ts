// The Coin Counter up close (specs/stalls/w04-coin-counter.md): a brass prize machine with a price, and a purse with only so many
// dimes and pennies in it.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { coin, frac, move, sign, TERM, wall, words } from '../shop/look.ts'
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
/** How high the tubes are, in dimes. */
const HIGH = 13

function plan(at: Layout) {
  const { play, corner, shape, view } = at
  const tall = shape === 'tall'
  const wide = shape === 'wide'
  const shelf: Rect = tall
    ? { x: play.x + 4, y: play.y + 6, w: play.w - 8, h: 82 }
    : { x: play.x + play.w * 0.56, y: play.y + 8, w: play.w * 0.44 - 8, h: 92 }
  // In a short tall window the purse gives the machine its room: each heap's mark is beside it, not over it.
  const low = tall && play.h < 800
  const deep = low ? 196 : 262
  const machine: Rect = tall
    ? { x: play.x + 6, y: shelf.y + shelf.h + 8, w: play.w - 12, h: play.h - shelf.h - 50 - deep }
    : {
        x: play.x + (wide ? 12 : 4),
        y: play.y + 8,
        w: play.w * 0.56 - 34,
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
  // Inside the machine: the price at the top, the tubes under it, then the strip and the way out for a prize.
  const m = machine
  const price: Rect = { x: m.x + 22, y: m.y + 20, w: m.w - 44, h: 92 }
  const out: Rect = { x: m.x + 26, y: m.y + m.h - 84, w: m.w - 52, h: 66 }
  const strip: Rect = { x: m.x + 26, y: out.y - 78, w: m.w - 130, h: 64 }
  const top = price.y + price.h + 34
  const tubes: Rect = { x: m.x + 28, y: top, w: m.w - 136, h: strip.y - 18 - top }
  const each = (tubes.w - 22) / 2
  const tube = (s: Sort): Rect => ({
    x: tubes.x + (s === 'dimes' ? 0 : each + 22),
    y: tubes.y,
    w: each,
    h: tubes.h,
  })
  // The purse's two heaps, side by side where it is wide enough.
  const side = tall
  const inner: Rect = { x: purse.x + 20, y: purse.y + 24, w: purse.w - 40, h: purse.h - 42 }
  const heap = (s: Sort): Rect =>
    side
      ? {
          x: inner.x + (s === 'dimes' ? 0 : inner.w * 0.42) + (low ? 54 : 0),
          y: inner.y + (low ? 0 : 58),
          w: inner.w * (s === 'dimes' ? 0.38 : 0.57) - (low ? 54 : 0),
          h: inner.h - (low ? 0 : 58),
        }
      : {
          x: inner.x + 58,
          y: inner.y + (s === 'dimes' ? 0 : inner.h * 0.44),
          w: inner.w - 58,
          h: inner.h * (s === 'dimes' ? 0.4 : 0.56),
        }
  /** CC-01: the mark each sort of coin has, on a tab in the purse: over its heap, or beside it. */
  const tab = (s: Sort): Rect => {
    const h = heap(s)
    if (low) return { x: h.x - 62, y: h.y + h.h / 2 - 32, w: 56, h: 64 }
    return side
      ? { x: h.x + h.w / 2 - 34, y: inner.y - 14, w: 68, h: 64 }
      : { x: inner.x - 8, y: h.y + h.h / 2 - 32, w: 58, h: 64 }
  }
  return {
    tab,
    shelf,
    machine,
    price,
    out,
    strip,
    tubes,
    tube,
    purse,
    heap,
    crank: { x: m.x + m.w - 52, y: tubes.y + tubes.h * 0.52 },
    floor: wide ? view.bottom - 40 : purse.y + purse.h + 10,
  }
}
type Plan = ReturnType<typeof plan>

function room(at: Layout): string {
  const { view, shape } = at
  const p = plan(at)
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
/** A coin's place in its tube: a dime is a layer of its own, and ten pennies are one (CC-02). */
function rest(r: Rect, s: Sort, i: number): Rect {
  const u = (r.h - 8) / HIGH
  if (s === 'dimes') return { x: r.x + 5, y: r.y + r.h - 4 - (i + 1) * u, w: r.w - 10, h: u }
  const w = (r.w - 10) / 10
  return { x: r.x + 5 + (i % 10) * w, y: r.y + r.h - 4 - (Math.floor(i / 10) + 1) * u, w, h: u }
}
const slab = (r: Rect, s: Sort): string =>
  box(r.x + 0.8, r.y + 1.2, r.w - 1.6, r.h - 2.4, Math.min(5, r.w * 0.3), {
    fill: s === 'dimes' ? '#dbe4ec' : '#e09a63',
    ink: s === 'dimes' ? '#5a6b7b' : '#8a4a22',
    w: 2.2,
  }) +
  (s === 'dimes'
    ? path(`M${(r.x + 14).toFixed(1)} ${(r.y + r.h / 2).toFixed(1)}h${(r.w - 28).toFixed(1)}`, {
        ink: '#a9b8c6',
        w: 3,
        more: 'stroke-dasharray="1 7"',
      })
    : '')

function read(work: unknown, p: Price): Coins | null {
  if (typeof work !== 'object' || work === null) return null
  const { dimes, pennies } = work as { dimes?: unknown; pennies?: unknown }
  const ok = (n: unknown, most: number): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= most
  return ok(dimes, p.all.dimes) && ok(pennies, p.all.pennies) ? { dimes, pennies } : null
}

function make(shop: Shop): ShopGame<Price> {
  const { stage } = shop
  const [machineG, tubesG, stripG, purseG, trayG, prizeG, flyG] = Array.from({ length: 7 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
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
  let tray = 0
  const p = (): Plan => plan(shop.at())
  const left = (s: Sort): number => (round ? round.all[s] - paid[s] : 0)
  const give = Object.fromEntries(
    SORTS.map((s) => [s, stage.key(s === 'dimes' ? NAME.dime : NAME.penny, () => put(s))]),
  ) as Record<Sort, ReturnType<typeof stage.key>>
  const take = Object.fromEntries(
    SORTS.map((s) => [s, stage.key(s === 'dimes' ? NAME.dimeBack : NAME.pennyBack, () => back(s))]),
  ) as Record<Sort, ReturnType<typeof stage.key>>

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
    machineG.innerHTML = `<g transform="translate(${dx.toFixed(1)} 0)">${
      box(m.x + 14, m.y + m.h - 6, 44, 22, 6, { fill: '#8a5a12', ink: '#4f3208' }) +
      box(m.x + m.w - 58, m.y + m.h - 6, 44, 22, 6, { fill: '#8a5a12', ink: '#4f3208' }) +
      box(m.x, m.y, m.w, m.h, 26, { fill: '#e8b64c', ink: '#6b4409', w: 6 }) +
      path(`M${String(m.x + 14)} ${String(m.y + 34)}V${String(m.y + m.h - 30)}`, {
        ink: '#f8dc93',
        w: 7,
      }) +
      bulbs +
      box(c.x, c.y, c.w, c.h, 16, { fill: '#2c4a57', ink: '#14262f', w: 5 }) +
      frac(c.x + c.w / 2 - 82, c.y + c.h / 2, [round.price, 100], 37, '#fff3c4') +
      words(c.x + c.w / 2 + 44, c.y + c.h / 2 + 9, 27, 'of a dollar', '#fff3c4') +
      // The slot, and the crank.
      box(at.tubes.x + at.tubes.w / 2 - 56, c.y + c.h + 9, 112, 15, 7, {
        fill: '#4a3208',
        ink: '#2d1e04',
        w: 3,
      }) +
      oval(k.x, k.y, 27, 27, { fill: '#c78f2a', ink: '#6b4409', w: 5 }) +
      `<g transform="rotate(${(turn * 720).toFixed(0)} ${String(k.x)} ${String(k.y)})">${path(`M${String(k.x)} ${String(k.y)}V${String(k.y - 58)}`, { ink: '#4f3208', w: 15 })}${path(`M${String(k.x)} ${String(k.y)}V${String(k.y - 58)}`, { ink: '#f0c868', w: 7 })}${oval(k.x, k.y - 62, 15, 15, { fill: '#e0564a', ink: '#6e1a12', w: 4.5 })}</g>` +
      oval(k.x, k.y, 9, 9, { fill: '#f0c868', ink: '#6b4409', w: 3.5 }) +
      box(d.x, d.y, d.w, d.h, 14, { fill: '#6b4409', ink: '#3d2605', w: 5 }) +
      path(`M${String(d.x + 10)} ${String(d.y + d.h - 10)}H${String(d.x + d.w - 10)}`, {
        ink: '#c78f2a',
        w: 9,
      }) +
      oval(d.x + 40, d.y + 28, 31, 25, { fill: '#2d1b03', w: 0 }) +
      words(d.x + d.w - 84, d.y + 41, 25, 'Prizes', '#f0c868')
    }</g>`
  }
  function drawTubes(): void {
    const at = p()
    const lift = cough ? Math.sin(cough * Math.PI) * 16 : 0
    tubesG.innerHTML = SORTS.map((s) => {
      const r = at.tube(s)
      const flying = flights.filter((f) => f.sort === s).length
      let html = box(r.x, r.y - 6, r.w, r.h + 8, 12, { fill: '#f3fbfd', ink: '#6b4409', w: 5 })
      let ticks = ''
      const u = (r.h - 8) / HIGH
      for (let i = 1; i < HIGH; i++)
        ticks += `M${(r.x + r.w - 12).toFixed(1)} ${(r.y + r.h - 4 - i * u).toFixed(1)}h8`
      html += path(ticks, { ink: '#a9c4cc', w: 2.5 })
      for (let i = 0; i < paid[s] - flying; i++) {
        const c = rest(r, s, i)
        html += slab({ ...c, y: c.y - lift * (0.4 + i / (paid[s] + 1)) }, s)
      }
      return (
        html +
        path(`M${String(r.x + 9)} ${String(r.y + 12)}v${String(r.h * 0.6)}`, {
          ink: 'rgba(255,255,255,.9)',
          w: 5,
        })
      )
    }).join('')
    for (const s of SORTS) {
      const r = at.tube(s)
      take[s].at(r.x, r.y - 6, r.w, r.h + 8)
      take[s].on(shop.live() && paid[s] > 0)
    }
  }
  /** CC-04: what is in it, and at the end the sum in hundredths. */
  function drawStrip(): void {
    const s = p().strip
    const [x, y] = [s.x + s.w / 2, s.y + s.h / 2 - 1]
    const parts: string[] = []
    const size = Math.min(27, s.w / 11)
    const term = (k: number, n: number, d: number): void => {
      parts.push(frac(x + k * size, y, [n, d], size, '#1463a8'))
    }
    const mark = (k: number, t: string): void => {
      parts.push(sign(x + k * size, y, t, size))
    }
    if (tray > 0) {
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
      parts.join('')
  }
  function drawPurse(): void {
    const at = p()
    const r = at.purse
    if (!round) return
    let html = ''
    if (tray === 0) {
      html =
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
          html += coin(c.x, c.y, c.r * 0.97, NAMES[s], false)
        }
        const b = at.tab(s)
        html +=
          box(b.x, b.y, b.w, b.h, 10, { fill: '#fffaf0', ink: '#43203f', w: 4 }) +
          frac(b.x + b.w / 2, b.y + b.h / 2, [1, s === 'dimes' ? 10 : 100], 24)
      }
    }
    purseG.innerHTML = html
    purseG.setAttribute('opacity', shop.live() ? '1' : '0.75')
    for (const s of SORTS) {
      const h = at.heap(s)
      give[s].at(h.x, h.y, h.w, h.h)
      give[s].on(shop.live() && left(s) > 0)
    }
  }
  /** CC-10: a dollar as ten by ten, every dime a column and every penny a square, up to the price's line. */
  function drawTray(): void {
    if (tray === 0 || !round) {
      trayG.innerHTML = ''
      return
    }
    const r = p().purse
    const got = worth(paid)
    const many = Math.max(got, round.price) > 100 ? 2 : 1
    const side = Math.min(r.h - 8, (r.w - 20 * (many - 1) - 8) / many)
    const u = side / 10
    const x0 = r.x + (r.w - side * many - 20 * (many - 1)) / 2
    const y0 = r.y + (r.h - side) / 2
    // Column by column, from the bottom: the i-th hundredth's square.
    const cell = (i: number): Point => {
      const t = Math.floor(i / 100)
      const j = i % 100
      return { x: x0 + t * (side + 20) + Math.floor(j / 10) * u, y: y0 + side - ((j % 10) + 1) * u }
    }
    let html = ''
    for (let t = 0; t < many; t++)
      html += box(x0 + t * (side + 20), y0, side, side, 6, { fill: '#fffdf6', w: 0 })
    const show = Math.round(got * Math.min(1, tray))
    for (let i = 0; i < show; i++) {
      const c = cell(i)
      const dime = i < paid.dimes * 10
      html += box(
        c.x + (dime ? 0.8 : 1.4),
        c.y + (dime && i % 10 !== 9 ? -0.4 : 1.2),
        u - (dime ? 1.6 : 2.8),
        u - (dime ? 0.4 : 2.6),
        dime ? 1 : 3,
        {
          fill: dime ? '#b9c9d8' : '#e09a63',
          w: 0,
        },
      )
    }
    let lines = ''
    for (let t = 0; t < many; t++) {
      const x = x0 + t * (side + 20)
      for (let i = 1; i < 10; i++)
        lines += `M${(x + i * u).toFixed(1)} ${y0.toFixed(1)}v${side.toFixed(1)}M${x.toFixed(1)} ${(y0 + i * u).toFixed(1)}h${side.toFixed(1)}`
    }
    html += path(lines, { ink: 'rgba(60,60,90,.28)', w: 1.5 })
    for (let t = 0; t < many; t++)
      html += box(x0 + t * (side + 20), y0, side, side, 6, { ink: INK, w: 4.5 })
    // The price's line: round the squares it asks for.
    for (let t = 0; t < many; t++) {
      const n = Math.min(100, round.price - t * 100)
      if (n <= 0) break
      const [tens, ones] = [Math.floor(n / 10), n % 10]
      const x = x0 + t * (side + 20)
      const b = y0 + side
      html += path(
        `M${x.toFixed(1)} ${b.toFixed(1)}V${(tens ? y0 : b - ones * u).toFixed(1)}h${(Math.max(tens, 1) * u).toFixed(1)}${tens && ones ? `V${(b - ones * u).toFixed(1)}h${u.toFixed(1)}` : ''}V${b.toFixed(1)}Z`,
        { ink: TERM, w: 5.5, more: 'stroke-dasharray="12 8"' },
      )
    }
    trayG.innerHTML = html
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
    const d = at.out
    if (end && ball > 0 && popped === 0) {
      const r = 25
      const mouth: Point = { x: d.x + 40, y: d.y + 30 }
      const turned = end === 'right' ? ball * 360 : 0
      const x =
        end === 'right'
          ? lerp(mouth.x, d.x + d.w * 0.62, ease(ball))
          : mouth.x + Math.sin(Math.min(1, ball) * Math.PI) * 60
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
      const m = at.machine
      const from: Point = { x: d.x + d.w * 0.62, y: d.y + 30 }
      const mid: Point = { x: m.x + m.w / 2, y: at.tubes.y + at.tubes.h * 0.5 }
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
        const r = at.tube(f.sort)
        const slot: Point = { x: at.tubes.x + at.tubes.w / 2, y: at.price.y + at.price.h + 16 }
        const c = rest(r, f.sort, f.i)
        if (f.t < 0.6) {
          const k = ease(f.t / 0.6)
          return coin(
            lerp(f.from.x, slot.x, k),
            lerp(f.from.y, slot.y, k) - Math.sin(k * Math.PI) * 60,
            lerp(f.r, 11, k),
            NAMES[f.sort],
            false,
          )
        }
        const k = (f.t - 0.6) / 0.4
        return slab({ ...c, y: lerp(r.y, c.y, k * k) }, f.sort)
      })
      .join('')
    if (held?.moved) {
      const s = spot(at.heap(held.sort), held.sort, 0, round?.all[held.sort] ?? 1)
      html += coin(held.at.x, held.at.y - 14, Math.max(s.r, 20) * 1.15, NAMES[held.sort], false)
    }
    if (cough > 0 && cough < 1) {
      // Coins fly out at the top.
      const m = at.machine
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.42
        const far = cough * 190
        html += coin(
          at.tubes.x + at.tubes.w / 2 + Math.cos(a) * far,
          m.y + 126 + Math.sin(a) * far + cough * cough * 210,
          16,
          i % 3 ? 'penny' : 'dime',
          false,
        )
      }
    }
    flyG.innerHTML = html
  }
  function draw(): void {
    drawMachine()
    drawTubes()
    drawStrip()
    drawPurse()
    drawTray()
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
    if (!shop.calm) {
      flights.push({ sort: s, from: from ?? at, r: at.r, t: from ? 0.35 : 0, i })
      stage.wake()
    }
    shop.play(s === 'dimes' ? 'dime' : 'coin')
    changed()
    return true
  }
  function back(s: Sort): void {
    if (!shop.live() || paid[s] < 1) return
    flights = flights.filter((f) => f.sort !== s)
    paid = { ...paid, [s]: paid[s] - 1 }
    shop.play('clack')
    changed()
  }
  function changed(): void {
    drawTubes()
    drawStrip()
    drawPurse()
    drawFlights()
    shop.changed()
    if (round) shop.say(NAME.now(inside(), round.price, purse()))
  }
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  let tapped: Sort | null = null
  const finger: Finger = {
    down(q) {
      held = tapped = null
      if (!shop.live()) return
      const at = p()
      for (const s of SORTS) {
        if (within(at.heap(s), q, 6) && left(s) > 0)
          held = { sort: s, at: q, wait: HOLD, moved: false, poured: false }
        else if (within(at.tube(s), q, 6)) tapped = s
      }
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
      tapped = null
    },
    cancel() {
      held = tapped = null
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
      turn = shake = ball = popped = cough = tray = 0
      shelved = false
    },
    told: () => {
      const r = round
      if (!r) return ''
      return NAME.price(r.price, purse(), worth(paid) > 0 ? inside() : null)
    },
    work: () => paid,
    ready: () =>
      !!round && (paid.dimes !== round.start.dimes || paid.pennies !== round.start.pennies),
    submit(): Judged {
      const r = round
      if (!r) throw new Error('no round')
      const verdict = judge(r, paid)
      end = verdict
      held = null
      flights = []
      drawTubes()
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
            drawTubes()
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
          tray = Math.max(0.01, k)
          drawPurse()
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
        drawTubes()
        drawFlights()
      }
      return flights.length > 0 || (held?.sort === 'pennies' && !held.moved)
    },
    hint() {
      const r = round
      if (!r || held || worth(paid) > 0) return null
      const at = p()
      const c = spot(at.heap('dimes'), 'dimes', left('dimes') - 1, r.all.dimes)
      return [
        { x: c.x, y: c.y },
        { x: at.tubes.x + at.tubes.w / 2, y: at.tubes.y + 20 },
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
