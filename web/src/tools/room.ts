// Where the panel opens over a stall whose things leave it no place of its own (specs/towns-and-stalls.md TS-59): where it hides the
// least of what the player reads and works with. All in dp from the window's corner. Nothing here draws.
import type { Rect } from '../stalls/shop/kind.ts'
import type { Edges } from '../town-games/stage.ts'
import { LEAST, PANEL } from './place.ts'

/** Something the panel would hide, and what that costs. */
export interface Taken {
  readonly at: Rect
  readonly cost: number
  /** It costs all of that as soon as any of it is hidden, as a number does; else as much as is hidden of it. */
  readonly whole?: boolean
}
/** What is never hidden while there is any other place; a number to be read; a thing the player takes hold of; other words. */
export const COST = { never: 4000, read: 100, hold: 20, words: 22, line: 2 } as const

/** The narrowest in which each of the notepad's buttons is 48 wide (HS-22). */
export const FULL = 304
/** The sizes it may have, and what is given up beside the size itself: in the narrowest its buttons are 44 wide. */
const SIZES = [
  [PANEL.w, PANEL.h, 0],
  [PANEL.w, 260, 0],
  [FULL, 260, 0],
  [FULL, 230, 0],
  [FULL, LEAST.h, 0],
  [LEAST.w, LEAST.h, 12],
] as const
/** How finely it looks, and what a panel of the least size costs. */
const STEP = 6
const SMALL = 6
/** Round what is read. */
const CLEAR = 3

/** The chevron's and the menu button's places, which the game has over every stall (GF-20). */
export const barAt = (W: number, safe: Edges): readonly Taken[] =>
  [safe.left + 2, W - safe.right - 58].map((x) => ({
    at: { x, y: safe.top + 2, w: 56, h: 54 },
    cost: COST.never,
    whole: true,
  }))

/** The best place there is, and what it costs: as much as `COST.read` where a number is under it even so. */
export interface Room extends Rect {
  readonly cost: number
}
export function roomFor(W: number, H: number, safe: Edges, taken: readonly Taken[]): Room {
  const [x0, y0] = [safe.left + 4, safe.top + 4]
  const [x1, y1] = [W - safe.right - 4, H - safe.bottom - 4]
  let best = { x: x0, y: y0, w: LEAST.w as number, h: LEAST.h as number }
  let least = Infinity
  for (const [w0, h0, less] of SIZES) {
    const [w, h] = [Math.min(w0, x1 - x0), Math.min(h0, y1 - y0)]
    const small = less + SMALL * (1 - (w * h) / (PANEL.w * PANEL.h))
    for (let down = 0; ; down += STEP) {
      const y = Math.max(y0, y1 - h - down)
      for (let along = 0; ; along += STEP) {
        const x = Math.min(x0 + along, x1 - w)
        // Of two places that are as good, the one nearer the keeper: at the left, and low.
        let cost = small + (0.6 * (x - x0)) / W + (0.6 * (y1 - h - y)) / H
        for (const { at, cost: its, whole } of taken) {
          const over = [
            Math.min(x + w + CLEAR, at.x + at.w) - Math.max(x - CLEAR, at.x),
            Math.min(y + h + CLEAR, at.y + at.h) - Math.max(y - CLEAR, at.y),
          ] as const
          if (over[0] <= 0 || over[1] <= 0) continue
          // A little more for more of it, so that what can't be left alone is hidden as little as can be.
          const part = Math.min(1, (over[0] * over[1]) / Math.max(1, at.w * at.h))
          cost += its * (whole ? 0.9 + 0.1 * part : part)
          if (cost >= least) break
        }
        if (cost < least) {
          least = cost
          best = { x, y, w, h }
        }
        if (x >= x1 - w) break
      }
      if (y <= y0) break
    }
  }
  return { ...best, cost: least }
}
