// Where everything in Skate Ramp goes, for any window (specs/stalls/w04-skate-ramp.md §2, w04-fair-shops.md FR-03): the cards along
// the top, the park under them, the rack along its foot. The drawing's units are the window's own pixels.
import type { View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import type { Job } from './rounds.ts'

const BAR = 58
const GAP = 8
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const right = (r: Rect): number => r.x + r.w
export const foot = (r: Rect): number => r.y + r.h
export const middle = (r: Rect): number => r.x + r.w / 2

interface Base {
  /** How much bigger than on a folded phone things are. */
  readonly u: number
  readonly place: Place
  /** Where the park begins, clear of Beatrice, and where it ends. */
  readonly x0: number
  readonly x1: number
  readonly top: number
  readonly rack: Rect
  readonly rows: 1 | 2
  /** SK-09: as small as phones get. */
  readonly small: boolean
}
export function base(v: View, shape: Shape): Base {
  const { safe } = v
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [l, r, t, b] = [
    v.left + safe.left,
    v.right - safe.right,
    v.top + safe.top,
    v.bottom - safe.bottom,
  ]
  const wide = shape === 'wide'
  const u = wide
    ? clamp(Math.min((b - t) / 400, (r - l) / 927), 0.8, 1.45)
    : shape === 'square'
      ? clamp(Math.min((b - t) / 830, (r - l) / 830) * 1.15, 0.85, 1.4)
      : clamp(Math.min((b - t) / 860, (r - l) / 400), 0.8, 1.4)
  const small = wide ? b - t < 370 || r - l < 700 : b - t < 700
  // In a wide window the rack ends where the two buttons of a result begin, and the one button of the round has the place of both.
  const [big, less] = !wide
    ? r - l < 350
      ? [112, 108]
      : [shape === 'tall' ? 138 : 150, 120]
    : small
      ? [100, 98]
      : [138, 126]
  const at = submitAt(W, H, safe, 54, wide ? 14 + big + 10 + less : 192)
  const send = rect(v.left + at.x, v.top + at.y, at.w, at.h)
  const feet = b - 68
  // Both ways out of the round share the top bar, as in every shop.
  const room = r - l - 124
  const realW = clamp(room * 0.4, 80, 112)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = l + 62 + (room - learnW - realW - 8) / 2
  const buttons: Record<Name, Rect> = {
    submit: send,
    next: rect(r - 14 - big, feet, big, 54),
    again: rect(r - 24 - big - less, feet, less, 54),
    learnHow: rect(learnX, t + 5, learnW, 48),
  }
  const forReal = rect(learnX + learnW + 8, t + 7, realW, 42)
  const corner = rect(r - 24 - big - less, b - 78, 24 + big + less, 78)
  const top = t + BAR + (small ? 1 : 5)
  const common = { u, top, small }
  if (wide) {
    // She stands behind the rack, which hides her from the knees down.
    const high = clamp(94 * u, 76, 136)
    const rack = rect(l + 12, b - (small ? 4 : 8) - high, send.x - 12 - l - 12, high)
    const cut = rack.y
    const col = clamp((r - l) * 0.215, 112, 280)
    const words = small ? 72 : 88 * u
    const k = clamp(Math.min((cut - top - words - 14) / 95, col / 74), 0.5, 3.2)
    const x = l + 12 + col / 2
    return {
      ...common,
      rack,
      rows: 1,
      x0: l + 12 + col + 10,
      x1: r,
      place: {
        play: rect(l + 12, top, r - l - 24, b - 8 - top),
        corner,
        keeper: { x, y: cut + 30 * k, k, phi: 0.5, cut },
        say: {
          ...rect(l + 10, top, col + 2, cut - top - 95 * k - 12),
          ...{ rows: 5, size: (small ? 15 : 17) * u, least: 13, tail: 'down' },
          to: { x, y: cut - 92 * k },
        },
        buttons,
        forReal,
      },
    }
  }
  // Else she stands at the bottom left, with what she says beside her over the button.
  const band =
    shape === 'tall'
      ? clamp((b - t) * 0.185, r - l < 350 ? 146 : 132, 200)
      : clamp((b - t) * 0.19, 140, 210)
  const k =
    r - l < 350 ? 1.15 : shape === 'tall' ? clamp(band / 88, 1.25, 2.4) : clamp(band / 88, 1.5, 2.8)
  const [x, ground] = [l + 35 * k, b + 32 * k]
  const from = x + 34 * k + 8
  const over = b - band
  // Room enough for six in a row, or three and three.
  const rows = (r - l - 16) / 6 < 78 ? 2 : 1
  const high = rows === 2 ? clamp((b - t) * 0.26, 124, 290) : clamp((b - t) * 0.17, 112, 180)
  return {
    ...common,
    rack: rect(l + 8, over - 6 - high, r - l - 16, high),
    rows,
    x0: l,
    x1: r,
    place: {
      play: rect(l + 8, top, r - l - 16, over - 6 - top),
      corner,
      keeper: { x, y: ground, k, phi: 0.5 },
      say: {
        ...rect(from, over + 4, Math.min(r - 10 - from, 420 * u), send.y - over - 14),
        ...{ rows: 4, size: (shape === 'tall' ? 17 : 19) * u, least: 13, tail: 'left' },
        to: { x: x + 24 * k, y: ground - 78 * k },
      },
      buttons,
      forReal,
    },
  }
}
export const place = (v: View, shape: Shape): Place => base(v, shape).place

/** Where a ramp is built: its point on the ground, how long it is, and which way it goes up. */
export interface Ramp {
  readonly x: number
  readonly y: number
  readonly R: number
  readonly way: 1 | -1
  /** Where the rider waits. */
  readonly start: number
}
/** Where a wedge lies in the rack: its point, and the tag under it. */
export interface Slot {
  readonly cell: Rect
  readonly x: number
  readonly y: number
  readonly tag: number
}
export interface Plan {
  readonly u: number
  readonly shape: Shape
  readonly small: boolean
  /** Right under the top bar. */
  readonly top: number
  readonly ground: number
  readonly rack: Rect
  readonly slots: readonly Slot[]
  /** How long the wedges are in the rack. */
  readonly r: number
  /** Where the rack says what is on it. */
  readonly note: Rect | null
  readonly ramps: readonly Ramp[]
  readonly hay: Rect
  /** What is landed on: a building, or at level 5 a deck on posts. Its top is where the wheels touch down. */
  readonly roof: Rect
  readonly goals: readonly Rect[]
  readonly clue: Rect | null
  /** How high the riders are, with their boards. */
  readonly rider: number
}
/** How far past the ramp's edge the middle of a tag is, and half a tag's height and width. */
export const tagOut = (u: number): number => 22 * Math.max(0.9, u)
const TAG = 14

export function plan({ shape, view }: Pick<Layout, 'shape' | 'view'>, job: Job): Plan {
  const n = job.rack.length
  const { u, rack, rows, x0, x1, top, small } = base(view, shape)
  const wide = shape === 'wide'
  const ground = rack.y - (small ? 9 : 13) * Math.max(1, u)
  const two = job.needs.length > 1
  const air = ground - top
  const r0 = view.right - view.left
  const edge = x1 - (wide ? 12 : 8)
  const from = x0 + (wide ? 0 : 8)
  const reach = tagOut(u) + TAG

  // ── the rack ──
  const beside = wide && rack.w > 520
  const strip = !wide && !small ? 24 * Math.max(0.9, u) : 0
  const column = beside ? 92 * Math.max(1, u) : 0
  const pad = 6
  const inner = rect(
    rack.x + pad + column,
    rack.y + pad,
    rack.w - 2 * pad - column,
    rack.h - 2 * pad - strip,
  )
  const columns = rows === 2 ? 3 : n
  const [cw, ch] = [inner.w / columns, inner.h / rows]
  const tag = (small ? 20 : 24) * Math.max(0.9, u)
  const most = Math.max(...job.rack)
  const r = Math.min(
    cw * 0.76,
    (ch - tag - 10) / Math.sin((Math.max(most, 30) * Math.PI) / 180),
    (ch - tag - 10) * 1.7,
  )
  const slots = job.rack.map((_, i): Slot => {
    const row = Math.floor(i / columns)
    const many = Math.min(columns, n - row * columns)
    const cell = rect(
      inner.x + (inner.w - many * cw) / 2 + (i % columns) * cw,
      inner.y + row * ch,
      cw,
      ch,
    )
    const y = foot(cell) - tag - 4
    return { cell, x: middle(cell) - r / 2, y, tag: y + 2 + tag / 2 }
  })

  // ── the cards ──
  const clue = job.mystery !== null
  const halfW = (edge - from - GAP) / 2
  let goals: Rect[]
  let clueAt: Rect | null = null
  let ramps: Ramp[]
  let hay: Rect
  let roof: Rect
  if (two) {
    const w = wide ? Math.min(196 * u, halfW) : Math.min(halfW, 300)
    const h = wide ? clamp(84 * u, 68, 112) : clamp((view.bottom - view.top) * 0.14, 72, 132)
    goals = [rect(from, top, w, h), rect(edge - w, top, w, h)]
    const half = (edge - from) / 2
    const R = Math.min(half * 0.42, air - h - reach - 6)
    const x = from + 0.45 * R + 0.22 * Math.max(0, half - 1.95 * R)
    const start = from + (x - from) * 0.42
    const c = (from + edge) / 2
    ramps = [
      { x, y: ground, R, way: 1, start },
      { x: 2 * c - x, y: ground, R, way: -1, start: 2 * c - start },
    ]
    const wing = Math.min(1.35 * R, c - x - (R + reach) * 0.68 - 8)
    const deck = ground - 0.92 * R
    roof = rect(c - wing, deck, 2 * wing, ground - deck)
    const pile = Math.min(0.8 * R, c - x - R - reach - 4)
    hay = rect(c - pile, ground - 0.32 * R, 2 * pile, 0.32 * R)
  } else {
    // A tablet has more room over the ramp, and its cards are bigger.
    const c = wide && air > 400 ? 1.25 : 1
    const gw = wide
      ? clamp(178 * u * c, 128, 300) * (r0 < 700 ? 0.94 : 1)
      : clue
        ? halfW
        : Math.min(edge - from, 520)
    const cards = wide ? 0 : clamp((view.bottom - view.top) * 0.15, 74, 150)
    const R = wide
      ? Math.min((edge - from - gw) / 2.3, air * (r0 < 700 ? 0.57 : 0.66))
      : Math.min((x1 - x0) / (shape === 'tall' ? 2.7 : 3.2), air - cards - 6 - reach)
    const rider = 0.58 * R
    let x: number
    let start: number
    if (wide) {
      // A wedge comes past under the card, where a phone is not the smallest (FR-07).
      x = from + gw + (r0 < 700 ? 0.14 : 0.3) * R
      start = from + gw * 0.42
      goals = [rect(from, top, gw, Math.min(132 * u * c, air - rider - 30))]
    } else {
      const slack = x1 - x0 - R
      x = x0 + 0.27 * slack
      start = Math.max(x0 + 0.12 * slack, x0 + rider * 0.44)
      goals = [rect(from, top, gw, cards)]
    }
    const rest = x1 - x - R
    const wall = x + R + rest * (shape === 'tall' ? 0.52 : 0.55)
    ramps = [{ x, y: ground, R, way: 1, start }]
    roof = rect(wall, ground - 0.74 * R, x1 + 20 - wall, 0.74 * R)
    hay = rect(x + R + rest * 0.27, ground - 0.5 * R, rest * 0.31, 0.5 * R)
    if (clue) {
      const cx = x + R * 1.16
      const ch = Math.min(118 * u * c, air - (R + reach) * 0.57 - 16)
      // It keeps clear of whoever lands on the roof.
      const clear = top + ch < ground - 0.74 * R - rider * 1.15
      const cw = Math.min(222 * u * c, (clear ? edge : wall + (edge - wall) * 0.28) - cx)
      clueAt = wide
        ? rect(cx, top, cw, Math.min(ch, Math.max(70, cw * 0.66)))
        : rect(from + halfW + GAP, top, halfW, cards)
    }
  }
  return {
    u,
    shape,
    small,
    top,
    ground,
    rack,
    slots,
    r,
    note: beside
      ? rect(rack.x + pad, rack.y + pad, column - 4, rack.h - 2 * pad)
      : strip
        ? rect(inner.x, foot(inner), inner.w, strip)
        : null,
    ramps,
    hay,
    roof,
    goals,
    clue: clueAt,
    rider: (two ? 0.66 : 0.6) * (ramps[0]?.R ?? 0),
  }
}
