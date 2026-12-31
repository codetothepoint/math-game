// What each rope is for (specs/stalls/w04-rope-and-tailor.md RO-01, §3): a customer between two poles, how far apart those are, and
// what comes of the rope that was cut.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { goose, villager, type Mood, type Pose } from '../town-hall-errands/folk.ts'
import { at, fade, GOOD, n, orderSvg, orderWide, PAPER, SHORT, strand, text, wide } from './ink.ts'
import { clamp, foot, rect, right } from './plan.ts'
import type { Job, Order } from './rounds.ts'
import { count, LABELS } from './words.ts'

const BLUE = '#1f5583'
/** RO-01: where it will go is drawn in the color of what goes there: rope or ribbon. */
const GOES = { inch: ['#8a5426', '#6b4019'], centimeter: ['#ec5f92', '#7d1f45'] } as const
const FLAGS = ['#e4573d', '#fbc231', '#2f9c93', '#3f7fcb'] as const

export interface Place {
  readonly r: Rect
  /** The poles, and where a rope is tied to them. */
  readonly x0: number
  readonly x1: number
  readonly tie: number
  readonly ground: number
  /** The order's letters, and in how many rows. */
  readonly size: number
  readonly rows: number
  readonly tagY: number
  readonly tagH: number
  /** How big the customer is: 0 where there is no room for one. */
  readonly k: number
}
const poleWide = (k: number): number => clamp((k || 0.6) * 7, 7, 14)
/** RO-01: the poles of every picture in a window are equally far apart, whatever is ordered. */
export function placeIn(r: Rect, orders: readonly Order[]): Place {
  const alone = orders.length === 1
  // A picture right over the ruler has its poles well inside the ends of that, so that nobody holds one against the other.
  const over = r.x < 60 && r.w > 500
  const side = !alone ? clamp(r.w * 0.1, 18, 80) : over ? r.w * 0.21 : clamp(r.w * 0.13, 26, 110)
  const gap = Math.min(r.w - 2 * side, Math.max(150, r.h * 3.1))
  const x0 = r.x + (r.w - gap) / 2
  const pole = poleWide(1.4)
  // There is always a bit of the arrow at each side of what it says.
  const room = r.h < LOW ? r.w - 36 : gap - pole - 14 - (gap < 240 ? 44 : 72)
  const big = clamp(r.h * (alone ? 0.17 : 0.13), 16, alone ? 42 : 34)
  const fit = (rows: number): number => {
    const w = Math.max(...orders.map((o) => orderWide(o, big, rows) + big * 0.9))
    return Math.min(big, (big * room) / w)
  }
  const rows = (r.h > 88 || (r.h > 56 && r.h < LOW)) && fit(1) < Math.min(big, fit(2)) * 0.8 ? 2 : 1
  const size = Math.max(14, fit(rows))
  const halves = orders.some((o) => o.parts.some((p) => p.n > 1 && !Number.isInteger(p.n)))
  const tagH = Math.max(halves ? 38 : 0, size * (rows > 1 ? 2.45 : halves ? 2 : 1.62))
  const tagY = r.y + (r.h < 100 ? 7 : 9) + tagH / 2
  const tie = tagY + tagH / 2 + 7
  const ground = foot(r) - clamp(r.h * 0.12, 9, 40)
  // Whoever waits there is clear of the line over their head.
  const k = (ground - tie - 3) / 63
  return {
    ...{ r, x0, x1: x0 + gap, tie, ground, size, rows, tagY, tagH },
    k: k < 0.46 ? 0 : Math.min(k, gap / (alone ? 104 : 88)),
  }
}
/** So low that there is room for the order alone, as beside an open notepad on a small phone. */
const LOW = 74
/** Where a customer waits, from the pole at their side. */
const waits = (k: number, alone: boolean): number =>
  Math.max((alone ? 26 : 22) * k, 20 * k + poleWide(k) / 2 + 3)
/** Where a piece's button is, in the picture that has it (RO-17). */
export function pieceAt({ r, x0, x1, k }: Place): Rect | null {
  if (r.h < LOW) return null
  // At the customer's side, where there is room for it there.
  const from = k && x1 + 2 - x0 - 34 * k > 92 ? x0 + 34 * k : x0 + 2
  const w = Math.min(x1 + 2 - from, 170)
  const h = Math.max(48, Math.min(60, r.h * 0.3))
  return rect(x1 + 2 - w, foot(r) - h - clamp(r.h * 0.05, 3, 24), w, h)
}

/** Behind everybody: the fair on a fine day. */
function behind({ r, ground, tie, x0, x1, k: big }: Place, i: number): string {
  const [w, h] = [r.w, r.h]
  const cloud = (x: number, y: number, k: number): string =>
    at(
      x,
      y,
      path('M-26 8q-10 -1 -8 -10t14 -6q4 -10 15 -8t12 9q12 -2 13 6t-9 9Z', { fill: '#fff', w: 0 }),
      k,
    )
  const tent = (x: number, k: number, hue: string): string =>
    at(
      x,
      ground + 1,
      path('M-34 0V-24L0 -46L34 -24V0Z', { fill: '#fff6e0', ink: '#7d8f98', w: 2.4 }) +
        path('M-34 -24L0 -46L-15 -24V0H-34ZM0 -46L15 -24V0H34V-24Z', { fill: hue, w: 0 }) +
        path('M-34 0V-24L0 -46L34 -24V0M-34 -24H34', { ink: '#7d8f98', w: 2.4 }) +
        path('M0 -46V-58L12 -54L0 -50', { fill: '#fbc231', ink: '#7d8f98', w: 2.2 }),
      k,
    )
  const k = clamp(h / 150, 0.6, 2.6)
  // All of each is inside the frame: a tent between that and its pole, a cloud between the poles.
  const [edge, pole] = [9, poleWide(1.4) / 2 + 7]
  const room = x0 - r.x - edge - pole
  const tk = Math.min(k * 0.74, room / 74)
  const cloudAt = (part: number, s: number): number =>
    x0 + pole + 32 * s + (x1 - x0 - 2 * pole - 64 * s) * part
  return (
    box(r.x, r.y, w, h, 14, { fill: '#bfe6f7', w: 0 }) +
    // One of them only where it is clear of whoever stands there.
    (x1 - x0 > 320 && cloudAt(0.24, k * 0.8) - 32 * k * 0.8 > x0 + 62 * big
      ? cloud(cloudAt(0.24, k * 0.8), tie + (ground - tie) * 0.3, k * 0.8)
      : '') +
    cloud(cloudAt(0.92, k * 0.6), tie + (ground - tie) * (h > 180 ? 0.5 : 0.42), k * 0.6) +
    path(
      `M${n(r.x)} ${n(ground - h * 0.12)}Q${n(r.x + w * 0.25)} ${n(ground - h * 0.27)} ${n(r.x + w * 0.52)} ${n(ground - h * 0.1)}T${n(right(r))} ${n(ground - h * 0.14)}V${n(ground + 4)}H${n(r.x)}Z`,
      { fill: '#a9dba0', w: 0 },
    ) +
    (tk > 0.4
      ? tent(right(r) - edge - room / 2, tk, FLAGS[(i * 2) % 4] ?? '') +
        tent(r.x + edge + room / 2, tk * 0.86, FLAGS[(i * 2 + 1) % 4] ?? '')
      : '') +
    path(
      `M${n(r.x)} ${n(ground - 3)}Q${n(r.x + w / 2)} ${n(ground - 9)} ${n(right(r))} ${n(ground - 3)}V${n(foot(r) - 13)}Q${n(right(r))} ${n(foot(r))} ${n(right(r) - 13)} ${n(foot(r))}H${n(r.x + 13)}Q${n(r.x)} ${n(foot(r))} ${n(r.x)} ${n(foot(r) - 13)}Z`,
      { fill: '#8fce7c', w: 0 },
    )
  )
}
function poles({ x0, x1, r, ground, k }: Place): string {
  const w = poleWide(k)
  const knob = w * 0.72
  return [x0, x1]
    .map(
      (x) =>
        path(`M${n(x)} ${n(ground + 3)}V${n(r.y + 16)}`, { ink: '#6e3c17', w: w + 5 }) +
        path(`M${n(x)} ${n(ground + 3)}V${n(r.y + 16)}`, { ink: '#fff6e0', w }) +
        `<path d="M${n(x)} ${n(ground + 3)}V${n(r.y + 16)}" stroke="#2f9c93" stroke-width="${n(w)}" stroke-dasharray="${n(w * 1.2)} ${n(w * 1.5)}" fill="none"/>` +
        oval(x, r.y + 8 + knob, knob, knob, { fill: '#fbc231', w: 3 }),
    )
    .join('')
}
/** From pole to pole, and what the order says that is. */
function tag({ x0, x1, tagY: y, tagH: h, size, rows, k }: Place, o: Order): string {
  const edge = poleWide(k) / 2 + 7
  const [a, b] = [x0 + edge, x1 - edge]
  const w = orderWide(o, size, rows) + size * 0.9
  const mid = (a + b) / 2
  const s = clamp(size * 0.32, 5, 10)
  return (
    path(
      `M${n(a)} ${n(y)}H${n(b)}M${n(a + s * 1.2)} ${n(y - s)}L${n(a)} ${n(y)}L${n(a + s * 1.2)} ${n(y + s)}M${n(b - s * 1.2)} ${n(y - s)}L${n(b)} ${n(y)}L${n(b - s * 1.2)} ${n(y + s)}`,
      { ink: BLUE, w: clamp(size * 0.16, 3, 5) },
    ) +
    box(mid - w / 2, y - h / 2, w, h, 9, { fill: '#fff3c4', ink: BLUE, w: 3 }) +
    orderSvg(mid, y, o, size, rows, '#123c60')
  )
}

/** A bluebird that looks down at it all, about 20 high. */
const bird = (wing: number): string =>
  path('M-3 -2v5M3 -2v5', { ink: '#c06a1e', w: 2 }) +
  path('M-10 -8L-22 -4L-11 -2Z', { fill: '#2f62a8', w: 2.2 }) +
  oval(0, -9, 11, 9, { fill: '#5aa0ea', w: 2.4 }) +
  oval(4, -6, 6, 5, { fill: '#ffd9a8', w: 0 }) +
  oval(7, -17, 7, 6.6, { fill: '#5aa0ea', w: 2.4 }) +
  path('M13 -18L20 -16L13 -14Z', { fill: '#fbc231', w: 2 }) +
  oval(8.6, -18, 1.5, 1.9, { fill: INK, w: 0 }) +
  path(`M-6 -11Q-2 ${n(-3 - wing * 22)} 4 -10Z`, { fill: '#2f62a8', w: 2.2 })

/** What is being shown of a rope that was cut: `go` as it is strung up, `end` as what comes of it, both from 0 to 1. */
export interface Strung {
  readonly go: number
  readonly end: number
  /** How much too long it is, and how long it is beside what was ordered. */
  readonly off: number
  readonly part: number
  /** RO-17: whether it gets its tick. */
  readonly tick: boolean
}
/** How far they lean, in degrees. */
const LEAN = 9
/** The least of a gap that can be seen, and the least of a rope. */
const shown = (part: number, gap: number): number =>
  part >= 1 ? 1 : clamp(part, 0.16, 1 - Math.max(0.07, 30 / gap))

function strung(
  p: Place,
  who: number,
  unit: Job['unit'],
  s: Strung,
  alone: boolean,
  tagW: number,
): string {
  const { x0, x1, tie, ground, k } = p
  const gap = x1 - x0
  const thick = clamp((k || 0.6) * 5.4, 6, 13)
  const to = shown(s.part, gap)
  const hand = { x: 18.4 * k, y: 41 * k }
  const line = (d: string): string => strand(d, thick, unit)
  const knot = (x: number): string =>
    unit === 'inch'
      ? oval(x, tie, thick * 0.86, thick * 0.86, { fill: '#e9bd7c', ink: '#6b4019', w: 3 })
      : path(`M${n(x)} ${n(tie)}l-13 -9v18ZM${n(x)} ${n(tie)}l13 -9v18Z`, {
          fill: '#ec5f92',
          ink: '#7d1f45',
          w: 2.6,
        })
  const body = (x: number, pose: Pose, mood: Mood, hop = 0, turn = 0): string =>
    k ? at(x, ground + 4 - hop, villager(who, { pose, mood }), k, turn) : ''
  // On the way: a step at a time, with the end of the rope in a hand.
  const start = x0 + waits(k, alone)
  // A rope that is short they lean after, and its end is then as far as it goes.
  const lent = (LEAN * Math.PI) / 180
  const stop =
    s.part >= 1
      ? x1 - hand.x - 7 * k
      : x0 + gap * to - hand.x * Math.cos(lent) - hand.y * Math.sin(lent)
  const x = start + (stop - start) * s.go
  if (s.end <= 0) {
    const [hx, hy] = k ? [x + hand.x, ground + 4 - hand.y] : [x0 + gap * to * s.go, tie]
    const hop = Math.abs(Math.sin(s.go * Math.PI * 5)) * 4 * k
    return (
      line(
        `M${n(x0)} ${n(tie)}Q${n((x0 + hx) / 2)} ${n((tie + hy) / 2 + 26 * k * (1 - s.go))} ${n(hx)} ${n(hy - hop)}`,
      ) +
      knot(x0) +
      body(x, 'wave', 'calm', hop, 3)
    )
  }
  if (s.part < 1) {
    // Two tugs, and it is no longer for it.
    const tug = Math.sin(Math.min(1, s.end * 1.6) * Math.PI * 4) * (s.end < 0.62 ? 1 : 0)
    const lean = LEAN * Math.min(1, s.end * 6) + tug * 5
    const turn = (lean * Math.PI) / 180
    const [hx, hy] = k
      ? [
          stop + hand.x * Math.cos(turn) + hand.y * Math.sin(turn),
          ground + 4 - hand.y * Math.cos(turn) + hand.x * Math.sin(turn),
        ]
      : [x0 + gap * to, tie]
    const from = hx + 6 * (k || 0.6) + 3
    const by = count(-s.off, unit)
    const label = alone && p.r.h > 100
    // Under the gap; or over the customer's head, or at their feet, where there is no room for it before the pole.
    const room = x1 - poleWide(k) / 2 - 9 - from - 3
    const most = clamp(p.size * 0.72, 14, 22)
    const size = clamp((most * (room - 16)) / wide(by, most), 14, most)
    const beside = wide(by, size) + 16 <= room
    const written = beside ? size : most
    const w = wide(by, written) + 16
    const head = ground + 4 - 64 * k
    const [lx, ly] = beside
      ? [clamp((from + x1) / 2, from + 3 + w / 2, from + 3 + room - w / 2), hy + 12]
      : head - tie > written * 1.5 + 8
        ? [x1 - poleWide(k) - 12 - w / 2, tie + 4]
        : [stop - 20 * k - w / 2, ground - written * 1.5]
    return (
      line(`M${n(x0)} ${n(tie)}L${n(hx)} ${n(hy)}`) +
      knot(x0) +
      body(stop, 'wave', 'sad', 0, lean) +
      fade(
        clamp(s.end * 3 - 1, 0, 1),
        path(`M${n(from)} ${n(hy)}L${n(x1 - 8)} ${n(tie)}`, { ink: PAPER, w: 8 }) +
          path(`M${n(from)} ${n(hy)}L${n(x1 - 8)} ${n(tie)}`, {
            ink: SHORT,
            w: 4.6,
            more: 'stroke-dasharray="7 8"',
          }) +
          (label
            ? box(lx - w / 2, ly, w, written * 1.5, 7, { fill: '#fff', ink: SHORT, w: 2.8 }) +
              text(lx, ly + written * 0.75, written, by, SHORT)
            : ''),
      )
    )
  }
  if (s.off === 0) {
    const up = clamp(s.end * 1.7, 0, 1)
    // Twelve of them, or half of that where they would be too small.
    const many = gap < 300 ? 6 : 12
    let flags = ''
    for (let i = 0; i < many; i++) {
      const f = clamp(s.end * 1.7 * (many + 1) - i, 0, 1)
      if (!f) continue
      const q = (i + 0.7) / (many + 0.4)
      const fx = x0 + gap * q
      const fy = tie + thick * 0.3
      const fw = (gap / (many + 0.4)) * 0.66
      flags += path(
        `M${n(fx - fw / 2)} ${n(fy)}H${n(fx + fw / 2)}L${n(fx)} ${n(fy + Math.min(fw * 1.15, (ground - tie) * 0.42) * f)}Z`,
        { fill: FLAGS[i % 4] ?? '', w: clamp(fw * 0.12, 2, 3.4) },
      )
    }
    const land = clamp((s.end - 0.5) * 2.4, 0, 1)
    const bk = clamp(k * 0.8, 0.8, 2)
    const bx = x0 + gap * 0.17
    const by = tie - thick * 0.4
    const hop = up >= 1 ? 0 : Math.abs(Math.sin(s.end * Math.PI * 5)) * 9 * k
    return (
      flags +
      line(`M${n(x0)} ${n(tie)}H${n(x1)}`) +
      knot(x0) +
      knot(x1) +
      (land && k && bx + 22 * bk < (x0 + x1 - tagW) / 2
        ? at(
            bx - (1 - land) * 90,
            by - (1 - land) * 60 * k,
            bird(land < 1 ? Math.abs(Math.sin(land * 22)) : 0),
            bk,
          )
        : '') +
      body(stop - 6 * k, 'cheer', 'glad', hop)
    )
  }
  // Too long: down it goes, and somebody has a use for that.
  const drop = clamp(s.end * 4, 0, 1)
  const comes = clamp((s.end - 0.22) * 4, 0, 1)
  const swing =
    comes >= 1
      ? Math.sin((s.end - 0.47) * Math.PI * 7.55) * (1 - clamp((s.end - 0.9) * 10, 0, 1))
      : 0
  const low = ground - tie - 2 * (k || 0.6)
  const deep = (0.12 + 0.88 * drop * drop * (3 - 2 * drop)) * low
  const mid = (x0 + Math.max(x0 + gap * 0.76, x1 - 30 * k)) / 2
  const sway = swing * Math.min(gap * 0.07, 34)
  const [cx, cy] = [mid + sway, tie + deep - Math.abs(swing) * 5 * k]
  const half = Math.min(gap * 0.3, 74 * (k || 0.6))
  const loop = `M${n(x0)} ${n(tie)}C${n(x0 + gap * 0.12)} ${n(tie + deep * 0.7)} ${n(cx - half)} ${n(cy)} ${n(cx)} ${n(cy)}S${n(x1 - gap * 0.12)} ${n(tie + deep * 0.7)} ${n(x1)} ${n(tie)}`
  const g = k * 0.82
  const sits = clamp((comes - 0.7) / 0.3, 0, 1)
  // It waddles in from the left, and then it has its seat.
  const gx = comes < 0.7 ? x0 + 26 * k + (mid - x0 - 26 * k) * (comes / 0.7) : cx
  const gy = comes < 0.7 ? ground + 4 : ground + 4 + (cy + 11 * g - ground - 4) * sits
  const waddle = comes > 0 && comes < 0.7 ? Math.sin(comes * 50) * 7 : swing * -7
  return (
    (comes && k ? at(gx, gy, goose(false, sits ? 'glad' : 'calm', sits > 0), g, waddle) : '') +
    line(loop) +
    knot(x0) +
    knot(x1) +
    body(Math.max(stop, x1 - 17 * k), 'stand', 'sad')
  )
}

/** A length that was cut, wound up. */
export const coil = (unit: Job['unit']): string => {
  const [fill, edge] = unit === 'inch' ? ['#ecc184', '#6b4019'] : ['#ec5f92', '#7d1f45']
  return (
    path('M8 9Q16 15 15 5', { ink: edge, w: 7 }) +
    path('M8 9Q16 15 15 5', { ink: fill, w: 3.4 }) +
    oval(0, 0, 12.5, 11, { ink: edge, w: 9.6 }) +
    oval(0, 0, 12.5, 11, { ink: fill, w: 5.6 }) +
    `<ellipse rx="12.5" ry="11" fill="none" stroke="#b67c3c" stroke-width="5" stroke-dasharray="1.6 4.4"/>`
  )
}
const BACK = '#7a4a12'
/** An arrow that turns back: what a tap takes off again. On a dark round of its own where there is no word with it. */
export const undo = (alone: boolean): string =>
  (alone ? oval(0, 0, 10, 10, { fill: BACK, ink: '#fffaf0', w: 2 }) : '') +
  path('M-5.4 -2.4H1.6A3.7 3.7 0 0 1 1.6 5H-2.6M-2 -6L-5.6 -2.4L-2 1.2', {
    ink: alone ? '#fffaf0' : BACK,
    w: 2.5,
  })

/** RO-17: the rope that an order has been given: a button that puts it back, and says so. */
function pieceSvg(all: Rect, piece: number, unit: Job['unit']): string {
  // A finger has all of it, and it is drawn clear of the order over it.
  const b = rect(all.x, all.y + 3, all.w, all.h - 3)
  const words = count(piece, unit)
  const y = b.y + (b.h - 5) / 2
  const least = Math.max(wide(words, 14), wide(LABELS.back, 14) + 17)
  // The coil is there where it leaves room for the words.
  const spare = b.w - 14 - least
  const cs = spare < 38 ? 0 : clamp(spare / 48, 0.74, 1)
  const from = b.x + (cs ? 40 * cs + 12 : 7)
  const room = right(b) - 7 - from
  const size = clamp((18 * room) / wide(words, 18), 14, b.h > 52 ? 18 : 16)
  const x = cs ? from : b.x + (b.w - least) / 2
  return (
    box(b.x, b.y + 5, b.w, b.h - 5, 13, { fill: '#a8691c', w: 3 }) +
    box(b.x, b.y, b.w, b.h - 5, 13, { fill: '#ffe39b', w: 3 }) +
    (cs ? at(b.x + 20 * cs + 3, y - 1, coil(unit), cs) : '') +
    text(x, y - 8.5, size, words, INK, 'start') +
    at(x + 6, y + 9, undo(false)) +
    text(x + 17, y + 9, 14, LABELS.back, BACK, 'start')
  )
}

/** RO-01: what the dashed line is there for, on a tag that hangs from it. */
function goesHere({ x0, x1, tie, ground, k, r }: Place, unit: Job['unit'], alone: boolean): string {
  const words = LABELS.goes[unit]
  const [ink, dark] = GOES[unit]
  const most = clamp(r.h * 0.085, 14, 19)
  const near = poleWide(k) / 2 + 8
  const cut = words.lastIndexOf(' ', words.length * 0.6)
  const two = [words.slice(0, cut), words.slice(cut + 1)]
  const widest = (rows: readonly string[], size: number): number =>
    Math.max(...rows.map((t) => wide(t, size))) + 14
  const high = (rows: readonly string[], size: number): number => size * (rows.length * 1.16 + 0.5)
  // Over whoever stands there if they are small enough, else beside them, and in one row where there is room for that.
  const head = ground + 4 - 66 * k
  const beside = x0 + waits(k, alone)
  const found = [
    ...[[words], two].map((rows) => ({ rows, from: x0 + near, low: k ? head : ground + 7 })),
    ...[[words], two].map((rows) => ({ rows, from: beside + 29 * k, low: ground + 7 })),
    { rows: two, from: beside + 22 * k, low: ground + 7 },
  ].find(
    ({ rows, from, low }) =>
      widest(rows, 14) <= x1 - near - from && tie + 10 + high(rows, 14) <= low,
  )
  if (!found) return ''
  const { rows, from, low } = found
  let size = most
  while (size > 14 && (widest(rows, size) > x1 - near - from || tie + 10 + high(rows, size) > low))
    size = Math.max(14, size - 0.5)
  const [w, h] = [widest(rows, size), high(rows, size)]
  const mid = clamp((x0 + x1) / 2, from + w / 2, x1 - near - w / 2)
  const y = tie + 10
  return (
    path(`M${n(mid - 7)} ${n(y + 1)}L${n(mid)} ${n(tie + 3)}L${n(mid + 7)} ${n(y + 1)}Z`, {
      fill: PAPER,
      ink,
      w: 2.4,
    }) +
    box(mid - w / 2, y, w, h, 7, { fill: PAPER, ink, w: 2.4 }) +
    box(mid - 5.6, y - 1, 11.2, 4, 0, { fill: PAPER, w: 0 }) +
    rows
      .map((t, i) =>
        text(mid, y + h / 2 + (i - (rows.length - 1) / 2) * size * 1.16, size, t, dark),
      )
      .join('')
  )
}

export interface Look {
  readonly order: Order
  readonly who: number
  readonly unit: Job['unit']
  /** Whose turn it is, where there are more. */
  readonly lit: boolean | null
  readonly piece: number | null
  readonly strung: Strung | null
}
/** What is behind it all, which stays as it is. */
export const backOf = (p: Place, i: number): string => (p.r.h < LOW ? '' : behind(p, i) + poles(p))
export function picture(p: Place, look: Look, alone: boolean): string {
  const { r } = p
  const { x0, tie, ground, k } = p
  const { order: o, who, unit, lit, piece, strung: s } = look
  const pole = poleWide(k) / 2 + 6
  const line = `M${n(x0 + pole)} ${n(tie)}H${n(p.x1 - pole)}`
  if (r.h < LOW) {
    const said = Math.min(r.h - 16, p.tagH)
    return (
      box(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 12, {
        fill: lit === false ? '#a9b7cc' : '#bfe6f7',
        w: 0,
      }) +
      box(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 12, { ink: lit ? '#fbc231' : '#b9713a', w: 5 }) +
      tag({ ...p, x0: r.x + 6, x1: right(r) - 6, tagY: r.y + r.h / 2, tagH: said, k: 0 }, o)
    )
  }
  let inner = ''
  if (s) inner += strung(p, who, unit, s, alone, orderWide(o, p.size, p.rows) + p.size)
  else {
    inner +=
      path(line, { ink: PAPER, w: 9 }) +
      path(line, {
        ink: GOES[unit][0],
        w: unit === 'inch' ? 4.6 : 5.4,
        more: 'stroke-dasharray="8 10"',
      })
    if (lit !== false && piece === null) inner += goesHere(p, unit, alone)
    if (k)
      inner += at(
        x0 + waits(k, alone),
        ground + 4,
        villager(who, {
          pose: alone ? 'wave' : 'stand',
          mood: piece === null ? 'calm' : 'glad',
        }),
        k,
      )
  }
  // The others are in the shade, but not what is written on them.
  if (lit === false && !s) inner += box(r.x, r.y, r.w, r.h, 14, { fill: 'rgba(58,44,80,.3)', w: 0 })
  if (piece !== null && !s) {
    const b = pieceAt(p)
    if (b) inner += pieceSvg(b, piece, unit)
  }
  inner += tag(p, o)
  if (s?.tick && s.end > 0)
    inner += at(
      right(r) - 20,
      foot(r) - 20,
      oval(0, 0, 14, 14, { fill: GOOD, ink: '#fff', w: 3 }) +
        path('M-6 0l4.6 5L7 -5.4', { ink: '#fff', w: 4 }),
      clamp(s.end * 4, 0.01, 1),
    )
  const edge = lit ? 7 : 5
  return (
    inner +
    box(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14, { ink: '#6e3c17', w: edge + 3 }) +
    box(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 14, { ink: lit ? '#fbc231' : '#b9713a', w: edge - 1 })
  )
}
