// Where everything in Slide Repair goes (specs/stalls/w04-slide-repair.md §2, FR-03). One unit of the drawing is one dp, from the
// safe corner of the window. A low or wide window has Caroline at the left, the playground in the middle and her cart at the right;
// the others have the playground across the top and the rest under it.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { solve, type Ground } from './ground.ts'
import type { Slide } from './rounds.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]

export type Way = 'side' | 'stack' | 'tall'
export interface Frame {
  readonly way: Way
  /** SR-09: one of the smallest phones. */
  readonly small: boolean
  readonly w: number
  readonly h: number
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  /** The playground: what a finger drags stays in it. */
  readonly scene: Rect
  /** Where the sand begins. */
  readonly shore: number
  /** Caroline's cart while a round is played, and beside a result. */
  readonly cart: Rect
  readonly why: Rect
}
const BAR = 58
const EDGE = 8
/** Submit reaches so far from the right edge: "Try the slide" is longer than most. */
const SEND = 200

export function frameOf(v: View, shape: Shape): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const way: Way = shape === 'tall' ? 'tall' : shape === 'square' ? 'stack' : 'side'
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [across, high] = [w - safe.left, h - safe.top]
  const small = way === 'side' ? across < 700 || high < 380 : way === 'tall' && high < 700
  const send = submitAt(
    W,
    H,
    safe,
    54,
    across < 380 || (way === 'side' && across < 700) ? 180 : SEND,
  )
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const foot = submit.y + submit.h
  const SHORE = 0.54

  if (way === 'side') {
    const left = clamp(w * 0.165, 104, 220)
    const col = clamp(w * 0.285, 200, 330)
    const x = w - EDGE - col
    // In a high window it is no higher than its cards can use.
    const cart = rect(x, BAR + 3, col, Math.min(submit.y - 9 - BAR - 3, 470))
    // The two ways out of the round have the top of the cart's own column, beside the game's menu.
    const room = w - 62 - x
    const realW = clamp(room * 0.4, 62, 108)
    const learnHow = rect(x, 5, room - realW - 6, 48)
    const forReal = rect(x + room - realW, 7, realW, 42)
    const k = Math.min((left - 10) / 74, (h - BAR - (small ? 150 : 128)) / 128, 2.7)
    const keeper = { x: left / 2 - 2, y: h - 6, k, phi: 0.45 }
    const next = rect(x + 2, foot - 54, col - 6, 54)
    const half = (next.w - 6) / 2
    const low = small || high < 360
    const again = low ? rect(next.x, next.y, half + 4, 54) : rect(next.x, next.y - 58, next.w, 48)
    return {
      way,
      small,
      w,
      h,
      keeper,
      say: {
        ...rect(5, BAR + 2, left - 6, h - 6 - 124 * k - BAR - 14),
        rows: 7,
        size: clamp(left * 0.115, 15, 23),
        least: small ? 11 : 13,
        tail: 'down',
        to: { x: keeper.x, y: h - 6 - 122 * k },
      },
      buttons: {
        submit,
        learnHow,
        again,
        next: low ? rect(next.x + half + 10, next.y, half - 4, 54) : next,
      },
      forReal,
      scene: rect(left + 2, 3, x - 8 - left - 2, h - 6),
      shore: 3 + (h - 6) * SHORE,
      cart,
      why: rect(x, cart.y, col, Math.min(again.y - 9 - cart.y, 330)),
    }
  }
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const learnHow = rect(learnX, 5, learnW, 48)
  const forReal = rect(learnX + learnW + 8, 7, realW, 42)
  const slim = w < 380
  const next0 = slim ? 122 : 150
  const less = way === 'tall' ? 112 : 124
  const next = rect(w - 14 - next0, foot - 54, next0, 54)
  const again = rect(next.x - 10 - less, foot - 54, less, 54)
  const buttons = { submit, learnHow, next, again }
  if (way === 'stack') {
    const k = 2.3
    const x = 84
    const from = x + 36 * k
    const high1 = clamp(h * 0.24, 176, 236)
    const cart = rect(from, foot - 54 - 12 - high1, w - EDGE - from, high1)
    const scene = rect(EDGE, BAR + 2, w - 2 * EDGE, cart.y - 10 - BAR - 2)
    return {
      way,
      small,
      w,
      h,
      keeper: { x, y: h + 20 * k, k, phi: 0.45 },
      say: {
        ...rect(x + 31 * k, foot - 62, Math.min(again.x, submit.x) - 12 - x - 31 * k, 66),
        rows: 3,
        size: 20,
        least: 14,
        tail: 'left',
        to: { x: x + 20 * k, y: foot - 46 },
      },
      buttons,
      forReal,
      scene,
      shore: scene.y + scene.h * SHORE,
      cart,
      why: cart,
    }
  }
  const k = slim ? 1.45 : 1.65
  const x = 34.5 * k
  const lines = small ? 46 : 56
  const low = foot - 54 - (small ? 6 : 10) - lines
  const high1 = small ? clamp(high * 0.215, 116, 190) : clamp(high * 0.262, 190, 250)
  const cart = rect(EDGE, low - (small ? 6 : 10) - high1, w - 2 * EDGE, high1)
  const scene = rect(EDGE, BAR + 2, w - 2 * EDGE, cart.y - 8 - BAR - 2)
  return {
    way,
    small,
    w,
    h,
    keeper: { x, y: h + 36 * k, k, phi: 0.45 },
    say: {
      ...rect(x + 28 * k, low, w - 10 - x - 28 * k, lines),
      rows: 3,
      size: 18,
      least: small ? 12 : 13,
      tail: 'left',
      to: { x: x + 20 * k, y: low + 30 },
    },
    buttons,
    forReal,
    scene,
    shore: scene.y + scene.h * SHORE,
    cart,
    why: cart,
  }
}

export function place(v: View, shape: Shape): Place {
  const f = frameOf(v, shape)
  const { submit } = f.buttons
  return {
    play: f.scene,
    corner: rect(submit.x, submit.y, f.w - submit.x, f.h - submit.y),
    keeper: f.keeper,
    say: f.say,
    buttons: f.buttons,
    forReal: f.forReal,
    clears: true,
  }
}

/** What is on the cart. */
export interface Cart {
  readonly all: Rect
  /** SR-05. None where there is no room for it. */
  readonly note: Rect | null
  /** Level 5: Measure, and Bend. */
  readonly tabs: readonly [Rect, Rect] | null
  /** Where "New pieces" stands. */
  readonly head: Point & { readonly size: number }
  readonly cards: readonly Rect[]
  /** Level 3: the plan. Level 5: the piece that is ordered, and the two buttons under it. */
  readonly order: Rect
  readonly less: Rect
  readonly more: Rect
}
export interface Plan extends Frame {
  readonly view: View
  readonly ground: Ground
  readonly on: Cart
}
const NONE = rect(0, 0, 0, 0)

function cartOf(f: Frame, s: Slide): Cart {
  const all = f.cart
  const pad = 8
  const [x, w] = [all.x + pad, all.w - 2 * pad]
  const bottom = all.y + all.h - pad
  // Beside each other where the cart is broad and low.
  const broad = f.way !== 'side'
  const tabs = s.job === 'bend'
  const noteH = broad ? (w < 400 ? 40 : 34) : clamp(all.h * 0.2, 42, 60)
  const noted = !f.small || all.h > 210
  const note = noted ? rect(x, all.y + pad - 1, w, noteH) : null
  let y = note ? note.y + note.h + 5 : all.y + pad
  const side = tabs && broad && w > 440
  let pair: readonly [Rect, Rect] | null = null
  let [from, wide] = [x, w]
  if (tabs) {
    if (side) {
      const high = (bottom - y - 6) / 2
      pair = [rect(x, y, 112, high), rect(x, y + high + 6, 112, high)]
      from += 122
      wide -= 122
    } else {
      pair = [rect(x, y, w / 2 - 3, 48), rect(x + w / 2 + 3, y, w / 2 - 3, 48)]
      y += 53
    }
  }
  if (s.job === 'build')
    return {
      all,
      note,
      tabs: null,
      head: { x: 0, y: 0, size: 0 },
      cards: [],
      order: rect(x, y, w, bottom - y),
      less: NONE,
      more: NONE,
    }
  const n = s.rack.length
  const roomy = bottom - y > (broad ? 110 : 150) || (!f.small && bottom - y > 104)
  const size = clamp(all.h * 0.068, 14, 18)
  const head = { x: from + wide / 2, y: y + size * 0.55, size: roomy ? size : 0 }
  const top = roomy ? y + size + 6 : y
  const high = bottom - top
  const cols = broad ? (wide / n > (high > 90 ? 74 : 56) && high < 190 ? n : n / 2) : n / 2
  const rows = n / cols
  const gap = 6
  const [cw, ch] = [(wide - gap * (cols - 1)) / cols, (high - gap * (rows - 1)) / rows]
  const cards = s.rack.map((_, i) =>
    rect(from + (i % cols) * (cw + gap), top + Math.floor(i / cols) * (ch + gap), cw, ch),
  )
  const step = clamp((bottom - y) * 0.36, 48, 58)
  const half = (wide - gap) / 2
  // Beside what is ordered, or under it.
  const beside = broad && wide > 420
  const order = beside
    ? rect(from, y, wide * 0.52, bottom - y)
    : rect(from, y, wide, bottom - y - step - 7)
  const bx = beside ? order.x + order.w + 10 : from
  const bw = beside ? (from + wide - bx - gap) / 2 : half
  const by = beside ? y + (bottom - y - step) / 2 : bottom - step
  return {
    all,
    note,
    tabs: pair,
    head,
    cards,
    order,
    less: rect(bx, by, bw, step),
    more: rect(bx + bw + gap, by, bw, step),
  }
}

export function plan(at: Layout, s: Slide): Plan {
  const f = frameOf(at.view, at.shape)
  return { ...f, view: at.view, ground: solve(f.scene, f.shore, s), on: cartOf(f, s) }
}
