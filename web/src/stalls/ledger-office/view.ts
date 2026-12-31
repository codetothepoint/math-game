// The Ledger Office up close (specs/stalls/w04-ledger-office.md): Dorothy's rack, whose stacks can be broken open and strapped, a
// rope along each shelf for what goes to the ship, and the page where what stays is written.
import { CAST } from '../../places/port-ledger/cast.js'
import { box, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { confetti, sign, wall, words } from '../shop/look.ts'
import { comma, type Size } from '../shop/tens.ts'
import { at as put, catAsleep, catLooking, ghost, gull, lantern } from './harbor.ts'
import { art } from './lessons.ts'
import { aside, loading } from './loading.ts'
import { band, burst, stand, standing } from './loads.ts'
import { page, SHIP, slip, stamp, tick, wheel, why, wide, type Why } from './paper.ts'
import { buttons, plan, spots, type Needs, type Plan, type Spots } from './plan.ts'
import {
  breakOpen,
  freshRack,
  helper,
  judge,
  readRack,
  ready,
  rope,
  sent,
  stays,
  strap,
  tied,
  turn,
  write,
  written,
  type Rack,
  type Verdict,
} from './rack.ts'
import { tool } from './tools.ts'
import { adding, all, digits, left, ROUNDS, shelves, taking, type Job } from './rounds.ts'
import { LABEL, LESSONS, NAME, OPENING, OPENINGS, RESULT, SHELF } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
const clamp = (v: number, least: number, most: number): number => Math.max(least, Math.min(most, v))
const WOOD = {
  board: '#c98546',
  edge: '#6e3c17',
  back: '#f7e3bd',
  shade: '#ecd2a0',
  lit: '#e9ad6b',
}

/** The sum as the page has it. */
function sumOf(j: Job): string {
  const came = j.came ? ` + ${comma(j.came)}` : ''
  return `${comma(j.start)}${came}${j.want ? ` − ${comma(j.want)}` : ''} =`
}
const needs = (j: Job): Needs => ({
  shelves: shelves(j),
  ship: j.want > 0,
  boat: j.came > 0,
  sum: sumOf(j),
  title: j.want ? LABEL.stays : LABEL.many,
})

function room(at: Layout): string {
  const { view, shape, play } = at
  const y = view.bottom - (shape === 'wide' ? 70 : 118)
  const look = wall(view, y, {
    wall: '#8fcac2',
    stripe: '#9ed3cb',
    panel: '#b4693a',
    groove: '#8a4a22',
    floor: '#a9714a',
  })
  // The harbor through a window over the keeper, where the wall is bare.
  if (shape !== 'wide' || play.h / view.dp < 420) return look
  const [w, h] = [play.x - view.left - 70, 210]
  const [x, top] = [view.left + 34, view.top + (view.safe.top + 190) * view.dp]
  return (
    look +
    box(x, top, w, h, 10, { fill: '#c7ecfb', ink: WOOD.edge, w: 9 }) +
    path(
      `M${s1(x + 4)} ${s1(top + h * 0.62)}q${s1(w * 0.12)} -10 ${s1(w * 0.25)} 0t${s1(w * 0.25)} 0t${s1(w * 0.25)} 0t${s1(w * 0.25 - 8)} 0V${s1(top + h - 5)}H${s1(x + 4)}Z`,
      { fill: '#4fb0d9', w: 0 },
    ) +
    path(`M${s1(x + w / 2)} ${s1(top)}v${s1(h)}M${s1(x)} ${s1(top + h * 0.45)}h${s1(w)}`, {
      ink: WOOD.edge,
      w: 7,
    }) +
    box(x - 12, top + h - 4, w + 24, 16, 5, { fill: WOOD.board, ink: WOOD.edge, w: 4 })
  )
}

/** What each result is called where no ship is waiting, and only the page is judged (LO-10). */
const ALONE = {
  right: 'all',
  more: 'allMore',
  fewer: 'allFewer',
  short: 'short',
  over: 'over',
} as const

/** Where one of the crates is, and how it gets to where it goes. */
interface Pose {
  readonly x: number
  readonly y: number
  /** Its size, against the size it has on its shelf. */
  readonly k: number
}
interface Item {
  readonly g: SVGGElement
  readonly size: Size
  u: number
  now: Pose
  from: Pose
  to: Pose
  /** Seconds since it set off, below 0 while it waits, and how long it takes. */
  t: number
  lasts: number
  /** How high it is thrown, and how far it turns over. */
  hop: number
  spin: number
  /** Gone once it is there. */
  dies: boolean
  /** Seconds since it came down. */
  land: number
  rang: boolean
}
interface Bang {
  readonly x: number
  readonly y: number
  readonly r: number
  readonly kind: 'burst' | 'band'
  readonly w: number
  readonly h: number
  t: number
}
/** A wheel: where it has rolled to, and where the blank place is on its strip, if it still has one (LO-06). */
interface Roll {
  at: number
  to: number
  blank: number | null
}
/** What the result shows, each from 0 to 1. */
interface Show {
  slide: number
  door: number
  aboard: number
  act: number
  sent: number
  away: number
  tie: number
  count: number
  stamp: number
  turn: number
  cat: number
  why: number
  cheer: number
}
const still = (): Show => ({
  slide: 0,
  door: 0,
  aboard: 0,
  act: 0,
  sent: 0,
  away: 0,
  tie: 0,
  count: 0,
  stamp: 0,
  turn: 0,
  cat: 0,
  why: 0,
  cheer: 0,
})
type Held =
  | { readonly what: 'button'; readonly press: 'break' | 'strap'; readonly shelf: number }
  | {
      readonly what: 'wheel'
      readonly i: number
      readonly from: number
      last: number
      moved: boolean
    }
  | {
      readonly what: 'shelf'
      readonly shelf: number
      /** From the finger to the middle of the rope, where it was taken by it. */
      readonly off: number
      readonly by: 'rope' | 'load' | 'none'
      readonly load: number
      doing: 'none' | 'rope' | 'lift'
      at: Point
      stuck: boolean
    }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const groups = Array.from({ length: 12 }, () => stage.group())
  const [rackG, zoneG, loadsG, ropeG, buttonG, cardG, wheelG, sceneG, bangG, critterG, whyG, topG] =
    groups as [
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
      SVGGElement,
    ]
  const drawn = new WeakMap<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }
  let round: Job | null = null
  let rack: Rack = { n: [], goes: [], page: [] }
  let items: Item[][] = []
  /** Crates on their way out: ten that have been strapped. */
  let leaving: Item[] = []
  let bangs: Bang[] = []
  let rolls: Roll[] = []
  let ropeX: number[] = []
  let rattle: number[] = []
  let wiggle: number[] = []
  /** The shelf whose Break has been pointed out, until something on the rack changes (LO-09). */
  let called: number | null = null
  let held: Held | null = null
  /** The boat's crates have still to come in (LO-15). */
  let arriving = false
  let ended: Verdict | null = null
  /** What stays once it is over, as it is and after each ten that is tied, and which of those stands on the rack now. */
  let ties: ReturnType<typeof tied> = { racks: [], from: [] }
  let shown: number | null = null
  let show = still()
  /** Whether the ship has got what its slip says. */
  const served = (): boolean => sent(rack) === now().want

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  let planned: Plan | null = null
  const p = (): Plan => (planned ??= plan(shop.at(), needs(now())))
  const many = (): number => rack.n.length
  const rowOf = (at: Plan, i: number): Plan['rows'][number] => {
    const r = at.rows[i]
    if (!r) throw new Error('no such shelf')
    return r
  }
  const place = (at: Plan, i: number): Spots => spots(at, rowOf(at, i), rack.n[i] ?? 0)
  const size = (i: number): Size => (many() - 1 - i) as Size

  // ── the crates ──
  const home = (at: Plan, i: number, k: number): Pose => {
    const on = place(at, i)
    return { x: on.x(k, (rack.n[i] ?? 0) - (rack.goes[i] ?? 0)), y: rowOf(at, i).base, k: 1 }
  }
  function item(of: Size, at: Pose): Item {
    return {
      g: stage.group(loadsG),
      size: of,
      u: 0,
      now: at,
      from: at,
      to: at,
      t: 1,
      lasts: 1,
      hop: 0,
      spin: 0,
      dies: false,
      land: 1,
      rang: true,
    }
  }
  /** Every crate goes to its place, or is there at once. */
  function arrange(jump = false): void {
    const at = p()
    items.forEach((list, i) => {
      const { u } = place(at, i)
      list.forEach((it, k) => {
        const to = home(at, i, k)
        if (it.u !== u) {
          // It is drawn at its new size, and shrinks or grows to it from the one it had.
          if (it.u) it.now = { ...it.now, k: (it.now.k * it.u) / u }
          it.u = u
          it.g.innerHTML = stand(it.size, u)
        }
        if (jump || shop.calm) {
          it.now = it.from = it.to = to
          it.t = it.lasts = it.land = 1
          it.rang = true
        } else if (it.hop && it.t < it.lasts) it.to = to
        else if (it.to.x !== to.x || it.to.y !== to.y || it.now.k !== 1) {
          it.from = it.now
          it.to = to
          it.t = 0
          it.lasts = 0.17
          it.hop = it.spin = 0
        }
        pose(it)
      })
      ropeX[i] ??= place(at, i).rope(0)
      if (jump || shop.calm) ropeX[i] = ropeTo(at, i)
    })
  }
  const ropeTo = (at: Plan, i: number): number =>
    place(at, i).rope((rack.n[i] ?? 0) - (rack.goes[i] ?? 0))
  function pose(it: Item, dx = 0, dy = 0): void {
    const { x, y, k } = it.now
    const turning = it.t < it.lasts ? it.spin * (1 - Math.max(0, it.t) / it.lasts) : 0
    const dip = it.land < 0.26 ? Math.sin((it.land / 0.26) * Math.PI) * 0.2 : 0
    it.g.setAttribute(
      'transform',
      `translate(${s1(x + dx)} ${s1(y + dy)}) rotate(${s1(turning)}) scale(${(k * (1 + dip * 0.6)).toFixed(3)} ${(k * (1 - dip)).toFixed(3)})`,
    )
  }
  function build(): void {
    loadsG.replaceChildren()
    leaving = []
    items = rack.n.map((n, i) =>
      Array.from({ length: n }, () => item(size(i), { x: 0, y: 0, k: 1 })),
    )
  }
  /** Moves one on. True while it is still going. */
  function go(it: Item, dt: number): boolean {
    let going = false
    if (it.t < it.lasts) {
      it.t = Math.min(it.lasts, it.t + dt)
      const t = Math.max(0, it.t) / it.lasts
      const e = it.hop ? t : ease(t)
      it.now = {
        x: lerp(it.from.x, it.to.x, it.hop ? 1 - (1 - t) ** 1.4 : e),
        y: lerp(it.from.y, it.to.y, it.hop ? t * t : e) - it.hop * 4 * t * (1 - t) * 0.6,
        k: lerp(it.from.k, it.to.k, Math.min(1, e * 1.5)),
      }
      if (it.t >= it.lasts) {
        it.now = it.to
        if (it.hop) it.land = 0
        it.hop = 0
        if (!it.rang) {
          it.rang = true
          shop.play('blocks')
        }
      }
      going = true
    } else if (it.land < 0.26) {
      it.land += dt
      going = true
    }
    if (going) pose(it)
    return going
  }

  // ── what stands still ──
  function drawRack(at: Plan): void {
    const { rack: r, dp, post, rows, lip, pitch } = at
    let s =
      box(r.x + 5 * dp, r.y + 7 * dp, r.w, r.h, 8 * dp, { fill: 'rgba(40,25,20,.28)', w: 0 }) +
      box(r.x, r.y, r.w, r.h, 8 * dp, { fill: WOOD.board, ink: WOOD.edge, w: 3.5 * dp })
    rows.forEach((row, i) => {
      const shake = rattle[i] ?? 0
      const dx = shake > 0 ? Math.sin(shake * 46) * 5 * dp * shake : 0
      const x = r.x + post
      const w = r.w - post * 2
      s +=
        box(x, row.top, w, pitch - lip, 0, { fill: WOOD.back, w: 0 }) +
        box(x, row.top, w, 6 * dp, 0, { fill: WOOD.shade, w: 0 }) +
        box(x + dx, row.base, w, lip, 3 * dp, { fill: WOOD.board, ink: WOOD.edge, w: 2.5 * dp }) +
        path(`M${s1(x + dx + 5 * dp)} ${s1(row.base + 3.5 * dp)}h${s1(w - 10 * dp)}`, {
          ink: WOOD.lit,
          w: 2 * dp,
        })
      const name = SHELF[row.size]
      const fs = Math.min(17 * dp, Math.max(13.2 * dp, lip * 0.76))
      const y = row.base + lip / 2 + fs * 0.36
      s += at.low
        ? words(x + w - 8 * dp - wide(name, fs) + dx, y, fs, name, '#4a230b')
        : words(at.loads.x + 4 * dp + dx, y, fs, name, '#4a230b')
    })
    paint(rackG, s)
  }
  function drawButtons(at: Plan): void {
    let s = ''
    if (!ended)
      rack.n.forEach((_, i) => {
        const two = tools(at, i)
        const at0 = { dp: at.dp, calm: shop.calm }
        // Breaking stands back until it is needed: the ropes are what to do first.
        if (two.break)
          s += tool(
            'break',
            two.break,
            !breakOpen(rack, i) ? 'off' : called === i ? 'on' : 'quiet',
            {
              ...at0,
              w: wiggle[i] ?? 0,
            },
          )
        // Where nothing came in, tying is only the way back from a break, so it stands back.
        if (two.strap)
          s += tool('strap', two.strap, !strap(rack, i) ? 'off' : now().came ? 'on' : 'quiet', {
            ...at0,
            w: 0,
          })
      })
    paint(buttonG, s)
  }
  /** What the knob says: send, by pulling it that way, and once some go, how many. */
  function knob(x: number, y: number, w: number, h: number, goes: number, dp: number): string {
    const chevron = (cx: number, cy: number, r: number, way: 1 | -1): string =>
      `M${s1(cx - (way * r) / 2)} ${s1(cy - r)}l${s1(way * r)} ${s1(r)}l${s1(-way * r)} ${s1(r)}`
    if (goes === 0) {
      const r = Math.min(w * 0.18, h * 0.16)
      const [word, low] = [y - h * 0.2, y + h * 0.22]
      const fs = Math.max(13.2 * dp, Math.min(18 * dp, (w - 9 * dp) / (wide(LABEL.pull, 10) / 10)))
      return (
        sign(x, word, LABEL.pull, fs, '#fff') +
        path(chevron(x - r * 0.85, low, r, -1) + chevron(x + r * 0.85, low, r, -1), {
          ink: '#fff',
          w: 3.6 * dp,
        })
      )
    }
    const r = Math.min(4.5 * dp, h * 0.1)
    const [low, side] = [y + h * 0.29, w * 0.2]
    return (
      sign(x, y - h * 0.13, String(goes), Math.min(24 * dp, h * 0.5), '#fff') +
      path(chevron(x - side, low, r, -1) + chevron(x + side, low, r, 1), {
        ink: '#cfe7f8',
        w: 2.8 * dp,
      })
    )
  }
  const strapped = (i: number): boolean => i > 0 && (stays(rack)[i] ?? 0) >= 10
  const tools = (at: Plan, i: number): ReturnType<typeof buttons> =>
    buttons(at, i, strapped(i), breakOpen(rack, i) !== null)
  /** LO-02: the part of a shelf that goes is blue, from the rope on, and the rope says how many. */
  function drawRopes(at: Plan): void {
    const { dp, rows } = at
    let [zones, ropes] = ['', '']
    if (now().want && !ended)
      rows.forEach((row, i) => {
        const n = rack.n[i] ?? 0
        const goes = rack.goes[i] ?? 0
        const on = place(at, i)
        const x = ropeX[i] ?? on.rope(n - goes)
        const shake = rattle[i] ?? 0
        const dx = shake > 0 ? Math.sin(shake * 40) * 5 * dp * shake : 0
        const top = row.top + 2 * dp
        if (goes > 0) {
          const to = on.x(n - 1, n - goes) + on.slot / 2 + 5 * dp
          const end = Math.min(to + 15 * dp, at.rack.x + at.rack.w - at.post)
          const mid = row.base - row.h / 2
          zones += path(
            `M${s1(x)} ${s1(top + 2 * dp)}H${s1(to)}L${s1(end)} ${s1(mid)}L${s1(to)} ${s1(row.base - 1.5 * dp)}H${s1(x)}Z`,
            {
              fill: '#b4daf5',
              ink: SHIP.fill,
              w: 2.5 * dp,
            },
          )
        }
        const lit = held?.what === 'shelf' && held.shelf === i && held.doing === 'rope'
        const w = at.gap - 5 * dp
        const h = Math.min(row.h * 0.8, w * 1.75)
        const y = row.base - row.h * 0.5
        ropes +=
          path(`M${s1(x + dx)} ${s1(top)}V${s1(row.base)}`, { ink: '#6b4a1c', w: 6 * dp }) +
          path(`M${s1(x + dx)} ${s1(top)}V${s1(row.base)}`, { ink: '#e8c27a', w: 3 * dp }) +
          box(x + dx - w / 2, y - h / 2, w, h, 9 * dp, {
            fill: lit ? '#4a9be0' : SHIP.fill,
            ink: SHIP.edge,
            w: 3 * dp,
          }) +
          knob(x + dx, y, w, h, goes, dp)
      })
    paint(zoneG, zones)
    paint(ropeG, ropes)
  }
  const strip = (i: number) => {
    const r = rolls[i]
    return (at: number): string => {
      if (r?.blank !== null && r?.blank !== undefined) {
        if (at === r.blank) return ''
        if (at < r.blank && r.blank < 0) return String((((at + 11) % 10) + 10) % 10)
      }
      return String(((at % 10) + 10) % 10)
    }
  }
  function drawCards(at: Plan): void {
    const j = now()
    const { dp } = at
    const { sum, title, ship } = needs(j)
    paint(
      cardG,
      (at.slip
        ? slip(
            at.slip,
            j,
            dp,
            ended && j.want && served() ? show.sent : 0,
            ended !== null && j.want > 0,
          )
        : '') + page(at.page, sum, title, ship),
    )
  }
  function drawWheels(at: Plan): void {
    const { dp } = at
    // LO-12: against the sum that is written over them.
    const right = ended ? digits(left(now()), many()) : []
    paint(
      wheelG,
      at.page.wheels
        .map((r, i) => {
          const roll = rolls[i]
          if (!roll) return ''
          const lit = held?.what === 'wheel' && held.i === i
          const on = rack.page[i] === right[i] ? clamp(show.count * many() - i, 0, 1) : 0
          return (
            wheel(
              `wheel-${String(i)}`,
              r,
              dp,
              roll.at,
              strip(i),
              roll.blank !== null && Math.abs(roll.at - roll.blank) < 0.4,
              lit,
            ) + tick(r.x + r.w - 7 * dp, r.y + 7 * dp, 11 * dp, on)
          )
        })
        .join('') +
        // Its comma, between the wheels (PT-06).
        (many() === 4 && at.page.wheels[0]
          ? sign(
              at.page.wheels[0].x + at.page.wheels[0].w + 5.5 * dp,
              at.page.wheels[0].y + at.page.wheels[0].h - 22 * dp,
              ',',
              34 * dp,
              '#33211a',
            )
          : '') +
        (ended === 'right' && show.stamp > 0 ? stampAt(at) : ''),
    )
  }
  function stampAt(at: Plan): string {
    const { r, sum, head, dp, wheels: w } = at.page
    const [a, z] = [w[0], w.at(-1)]
    if (!a || !z) return ''
    const [before, after] = [a.x - r.x, r.x + r.w - z.x - z.w]
    // Beside the wheels where there is paper, or over the page's corner.
    if (before > 110 * dp)
      return stamp(r.x + (before - 7 * dp) / 2, r.y + r.h - 34 * dp, 26 * dp, show.stamp)
    if (after > 44 * dp)
      return stamp(
        r.x + r.w - (after - 7 * dp) / 2,
        r.y + r.h * 0.62,
        Math.min(26 * dp, after * 0.38),
        show.stamp,
      )
    return sum.y > head.y
      ? stamp(r.x + r.w - 15 * dp, r.y + 8 * dp, Math.min(20, r.w / dp / 9) * dp, show.stamp)
      : stamp(r.x + r.w - 13 * dp, r.y + r.h - 9 * dp, 17 * dp, show.stamp)
  }
  function drawBangs(): void {
    paint(
      bangG,
      bangs
        .map((b) =>
          put(
            b.x,
            b.y,
            b.kind === 'burst' ? burst(b.r, b.t) : band(b.w, b.h, Math.min(1, b.t * 2.2)),
          ),
        )
        .join(''),
    )
  }
  function drawPlay(): void {
    const at = p()
    drawRack(at)
    drawRopes(at)
    drawButtons(at)
    drawCards(at)
    drawWheels(at)
    drawBangs()
    drawHand(at)
  }
  /** The load under the finger, and where it would burst. */
  function drawHand(at: Plan): void {
    if (held?.what !== 'shelf' || held.doing !== 'lift') {
      paint(topG, '')
      return
    }
    const { dp } = at
    const below = at.rows[held.shelf + 1]
    const it = items[held.shelf]?.[held.load]
    if (!it) return
    it.g.setAttribute('opacity', '.25')
    const over = below && breakOpen(rack, held.shelf) && held.at.y > rowOf(at, held.shelf).base
    paint(
      topG,
      (below && breakOpen(rack, held.shelf)
        ? box(
            at.loads.x - 3 * dp,
            below.top + 3 * dp,
            at.loads.w + 5 * dp,
            at.pitch - at.lip - 5 * dp,
            9 * dp,
            {
              fill: over ? 'rgba(255,200,90,.42)' : 'none',
              ink: '#d9562f',
              w: 3.5 * dp,
              more: 'stroke-dasharray="11 9"',
            },
          )
        : '') +
        put(held.at.x, held.at.y + rowOf(at, held.shelf).h * 0.45, stand(it.size, it.u), 1.1, 5),
    )
  }

  // ── keys (SH-33) ──
  const keys = [0, 1, 2, 3].map((i) => ({
    more: stage.key('', () => {
      pull(i, 1)
    }),
    fewer: stage.key('', () => {
      pull(i, -1)
    }),
    break: stage.key('', () => {
      letGo()
      doBreak(i)
    }),
    strap: stage.key('', () => {
      letGo()
      doStrap(i)
    }),
  }))
  const wheels = [0, 1, 2, 3].map((i) => ({
    up: stage.key('', () => {
      spin(i, 1)
    }),
    down: stage.key('', () => {
      spin(i, -1)
    }),
  }))
  // CW-03: a digit sets the wheel it is pressed on.
  wheels.forEach(({ up, down }, i) => {
    for (const { node } of [up, down])
      node.addEventListener(
        'keydown',
        (e) => {
          if (/^\d$/.test(e.key) && shop.live() && i < many()) setDigit(i, Number(e.key))
        },
        { signal: stage.scope.signal },
      )
  })
  function placeKeys(): void {
    const at = p()
    const live = shop.live() && !ended
    keys.forEach((k, i) => {
      const here = i < many() && !ended
      const row = at.rows[i]
      const [n, goes] = [rack.n[i] ?? 0, rack.goes[i] ?? 0]
      const ropes = here && now().want > 0
      for (const key of [k.more, k.fewer]) key.node.hidden = !ropes
      const two = here ? tools(at, i) : { break: null, strap: null }
      k.break.node.hidden = !two.break
      k.strap.node.hidden = !two.strap
      k.strap.on(live && two.strap !== null && strap(rack, i) !== null)
      k.break.on(live && two.break !== null && breakOpen(rack, i) !== null)
      if (!row || !here) return
      const { x, w } = at.loads
      k.more.at(x, row.base - row.h, w / 2, row.h)
      k.fewer.at(x + w / 2, row.base - row.h, w / 2, row.h)
      // One more than there are says that there are no more (LO-09), so that key never goes dead.
      k.more.on(live)
      k.fewer.on(live && goes > 0)
      k.more.name(NAME.more(size(i), goes, n))
      k.fewer.name(NAME.fewer(size(i), goes, n))
      if (two.break) {
        k.break.at(two.break.x, two.break.y, two.break.w, two.break.h)
        k.break.name(NAME.break(size(i)))
      }
      if (two.strap) {
        k.strap.at(two.strap.x, two.strap.y, two.strap.w, two.strap.h)
        k.strap.name(NAME.strap(size(i)))
      }
    })
    wheels.forEach(({ up, down }, i) => {
      const r = at.page.wheels[i]
      for (const key of [up, down]) {
        key.node.hidden = !r || ended !== null
        key.on(live)
      }
      if (!r) return
      up.at(r.x, r.y, r.w, r.h / 2)
      down.at(r.x, r.y + r.h / 2, r.w, r.h / 2)
      up.name(NAME.up(size(i), rack.page[i] ?? null))
      down.name(NAME.down(size(i), rack.page[i] ?? null))
    })
  }

  // ── what a player does ──
  /** Something was made: it is drawn and kept, and a screen reader hears it. */
  function made(...told: string[]): void {
    placeKeys()
    drawPlay()
    stage.wake()
    shop.changed()
    shop.say(told.join(' '))
  }
  /** LO-09: there is nothing more to give here. The shelf rattles, and what could help is the button that wiggles. */
  function stuck(i: number): void {
    const by = helper(rack, i)
    rattle[i] = shop.calm ? 0 : 1
    called = by
    if (by !== null) wiggle[by] = 1
    shop.play('wobble')
    shop.begun()
    shop.say(by === null ? NAME.last : NAME.empty)
    drawPlay()
    stage.wake()
  }
  function roped(i: number, goes: number, say = true): boolean {
    const next = rope(rack, i, goes)
    if (!next) return false
    rack = next
    called = null
    shop.play('tick')
    arrange()
    if (say) made(NAME.goes(goes, size(i)))
    else {
      drawPlay()
      stage.wake()
    }
    return true
  }
  function pull(i: number, by: number): void {
    if (!shop.live()) return
    const to = (rack.goes[i] ?? 0) + by
    if (to > (rack.n[i] ?? 0)) stuck(i)
    else roped(i, to)
  }
  /** LO-03. `which` is the one that was dragged, and `from` where it was let go. */
  function doBreak(i: number, which?: number, from?: Point): void {
    if (!shop.live()) return
    const next = breakOpen(rack, i)
    if (!next) return
    const at = p()
    const list = items[i] ?? []
    const k = which ?? (stays(rack)[i] ?? 1) - 1
    const [it] = list.splice(k, 1)
    rack = next
    called = null
    wiggle[i] = 0
    if (it) {
      const { h } = rowOf(at, i)
      const c = from ?? { x: it.now.x, y: it.now.y - h * 0.5 }
      it.g.remove()
      const small = size(i + 1)
      const ten = Array.from({ length: 10 }, (_, j) => {
        // They come out of it where they were in it.
        const across = small === 0 ? 0 : ((j - 4.5) / 10) * h * 0.7
        const up = small === 0 ? (4.5 - j) * h * 0.09 : 0
        const one = item(small, {
          x: c.x + across,
          y: c.y + h * 0.4 + up,
          k: small === 0 ? 0.35 : 0.75,
        })
        one.t = -0.05 - j * 0.045
        one.lasts = 0.5
        one.hop = at.pitch * (0.5 + ((j * 7) % 5) * 0.08)
        one.spin = (j % 2 ? -1 : 1) * (small === 0 ? 260 : 40 + j * 6)
        one.rang = j % 3 !== 0
        return one
      })
      items[i + 1]?.splice((stays(rack)[i + 1] ?? 10) - 10, 0, ...ten)
      if (!shop.calm)
        bangs.push({ x: c.x, y: c.y, r: clamp(h * 0.8, 40, 105), kind: 'burst', w: 0, h: 0, t: 0 })
    }
    shop.play('pop')
    shop.play('tumble')
    rattle[i + 1] = shop.calm ? 0 : 0.6
    arrange()
    made(NAME.broke(size(i)), NAME.shelf(rack.n[i + 1] ?? 0, size(i + 1)))
  }
  /** LO-04. */
  function doStrap(i: number): void {
    if (!shop.live()) return
    const next = strap(rack, i)
    if (!next) return
    const at = p()
    const ten = items[i]?.splice(0, 10) ?? []
    const [a, z] = [ten[0], ten.at(-1)]
    rack = next
    called = null
    if (a && z) {
      const { base, h } = rowOf(at, i)
      const mid = (a.now.x + z.now.x) / 2
      for (const it of ten) {
        if (shop.calm) {
          it.g.remove()
          continue
        }
        it.from = it.now
        it.to = { x: lerp(it.now.x, mid, 0.8), y: base, k: 0.9 }
        it.t = 0
        it.lasts = 0.24
        it.hop = 0
        it.dies = true
        leaving.push(it)
      }
      const one = item(size(i - 1), { x: mid, y: base, k: 0.5 })
      one.t = -0.2
      one.lasts = 0.42
      one.hop = at.pitch * 0.5
      one.rang = false
      // It joins the ones that stay.
      items[i - 1]?.splice((stays(rack)[i - 1] ?? 1) - 1, 0, one)
      if (!shop.calm)
        bangs.push({
          x: mid,
          y: base,
          r: 0,
          kind: 'band',
          w: Math.max(50, (z.now.x - a.now.x) * 0.4),
          h: h * 0.9,
          t: 0,
        })
    }
    shop.play('snap')
    arrange()
    made(NAME.tied(size(i)), NAME.shelf(rack.n[i] ?? 0, size(i)))
  }
  const settleRoll = (i: number): void => {
    const [r, d] = [rolls[i], rack.page[i] ?? null]
    if (!r) return
    if (shop.calm) rolls[i] = { at: d ?? -1, to: d ?? -1, blank: d === null ? -1 : null }
  }
  /** LO-06: one more, or one less. The next digit comes down from above, as on every wheel in the port (CW-03). */
  function spin(i: number, by: number): void {
    const r = rolls[i]
    if (!shop.live() || !r || i >= many()) return
    rack = turn(rack, i, by)
    r.to += by
    settleRoll(i)
    shop.play('cog')
    made(NAME.page(rack.page))
  }
  function setDigit(i: number, d: number): void {
    rack = write(rack, i, d)
    rolls[i] = { at: shop.calm ? d : d - 0.6, to: d, blank: null }
    shop.play('cog')
    made(NAME.page(rack.page))
  }

  /** What a finger has is put down where it was, before anything else moves the crates or the window. */
  function letGo(): void {
    if (held?.what === 'shelf') items[held.shelf]?.[held.load]?.g.removeAttribute('opacity')
    held = null
  }

  // ── the finger ──
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  function buttonAt(at: Plan, q: Point): Held | null {
    let best: { held: Held; d: number } | null = null
    for (let i = 0; i < many(); i++) {
      const two = tools(at, i)
      for (const press of ['break', 'strap'] as const) {
        const r = two[press]
        if (!r || !within(r, q, 9 * at.dp)) continue
        // What stands on the shelf beside it, or on it, comes first.
        if (at.low ? q.y < rowOf(at, i).base - 2 * at.dp : q.x > at.loads.x - 2 * at.dp) continue
        // Two that are close to each other: the nearer one.
        const d = Math.hypot(q.x - r.x - r.w / 2, q.y - r.y - r.h / 2)
        if (!best || d < best.d) best = { held: { what: 'button', press, shelf: i }, d }
      }
    }
    return best?.held ?? null
  }
  function wheelAt(at: Plan, q: Point): number | null {
    const i = at.page.wheels.findIndex((r) => within(r, q, 3 * at.dp))
    if (i >= 0) return i
    // The brass round them is theirs as well: the nearest.
    const [a, z] = [at.page.wheels[0], at.page.wheels.at(-1)]
    if (!a || !z || !within({ x: a.x, y: a.y, w: z.x + z.w - a.x, h: a.h }, q, 12 * at.dp))
      return null
    return at.page.wheels.reduce(
      (best, r, k) =>
        Math.abs(r.x + r.w / 2 - q.x) < Math.abs((at.page.wheels[best]?.x ?? 0) + r.w / 2 - q.x)
          ? k
          : best,
      0,
    )
  }
  const finger: Finger = {
    down(q) {
      held = null
      if (!shop.live() || !round) return
      const at = p()
      const { dp } = at
      const press = buttonAt(at, q)
      if (press) {
        held = press
        return
      }
      const w = wheelAt(at, q)
      if (w !== null) {
        held = {
          what: 'wheel',
          i: w,
          from: Math.round(rolls[w]?.to ?? 0),
          last: Math.round(rolls[w]?.to ?? 0),
          moved: false,
        }
        drawWheels(at)
        return
      }
      if (!within(at.rack, q, 6 * dp)) return
      const shelf = at.rows.findIndex((r) => q.y < r.top + at.pitch)
      const i = shelf < 0 ? many() - 1 : shelf
      const on = place(at, i)
      const n = rack.n[i] ?? 0
      const rest = n - (rack.goes[i] ?? 0)
      const x = on.rope(rest)
      // The nearest of the rope and the crates.
      let [load, d] = [-1, 1e9]
      for (let k = 0; k < n; k++)
        if (Math.abs(on.x(k, rest) - q.x) < d) [load, d] = [k, Math.abs(on.x(k, rest) - q.x)]
      const byRope = now().want > 0 && Math.abs(q.x - x) <= Math.max(at.gap / 2, n === 0 ? 1e9 : 0)
      const far = d > on.slot / 2 + 16 * dp
      held = {
        what: 'shelf',
        shelf: i,
        off: byRope || Math.abs(q.x - x) < 26 * dp ? x - q.x : 0,
        by: byRope ? 'rope' : far ? 'none' : 'load',
        load,
        doing: 'none',
        at: q,
        stuck: false,
      }
    },
    move(q, start) {
      const h = held
      if (!h || h.what === 'button' || !round) return
      const at = p()
      const { dp } = at
      if (h.what === 'wheel') {
        const r = at.page.wheels[h.i]
        const roll = rolls[h.i]
        if (!r || !roll) return
        roll.at = h.from + (q.y - start.y) / (r.h * 0.6)
        roll.to = Math.round(roll.at)
        if (roll.to !== h.last) {
          h.last = roll.to
          h.moved = true
          const say = strip(h.i)(roll.to)
          rack = {
            ...rack,
            page: rack.page.map((d, k) => (k === h.i ? (say === '' ? null : Number(say)) : d)),
          }
          shop.play('cog')
          shop.changed()
        }
        if (shop.calm) roll.at = roll.to
        drawWheels(at)
        return
      }
      const i = h.shelf
      const rest = stays(rack)[i] ?? 0
      if (h.doing === 'none') {
        const [dx, dy] = [q.x - start.x, q.y - start.y]
        // Down with one that stays is breaking it open. Along the shelf is the rope.
        const down = dy > 0 && Math.abs(dy) > Math.abs(dx) * 0.8
        if (h.by === 'load' && h.load < rest && i < many() - 1 && at.breaks && down) {
          h.doing = 'lift'
          shop.play('lift')
          shop.begun()
        } else if (now().want && Math.abs(dx) > Math.abs(dy) * 0.6) h.doing = 'rope'
        else return
      }
      h.at = q
      if (h.doing === 'lift') {
        drawHand(at)
        return
      }
      const on = place(at, i)
      const x = q.x + h.off
      const n = rack.n[i] ?? 0
      ropeX[i] = clamp(x, on.rope(0), on.rope(n))
      const stay = on.nearest(x)
      if (n - stay !== rack.goes[i]) {
        roped(i, n - stay, false)
        shop.changed()
        placeKeys()
      } else drawRopes(at)
      // LO-09: past the last one.
      if (stay === 0 && x < on.rope(0) - 15 * dp && !h.stuck) {
        h.stuck = true
        stuck(i)
      }
    },
    up(q, far) {
      const h = held
      held = null
      if (!h || !round) return
      const at = p()
      if (h.what === 'button') {
        const again = buttonAt(at, q)
        if (again?.what === 'button' && again.press === h.press && again.shelf === h.shelf)
          (h.press === 'break' ? pressBreak : pressStrap)(h.shelf)
        return
      }
      if (h.what === 'wheel') {
        const r = at.page.wheels[h.i]
        if (!far && r) spin(h.i, q.y < r.y + r.h / 2 ? 1 : -1)
        else {
          // On a number it is on that number, wherever the strip had got to.
          const [roll, d] = [rolls[h.i], rack.page[h.i] ?? null]
          if (roll && d !== null) rolls[h.i] = { at: d + roll.at - roll.to, to: d, blank: null }
          made(NAME.page(rack.page))
        }
        return
      }
      const i = h.shelf
      if (h.doing === 'lift') {
        items[i]?.[h.load]?.g.removeAttribute('opacity')
        paint(topG, '')
        if (q.y > rowOf(at, i).base + 4 * at.dp && breakOpen(rack, i)) doBreak(i, h.load, q)
        else {
          shop.play('back')
          drawPlay()
        }
        return
      }
      if (h.doing === 'rope') {
        made(NAME.goes(rack.goes[i] ?? 0, size(i)))
        return
      }
      if (far || !now().want) return
      const n = rack.n[i] ?? 0
      if (n === 0) stuck(i)
      else if (h.by === 'rope') roped(i, 0)
      else if (h.by === 'load' && !roped(i, n - h.load) && h.load === 0) stuck(i)
    },
    cancel() {
      const h = held
      letGo()
      if (!h || !round) return
      if (!ended) {
        rolls.forEach((r, i) => {
          const d = rack.page[i] ?? null
          if (d !== null) rolls[i] = { at: d + r.at - r.to, to: d, blank: null }
        })
        drawPlay()
        stage.wake()
      }
    },
  }
  /** A button that can't break anything says why: its shelf rattles, or the one below, which is full. */
  function pressBreak(i: number): void {
    if (breakOpen(rack, i)) {
      doBreak(i)
      return
    }
    if ((stays(rack)[i] ?? 0) > 0 && (rack.n[i + 1] ?? 0) > 9) {
      full(i + 1)
    } else stuck(i)
  }
  function pressStrap(i: number): void {
    if (strap(rack, i)) doStrap(i)
    else full(i - 1)
  }
  /** LO-05: this shelf has no room. */
  function full(i: number): void {
    rattle[i] = shop.calm ? 0 : 1
    shop.play('wobble')
    shop.say(NAME.full(size(i)))
    stage.wake()
  }

  // ── what happens (LO §3) ──
  /** Once the crates are off, the rack has what stays, and then what that comes to with every ten tied (LO-15). */
  function restack(k: number): void {
    const to = ties.racks[k]
    if (shown === k || !to) return
    shown = k
    const own = rack
    rack = to
    build()
    arrange(true)
    rack = own
  }
  const final = (): Rack | null => (shown === null ? null : (ties.racks.at(-1) ?? null))
  /** The tens are tied one after another, the ones first: the band closes on ten, and one of the next size is up a shelf. */
  function drawTies(at: Plan): string {
    const many = ties.from.length
    const run = Math.min(show.tie, 1) * many
    const k = Math.min(Math.floor(run), many)
    const f = run - k
    const snapped = k < many && f >= 0.6
    restack(snapped ? k + 1 : k)
    const i = ties.from[k]
    // The last that grew is as big as the others now.
    if (!snapped)
      for (const it of items.flat())
        if (it.now.k !== 1) {
          it.now = it.to
          pose(it)
        }
    if (i === undefined || show.tie <= 0) return ''
    if (snapped) {
      const one = items[i - 1]?.at(-1)
      const grown = (f - 0.6) / 0.4
      if (one) {
        one.now = { ...one.to, k: 0.5 + 0.5 * grown + Math.sin(grown * Math.PI) * 0.25 }
        pose(one)
      }
      return ''
    }
    const row = rowOf(at, i)
    const on = spots(at, row, ties.racks[k]?.n[i] ?? 0)
    const [a, z] = [on.x(0, 99) - on.slot / 2, on.x(9, 99) + on.slot / 2]
    return put((a + z) / 2, row.base, band(z - a, high(row, on), Math.min(1, f / 0.4)))
  }
  /** A band goes over what it ties, however low that is. */
  const high = (row: Plan['rows'][number], on: Spots): number =>
    Math.min(row.h * 0.92, standing(row.size, on.u).h + 7)
  const missShelf = (): number => {
    const f = final()
    if (!f) return -1
    return f.n.findIndex((n, i) =>
      ended === 'more' ? (rack.page[i] ?? 0) > n : n > (rack.page[i] ?? 0),
    )
  }
  function drawEnd(): void {
    const at = p()
    const j = now()
    // A ship that got the wrong number leaves the wrong number behind, so that is never counted (LO-12).
    const tying = served() && (show.door >= 1 || !j.want) ? drawTies(at) : ''
    drawRack(at)
    paint(zoneG, '')
    paint(ropeG, '')
    paint(buttonG, '')
    drawCards(at)
    drawWheels(at)
    if (shown === null) {
      const off = ease(show.slide) * at.rack.w
      items.forEach((list, i) => {
        const rest = (rack.n[i] ?? 0) - (rack.goes[i] ?? 0)
        list.forEach((it, k) => {
          const gone = k >= rest
          pose(it, gone ? off : 0, 0)
          it.g.setAttribute(
            'opacity',
            gone && it.now.x + off > at.rack.x + at.rack.w - at.post ? '0' : '1',
          )
        })
      })
    }
    drawScene(at)
    drawCount(at, tying)
    drawWhy(at)
    drawTop(at)
    // Where the sum goes over everything, nothing sticks out from under it.
    const under = at.beside && show.why > 0.2 && at.why.w > at.rack.w ? '0' : '1'
    for (const g of [rackG, loadsG, cardG, wheelG, critterG]) g.setAttribute('opacity', under)
  }
  /** The harbor in front of the rack, while there is a ship to load: its layers are drawn once, and move. */
  let layers: SVGGElement[] = []
  function drawScene(at: Plan): void {
    const { want } = now()
    const { rack: r, dp } = at
    if (!want || show.door <= 0 || show.away >= 1) {
      sceneG.replaceChildren()
      layers = []
      return
    }
    const all = loading(r, { goes: rack.goes, want, ended, show }, dp)
    if (!sceneG.firstChild) {
      sceneG.innerHTML = `<clipPath id="harbor"><rect width="${s1(r.w)}" height="${s1(r.h)}" rx="${s1(8 * dp)}"/></clipPath><g clip-path="url(#harbor)"><g></g></g>`
      sceneG.setAttribute('transform', `translate(${s1(r.x)} ${s1(r.y)})`)
      const inside = sceneG.querySelector('g > g') ?? sceneG
      layers = all.map(() => stage.group(inside))
    }
    layers[0]?.parentElement?.setAttribute('transform', `translate(${s1(aside(show, r.w))} 0)`)
    all.forEach(({ html, where }, i) => {
      const g = layers[i]
      if (!g) return
      paint(g, html)
      g.setAttribute('transform', where)
    })
  }
  /** Dorothy counts what is left, from the top shelf down, and each digit that says so gets its tick. */
  function drawCount(at: Plan, tying: string): void {
    const f = final()
    if (!f || show.count <= 0 || show.why >= 1) {
      paint(critterG, tying)
      return
    }
    const { rows, rack: r, dp, post, pitch, lip } = at
    let s = ''
    const run = show.count * many()
    rows.forEach((row, i) => {
      const k = clamp(run - i, 0, 1)
      if (k <= 0) return
      const n = f.n[i] ?? 0
      const lit = run - i < 1.2 && show.count < 1
      if (lit)
        s += box(
          r.x + post + 2 * dp,
          row.top + 2 * dp,
          r.w - post * 2 - 4 * dp,
          pitch - lip - 3 * dp,
          7 * dp,
          { ink: '#fbc84a', w: 5 * dp },
        )
      const x = r.x + r.w - post - 24 * dp
      const y = row.base - row.h / 2
      s += put(
        x,
        y,
        oval(0, 0, 17 * dp, 17 * dp, { fill: '#fffaf0', ink: '#6e4a1c', w: 3 * dp }) +
          sign(0, 0, String(n), 21 * dp, '#33211a'),
        k < 0.5 ? 0.4 + k * 1.7 : 1.25 - 0.25 * ((k - 0.5) / 0.5),
      )
    })
    const i = missShelf()
    const row = rows[i]
    if (show.turn > 0 && row && (ended === 'more' || ended === 'fewer')) s += critters(at, i)
    if (show.cat > 0 && ended !== 'more' && ended !== 'fewer') s += sleeper(at)
    paint(critterG, s)
  }
  function critters(at: Plan, i: number): string {
    const row = rowOf(at, i)
    const f = final()
    if (!f) return ''
    const n = f.n[i] ?? 0
    const on = spots(at, row, n)
    const t = show.turn
    const k = clamp(row.h / 62, 0.7, 1.7)
    if (ended === 'more') {
      // The cat comes along the shelf with its lantern, and finds only where they would be.
      const extra = Math.min((rack.page[i] ?? 0) - n, 9)
      const first = on.x(n, 99) - on.slot / 2
      const end = on.x(n + extra - 1, 99) + on.slot / 2
      const walk = ease(clamp(t / 0.55, 0, 1))
      const edge = at.rack.x + at.rack.w - at.post
      const x = lerp(edge + 60 * k, Math.min(end + 50 * k, edge - 40 * k), walk)
      const seen = clamp((t - 0.4) / 0.3, 0, 1)
      let s = ''
      for (let e = 0; e < extra; e++)
        s += put(on.x(n + e, 99), row.base, ghost(row.size, on.slot * 0.9, row.h))
      const swing = t < 1 ? Math.sin(t * 20) * 4 : 0
      return (
        `<g opacity="${seen.toFixed(2)}">${s}</g>` +
        put(
          x - 38 * k + swing,
          row.base - 28 * k,
          lantern(clamp((end - first) * 0.75, 34, 90) / k),
          k,
        ) +
        put(x, row.base, catLooking(walk < 1 ? t * 5 : 0), k, 0, true)
      )
    }
    // The gulls take the ones nobody wrote down.
    const extra = Math.min(n - (rack.page[i] ?? 0), 3)
    let s = ''
    for (let e = 0; e < extra; e++) {
      const at0 = n - 1 - e
      const x = on.x(at0, 99)
      const d = clamp((t - e * 0.08) / 0.84, 0, 1)
      const down = ease(clamp(d / 0.45, 0, 1))
      const up = ease(clamp((d - 0.5) / 0.5, 0, 1))
      const gx = x + (1 - down) * 260 + up * 330
      const gy = row.base - row.h * 0.86 - (1 - down) * 190 - up * 240
      const it = items[i]?.[at0]
      if (it) it.g.setAttribute('opacity', d >= 0.5 ? '0' : '1')
      const flap = d < 1 ? Math.abs(Math.sin(d * 26 + e)) : 0.5
      s += put(
        gx,
        gy,
        (d >= 0.5 && it ? put(0, row.h * 0.86, stand(row.size, on.u / k), 1) : '') + gull(flap),
        k * 0.9,
        0,
        up <= 0,
      )
    }
    return s
  }
  /** The office cat, asleep on the last crate, and then on the sum. */
  function sleeper(at: Plan): string {
    const f = final()
    if (!f) return ''
    let i = f.n.length - 1
    while (i > 0 && !f.n[i]) i--
    const row = rowOf(at, i)
    const n = f.n[i] ?? 0
    const on = spots(at, row, n)
    const high = Math.min(row.h, on.u * ([1.15, 10.2, 11.4, 11.4][row.size] ?? 1))
    const x = n > 2 ? (on.x(n - 2, 99) + on.x(n - 1, 99)) / 2 : on.x(n - 1, 99)
    const t = show.cat
    const down = ease(clamp(t * 2, 0, 1))
    const k = clamp((row.h - high * 0.4) / 60, 0.62, 1.2)
    const y = row.base - high
    return t < 0.5
      ? put(
          lerp(at.rack.x + at.rack.w - 60, x, down),
          y - Math.sin(down * Math.PI) * 50,
          catLooking(t * 6),
          k * 0.9,
          0,
          true,
        )
      : put(x, y, catAsleep(t * 1.5), k)
  }
  function drawWhy(at: Plan): void {
    const j = now()
    if (show.why <= 0) {
      paint(whyG, '')
      return
    }
    const n = many()
    const a = all(j)
    const sums: Why['sums'][number][] = []
    if (j.came) sums.push({ op: '+', paper: adding(j.start, j.came, n) })
    if (j.want) sums.push({ op: '−', paper: taking(a, j.want, n) })
    const go = digits(j.want, n)
    const stay = digits(left(j), n)
    const [went, page] = [sent(rack), written(rack) ?? 0]
    const miss = went !== j.want
    const [mine, real] = miss ? [digits(went, n), go] : [digits(page, n), stay]
    const own =
      ended === 'right'
        ? null
        : {
            name: miss ? LABEL.sent : LABEL.wrote,
            digits: mine,
            ring: mine.map((d, i) => d !== real[i]),
          }
    const up = 1 - ease(clamp(show.why * 5, 0, 1))
    paint(
      whyG,
      why(
        at.why,
        { sums, shelves: stay.map((s, i) => ({ stay: s, go: go[i] ?? 0 })), ship: j.want > 0, own },
        at.dp,
        clamp((show.why - 0.15) / 0.8, 0, 1),
      ),
    )
    whyG.setAttribute('transform', `translate(0 ${s1(up * 40)})`)
    whyG.setAttribute('opacity', (1 - up).toFixed(2))
  }
  function drawTop(at: Plan): void {
    const { why: r, dp } = at
    let s = ''
    if (ended === 'right' && show.why > 0.2) {
      const [w, z] = [at.page.wheels[0], at.page.r]
      // On the sum's top edge where nothing is over it, in its empty corner, or on the page beside the wheels.
      if (r.x > shop.at().view.left + 70 * dp)
        s += put(r.x + 38 * dp, r.y + 3 * dp, catAsleep(0.2), 0.95 * dp)
      else if (r.w > 560 * dp)
        s += put(r.x + 58 * dp, r.y + r.h - 12 * dp, catAsleep(0.2), 1.3 * dp)
      else if (w && w.x - z.x > 44 * dp)
        s += put(
          (z.x + w.x - 7 * dp) / 2,
          z.y + z.h - 9 * dp,
          catAsleep(0.2),
          (w.x - z.x - 14 * dp) / 76,
        )
    }
    if (show.cheer > 0 && show.cheer < 1) {
      const { play } = shop.at()
      s += put(
        play.x + play.w / 2,
        play.y + play.h,
        [0, 0.4]
          .map((l) => confetti(show.cheer * 1.5 + l, (play.w * 0.94) / dp, (play.h * 0.94) / dp))
          .join(''),
        dp,
      )
    }
    paint(topG, s)
  }

  function submit(): Judged {
    const j = now()
    finger.cancel?.()
    const verdict = judge(j, rack)
    ended = verdict
    show = still()
    ties = tied(rack)
    shown = null
    bangs = []
    for (const it of leaving) it.g.remove()
    leaving = []
    rattle = rattle.map(() => 0)
    wiggle = wiggle.map(() => 0)
    // A wheel that is still on its way stands on its digit: nothing turns it from here on.
    rolls = rack.page.map((d) => ({ at: d ?? -1, to: d ?? -1, blank: d === null ? -1 : null }))
    arrange(true)
    drawBangs()
    placeKeys()
    const steps: Step[] = []
    let t = 0.05
    const step = (
      at: number,
      lasts: number,
      of: keyof Show,
      ...sounds: readonly Parameters<Shop['play']>[0][]
    ): void => {
      steps.push({
        at,
        for: lasts,
        show: (k) => {
          show[of] = k
          drawEnd()
        },
        ...(sounds.length
          ? {
              sound: () => {
                for (const s of sounds) shop.play(s)
              },
            }
          : {}),
      })
    }
    const ring = (at: number, sound: Parameters<Shop['play']>[0]): void => {
      steps.push({
        at,
        sound: () => {
          shop.play(sound)
        },
      })
    }
    const boxed = rack.goes.filter((g) => g > 0).length
    if (j.want) {
      step(t, 0.6, 'slide', 'slide')
      step(t + 0.35, 0.45, 'door')
      t += 0.8
      const each = 0.36
      step(t, each * boxed, 'aboard')
      for (let i = 0; i < boxed; i++) ring(t + each * (i + 0.78), 'thump')
      t += each * boxed + 0.12
      if (verdict === 'short') step(t, 1.7, 'act', 'flap', 'coo')
      else if (verdict === 'over') step(t, 1.5, 'act', 'creak', 'splash')
      else {
        step(t, 1.1, 'act', 'bottle')
        step(t + 0.05, 0.4, 'sent', 'bell')
      }
      t += verdict === 'short' ? 1.85 : verdict === 'over' ? 1.65 : 1.15
      if (served()) {
        step(t, 0.35, 'away')
        t += 0.35
      }
    }
    if (served() && ties.from.length) {
      const each = 0.75
      step(t, each * ties.from.length, 'tie')
      ties.from.forEach((_, i) => {
        ring(t + each * (i + 0.4), 'snap')
      })
      t += each * ties.from.length + 0.15
    }
    // The shelves are counted, or the page alone while the ship is still there.
    const lasts = 0.32 * many()
    step(t, lasts, 'count')
    for (let i = 0; i < many(); i++) ring(t + 0.32 * i + 0.1, 'peg')
    t += lasts + 0.15
    if (verdict === 'right') {
      step(t, 0.45, 'stamp', 'thump')
      t += 0.4
      step(t, 1.2, 'cat', 'meow')
      step(t + 0.1, 1.9, 'cheer', 'dance')
      t += 1.3
    } else if (verdict === 'more' || verdict === 'fewer') {
      step(t, 1.9, 'turn', verdict === 'more' ? 'creak' : 'flap')
      t += 2.05
    } else {
      t += 0.25
      step(t, 0.35, 'away')
    }
    step(t, 1.5, 'why', 'card')
    const [went, page, sum] = [sent(rack), written(rack) ?? 0, left(j)]
    return {
      right: verdict === 'right',
      line: RESULT[j.want ? verdict : ALONE[verdict]],
      steps,
      told: [
        ...(j.want ? [NAME.sent(went, j.want)] : []),
        (went === j.want ? NAME.counted : NAME.sum)(page, sum),
      ].join(' '),
    }
  }

  return {
    begin(next, work) {
      round = next
      planned = null
      const was = readRack(next, work)
      rack = was ?? freshRack(next)
      // LO-15: they come in as the round opens, and not again when it comes back.
      arriving = !was && next.came > 0
      held = ended = shown = called = null
      show = still()
      for (const g of [rackG, loadsG, cardG, wheelG, critterG]) g.setAttribute('opacity', '1')
      bangs = []
      ropeX = []
      rattle = rack.n.map(() => 0)
      wiggle = rack.n.map(() => 0)
      rolls = rack.page.map((d) => ({ at: d ?? -1, to: d ?? -1, blank: d === null ? -1 : null }))
      build()
    },
    work: () => rack,
    ready: () => round !== null && ready(round, rack),
    opening: () => (!round?.came ? OPENING : round.want ? OPENINGS.both : OPENINGS.came),
    told: () => (round ? `${NAME.job(round)} ${NAME.rack(rack.n)}` : ''),
    submit,
    finger,
    layout() {
      letGo()
      planned = null
      sceneG.replaceChildren()
      if (!round) return
      const at = p()
      if (ended) {
        if (shown === null) arrange(true)
        else {
          const k = shown
          shown = null
          restack(k)
        }
        placeKeys()
        drawEnd()
      } else {
        arrange(true)
        if (arriving && !shop.calm) {
          const start = digits(round.start, many())
          let late = 0
          items.forEach((list, i) => {
            list.slice(start[i]).forEach((it) => {
              it.now = it.from = { ...it.to, x: at.rack.x + at.rack.w + 60 }
              it.t = -0.35 - late * 0.03
              it.lasts = 0.5
              late++
              it.rang = late % 4 !== 1
              it.g.setAttribute('opacity', '0')
              pose(it)
            })
          })
        }
        placeKeys()
        drawPlay()
      }
      shop.people([])
    },
    frame(dt) {
      if (!round || ended) return false
      let going = false
      for (const it of [...items.flat(), ...leaving]) {
        const moved = go(it, dt)
        going ||= moved
        // One that comes in from outside shows once it is past the post.
        if (arriving) {
          const { rack: r, post } = p()
          it.g.setAttribute('opacity', it.now.x < r.x + r.w - post - 8 ? '1' : '0')
        }
      }
      if (arriving && !going) arriving = false
      leaving = leaving.filter((it) => {
        if (it.t < it.lasts) return true
        it.g.remove()
        return false
      })
      const at = p()
      let again = false
      rack.n.forEach((_, i) => {
        const to = ropeTo(at, i)
        const pulling = held?.what === 'shelf' && held.shelf === i && held.doing === 'rope'
        if (!pulling && Math.abs((ropeX[i] ?? to) - to) > 0.3) {
          ropeX[i] = shop.calm ? to : near(ropeX[i] ?? to, to, dt, 16)
          again = true
        }
        for (const list of [rattle, wiggle])
          if ((list[i] ?? 0) > 0) {
            list[i] = Math.max(0, (list[i] ?? 0) - dt * (list === rattle ? 2.4 : 1.1))
            again = true
          }
      })
      rolls.forEach((r, i) => {
        if (held?.what === 'wheel' && held.i === i) return
        if (Math.abs(r.at - r.to) > 0.004) {
          r.at = Math.abs(r.at - r.to) < 0.02 ? r.to : near(r.at, r.to, dt, 18)
          again = true
        } else if (r.blank !== null && r.to !== r.blank) {
          // Once it has turned to a digit, its strip is only digits.
          const d = rack.page[i] ?? 0
          rolls[i] = { at: d, to: d, blank: null }
        }
      })
      if (bangs.length) {
        for (const b of bangs) b.t += dt / (b.kind === 'burst' ? 0.62 : 0.4)
        bangs = bangs.filter((b) => b.t < 1)
        drawBangs()
        again = true
      }
      if (again) {
        drawRack(at)
        drawRopes(at)
        drawButtons(at)
        drawWheels(at)
      }
      return going || again
    },
    hint() {
      const j = round
      if (!j || held || ended || !j.want || rack.goes.some((g) => g > 0) || arriving) return null
      // Along the first shelf that has enough: so many go.
      const at = p()
      const want = digits(j.want, many())
      const i = want.findIndex((w, k) => w > 0 && w <= (rack.n[k] ?? 0))
      if (i < 0) return null
      const on = place(at, i)
      const n = rack.n[i] ?? 0
      const y = rowOf(at, i).base - rowOf(at, i).h * 0.4
      return [
        { x: on.rope(n), y },
        { x: on.rope(n - (want[i] ?? 0)), y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const OFFICE: Kind<Job> = {
  name: 'Ledger Office',
  keeper: ['dorothy', 'Dorothy'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
