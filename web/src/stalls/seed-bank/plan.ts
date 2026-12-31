// Where everything is in the Seed Bank, for any window (specs/stalls/w09-seed-bank.md §6, w09-hollow-shops.md HS-06): the bed over
// the cards, the paper with the player's patch or with the label, and the beds side by side once the seasons go by.
import type { View } from '../../town-games/stage.ts'
import type { Drawn } from '../shop/board.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { splitOf, type Split } from '../shop/split.ts'
import type { Beans } from './work.ts'
import { HOLES } from './work.ts'
import { SIGN } from './words.ts'

export type Plan = Split
export const planOf = (view: View, shape: Shape): Plan =>
  splitOf(view, shape, { col: [0.3, 206, 360], deep: [0.2, 116, 210] })

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
/** `r` cut into so many columns and rows with a gap between them. */
export function cut(r: Rect, cols: number, rows: number, gap: number): Rect[] {
  const [w, h] = [(r.w - gap * (cols - 1)) / cols, (r.h - gap * (rows - 1)) / rows]
  return Array.from({ length: cols * rows }, (_, i) =>
    rect(r.x + (i % cols) * (w + gap), r.y + Math.floor(i / cols) * (h + gap), w, h),
  )
}
export const middle = (r: Rect): { x: number; y: number } => ({
  x: r.x + r.w / 2,
  y: r.y + r.h / 2,
})
export const within = (r: Rect, { x, y }: { x: number; y: number }, by = 0): boolean =>
  x >= r.x - by && x <= r.x + r.w + by && y >= r.y - by && y <= r.y + r.h + by

/** A question over what answers it: the middle of its number's ring, and the room for its words. */
export interface Head {
  readonly x: number
  readonly y: number
  readonly size: number
  readonly w: number
}
/** SB-40: levels 1 to 4. */
export interface Bench {
  readonly panel: Rect
  readonly head: Head
  readonly soil: Rect
  /** One to a hole. Level 4 has none. */
  readonly holes: readonly Rect[]
  /** SB-24: ten in, one in, ten out, one out. */
  readonly bags: readonly { readonly by: Beans; readonly at: Rect }[]
  readonly then: Head
  readonly cards: readonly Rect[]
}
export function benchOf({ scene: s }: Plan, bed: 'holes' | 'bags'): Bench {
  const low = s.h < 262
  const [size, high, gap, pad] = low ? [14, 21, 6, 7] : [16.5, 29, 10, 11]
  const cols = s.w >= 500 ? 4 : 2
  const cardsH =
    cols === 4
      ? clamp(s.h * 0.43, 100, 250)
      : 2 * clamp((s.h * 0.52 - gap) / 2, low ? 49 : 58, 140) + gap
  const cardsAt = rect(s.x, s.y + s.h - cardsH, s.w, cardsH)
  const panel = rect(s.x, s.y, s.w, s.h - cardsH - high - gap * 0.6)
  const inner = rect(panel.x + pad, panel.y + pad, panel.w - 2 * pad, panel.h - 2 * pad)
  const r = size * 0.72
  const headAt = (x: number, w: number, y: number): Head => ({
    x: x + r + 1,
    y,
    size,
    w: w - 2 * r - 10,
  })
  const then = headAt(s.x + pad, s.w - 2 * pad, cardsAt.y - high / 2 - (low ? 0 : 1))
  const cards = cut(cardsAt, cols, 4 / cols, low ? 6 : 8)
  const top = panel.y + (low ? 4 : 5) + high / 2
  const under = top + high / 2 + (low ? 0 : 2)
  if (bed === 'holes') {
    const soil = rect(inner.x, under, inner.w, inner.y + inner.h - under)
    // One row of eight or two of four, whichever leaves a finger more.
    const one = cut(soil, HOLES, 1, 0)
    const two = cut(soil, HOLES / 2, 2, 0)
    const least = ([a]: readonly Rect[]): number => (a ? Math.min(a.w, a.h * 1.3) : 0)
    const holes = least(two) > least(one) ? two : one
    return { panel, head: headAt(inner.x, inner.w, top), soil, holes, bags: [], then, cards }
  }
  const all: readonly Beans[] = [10, 1, -10, -1]
  // Two by two beside the bed where that leaves each as high as a finger, or else all in a row, under what is asked.
  const two = (inner.h - 6) / 2 >= 46
  const each = two ? clamp(inner.w * 0.13, 50, 92) : clamp((inner.w * 0.68) / 4 - 4, 38, 60)
  const w = two ? 2 * each + 6 : 4 * each + 12
  const bagsAt = two
    ? rect(inner.x, inner.y, w, inner.h)
    : rect(inner.x, under, w, inner.y + inner.h - under)
  const bags = cut(bagsAt, two ? 2 : 4, two ? 2 : 1, two ? 6 : 4).map((at, i) => ({
    by: all[i] ?? 1,
    at,
  }))
  const x = inner.x + w + 9
  const y = two ? under : inner.y
  const soil = rect(x, y, inner.x + inner.w - x, inner.y + inner.h - y)
  const head = two ? headAt(x, soil.w, top) : headAt(inner.x, w, top)
  return { panel, head, soil, holes: [], bags, then, cards }
}

/** SB-04, SB-05: the paper with the goal, and the player's patch: a bed for the start and one for each season. */
export interface Sheet {
  readonly title: { readonly x: number; readonly y: number; readonly size: number }
  /** The rule's left edge and the middle of its letters. */
  readonly goal: { readonly x: number; readonly y: number; readonly size: number }
  /** Whether the rule has room to say what it gives (SB-05). */
  readonly gives: boolean
  readonly beds: readonly {
    readonly at: Rect
    readonly name: { readonly x: number; readonly y: number; readonly at: 'start' | 'middle' }
  }[]
  readonly size: number
}
export function sheetOf(
  { paper: p }: Plan,
  seasons: number,
  ruled: (gives: boolean) => Drawn,
): Sheet {
  const many = seasons + 1
  const small = p.h < 190
  let gives = true
  let rule = ruled(true)
  const fit = (most: number, w: number): number => {
    if (rule.size(13).w > w) {
      gives = false
      rule = ruled(false)
    }
    let s = most
    while (s > 13 && rule.size(s).w > w) s -= 0.5
    return s
  }
  if (p.tall) {
    const [pad, size, head] = [p.w < 250 ? 10 : 16, small ? 14 : 15.5, small ? 19 : 24]
    // The goal is right over the patch that has to reach it.
    const of = fit(small ? 14.5 : 19, p.w - 2 * pad)
    const its = rule.size(of)
    const top = p.y + (small ? 5 : 9)
    const under = top + its.up + its.down + (small ? 1 : 4)
    const high = Math.min(112, (p.y + p.h - under - head - (small ? 4 : 7)) / many)
    const x = p.x + pad + size * 4.55
    return {
      title: { x: p.x + pad, y: under + head / 2, size: size + 0.5 },
      goal: { x: p.x + pad, y: top + its.up, size: of },
      gives,
      size,
      beds: Array.from({ length: many }, (_, i) => {
        const y = under + head + i * high
        const at = rect(x, y, p.x + p.w - pad - x, high - (small ? 4 : 6))
        return { at, name: { x: p.x + pad, y: y + at.h / 2, at: 'start' } }
      }),
    }
  }
  // Beside its title: "Your patch", and the rule it has to follow.
  const size = p.w < 330 ? 14 : 15
  const pad = 10
  const named = wide(SIGN.yours, size + 0.5) + 14
  const of = fit(p.h > 130 ? 17 : 15, p.w - 2 * pad - 4 - named)
  const its = rule.size(of)
  const y = p.y + 5 + its.up
  const head = 5 + its.up + its.down
  const cols = cut(rect(p.x + pad, p.y + head + 21, p.w - 2 * pad, p.h - head - 29), many, 1, 7)
  return {
    title: { x: p.x + pad + 2, y, size: size + 0.5 },
    goal: { x: p.x + pad + 2 + named, y, size: of },
    gives,
    size,
    beds: cols.map((at) => ({ at, name: { x: at.x + at.w / 2, y: at.y - 10, at: 'middle' } })),
  }
}

/** §3: the beds once the seasons go by: the player's over the whole width, or beside the other row. */
export interface Row {
  /** The middle of what stands left of the bed, its name and its count; and of the other row's count, at the right. */
  readonly name: { readonly x: number; readonly y: number }
  readonly count: { readonly x: number; readonly y: number }
  readonly other: { readonly x: number; readonly y: number }
  readonly full: Rect
  readonly left: Rect
  readonly right: Rect
}
export interface Field {
  readonly panel: Rect
  readonly heads: { readonly y: number; readonly size: number }
  readonly rows: readonly Row[]
  /** The letters of a name and of a count, and the room each has. */
  readonly size: number
  readonly big: number
  readonly w: number
  readonly otherW: number
  readonly gap: number
}
/** `named`: how much of the room over the rows their two names have. */
export function fieldOf({ scene: s }: Plan, seasons: number, named = 1): Field {
  const many = seasons + 1
  const low = s.h < 262
  const narrow = s.w < 470
  const [pad, gap] = low ? [6, 5] : [9, 8]
  const size = narrow || low ? 14 : 16
  const heads = (low ? 19 : 25) * named
  const room = (s.h - pad * 2 - heads - gap * (many - 1)) / many
  const high = Math.min(room, 190)
  const tight = s.w < 290
  const w = tight ? 68 : narrow ? 76 : 100
  const otherW = tight ? 34 : narrow ? 42 : 70
  const big = clamp(high * 0.36, 16, narrow ? 21 : 26)
  const top = s.y + pad + heads
  const x = s.x + w
  const right = s.x + s.w - pad - 2
  const mid = 16
  const each = (right - otherW - x - mid) / 2
  return {
    panel: { ...s, h: pad * 2 + heads + many * high + gap * (many - 1) },
    heads: { y: s.y + pad + heads / 2 - 1, size },
    size,
    big,
    w: w - 13,
    otherW: otherW - 6,
    gap,
    rows: Array.from({ length: many }, (_, i) => {
      const y = top + i * (high + gap)
      const [a, b] = [y + high * 0.5 - big * 0.56, y + high * 0.5 + size * 0.56]
      const nx = s.x + 4 + (w - 4) / 2
      return {
        name: { x: nx, y: a },
        count: { x: nx, y: b },
        other: { x: right - otherW / 2 + 2, y: y + high / 2 },
        full: rect(x, y, right - x, high),
        left: rect(x, y, each, high),
        right: rect(x + each + mid, y, each, high),
      }
    }),
  }
}
export const blend = (a: Rect, b: Rect, t: number): Rect =>
  rect(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.w + (b.w - a.w) * t, a.h + (b.h - a.h) * t)
