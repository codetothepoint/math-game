// Counting House up close (specs/stalls/w04-counting-house.md): Zu's crane on the quay, a load of each size under it, and a ship with
// a hold for each of them.
import { box, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import { CAST } from '../../places/port-ledger/cast.js'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { confetti, GIVEN, MADE, move, sign, TERM } from '../shop/look.ts'
import { load, SIZES, span, WORTH, comma, type Size } from '../shop/tens.ts'
import { chart, terms, wideOf } from './chart.ts'
import { art } from './lessons.ts'
import { at as placeOf, fine, pile, slot, stacksOf, stepOf, type Room } from './piles.ts'
import { plan, type Plan } from './plan.ts'
import { bent, crane, hook, mud, quay, room, rope, sheet, stand, trolley } from './port.ts'
import {
  judge,
  lifts,
  NONE,
  ROOM,
  ROUNDS,
  total,
  tradable,
  type Loads,
  type Order,
  type Verdict,
} from './rounds.ts'
import {
  boat,
  crab,
  drop,
  fish,
  flag,
  gull,
  hull,
  propAt,
  propeller,
  ringOf,
  spots,
  tick,
  wash,
} from './ship.ts'
import { LABEL, LESSONS, liftsOf, NAME, OPENING, OPENING_TEN, places, RESULT } from './words.ts'

// ── how the crane keeps time (CH-02), in seconds ──
/** A finger that stays this long means more than one. */
const HOLD = 0.34
/** From one lift to the next: slow at first, and never quicker than the second of these. */
const PACE = [0.3, 0.07] as const
const QUICKER = 0.8
/** After every full ten it takes a breath, and starts again gently, so that a hand can stop at 40, 41 or 42. */
const BREATH = 0.45
const GENTLE = 0.19
export function pause(aboard: number, run: number, off = false): number {
  const past = off ? (10 - (aboard % 10)) % 10 : aboard % 10
  if (past === 0) return BREATH
  const pace = Math.max(PACE[1], PACE[0] * QUICKER ** (run - 1))
  return past < 3 ? Math.max(GENTLE, pace) : pace
}
/** How long one is in the air, when the crane is slow and when it is quick. */
const FLIGHT = [0.46, 0.26] as const
/** Where along its way it is let go. */
const DROP = 0.74
/** After so many taps in a row on one load, its tag says that it can be held. */
const TAPS = 4

const s1 = (v: number): string => v.toFixed(1)

interface Flight {
  readonly s: Size
  /** Which of its size it is, aboard. */
  readonly i: number
  readonly off: boolean
  readonly from: Point | null
  readonly for: number
  t: number
}
interface Press {
  readonly s: Size
  readonly off: boolean
  readonly start: Point
  at: Point
  t: number
  /** Lifts made by holding, and how long until the next. */
  run: number
  wait: number
  dragging: boolean
}

function read(work: unknown, o: Order): Loads {
  const list = (work as { aboard?: unknown } | null | undefined)?.aboard
  if (!Array.isArray(list) || list.length !== 4) return NONE
  const all = list as unknown[]
  const good = all.every(
    (v, s) =>
      typeof v === 'number' &&
      Number.isInteger(v) &&
      v >= 0 &&
      v <= (ROOM[s as Size] ?? 0) &&
      (s !== o.broken || v === 0),
  )
  return good ? (all as unknown as Loads) : NONE
}

/** What the result shows, each from 0 to 1. */
interface Show {
  crane: number
  open: number
  number: number
  few: number
  /** Too many lifts: their tag says so before the water goes. */
  much: number
  act: number
  more: number
  extra: number
  leave: number
  cheer: number
  why: number
}
const still = (): Show => ({
  crane: 0,
  open: 0,
  number: 0,
  few: 0,
  much: 0,
  act: 0,
  more: 0,
  extra: 0,
  leave: 0,
  cheer: 0,
  why: 0,
})
/** Up past where it stays, and back: from 0 to 1. */
const spring = (t: number): number =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 11) * Math.exp(-t * 4.5) * (1 - t)

function make(shop: Shop): ShopGame<Order> {
  const { stage } = shop
  const group = (parent?: Element): SVGGElement => stage.group(parent)
  const mudG = group()
  // Everything that moves with the ship: it goes further out when it is over, and up, down or over in the water.
  const shipG = group()
  const smokeG = group(shipG)
  const bodyG = group(shipG)
  const hullG = group(bodyG)
  const pilesG = [0, 1, 2, 3].map(() => group(bodyG))
  const platesG = group(bodyG)
  const ringG = group(bodyG)
  const washG = group(shipG)
  const aboutG = group(shipG)
  const boatG = group()
  const quayG = group()
  const craneG = group()
  const standsG = group()
  const airG = group()
  const boardG = group()
  const liftsG = group()
  const tipG = group()
  const cheerG = group()
  const whyG = group()
  const drawn = new Map<SVGGElement, string>()
  /** Nothing is drawn again as it was. */
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  type Each = [ones: number, tens: number, hundreds: number, thousands: number]
  let round: Order | null = null
  let aboard: Loads = NONE
  /** How many of each lie in their hold: the others are still in the air. */
  let landed: Each = [0, 0, 0, 0]
  let air: Flight[] = []
  let press: Press | null = null
  let taps = { s: 0 as Size, n: 0 }
  let held = false
  let end: Verdict | null = null
  let show = still()
  /** Some of it has moved: however many of its steps did, it is drawn once a frame. */
  let stale = false
  /** How long ago each size last landed, was counted, made a ten, or was refused, in seconds. */
  const long = (): Each => [9, 9, 9, 9]
  const since = { land: long(), count: long(), ten: long(), full: long() }
  /** With reduce motion on nothing hops or shakes (SH-34). */
  const stir = (what: keyof typeof since, s: Size): void => {
    if (!shop.calm) since[what][s] = 0
  }
  let rooms: Room[] = []

  let made: { layout: unknown; plan: Plan } | null = null
  const p = (): Plan => {
    const layout = shop.at()
    if (made?.layout !== layout) made = { layout, plan: plan(layout) }
    return made.plan
  }
  const order = (): Order => {
    if (!round) throw new Error('no round')
    return round
  }
  const works = (s: Size): boolean => round?.broken !== s
  const keyFor = (name: string, by: () => void) => stage.key(name, by)
  const ups = SIZES.flatMap((s) => [
    { s, many: 1, key: keyFor(NAME.lift(s), () => byKey(s, 1)) },
    { s, many: 10, key: keyFor(NAME.lift10(s), () => byKey(s, 10)) },
  ])
  const downs = SIZES.flatMap((s) => [
    { s, many: 1, key: keyFor(NAME.back(s), () => byKey(s, -1)) },
    { s, many: 10, key: keyFor(NAME.back10(s), () => byKey(s, -10)) },
  ])

  // ── what stands still ──
  function drawScene(): void {
    const now = round
    if (!now) return
    const q = p()
    paint(hullG, hull(q, now.broken) + propeller(q, 0.3) + drawFlag(q, now))
    paint(boatG, now.small === undefined ? '' : boat(q, now.small))
    drawCrane()
    for (const s of SIZES) drawPile(s)
    drawStands()
    drawPlates()
    drawBoard()
  }
  function drawCrane(): void {
    const q = p()
    let html = crane(q)
    for (const s of SIZES) {
      const x = q.cx(s)
      const y = q.beam + 15
      const k = 0.8
      const big = 1.05
      // CH-05: somebody who tries it anyway sees it swing, and the bird holds on.
      const swing =
        since.full[s] < 0.7 ? Math.sin(since.full[s] * 24) * 26 * (1 - since.full[s] / 0.7) : 0
      html +=
        trolley(x, q.beam) +
        (works(s)
          ? rope(x, y + 5, x, y + 14) + move(x, y + 14, hook(k * 0.95))
          : `<g transform="rotate(${s1(swing)} ${s1(x)} ${s1(y + 4)})">${rope(x, y + 5, x, y + 8)}${move(x, y + 8 + 34 * big, bent(big))}</g>`)
    }
    paint(craneG, html)
  }
  function drawFlag(q: Plan, now: Order, down = 0): string {
    const { note } = q
    const r = { ...q.flag, y: q.flag.y + down }
    const room = r.w - 26
    const fit = (text: string, most: number): number => Math.min(most, room / wideOf(text, 1))
    if (now.list) {
      const lines = now.list.map(([n, s]) => places(n, s))
      const size = Math.max(note, Math.min(r.h / 3.7, ...lines.map((l) => fit(l, 34))))
      return flag(
        r,
        lines.map((l) => [l, size] as const),
      )
    }
    if (now.small !== undefined) {
      const [times, boat] = LABEL.times
      const low = Math.max(note, fit(boat, 34))
      return flag(r, [
        [times, fit(times, Math.min(46, r.h * 0.88 - low))],
        [boat, low],
      ])
    }
    const text = comma(now.target)
    return flag(r, [
      [text, fit(text, r.h * 0.56)],
      [LABEL.crates, Math.max(note, r.h * 0.22)],
    ])
  }
  function drawStands(): void {
    const q = p()
    let html = ''
    for (const s of SIZES) {
      const can = works(s)
      const on = press !== null && !press.off && press.s === s
      const at = q.spot(s)
      const w = span(s, at.u).w
      const shake =
        since.full[s] < 0.4 ? Math.sin(since.full[s] * 60) * 6 * (1 - since.full[s] / 0.4) : 0
      html += stand(q, s, comma(WORTH[s] ?? 1), on, !can)
      if (!can) html += move(shake, 0, sheet(q, s))
      else {
        // Under a finger it leaves the ground a little: the crane has it.
        const up = on ? 9 : 0
        html += move(shake, -up, (up ? shade(q, s) : '') + load(s, at.x - w / 2, at.y, at.u))
      }
    }
    paint(standsG, html)
  }
  const shade = (q: Plan, s: Size): string => {
    const at = q.spot(s)
    const w = span(s, at.u).w
    return box(at.x - w / 2, at.y + 7, w * 0.82, 6, 3, { fill: 'rgba(80,50,20,.3)', w: 0 })
  }
  function drawPile(s: Size): void {
    const q = p()
    const g = pilesG[s]
    if (!g) return
    const n = Math.max(0, landed[s] - (press?.dragging && press.off && press.s === s ? 1 : 0))
    const r = rooms[s] ?? { from: 1, to: 1, t: 1 }
    // The last one comes down with a bounce, and the others give a little under it.
    const t = since.land[s] / 0.26
    const live = t < 1 && n > 0
    const hop = live ? Math.abs(Math.sin(t * Math.PI * 1.6)) * (1 - t) * 0.75 * q.u : 0
    const give = live ? 1 - 0.045 * Math.sin(Math.min(1, t * 1.6) * Math.PI) * (1 - t) : 1
    const foot = q.floor - 5
    let html = pile(q, s, n, r, hop)
    if (live && give !== 1)
      html = `<g transform="translate(0 ${s1(foot * (1 - give))}) scale(1 ${give.toFixed(3)})">${html}</g>`
    // A full ten has just become one of the next size.
    const lit = since.ten[s] / 0.5
    if (lit < 1 && s < 3 && n >= 10) {
      const { x, y, u } = placeOf(q, s, Math.floor(n / 10) * 10 - 10, r)
      const { w, h } = span((s + 1) as Size, u)
      const by = 3 + lit * 9
      html += box(x - by, y - h - by, w + by * 2, h + by * 2, 8, {
        ink: '#fff3b0',
        w: 6,
        more: `opacity="${(1 - lit).toFixed(2)}"`,
      })
    }
    paint(g, html)
  }
  /** CH-05: what the boards over a hold mean, on a board of its own. */
  function none(q: Plan, s: Size): string {
    const { note } = q
    const r = q.hold(s)
    const [no, what] = LABEL.none(s)
    // In the narrowest holds its number, as on the load's own tag.
    const kinds = [[`${no} ${what}`], [no, what], [no, comma(WORTH[s] ?? 1)]]
    const wide = (rows: readonly string[]): number => Math.max(...rows.map((t) => wideOf(t, 0.95)))
    const rows = kinds.find((k) => wide(k) * note <= r.w - 2) ?? kinds[2] ?? []
    const size = Math.max(note, Math.min(note * 1.4, (r.w - 16) / wide(rows)))
    const w = Math.min(wide(rows) * size + 12, r.w + 4)
    const h = size * (1.2 * rows.length + 0.3)
    const y = r.y + r.h * 0.6
    return (
      box(q.cx(s) - w / 2, y - h / 2, w, h, 8, { fill: '#fffaf0', ink: '#6e4322', w: 4 }) +
      rows
        .map((t, i) => sign(q.cx(s), y + (i - (rows.length - 1) / 2) * size * 1.15, t, size, GIVEN))
        .join('')
    )
  }
  function drawPlates(): void {
    const q = p()
    const { note, lip, floor } = q
    let html = ''
    for (const s of SIZES) {
      if (!works(s)) {
        if (!end) html += none(q, s)
        continue
      }
      const n = aboard[s]
      const r = q.hold(s)
      const y = floor + lip / 2 - 1
      const h = lip - 12
      const pop = since.count[s] < 0.16 ? 1 + 0.22 * Math.sin((since.count[s] / 0.16) * Math.PI) : 1
      const size = Math.min(h * 0.86, note * 1.5)
      // CH-02: a button that takes one off, and beside it how many there are. The number stays where it is when the button comes.
      const [bw, gap] = [Math.max(h * 1.3, wideOf(LABEL.off, note) + 16), 7]
      const w = Math.min(r.w - 2 - bw - gap, Math.max(70, note * 3.2))
      const x = q.cx(s) + (end ? 0 : (bw + gap) / 2)
      html +=
        box(x - w / 2, y - h / 2, w, h, h / 2, { fill: '#fffaf0', ink: '#0f4f4a', w: 4 }) +
        move(
          x,
          y,
          sign(0, 0, String(n), size, n > 0 ? MADE : '#b9a993'),
          ` scale(${pop.toFixed(2)})`,
        )
      if (end) continue
      const bx = x - w / 2 - gap - bw
      const down = press !== null && press.off && press.s === s ? 4 : 0
      const [fill, edge, ink] =
        n > 0 ? ['#e4572e', '#a83a18', '#64170f'] : ['#8fb5b2', '#6f9c98', '#3f7f7a']
      html +=
        box(bx, y - h / 2 + 3, bw, h, 9, { fill: edge, ink, w: 4 }) +
        box(bx, y - h / 2 - 2 + down, bw, h - 1, 9, { fill, ink, w: 4 }) +
        sign(
          bx + bw / 2,
          y - 2 + down,
          LABEL.off,
          Math.max(note, h * 0.66),
          n > 0 ? '#fff' : '#d5e6e4',
        )
    }
    paint(platesG, html)
  }
  function drawBoard(): void {
    const { board: b, note, tall } = p()
    const parts = terms(aboard)
    const many = liftsOf(lifts(aboard))
    const small = Math.max(note, Math.min(28, b.h * 0.5))
    const w = wideOf(liftsOf(88), small) + 22
    const tag = { x: b.x + b.w - w - 7, y: b.y + (b.h - 3 - small * 1.45) / 2, w, h: small * 1.45 }
    const much = show.much
    const [tx, ty] = [tag.x + tag.w / 2, tag.y + tag.h / 2]
    paint(
      liftsG,
      move(
        tx - much * tag.w * 0.3,
        ty + much * tag.h * 0.3,
        box(-tag.w / 2, -tag.h / 2, tag.w, tag.h, 9, {
          fill: much ? '#ffd9cc' : '#ffe9a8',
          ink: much ? TERM : '#8a5426',
          w: 3.5,
        }) +
          sign(0, 0, many, small, much ? TERM : GIVEN) +
          (end ? tick(4 - tag.w / 2, 2 - tag.h / 2, show.few, 19) : ''),
        much
          ? ` scale(${(1 + 0.4 * ease(much)).toFixed(2)}) rotate(${s1(Math.sin(much * Math.PI * 4) * 5 * (1 - much))})`
          : '',
      ),
    )
    let html = ''
    const left = b.x + 16
    const wide = tag.x - 14 - left
    const y = b.y + (b.h - 3) / 2
    const line = parts.join(' + ')
    if (!parts.length)
      html += `<text x="${s1(left)}" y="${s1(y + small * 0.33)}" font-size="${s1(small * 0.95)}" fill="#a08a6c">${LABEL.nothing}</text>`
    else {
      const most = tall ? 34 : b.h * 0.62
      let size = Math.min(most, wide / wideOf(line, 1))
      let rows = [line]
      if (size < note && parts.length > 1 && b.h > note * 2.3) {
        const cut = Math.ceil(parts.length / 2)
        rows = [`${parts.slice(0, cut).join(' + ')} +`, parts.slice(cut).join(' + ')]
        size = Math.min(b.h * 0.38, ...rows.map((r) => wide / wideOf(r, 1)))
      }
      rows.forEach((r, i) => {
        const ry = y + (i - (rows.length - 1) / 2) * size * 1.15
        html += `<text x="${s1(left)}" y="${s1(ry + size * 0.35)}" font-size="${s1(size)}" fill="${MADE}">${r}</text>`
      })
    }
    paint(boardG, html)
  }
  /** CH-02: found by tapping a few times. */
  function drawTip(): void {
    const { note, left, right, edge, spot } = p()
    if (end || held || taps.n < TAPS || press) {
      paint(tipG, '')
      return
    }
    const size = note * 1.05
    const at = spot(taps.s)
    const w = wideOf(LABEL.hold, size) + 30
    const x = Math.max(left + w / 2, Math.min(right - w / 2, at.x))
    const y = Math.max(edge - 6, at.y - span(taps.s, at.u).h - 40)
    paint(
      tipG,
      box(x - w / 2, y - size * 0.95, w, size * 1.9, 12, { fill: '#fffdf4', w: 4 }) +
        path(`M${s1(at.x - 9)} ${s1(y + size * 0.92)}l9 13l9 -13`, {
          fill: '#fffdf4',
          w: 4,
        }) +
        path(`M${s1(at.x - 9)} ${s1(y + size * 0.88)}h18`, { ink: '#fffdf4', w: 6 }) +
        sign(x, y, LABEL.hold, size, GIVEN),
    )
  }

  // ── loads in the air ──
  const quaySpot = (s: Size): Point => {
    const q = p()
    const at = q.spot(s)
    return { x: at.x - span(s, at.u).w / 2, y: at.y }
  }
  function drawAir(): void {
    const q = p()
    let html = ''
    /** A rope from the beam down. It goes behind the numbers on the ship, so that they can be read while it runs. */
    const line = (x: number, y: number): string => {
      const [a, b] = [q.floor + 4, q.water - 4]
      return (
        rope(x, q.beam + 20, x, Math.max(q.beam + 21, Math.min(y, a))) +
        (y > b ? rope(x, b, x, y) : '')
      )
    }
    for (const f of air) {
      const { s } = f
      const a = f.from ?? quaySpot(s)
      const b = slot(q, s, f.i, rooms[s]?.to ?? 1)
      const t = f.off ? 1 - f.t : f.t
      const k = Math.min(1, t / DROP)
      const e = ease(k)
      const fall = Math.max(0, (t - DROP) / (1 - DROP))
      const size = lerp(q.spot(s).u, b.u, e)
      const over = Math.min(2.6 * q.u, 34)
      const x = lerp(a.x, b.x, e)
      const y = lerp(a.y, b.y - over, e) + over * fall * fall
      const { w, h } = span(s, size)
      const swing = Math.sin(k * Math.PI * 2) * (s === 0 ? 9 : 4)
      const mid = x + w / 2
      if (fall === 0) {
        const top = y - h - Math.max(12, size)
        html +=
          line(mid, top - 6) +
          trolley(mid, q.beam) +
          path(
            `M${s1(mid)} ${s1(top + 4)}L${s1(x + w * 0.2)} ${s1(y - h * 0.94)}M${s1(mid)} ${s1(top + 4)}L${s1(x + w * 0.8)} ${s1(y - h * 0.94)}`,
            {
              ink: '#5a4030',
              w: 3,
            },
          ) +
          move(mid, top - 12, hook(0.62))
      } else html += line(mid, y - h - 30 - fall * 60)
      html += `<g transform="rotate(${s1(swing)} ${s1(mid)} ${s1(y - h)})">${fine(s, x, y, size)}</g>`
    }
    if (press?.dragging) {
      const { u } = q.spot(press.s)
      const { w, h } = span(press.s, u)
      const [x, y] = [press.at.x - w / 2, press.at.y + h / 2]
      html += line(press.at.x, y - h - 14) + trolley(press.at.x, q.beam) + fine(press.s, x, y, u)
    }
    paint(airG, html)
  }

  // ── lifting ──
  const quiet = { t: 0, last: -1 }
  /** The crane is quick, and its sounds aren't to pile up. */
  function sound(name: Parameters<Shop['play']>[0], step?: number): void {
    if (quiet.t - quiet.last < 0.09) return
    quiet.last = quiet.t
    shop.play(name, step)
  }
  const THUD = ['peg', 'clack', 'blocks', 'thump'] as const
  function count(s: Size, by: number): void {
    aboard = aboard.map((v, i) => (i === s ? v + by : v)) as unknown as Loads
    stir('count', s)
  }
  function makeRoom(s: Size): void {
    const to = stepOf(Math.max(1, stacksOf(s, aboard[s])))
    const was = rooms[s] ?? { from: 1, to: 1, t: 1 }
    if (was.to !== to) rooms[s] = { from: was.to, to, t: shop.calm ? 1 : 0 }
  }
  function touchDown(s: Size): void {
    landed[s]++
    stir('land', s)
    if (landed[s] % 10 === 0 && s < 3) {
      stir('ten', s)
      // Every ten is a note higher than the one before.
      shop.play('stone', Math.min(9, landed[s] / 10 - 1))
    } else sound(THUD[s])
  }
  /** One more aboard, or one fewer. False where there is no room, or nothing left. */
  function lift(s: Size, off: boolean, from: Point | null = null, quick = 0): boolean {
    if (!shop.live() || !works(s)) return false
    if (off ? aboard[s] === 0 : aboard[s] >= ROOM[s]) {
      if (!off) {
        stir('full', s)
        shop.play('back')
        shop.say(NAME.full(s))
      }
      return false
    }
    count(s, off ? -1 : 1)
    makeRoom(s)
    // Never so much shorter than the one before that it would be there first.
    const time = Math.max(FLIGHT[1], FLIGHT[0] - quick * 0.03)
    if (off) {
      // One that is still on its way up turns round; otherwise the last one down goes.
      const up = air.findLast((f) => f.s === s && !f.off)
      if (up) {
        air = air.map((f) => (f === up ? { ...f, off: true, t: 1 - f.t } : f))
      } else {
        landed[s]--
        if (!shop.calm) air.push({ s, i: landed[s], off, from, for: time, t: 0 })
      }
      sound(quick ? 'tick' : 'lift')
    } else if (shop.calm) touchDown(s)
    else {
      air.push({ s, i: aboard[s] - 1, off, from, for: time, t: 0 })
      sound(quick > 3 ? 'tick' : 'lift')
    }
    if (shop.calm) drawPile(s)
    shop.changed()
    return true
  }
  function after(): void {
    drawPlates()
    drawBoard()
    drawStands()
    drawTip()
    drawAir()
    for (const s of SIZES) drawPile(s)
    placeKeys()
    stage.wake()
  }
  function byKey(s: Size, by: number): void {
    let any = false
    for (let i = 0; i < Math.abs(by); i++) {
      if (!lift(s, by < 0, null, i)) break
      any = true
    }
    after()
    if (any) shop.say(NAME.aboard(aboard))
  }
  /** What a finger is on: the nearest size, on the quay or aboard. */
  function under(q: Point): { s: Size; off: boolean } | null {
    const { left, right, end: e, edge, rail, bottom, dp, cx, spot, wide } = p()
    if (q.x < left - 10 || q.y < rail - 30 || q.y > bottom + 14 * dp) return null
    // A block stands higher than the quay's edge.
    const { x, y, u: side } = spot(3)
    const { w, h } = span(3, side)
    const onBlock = q.y < edge && Math.abs(q.x - x) < w / 2 && q.y > y - h
    const away = (r: { x: number; y: number; w: number; h: number }): number =>
      Math.hypot(Math.max(r.x - q.x, 0, q.x - r.x - r.w), Math.max(r.y - q.y, 0, q.y - r.y - r.h))
    if (q.y >= edge || onBlock) {
      if (q.x > (wide ? e : right) + 12 * dp) return null
      const s = onBlock
        ? 3
        : SIZES.reduce((a, b) => (away(spot(b).cell) < away(spot(a).cell) ? b : a))
      return { s, off: false }
    }
    if (q.x > e + 12 * dp) return null
    const s = SIZES.reduce((a, b) => (Math.abs(cx(b) - q.x) < Math.abs(cx(a) - q.x) ? b : a))
    return { s, off: true }
  }
  /** Carried by a finger as far as the ship, or off it. */
  function carried(now: Press): boolean {
    const { left, right, edge, rail, water } = p()
    const { x, y } = now.at
    const over = x > left - 20 && x < right + 10 && y > rail - 120 && y < Math.max(edge, water) + 10
    return now.off ? !over : over
  }
  const finger: Finger = {
    down(q) {
      press = null
      if (!shop.live() || !round) return
      const on = under(q)
      if (!on) return
      if (!works(on.s)) {
        stir('full', on.s)
        shop.play('back')
        shop.say(NAME.broken(on.s))
        stage.wake()
        return
      }
      if (on.off && aboard[on.s] === 0) return
      press = { ...on, start: q, at: q, t: 0, run: 0, wait: HOLD, dragging: false }
      shop.play('hover')
      after()
    },
    move(q) {
      if (!press) return
      press.at = q
      const { dp } = p()
      // A thumb that rolls is still holding. Once the crane is going, only letting go stops it.
      if (
        !press.dragging &&
        press.run === 0 &&
        Math.hypot(q.x - press.start.x, q.y - press.start.y) > 18 * dp
      ) {
        press.dragging = true
        shop.begun()
        after()
      }
      if (press.dragging) drawAir()
    },
    up() {
      const was = press
      press = null
      if (!was || !round) return
      if (was.dragging) {
        if (carried(was)) {
          const { w, h } = span(was.s, p().spot(was.s).u)
          lift(was.s, was.off, { x: was.at.x - w / 2, y: was.at.y + h / 2 })
        } else shop.play('back')
        taps = { s: was.s, n: 0 }
      } else if (was.run === 0) {
        lift(was.s, was.off)
        taps = was.off ? { s: was.s, n: 0 } : { s: was.s, n: taps.s === was.s ? taps.n + 1 : 1 }
      }
      after()
      shop.say(NAME.aboard(aboard))
    },
    cancel() {
      if (!press) return
      press = null
      if (round) after()
    },
  }

  /** What the keys were last placed for: while the crane runs nothing else changes them. */
  let keyed: Loads | null = null
  function placeKeys(): void {
    keyed = aboard
    const q = p()
    const live = shop.live() && !end
    for (const { s, many, key } of ups) {
      const r = q.spot(s).cell
      key.node.hidden = end !== null
      const h = r.h / 2
      key.at(r.x, many === 1 ? r.y + h : r.y, r.w, h)
      key.on(live && works(s) && aboard[s] + many <= ROOM[s])
    }
    for (const { s, many, key } of downs) {
      const r = q.hold(s)
      key.node.hidden = end !== null
      const h = (r.h + q.lip) / 2
      key.at(r.x, many === 1 ? r.y + h : r.y, r.w, h)
      key.on(live && aboard[s] >= many)
    }
  }

  // ── the result ──
  function drawEnd(): void {
    const now = round
    if (!now || !end) return
    const q = p()
    const { view, edge, keel, water, left, right, away, wide, bottom } = q
    const out = ease(show.why)
    const gone = ease(show.crane)
    // The quay goes down out of the way, so that the ship is seen to its keel.
    const low = Math.max(
      edge,
      wide ? Math.min(view.bottom - 70, keel + 64) : Math.max(bottom, keel + 74),
    )
    const y = lerp(edge, low, ease(show.open))
    paint(quayG, quay(q, y, now.small === undefined))
    paint(craneG, '')
    // The crane rolls away along the quay, with its board. How many lifts it took stays, where that is what counts.
    standsG.setAttribute('opacity', Math.max(0, 1 - gone * 1.6).toFixed(2))
    const off = `translate(${s1(-gone * (q.end - view.left + 60))} 0)`
    const counts = end === 'right' || end === 'tide'
    for (const g of counts ? [craneG, boardG] : [craneG, boardG, liftsG])
      g.setAttribute('transform', off)
    paint(craneG, crane(q))
    liftsG.setAttribute('opacity', Math.max(0, 1 - Math.max(show.leave, out) * 2).toFixed(2))
    boatG.setAttribute('opacity', Math.max(0, 1 - gone * 1.5).toFixed(2))
    paint(tipG, '')
    // Further out it is smaller: it stands on the water where `away` has room for it.
    const room: Readonly<Record<Verdict, readonly [over: number, under: number]>> = {
      right: [22, 44],
      tide: [26, keel - water + 74],
      few: [keel - water + 44, 22],
      many: [-(water - q.rail) + 40, keel - q.rail + 16],
    }
    const [over, under] = room[end]
    const high = water - q.flag.y - q.low + over
    const scale = Math.min(1, away.w / (right - left + 50), (away.h - 8) / (high + under))
    const k = lerp(1, scale, out)
    const [ax, ay] = [
      lerp((left + right) / 2, away.x + away.w / 2, out),
      lerp(
        // One that floats high is looked at from higher up, or its flag would be out of sight.
        water + (end === 'few' ? 66 * ease(show.act) : 0),
        away.y + 4 + high * scale + (away.h - 8 - (high + under) * scale) * 0.62,
        out,
      ),
    ]
    shipG.setAttribute(
      'transform',
      `translate(${s1(ax)} ${s1(ay)}) scale(${k.toFixed(3)}) translate(${s1(-(left + right) / 2)} ${s1(-water)})`,
    )
    body(q)
    drawBoard()
    drawPlates()
    paint(mudG, end === 'tide' ? mud(q, low, ease(show.act)) : '')
    drawAbout(q)
    drawCheer(q)
    whyG.setAttribute('opacity', Math.max(0, out * 2 - 1).toFixed(2))
    paint(whyG, show.why > 0 ? chart(q, now, aboard, end) : '')
    whyG.setAttribute('transform', `translate(0 ${s1((1 - out) * 60)})`)
  }
  /** How the ship lies in the water. */
  function body(q: Plan): void {
    const { left, right, keel, water, u, tall } = q
    let dx = 0
    let dy: number
    let turn: number
    if (end === 'few') {
      dy = -(keel - water + (tall ? 20 : 34)) * spring(show.act)
      dx = show.more > 0 && show.more < 1 ? Math.sin(show.more * 40) * 5 * (1 - show.more) : 0
      turn = 1.6 * Math.sin(Math.min(1, show.act) * Math.PI)
    } else if (end === 'many') {
      dy =
        ease(show.act) * (water - q.rail - 1.2 * u) +
        Math.sin(show.act * Math.PI * 3) * 4 * (1 - show.act)
      turn = -1.6 * ease(show.act)
    } else if (end === 'tide') {
      dy = ease(show.act) * 20
      turn = (tall ? -5 : -4.5) * spring(show.more)
    } else {
      dy = Math.sin(show.act * Math.PI * 4) * 6 * (1 - show.act)
      turn = Math.sin(show.leave * Math.PI * 4) * 1.2 * (1 - show.leave)
    }
    bodyG.setAttribute(
      'transform',
      `translate(${s1(dx)} ${s1(dy)}) rotate(${turn.toFixed(2)} ${s1((left + right) / 2)} ${s1(keel)})`,
    )
    washG.setAttribute('opacity', end === 'tide' ? Math.max(0, 1 - show.act * 1.4).toFixed(2) : '1')
    paint(washG, wash(q, end === 'many'))
    const now = order()
    const down = q.low * ease(show.open)
    paint(
      hullG,
      hull(q, now.broken, down) +
        propeller(q, end === 'few' ? 0.3 + show.more * 40 : 0.3 + show.leave * 24) +
        drawFlag(q, now, down) +
        tick(q.flag.x - 10, q.flag.y + down + 2, show.number, tall ? 24 : 27),
    )
    // CH-10: which tens one bigger load could have carried.
    let rings = ''
    if (end === 'tide' && show.why > 0)
      for (const s of tradable(now, aboard)) {
        const many = Math.floor(aboard[s] / 10)
        const first = placeOf(q, s, 0, rooms[s] ?? { from: 1, to: 1, t: 1 })
        const { w, h } = span((s + 1) as Size, first.u)
        const tallest = s === 2 ? h : h + (many - 1) * first.u
        const across = s === 2 ? q.hold(2).w - 4 : w + 12
        const x = s === 2 ? q.hold(2).x + 2 : first.x - 6
        const high = s === 2 ? q.hold(2).h : tallest + 12
        rings +=
          box(x, first.y + 7 - high, across, high, 14, { ink: '#ffdf5c', w: 9 }) +
          box(x, first.y + 7 - high, across, high, 14, { ink: TERM, w: 5 })
      }
    ringG.setAttribute('opacity', ease(show.why).toFixed(2))
    paint(ringG, rings)
  }
  /** Who and what turns up round the ship. */
  function drawAbout(q: Plan): void {
    let smoke = ''
    const { left, right, water, keel, end: e, tall } = q
    const big = tall ? 1.15 : 1.35
    let html = ''
    if (end === 'few') {
      // The propeller has nothing but air to push, and what it splashes goes over the quay.
      const [x] = propAt(q)
      const y = water + 6
      const t = show.more
      if (t > 0) {
        for (let i = 0; i < 9; i++) {
          const f = t >= 1 ? 0.35 + (i % 3) * 0.12 : (t * 3 + i * 0.23) % 1
          const go = 26 + ((i * 37) % 60)
          html += drop(
            x - 6 + (i % 2 ? 1 : -0.4) * go * f * 1.3,
            y - Math.sin(f * Math.PI) * (46 + (i % 4) * 14),
            5 + (i % 3) * 2,
          )
        }
        html += path(
          `M${s1(x - 30)} ${s1(y - 46)}q-12 14 0 28M${s1(x + 34)} ${s1(y - 50)}q12 14 0 28`,
          { ink: '#fff', w: 5 },
        )
      }
    }
    if (end === 'many') {
      const t = ease(show.more)
      if (show.more > 0) {
        const many = tall ? 4 : 5
        const u = q.u * 3.1
        for (let i = 0; i < many; i++) {
          const to = left + 40 + ((right - left - 90) * (i + 0.5)) / many
          const x = lerp((left + e) / 2, to, t)
          const y =
            water +
            22 +
            ((i * 29) % 34) -
            Math.sin(Math.min(1, show.more) * Math.PI) * 60 +
            (i % 2 ? 8 : 0)
          html +=
            `<g transform="rotate(${s1(((i * 53) % 30) - 14)} ${s1(x)} ${s1(y)})">${load(0, x - u / 2, y + u * 0.3, u)}</g>` +
            path(
              `M${s1(x - u)} ${s1(y + u * 0.34)}q${s1(u * 0.25)} -8 ${s1(u * 0.5)} 0t${s1(u * 0.5)} 0t${s1(u * 0.5)} 0t${s1(u * 0.5)} 0`,
              { ink: '#e2f6fd', w: 6 },
            ) +
            path(
              `M${s1(x - u)} ${s1(y + u * 0.34 + 4)}h${s1(u * 2)}v${s1(u * 0.4)}h${s1(-u * 2)}Z`,
              { fill: '#6fc3ea', w: 0, more: 'opacity=".8"' },
            )
          if (i === 1 && show.extra > 0) {
            const f = 1 - ease(show.extra)
            html += move(
              x + 4 + f * 260,
              y - u * 0.96 - f * 200,
              gull(f > 0 ? Math.abs(Math.sin(show.extra * 22)) : 0),
              ` scale(${s1(big)})`,
            )
          }
        }
      }
    }
    if (end === 'tide' && show.extra > 0) {
      const rise = spring(Math.min(1, show.extra * 2))
      const wave = show.extra < 1 ? 0.5 + 0.5 * Math.sin(show.extra * 26) : 1
      const y = keel + 46
      html +=
        move(
          e + (right - e) * 0.3,
          y + (1 - rise) * 40,
          crab(wave),
          ` scale(${s1(big * 1.25 * Math.max(0.1, rise))})`,
        ) + move(left + (e - left) * 0.2, y - 6, fish(), ` scale(${s1(big * Math.max(0.1, rise))})`)
    }
    if (end === 'right' && show.leave > 0) {
      const { funnel, bow } = spots(q)
      for (let i = 0; i < 3; i++) {
        const t = Math.min(1, Math.max(0, show.leave * 1.9 - i * 0.42))
        if (t > 0)
          smoke += ringOf(
            lerp(funnel[0], q.flag.x - 66 - (2 - i) * 82, t),
            lerp(funnel[1] - 8, q.flag.y + q.low + 34 - i * 13, Math.min(1, t * 1.4)),
            t * (0.55 + (3 - i) * 0.24),
          )
      }
      const f = 1 - ease(Math.min(1, show.leave * 1.4))
      html += move(
        bow[0] + 2 + f * 120,
        bow[1] - 3 - f * 260,
        gull(f > 0 ? Math.abs(Math.sin(show.leave * 26)) : 0),
        ` scale(${s1(big)})`,
      )
      html += path(
        `M${s1(left - 8)} ${s1(water + 14)}q-30 -10 -52 6M${s1(left - 14)} ${s1(water + 30)}q-40 -8 -70 8`,
        { ink: '#fff', w: 6 },
      )
    }
    paint(smokeG, smoke)
    paint(aboutG, html)
  }
  function drawCheer(q: Plan): void {
    const { away } = q
    paint(
      cheerG,
      show.cheer > 0 && show.cheer < 1
        ? move(
            away.x + away.w / 2,
            away.y + away.h,
            confetti(show.cheer * 1.5, away.w * 0.96, away.h) +
              confetti(show.cheer * 1.5 + 0.4, away.w * 0.8, away.h * 0.94),
          )
        : '',
    )
  }

  function draw(): void {
    if (!round) return
    drawScene()
    placeKeys()
    if (end) drawEnd()
    else {
      for (const g of [craneG, boardG, liftsG, shipG, bodyG, whyG]) g.removeAttribute('transform')
      for (const g of [standsG, liftsG, boatG, washG]) g.removeAttribute('opacity')
      const q = p()
      paint(quayG, quay(q, q.edge, round.small === undefined))
      paint(washG, wash(q))
      for (const g of [mudG, smokeG, aboutG, cheerG, whyG, ringG]) paint(g, '')
      drawAir()
      drawTip()
    }
    shop.people([])
  }

  return {
    begin(next, work) {
      round = next
      aboard = read(work, next)
      landed = [...aboard]
      air = []
      press = null
      taps = { s: 0, n: 0 }
      end = null
      show = still()
      for (const list of Object.values(since)) list.fill(9)
      rooms = ([0, 1, 2, 3] as const).map((s) => {
        const to = stepOf(Math.max(1, stacksOf(s, aboard[s])))
        return { from: to, to, t: 1 }
      })
    },
    opening: () => (round?.small === undefined ? OPENING : OPENING_TEN),
    told() {
      const now = order()
      return [
        now.list
          ? NAME.list(now.list)
          : now.small === undefined
            ? NAME.wants(now.target)
            : NAME.ten(now.small),
        now.broken === null ? '' : NAME.broken(now.broken),
        lifts(aboard) ? NAME.aboard(aboard) : '',
      ]
        .filter(Boolean)
        .join(' ')
    },
    work: () => ({ aboard }),
    ready: () => lifts(aboard) > 0,
    submit(): Judged {
      const now = order()
      press = null
      air = []
      landed = [...aboard]
      rooms = rooms.map((r) => ({ ...r, t: 1 }))
      for (const list of Object.values(since)) list.fill(9)
      end = judge(now, aboard)
      show = still()
      drawScene()
      placeKeys()
      drawEnd()
      const steps: Step[] = []
      /** One movement of the result, and what it is heard as. */
      const step = (
        at: number,
        lasts: number,
        part: keyof Show,
        ...sounds: readonly Parameters<Shop['play']>[0][]
      ): void => {
        steps.push({
          at,
          for: lasts,
          show: (k) => {
            show[part] = k
            stale = true
          },
          sound: () => {
            for (const s of sounds) shop.play(s)
          },
        })
      }
      step(0.05, 0.7, 'crane', 'windup')
      step(0.2, 0.6, 'open', 'bell')
      let t = 0.85
      if (total(aboard) === now.target) {
        step(t, 0.35, 'number', 'star')
        t += 0.5
      }
      if (end === 'right') {
        step(t, 0.35, 'few', 'star')
        t += 0.45
        step(t, 0.7, 'act', 'splash')
        step(t + 0.2, 1.6, 'leave', 'coo')
        t += 1.2
        step(t, 1.7, 'cheer', 'shine')
        step(t + 0.35, 0.8, 'why')
      } else if (end === 'tide') {
        step(t, 0.5, 'much', 'creak')
        t += 0.55
        step(t, 1.1, 'act', 'glug')
        t += 0.9
        step(t, 0.9, 'more', 'thump')
        t += 0.6
        step(t, 1.3, 'extra', 'pop')
        t += 1.5
        step(t, 0.8, 'why', 'clack')
      } else if (end === 'few') {
        step(t, 0.9, 'act', 'boing')
        t += 0.6
        step(t, 1.7, 'more', 'splash')
        t += 1.8
        step(t, 0.8, 'why', 'clack')
      } else {
        step(t, 1.2, 'act', 'gulp')
        t += 0.75
        step(t, 0.9, 'more', 'splash')
        t += 0.6
        step(t, 0.9, 'extra', 'flap')
        t += 1.2
        step(t, 0.8, 'why', 'clack')
      }
      return { right: end === 'right', line: RESULT[end], steps, told: NAME.result(now, aboard) }
    },
    finger,
    layout() {
      press = null
      draw()
    },
    frame(dt) {
      quiet.t += dt
      if (end && stale) {
        stale = false
        drawEnd()
      }
      if (end || !round) return false
      // A finger that holds.
      if (press && !press.dragging && shop.live()) {
        press.wait -= dt
        press.t += dt
        while (press && press.wait <= 0) {
          press.run++
          held ||= !press.off
          if (!lift(press.s, press.off, null, press.run)) {
            press = null
            break
          }
          press.wait += pause(aboard[press.s], press.run, press.off)
        }
        if (press === null) after()
      }
      let going = press !== null && !press.dragging
      if (air.length) {
        for (const f of air) f.t += dt / f.for
        for (const f of air) if (f.t >= 1 && !f.off) touchDown(f.s)
        air = air.filter((f) => f.t < 1)
        going = true
        drawAir()
      }
      for (const s of SIZES) {
        const r = rooms[s]
        let busy = false
        if (r && r.t < 1) {
          rooms[s] = { ...r, t: Math.min(1, r.t + dt / 0.28) }
          busy = true
        }
        for (const list of Object.values(since))
          if (list[s] < 1) {
            list[s] += dt
            busy = true
          }
        if (busy) {
          going = true
          drawPile(s)
          if (!works(s)) drawCrane()
        }
      }
      if (going) {
        drawPlates()
        drawBoard()
        drawStands()
        if (keyed !== aboard) placeKeys()
      }
      return going
    },
    hint() {
      if (!round || lifts(aboard) > 0 || press) return null
      // Its biggest load, straight up into its own hold.
      const q = p()
      const s = SIZES.find((z) => works(z) && round && (WORTH[z] ?? 0) <= round.target) ?? 0
      const at = q.spot(s)
      return [
        { x: at.x + at.u * 2, y: at.y - span(s, at.u).h * 0.4 },
        { x: q.cx(s) + q.u * 2, y: q.floor - 3 * q.u },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const HOUSE: Kind<Order> = {
  name: 'Counting House',
  keeper: ['zu', 'Zu'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
