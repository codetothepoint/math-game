// Where everything in Road Crew goes (specs/stalls/w04-road-crew.md RC-01, RC-35, specs/stalls/w04-fair-shops.md FR-03). One unit of the
// drawing is one dp, from the safe corner of the window. Three ways to stand: in a low wide window the card is in a column at the right
// with Elijah looking over it; on a phone held upright it is under the field, and he under that; and in a big window the field has the whole
// width, with him at the left of the card under it.
import type { Edges, Fit, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Name, Place, Rect, Shape } from '../shop/kind.ts'
import { DEEP, WIDE, type Peg, type Sight } from './geo.ts'
import type { Spot } from './pen.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]
const BAR = 58
const EDGE = 8
/** How much there is round the pegs, in spaces: room for a roof over the first row, and for a grip everywhere. */
const ROUND = { over: 0.88, under: 0.58, beside: 0.66 } as const

export interface Plan {
  /** RC-35: one of the smallest phones. */
  readonly small: boolean
  readonly stacked: boolean
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  readonly field: Rect
  readonly card: Rect
  /** The beaver while it waits: what it looks over, or stands on. Left out where there is no room for it. */
  readonly pal: (Spot & { readonly k: number; readonly over: boolean }) | null
  /** One space between two pegs. */
  readonly k: number
  /** Houses, grips and roads are drawn in this size. */
  readonly s: number
  /** RC-01: the field lies on its side. */
  readonly turned: boolean
  readonly at: (p: Peg | readonly [number, number]) => Spot
  /** From a spot on the field to spaces. */
  readonly back: (p: Spot) => readonly [number, number]
  /** How much of the field is seen: more than its pegs where there is room. */
  readonly sight: Sight
}
type Frame = Omit<Plan, 'k' | 's' | 'turned' | 'at' | 'back' | 'sight'>
const room = (w: number, h: number, turned: boolean): number => {
  const { over, under, beside } = ROUND
  const [across, down] = turned ? [DEEP, WIDE] : [WIDE, DEEP]
  return Math.min(w / (across + 2 * beside), h / (down + over + under))
}

function low(v: View, submit: Rect): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const [across, high] = [w - safe.left, h - safe.top]
  const small = across < 700 || high < 350
  // The column has what the pegs can't use.
  const fieldH = h - BAR - 9
  const k0 = fieldH / (DEEP + ROUND.over + ROUND.under)
  const col = clamp(
    across - EDGE * 2 - 10 - k0 * (WIDE + 2 * ROUND.beside),
    small ? 172 : 216,
    small ? 200 : 292,
  )
  const x = w - EDGE - col
  const half = (col - 8) / 2
  const foot = submit.y + submit.h
  const top = BAR + clamp((high - 320) * 0.4, 26, 62)
  const k = (top - 4) / 72
  const learnW = small ? 112 : 150
  const realW = small ? 82 : 104
  const learnHow = rect(62, 5, learnW, 48)
  const forReal = rect(62 + learnW + 8, 7, realW, 42)
  const face = x + col * (small ? 0.3 : 0.32)
  const from = forReal.x + realW + 10
  return {
    small,
    stacked: false,
    keeper: { x: face, y: top + 41 * k, k, phi: -0.35, cut: top + 1 },
    say: {
      ...rect(from, 3, face - 36 * k - from, 54),
      rows: 3,
      size: 18,
      least: small ? 10.5 : 14,
      tail: 'right',
      to: { x: face - 22 * k, y: 34 },
    },
    buttons: {
      submit,
      learnHow,
      again: rect(x, foot - 54, half + 4, 54),
      next: rect(x + half + 12, foot - 54, half - 4, 54),
    },
    forReal,
    field: rect(EDGE, BAR + 2, x - 10 - EDGE, fieldH),
    card: rect(x, top, col, submit.y - (small ? 6 : 9) - top),
    pal: small ? null : { x: x + col * 0.76, y: top, k: 0.86, over: true },
  }
}
/** A phone held upright. */
function upright(v: View, submit: Rect, many: number): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const high = h - safe.top
  const slim = w < 380
  const small = high < 700
  const between = w - 124
  const realW = clamp(between * 0.4, 80, 108)
  const learnW = Math.min(156, between - realW - 8)
  const learnX = 62 + (between - learnW - realW - 8) / 2
  const foot = submit.y + submit.h
  const nextW = slim ? 126 : 150
  const next = rect(w - 14 - nextW, foot - 54, nextW, 54)
  const k = small ? 1.2 : slim ? 1.5 : 1.7
  const x = 34.5 * k
  const sayH = small ? 46 : 54
  const say = foot - 54 - 8 - sayH
  // As high as its rules need, and a little more where there is room.
  const cardH = clamp(
    (high - BAR) * ((slim ? 0.054 : 0.05) + many * (slim ? 0.071 : 0.059)),
    32 + many * 24,
    24 + many * 58,
  )
  const card = rect(EDGE, say - 8 - cardH, w - 2 * EDGE, cardH)
  return {
    small,
    stacked: true,
    keeper: { x, y: h + 40 * k, k, phi: 0.45 },
    say: {
      ...rect(x + 30 * k, say, w - EDGE - x - 30 * k, sayH),
      rows: 3,
      size: 18,
      least: small ? 11 : 13.5,
      tail: 'left',
      to: { x: x + 20 * k, y: say + sayH - 14 },
    },
    buttons: {
      submit,
      learnHow: rect(learnX, 5, learnW, 48),
      next,
      again: rect(next.x - 10 - 108, foot - 54, 108, 54),
    },
    forReal: rect(learnX + learnW + 8, 7, realW, 42),
    field: rect(EDGE, BAR + 1, w - 2 * EDGE, card.y - 8 - BAR - 1),
    card,
    pal:
      submit.x - x - 30 * k > 48
        ? { x: (x + 30 * k + submit.x) / 2, y: foot + 3, k: slim ? 0.72 : 0.8, over: false }
        : null,
  }
}
function big(v: View, submit: Rect, many: number): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const all = h - safe.top - BAR - 1 - EDGE
  const wide = w - 2 * EDGE
  const k0 = room(wide, all - 236, false)
  const ideal = k0 * (DEEP + ROUND.over + ROUND.under)
  const under = clamp(all - ideal, 236, 318)
  const y = BAR + 1 + all - under + 10
  // A card with more on it goes up further than what Elijah says.
  const more = clamp((many - 2) * 44, 0, 76)
  const fieldH = all - clamp(all - ideal + more * 0.5, 236 + more, 318 + more * 1.3)
  const cardY = BAR + 1 + fieldH + 10
  const left = clamp(w * 0.27, 212, 330)
  const beside = under < 262
  const k = beside ? 2.1 : Math.min((under - 96) / 74, left / 84)
  const face = beside ? EDGE + 48 * k * 0.9 : EDGE + left * 0.46
  const learnX = (w - 156 - 108 - 8) / 2
  const x = EDGE + left + 10
  const foot = submit.y + submit.h
  const cardH = foot - 54 - 14 - cardY
  return {
    small: false,
    stacked: true,
    keeper: { x: face, y: h + (beside ? 34 : 30) * k, k, phi: 0.35 },
    say: beside
      ? {
          ...rect(face + 34 * k, y, EDGE + left - face - 34 * k, Math.min(150, under - 30)),
          rows: 6,
          size: 20,
          least: 14,
          tail: 'left',
          to: { x: face + 22 * k, y: h - 56 * k },
        }
      : {
          ...rect(EDGE, y, left, 92),
          rows: 4,
          size: 20,
          least: 14,
          tail: 'down',
          to: { x: face, y: y + 120 },
        },
    buttons: {
      submit,
      learnHow: rect(learnX, 5, 156, 48),
      next: rect(w - EDGE - 6 - 150, foot - 54, 150, 54),
      again: rect(w - EDGE - 6 - 150 - 12 - 118, foot - 54, 118, 54),
    },
    forReal: rect(learnX + 164, 7, 108, 42),
    field: rect(EDGE, BAR + 1, wide, fieldH),
    card: rect(x, cardY, w - EDGE - x, cardH),
    pal: { x: (x + w - EDGE - 290) / 2 + 20, y: foot + 3, k: 0.9, over: false },
  }
}

function frame(v: View, shape: Shape, many: number): Frame {
  const { safe } = v
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [across, high] = [W - safe.left - safe.right, H - safe.top - safe.bottom]
  const wide = shape === 'wide'
  // Its words are longer than Submit's own.
  const from =
    wide && high < 560
      ? clamp(across * 0.27, 172, 250)
      : across < 380
        ? 212
        : across < 600
          ? 226
          : 250
  const send = submitAt(W, H, safe, 54, from)
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  if (wide && high < 560) return low(v, submit)
  return across < 620 || high < 640 ? upright(v, submit, many) : big(v, submit, many)
}

export function place(v: View, shape: Shape): Place {
  const f = frame(v, shape, 2)
  const { submit } = f.buttons
  return {
    play: f.field,
    corner: rect(submit.x, submit.y, v.right - submit.x, v.bottom - submit.y),
    keeper: f.keeper,
    say: f.say,
    buttons: f.buttons,
    forReal: f.forReal,
    clears: true,
  }
}
/** `many`: how many rules the card has, a long one counting for more. */
export function plan(v: View, shape: Shape, many: number): Plan {
  const f = frame(v, shape, many)
  const { field } = f
  const [flat, side] = [room(field.w, field.h, false), room(field.w, field.h, true)]
  const turned = side > flat * 1.04
  const k = Math.min(92, turned ? side : flat)
  const [across, down] = turned ? [DEEP, WIDE] : [WIDE, DEEP]
  const x = field.x + (field.w - across * k) / 2
  const y = field.y + (field.h - (down + ROUND.over + ROUND.under) * k) / 2 + ROUND.over * k
  const back = (p: Spot): readonly [number, number] =>
    turned ? [(p.y - y) / k, DEEP - (p.x - x) / k] : [(p.x - x) / k, (p.y - y) / k]
  const ends = [back(field), back({ x: field.x + field.w, y: field.y + field.h })] as const
  const [a, b] = [0, 1].map((i) => ends.map((e) => e[i as 0 | 1]).toSorted((u, v) => u - v))
  return {
    ...f,
    k,
    s: clamp(k / 46, 0.5, 1.75),
    turned,
    at: ([a, b]) =>
      turned ? { x: x + (DEEP - b) * k, y: y + a * k } : { x: x + a * k, y: y + b * k },
    back,
    sight: { from: [a?.[0] ?? 0, b?.[0] ?? 0], to: [a?.[1] ?? WIDE, b?.[1] ?? DEEP] },
  }
}
