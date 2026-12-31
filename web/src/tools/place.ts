// Where the tools' buttons, the calculator and the notepad are (specs/stalls/w09-hollow-shops.md HS-20, HS-20a, HS-22): worked out
// from the window alone, so that they are in the same place in every stall. A stall's layout leaves the buttons' corner free by the
// same numbers. Nothing here draws.
import type { Edges } from '../town-games/stage.ts'
import type { Rect } from '../stalls/shop/kind.ts'

/** All in dp. A button, what is between two, and its lower edge, which is drawn under it. */
export const BUTTON = 48
export const BETWEEN = 6
export const EDGE = 6
/** A button is as high as Submit beside it, within this. */
const HIGHEST = 58

/** From the safe edge of the window to the corner's button, and to anything else that stands along that edge. */
export function marginOf(W: number, H: number, safe: Edges): number {
  const [w, h] = [W - safe.left - safe.right, H - safe.top - safe.bottom]
  return (W > H * 1.25 ? w > 700 && h > 340 : w > 380) ? 12 : 8
}
/** From the window's safe bottom to the foot of a button's face. In the smallest windows held sideways its edge is right over it. */
export function footOf(W: number, H: number, safe: Edges): number {
  const [w, h] = [W - safe.left - safe.right, H - safe.top - safe.bottom]
  return (W > H * 1.25 && (h < 340 || w < 600) ? 1 : marginOf(W, H, safe)) + EDGE
}
export const buttonHigh = (submit: number): number => Math.max(BUTTON, Math.min(HIGHEST, submit))
/** What so many buttons take of a row. */
export const rowWide = (count: number): number => count * BUTTON + Math.max(0, count - 1) * BETWEEN

/** The buttons from left to right, the last one in the corner itself. */
export function buttonsAt(
  W: number,
  H: number,
  safe: Edges,
  count: number,
  high: number,
): readonly Rect[] {
  const right = W - safe.right - marginOf(W, H, safe)
  return Array.from({ length: count }, (_, i) => ({
    x: right - rowWide(count - i),
    y: H - safe.bottom - footOf(W, H, safe) - high,
    w: BUTTON,
    h: high,
  }))
}

/** Submit at the left of the buttons, on their row: `from` is where it begins, from the window's safe right edge. */
export function submitAt(W: number, H: number, safe: Edges, high: number, from: number): Rect {
  const [first] = buttonsAt(W, H, safe, 1, high)
  const x = W - safe.right - from
  return {
    x,
    y: H - safe.bottom - footOf(W, H, safe) - high,
    w: (first?.x ?? W) - 8 - x,
    h: high,
  }
}

// ── the calculator ──
/** How big it is, and the least of it. */
export const CALC = { w: 320, h: 275 } as const
export const LEAST = { w: 284, h: 200 } as const
const within = (v: number, a: number, z: number): number => Math.max(a, Math.min(z, v))
/** Kept in the window, wherever it is dragged. */
export function heldIn(p: Rect, W: number, H: number, safe: Edges): Rect {
  const [w, h] = [
    Math.min(p.w, W - safe.left - safe.right - 4),
    Math.min(p.h, H - safe.top - safe.bottom - 4),
  ]
  return {
    x: within(p.x, safe.left + 2, W - safe.right - 2 - w),
    y: within(p.y, safe.top + 2, H - safe.bottom - 2 - h),
    w,
    h,
  }
}
/**
 * HS-20a: right under the goal's card. In a wide window it is at the left, over the picture, and in any other the big buttons are
 * under it. In the lowest windows it is less high, and in the smallest lies over more.
 */
export function calcAt(W: number, H: number, safe: Edges): Rect {
  const [w, h] = [W - safe.left - safe.right, H - safe.top - safe.bottom]
  const wide = W > H * 1.25
  const top = wide ? Math.max(76, h * 0.19) : h < 600 ? 134 : Math.max(160, h * 0.165)
  // Submit stands over the tools' buttons in the wider upright windows, and else beside them.
  const under = wide ? 8 : footOf(W, H, safe) + (w >= 470 ? 118 : HIGHEST) + 8
  const high = Math.max(LEAST.h, Math.min(CALC.h, h - top - under))
  const m = marginOf(W, H, safe)
  // Left of the narrowest place a shop's paper begins.
  const beside = wide ? Math.max(238, w * 0.39) + 10 : 0
  const right = W - safe.right - m - beside
  const long = Math.max(LEAST.w, Math.min(CALC.w, right - safe.left - 4))
  const x = wide ? safe.left + m - 4 : right - long
  return heldIn({ x, y: safe.top + top, w: long, h: high }, W, H, safe)
}

// ── the notepad ──
/** The game's own round buttons in the top corners (../game/game.css): as far in and down as each goes with the room round it. */
const ROUND = { wide: 54, foot: 60, room: 2 } as const
/** The row of buttons over the page: how high with its edges, and the narrowest five of them go in. */
const HEAD = 57
const FIVE = 266
/** The line round it. */
const RIM = 2.6
/** One line that is typed, with a little round it. */
const LINE = 30
/** All from the window's corner. */
export interface PadAt {
  readonly head: Rect
  /** All of the notepad but its head: the page, and the row for turning it. */
  readonly body: Rect
  readonly page: Rect
  /** The buttons that turn the page, at the left of the tools' own. */
  readonly foot: Rect
}
/**
 * HS-22: over the whole window but its rim. Its head goes between the game's round buttons, and where that is too narrow, under them.
 * `menuRight`: how far from the window's safe right edge the menu button is. `buttons`: the tools' own, which stay where they are.
 */
export function padAt(
  W: number,
  H: number,
  safe: Edges,
  menuRight: number,
  buttons: readonly Rect[],
): PadAt {
  const m = marginOf(W, H, safe) - 4
  const [left, right] = [safe.left + m, W - safe.right - m]
  const from = safe.left + 4 + ROUND.wide + ROUND.room
  const to = W - safe.right - menuRight - ROUND.wide - ROUND.room
  const between = to - from >= FIVE
  const head = between
    ? { x: from, y: safe.top + 4, w: to - from, h: HEAD }
    : { x: left, y: safe.top + ROUND.foot, w: right - left, h: HEAD }
  // The body's edge lies over the head's.
  const y = head.y + HEAD - RIM
  const body = { x: left, y, w: right - left, h: H - safe.bottom - m - y }
  const first = buttons[0] ?? { x: right, y: body.y + body.h, w: 0, h: 0 }
  const inset = RIM + 5
  return {
    head,
    body,
    page: { x: left + inset, y: y + inset, w: body.w - 2 * inset, h: first.y - 8 - y - inset },
    foot: { x: left + inset, y: first.y, w: first.x - 8 - left - inset, h: first.h },
  }
}
/**
 * HS-22: with the phone's keyboard up. `seen`: what of the window is still in view. The notepad goes with its top, and the page moves
 * up under its head as far as the line that is typed needs. Only where there is no room for both does the head go out of view.
 */
export function overKeys(
  at: PadAt,
  seen: { readonly top: number; readonly bottom: number },
  line: number,
): { readonly pad: number; readonly page: number } {
  const [least, room] = [at.page.y + LINE, seen.bottom - 4 - seen.top]
  const up = Math.max(0, least - room)
  return { pad: seen.top - up, page: Math.min(0, room + up - at.page.y - line) }
}
