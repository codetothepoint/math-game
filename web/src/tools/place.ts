// Where the tools' buttons and their panel are (specs/stalls/w09-hollow-shops.md HS-20): in the window's bottom right corner in every
// stall, and of the same size everywhere. A stall's layout leaves that corner free by the same numbers. Nothing here draws.
import type { Edges } from '../town-games/stage.ts'
import type { Rect } from '../stalls/shop/kind.ts'

/** All in dp. A button, what is between two, and its lower edge, which is drawn under it. */
export const BUTTON = 48
export const BETWEEN = 6
export const EDGE = 6
/** A button is as high as Submit beside it, within this. */
const HIGHEST = 58
/** The panel of either tool, and the least of it. */
export const PANEL = { w: 320, h: 275 } as const
export const LEAST = { w: 284, h: 200 } as const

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

/** Where the panel opens in a room: in its top corner at the right, or in the middle of the top where it takes up most of that. */
export function panelIn(room: Rect, dp = 1): Rect {
  const [w, h] = [Math.min(room.w, PANEL.w * dp), Math.min(room.h, PANEL.h * dp)]
  const spare = room.w - w
  return { x: room.x + (spare < w * 0.3 ? spare / 2 : spare), y: room.y, w, h }
}
const within = (v: number, a: number, z: number): number => Math.max(a, Math.min(z, v))
/** Kept in the window, whatever is asked for. */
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
/** The same, and never smaller than its least: in the lowest window of all it lies over more than the room it was given. */
export const panelAt = (room: Rect, W: number, H: number, safe: Edges): Rect => {
  const p = panelIn(room)
  const [w, h] = [Math.max(p.w, LEAST.w), Math.max(p.h, LEAST.h)]
  return heldIn({ x: Math.min(p.x, room.x + room.w - w), y: p.y, w, h }, W, H, safe)
}
/**
 * HS-22: how high the panel stands while the phone's keyboard is up. `seen` is what of the window is still in view, and `line` the
 * foot of the line that is being typed, from the panel's top. All of the panel, where that fits, or as much as keeps the line in view.
 */
export function overKeys(
  p: Rect,
  seen: { readonly top: number; readonly bottom: number },
  line: number,
): number {
  const [top, bottom] = [seen.top + 4, seen.bottom - 4]
  if (bottom - top >= p.h) return within(p.y, top, bottom - p.h)
  return Math.min(top, bottom - line)
}
