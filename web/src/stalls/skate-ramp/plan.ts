// Where everything in Skate Ramp goes, for any window (specs/stalls/w04-skate-ramp.md §2, w04-fair-shops.md FR-03): the cards along
// the top, the park under them, the rack along its foot. The drawing's units are the window's own pixels.
import type { View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import type { Job } from './rounds.ts'
import { rockTag, tagHigh, tagsAt, tagSize, type RockTag } from './tags.ts'
import { deg, LABELS } from './words.ts'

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
      : shape !== 'tall'
        ? [150, 120]
        : r - l < 390
          ? [118, 112]
          : [138, 120]
    : small
      ? [100, 98]
      : [138, 126]
  const at = submitAt(W, H, safe, 54, wide ? 14 + big + 10 + less : 210)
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
    const k = clamp(Math.min((cut - top - words - 14) / 100, col / 74), 0.5, 3.2)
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
          ...rect(l + 10, top, col + 2, cut - top - 100 * k - 12),
          ...{ rows: 5, size: (small ? 15 : 17) * u, least: 13, tail: 'down' },
          to: { x, y: cut - 97 * k },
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
  // Her helmet keeps off the rack.
  const k =
    r - l < 350 ? 1.15 : shape === 'tall' ? clamp(band / 95, 1.25, 2.4) : clamp(band / 95, 1.4, 2.8)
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
  /** How far from a ramp's point the tags of its wedges are, and where the one of the rock is. */
  readonly tags: number
  readonly rock: RockTag | null
  /** Where the lines of SK-15 may have their tags. */
  readonly sky: Rect
}
/** Where a rider comes down on a building. */
export const landsAt = (roof: Rect, rider: number): number =>
  roof.x + Math.min(roof.w - rider * 0.4 - 6, rider * 1.5)
/** Where one comes down who went straight up: back where they set off where there are two, or right in front of the hay, its back to
 * it, and off the rock's tag. */
export const sitsAt = ({ ramps, hay, rock, rider }: Plan, k: number): number => {
  const ramp = ramps[k]
  if (!ramp || ramps.length > 1) return ramp?.start ?? 0
  return Math.max(hay.x - rider * 0.08, rock ? ramp.x + rock.x + rock.w / 2 + 3 + rider * 0.3 : 0)
}
/** How high the board under a deck is. */
export const boardHigh = (deck: Rect): number => (deck.w < 140 ? 26 : clamp(deck.h * 0.3, 22, 42))
/** As much as a tag at the end of a line needs over the ramp. */
const OVER = 1.5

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
  const size = tagSize({ u, small }, true)
  const reach = tagHigh(size) * OVER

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
  let rock: RockTag | null = null
  if (two) {
    const w = wide ? Math.min(196 * u, halfW) : Math.min(halfW, 300)
    const h = wide ? clamp(84 * u, 68, 112) : clamp((view.bottom - view.top) * 0.14, 72, 132)
    goals = [rect(from, top, w, h), rect(edge - w, top, w, h)]
    // As big as there is room for: the rider at its point, the ramp, and half of the hay in the middle. In a wide window the ramps
    // are in from under the cards, and as high as those leave them.
    const half = (edge - from) / 2
    const R = Math.min((half - 38) / 1.3, (half - 4) / 1.62, air - h - (wide ? 36 : reach + 8))
    const spare = Math.max(0, half - 1.3 * R - (wide ? 62 : 0.4 * R))
    const x = from + 0.3 * R + spare * 0.3
    const start = x - 0.15 * R - Math.min(0.45 * R, (x - from - 0.3 * R) * 0.6)
    const c = (from + edge) / 2
    ramps = [
      { x, y: ground, R, way: 1, start },
      { x: 2 * c - x, y: ground, R, way: -1, start: 2 * c - start },
    ]
    const middle = c - x - R
    // The deck is over the tops of the ramps where it can be, and the riders on it under the cards where those are over it.
    const free = air - (c - from - w < R * 0.9 ? h + 6 : 0) - R * 0.52 * 1.12
    const high = clamp(free, 0.92 * R, 1.75 * R)
    const pile = Math.min(0.8 * R, middle - 13)
    const wing = Math.min(1.05 * R, 104 * u, high > 1.06 * R ? middle + 0.14 * R : middle - 4)
    roof = rect(c - wing, ground - high, 2 * wing, high)
    hay = rect(c - pile, ground - 0.34 * R, 2 * pile, 0.34 * R)
  } else {
    // A tablet has more room over the ramp, and its cards are bigger.
    const c = wide && air > 400 ? 1.25 : 1
    const gw = wide
      ? clamp(178 * u * c, 128, 300) * (r0 < 700 ? 0.94 : 1)
      : clue
        ? halfW
        : Math.min(edge - from, 520)
    // The one of the wedge with no number holds more, and a tall window has the room.
    const share = clue && shape === 'tall' ? (small ? 0.16 : 0.195) : 0.15
    const cards = wide ? 0 : clamp((view.bottom - view.top) * share, 74, 190)
    const R = wide
      ? Math.min((edge - from - gw) / 2.3, air * (r0 < 700 ? 0.57 : 0.66))
      : Math.min(
          (x1 - x0) / (shape === 'tall' ? 2.7 : 3.2),
          air - cards - 6 - reach,
          // Whoever lands on the roof is all under the card over it.
          (clue || shape === 'tall') && !small ? (air - cards - 8) / 1.4 : Infinity,
        )
    const rider = 0.58 * R
    let x: number
    let start: number
    if (wide) {
      // A wedge comes past under the card, where a phone is not the smallest (FR-07), and a ramp may lean toward it (SK-05).
      // On the smallest phones the card of the wedge with no number has that room instead.
      const high = Math.min(132 * u * c, air - rider - 30)
      const least = (r0 < 700 ? 0.14 : 0.3) * R
      const spare = r0 < 700 && clue ? 0 : Math.max(0, edge - from - gw - 2.3 * R)
      x = from + gw + Math.min(0.48 * R, least + spare * (r0 < 700 ? 0.15 : 0.5))
      // On a tablet the card is over it all, and what the ramp leaves free is for the hay and the building.
      if (air > high + R + reach + 50) x = Math.min(x, from + gw + 0.08 * R)
      start = from + gw * 0.42
      goals = [rect(from, top, gw, high)]
    } else {
      const slack = x1 - x0 - R
      x = x0 + 0.27 * slack
      start = Math.max(x0 + 0.12 * slack, x0 + rider * 0.44)
      goals = [rect(from, top, gw, cards)]
    }
    const rest = x1 - x - R
    ramps = [{ x, y: ground, R, way: 1, start }]
    // The hay keeps off the rock's tag, and the building ends before the window does.
    let gap = rest * 0.27
    if (job.rock) {
      rock = rockTag([LABELS.rock, deg(job.rock)], job.rock, R, size, R + gap - 7)
      gap = Math.max(gap, rock.x + rock.w / 2 + 7 - R)
    }
    const bales = Math.min(rest * 0.31, rest * (shape === 'tall' ? 0.64 : 0.72) - gap)
    const wall = x + R + gap + bales - rest * 0.03
    roof = rect(wall, ground - 0.74 * R, x1 - (wide ? 12 : 7) - wall, 0.74 * R)
    hay = rect(x + R + gap, ground - 0.5 * R, bales, 0.5 * R)
    if (clue) {
      // Where there is room over the ramp it begins over it.
      const cx = x + R * (air > 400 ? 0.5 : r0 < 700 ? 0.7 : 1.16)
      const ch = Math.min(118 * u * c, air - (R + reach) * 0.57 - 16)
      // It keeps clear of whoever lands on the roof.
      const clear = top + ch < ground - 0.74 * R - rider * 1.15
      const cw = Math.min(236 * u * c, (clear ? edge : landsAt(roof, rider) - rider * 0.41) - cx)
      clueAt = wide
        ? rect(cx, top, cw, Math.min(ch, Math.max(76, cw * 0.66)))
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
    rider: (two ? 0.52 : 0.6) * (ramps[0]?.R ?? 0),
    tags: tagsAt(job.rack, ramps[0]?.R ?? 0, u, size, two),
    rock,
    sky: rect(from, top, x1 - from - 6, air),
  }
}
