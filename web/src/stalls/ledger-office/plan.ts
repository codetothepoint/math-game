// Where everything in the Ledger Office goes (specs/stalls/w04-ledger-office.md §6): the rack with its shelves, the captain's slip
// and the page, in a window of any shape. In the drawing's units; `dp` of them make one.
import type { Layout, Rect } from '../shop/kind.ts'
import type { Size } from '../shop/tens.ts'
import { sideFor, standing } from './loads.ts'
import { pageAt, type PageAt } from './paper.ts'

export interface Row {
  readonly top: number
  /** What its crates stand on, and how high they may be. */
  readonly base: number
  readonly h: number
  readonly size: Size
}
export interface Plan {
  readonly dp: number
  readonly rack: Rect
  readonly rows: readonly Row[]
  readonly pitch: number
  /** How thick a shelf's edge is, with its name on it. */
  readonly lip: number
  /** Whether the two buttons are on the shelf's edge, and not at its left end. */
  readonly low: boolean
  readonly post: number
  /** Where crates stand, from x on. */
  readonly loads: { readonly x: number; readonly w: number }
  /** Whether anything may have to be broken open here (LO-03). */
  readonly breaks: boolean
  /** The rope's own room. */
  readonly gap: number
  readonly slip: Rect | null
  /** Where the sum is written out once it is over: clear of Again and Next (LO-11). */
  readonly why: Rect
  /** Whether the papers stand beside the rack, and not under it. */
  readonly beside: boolean
  readonly page: PageAt
}
export interface Needs {
  readonly shelves: number
  /** Whether a ship wants some, and whether a boat brings some. */
  readonly ship: boolean
  readonly boat: boolean
  readonly sum: string
  readonly title: string
}

export function plan(at: Layout, { shelves, ship, boat, sum, title }: Needs): Plan {
  const { play, corner, shape, view } = at
  const { dp } = view
  const [W, H] = [play.w / dp, play.h / dp]
  const both = ship && boat
  const clamp = (v: number, least: number, most: number): number =>
    Math.max(least, Math.min(most, v))
  let rack: Rect
  let after: Rect | null = null
  let slip: Rect
  let page: Rect
  if (shape === 'tall') {
    const top = clamp(H * 0.095, 44, 62) * (both ? 1.35 : 1) * dp
    const low = clamp(H * 0.29, 134, 190) * dp
    const x = play.x
    slip = { x, y: play.y, w: play.w, h: top }
    page = { x, y: play.y + play.h - low, w: play.w, h: low }
    rack = { x, y: slip.y + top + 9 * dp, w: play.w, h: play.h - top - low - 18 * dp }
  } else if (H < 470) {
    // A low window: a list down the right side, to be done from the top, with Submit at its end.
    const col = clamp(W * 0.31, 168, 260) * dp
    const x = play.x + play.w - col
    const foot = shape === 'wide' ? corner.y - 2 * dp : play.y + play.h
    const high = foot - play.y
    // Never so low that what came has no room for its two rows, over what goes.
    const least = both ? 70 : boat ? 46 : 38
    const top = Math.max(least, clamp((high / dp) * 0.22, 38, 62) * (both ? 1.35 : 1)) * dp
    slip = { x, y: play.y, w: col, h: top }
    const y = play.y + top + 7 * dp
    page = { x, y, w: col, h: Math.min(foot - y, 230 * dp) }
    rack = { x: play.x, y: play.y, w: play.w - col - 12 * dp, h: play.h }
    // Again stands a little under the rack's corner. A narrow rack hasn't the width to give, so there the sum goes over the page.
    const again = view.right - (view.safe.right + 302) * dp
    if (shape === 'wide')
      after =
        again - rack.x > 380 * dp
          ? { ...rack, w: Math.min(rack.w, again - rack.x) }
          : { ...play, h: corner.y - play.y }
  } else {
    const low = clamp(H * 0.31, 158, 196) * dp
    // Clear of Again as well, which comes beside Next.
    const right = shape === 'wide' ? view.right - (view.safe.right + 304) * dp : play.x + play.w
    const y = play.y + play.h - low
    const w = right - play.x
    const first = clamp((w / dp) * 0.3, 190, 290) * dp
    slip = { x: play.x, y, w: first, h: Math.min(low, (both ? 118 : 84) * dp) }
    slip = { ...slip, y: y + (low - slip.h) / 2 }
    page = { x: play.x + first + 12 * dp, y, w: w - first - 12 * dp, h: low }
    rack = { ...play, h: play.h - low - 12 * dp }
  }
  const post = 11 * dp
  const pitch = (rack.h - post) / shelves
  // On a narrow rack a button at the shelf's end would leave the crates too little room.
  const low = shape === 'tall' && pitch >= 80 * dp
  const lip = (low ? 38 : pitch < 62 * dp ? 16 : pitch > 100 * dp ? 23 : 19) * dp
  const pad = low ? 0 : (rack.w > 420 * dp ? 72 : 63) * dp
  const rows = Array.from({ length: shelves }, (_, i): Row => {
    const top = rack.y + post + i * pitch
    return {
      top,
      base: top + pitch - lip,
      h: pitch - lip - 5 * dp,
      size: (shelves - 1 - i) as Size,
    }
  })
  const x = rack.x + post + pad + 7 * dp
  return {
    dp,
    rack,
    rows,
    pitch,
    lip,
    low,
    post,
    loads: { x, w: rack.x + rack.w - post - 8 * dp - x },
    breaks: ship,
    gap: ship ? (rack.w > 720 * dp ? 54 : rack.w > 420 * dp ? 42 : 40) * dp : 0,
    slip: ship || boat ? slip : null,
    why: after ?? rack,
    beside: shape !== 'tall' && H < 470,
    page: pageAt(page, shelves, sum, title, dp, ship),
  }
}

/** So many places on a shelf: a little more room after every five, and more again after ten, so that what stays can be counted. */
const along = (i: number): number => i + 0.42 * Math.floor(i / 5) + 0.4 * Math.floor(i / 10)
export interface Spots {
  /** The side of one crate, and the width of one place. */
  readonly u: number
  readonly slot: number
  /** The middle of a place, for the i-th from the left with `stay` of them left of the rope. */
  x(i: number, stay: number): number
  /** The middle of the rope with so many left of it. */
  rope(stay: number): number
  /** How many are left of a rope that hangs at x. */
  nearest(x: number): number
}
export function spots(p: Plan, row: Row, n: number): Spots {
  const { size, h } = row
  // Never more than nine blocks stand on the top shelf, and seldom so many.
  const places = Math.max(n, size === 3 ? 6 : 10)
  const all = along(places - 1) + 1
  const tall = sideFor(size, 1e6, h)
  // A single crate still looks like the smallest thing there.
  const cap = size === 0 ? Math.min(42 * p.dp, h * 0.44) : tall
  // Thin things don't stand further apart than helps to count them.
  const most = standing(size, cap).w * ([1.22, 2.7, 1.3, 1.12][size] ?? 1)
  const slot = Math.min(most, (p.loads.w - p.gap) / all)
  const u = Math.min(cap, sideFor(size, slot * 0.95, h))
  const edge = (i: number): number => p.loads.x + (i > 0 ? along(i - 1) + 1 : 0) * slot
  const rope = (stay: number): number => edge(stay) + p.gap / 2
  return {
    u,
    slot,
    // Those that go stand close behind the rope: its tag counts them.
    x: (i, stay) =>
      i < stay ? p.loads.x + (along(i) + 0.5) * slot : edge(stay) + p.gap + (i - stay + 0.5) * slot,
    rope,
    nearest(x) {
      let best = 0
      for (let k = 1; k <= n; k++) if (Math.abs(rope(k) - x) < Math.abs(rope(best) - x)) best = k
      return best
    },
  }
}
/** The button that breaks one open, and the one that ties ten: on the shelf's edge, or one over the other at its left end. */
export function buttons(
  p: Plan,
  i: number,
  strap: boolean,
  breaks: boolean,
): { readonly break: Rect | null; readonly strap: Rect | null } {
  const row = p.rows[i]
  if (!row) return { break: null, strap: null }
  const { dp } = p
  // Where nothing can be broken but ten can be tied, only that is offered (LO-04).
  const last = !p.breaks || i === p.rows.length - 1 || (strap && !breaks)
  if (p.low) {
    const at = (k: number): Rect => ({
      x: p.rack.x + p.post + (4 + k * 108) * dp,
      y: row.base + 3 * dp,
      w: 102 * dp,
      h: 31 * dp,
    })
    return { break: last ? null : at(0), strap: strap ? at(last ? 0 : 1) : null }
  }
  const x = p.rack.x + p.post + 3 * dp
  const w = p.loads.x - x - 5 * dp
  const [y, h] = [row.top + 3 * dp, p.pitch - 9 * dp]
  const cut = Math.min(h, 84 * dp)
  const whole: Rect = { x, y: y + (h - cut) / 2, w, h: cut }
  if (!strap || last) return { break: last ? null : whole, strap: strap ? whole : null }
  const half = (Math.min(h, 104 * dp) - 5 * dp) / 2
  const y2 = y + (h - half * 2 - 5 * dp) / 2
  return { strap: { x, y: y2, w, h: half }, break: { x, y: y2 + half + 5 * dp, w, h: half } }
}
