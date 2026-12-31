// Where everything is in the Culture Room, for any window (specs/stalls/w09-culture-room.md §5, CR-55 to CR-57): the goal along
// the top, the glass with its rail, and the equation with Submit, beside the glass in a wide window and under it in the others.
// All in the drawing's units, which are dp, but for a window bigger than the picture it was designed in, where everything grows
// with it.
import type { View } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import { evenRows } from '../shop/board.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { splitOf, type Split } from '../shop/split.ts'
import type { Night } from './rounds.ts'
import { factsOf, SIGN } from './words.ts'
import { fresh } from './work.ts'

export { fit } from '../shop/split.ts'

export interface Plan extends Split {
  /** The glass with its rail, the times under it and, with no room beside the flask, what there is to know about it. */
  readonly wall: Rect
  /** The equation, in two rows where it is beside the glass (`tall`). */
  readonly sum: Split['paper']
}
export function planOf(view: View, shape: Shape): Plan {
  const split = splitOf(view, shape)
  return { ...split, wall: split.scene, sum: split.paper }
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** The glass itself, and what is on it and under it, for one round. */
export interface Glass {
  readonly box: Rect
  /** The graph: x of the first notch and of the last, y of nothing and of the top. */
  readonly left: number
  readonly right: number
  readonly axis: number
  readonly top: number
  /** What is needed, and the top of the graph, in millions. */
  readonly need: number
  readonly max: number
  readonly size: number
  /** The brass rails, one to a flask: the top of each, and the way a flask stands on it. */
  readonly rails: readonly number[]
  readonly flask: number
  /** The middle of the times. */
  readonly times: number
  /** CR-50: what there is to know is on a tag beside each flask, or, in a narrow window, in rows from here on. */
  /** `one`: with little room they are about the flask last touched, as the equation is. */
  readonly facts: { readonly top: number; readonly one: boolean } | null
  readonly tag: number
  /** Level 2's upright rail (CR-23), and how much of the width is its own, at the glass's left. */
  readonly strip: number
  readonly ladder: { readonly x: number; readonly top: number; readonly bottom: number } | null
  x(notch: number): number
  y(cells: number): number
  /** Units to one million. */
  readonly u: number
}
export const RAIL = 16
/** From the glass's top to the first amount beside it: the drop has what the amounts are over it. */
const LADDER = 35
/** A row of facts under the glass. */
export const ROW = 22
/** The letters of a tag, and one row of it. */
export const TAG = 14
const TAG_ROW = 20
export const tagHigh = (rows: number): number => rows * TAG_ROW + 6
/** A way to fit a flask, its rail and what there is to know about it under the graph. */
interface Under {
  readonly flask: number
  /** From one rail to the next. */
  readonly apart: number
  /** Under the graph's bottom line, still on the glass: room for the flask, and for its tag. */
  readonly foot: number
  /** All of what is under the glass. */
  readonly deep: number
  readonly facts: 'tags' | 'all' | 'one'
}
function undersOf(w: Rect, n: Night, tag: number): Under[] {
  const two = n.cultures.length > 1
  const [big, small] = two ? [w.h < 300 ? 0.45 : 0.54, 0.4] : [w.h < 300 ? 0.55 : 0.64, 0.42]
  const rows = n.cultures.map((_, i) => {
    const ways = n.ladder
      ? Array.from({ length: n.ladder.rungs }, (_1, rung) => ({ at: [0], rung }))
      : [fresh(n)]
    return Math.max(
      ...ways.map((set) => evenRows(together(n, i, set), w.w - (two ? 30 : 8), TAG).length),
    )
  })
  const way = (flask: number, facts: Under['facts']): Under => {
    const high = 92 * flask
    const tags = facts === 'tags'
    const apart = two ? Math.max(high + 4, tags ? RAIL + tag + 11 : 0) : 0
    const lines = tags ? 0 : facts === 'all' ? rows.reduce((a, b) => a + b, 0) : Math.max(...rows)
    return {
      flask,
      apart,
      foot: Math.max(20, high - 15, tags ? tag - 5 : 0),
      deep: 11 + RAIL + 32 + apart + (lines ? lines * ROW + 2 : 0),
      facts,
    }
  }
  return [
    // A tag needs its own width on one side of the flask, wherever that stands.
    ...(w.w >= 500 ? [way(big, 'tags')] : []),
    way(big, 'all'),
    way(small, 'all'),
    ...(two ? [way(small, 'one')] : []),
  ]
}
export function glassOf({ wall: w }: Plan, n: Night): Glass {
  const lowish = w.h < 300
  const narrow = w.w < 520
  const strip = n.ladder ? (narrow ? 94 : 100) : 0
  const tag = tagHigh(Math.max(...n.cultures.map((_, i) => factsOf(n, i, fresh(n), true).length)))
  const over = lowish ? 12 : 18
  // The first that leaves the graph enough of the height, or else the one that leaves it the most.
  const unders = undersOf(w, n, tag)
  const graph = (it: Under): number => w.h - it.deep - it.foot - over
  const enough = clamp(w.h * 0.27, 60, 120)
  const under =
    unders.find((it) => graph(it) >= enough) ??
    unders.reduce((a, b) => (graph(b) > graph(a) ? b : a))
  const { flask, apart, foot, facts } = under
  const box = { x: w.x + strip, y: w.y, w: w.w - strip, h: w.h - under.deep }
  const size = narrow || lowish ? 14 : 16
  const tight = box.w < 350 && !n.ladder
  const numbers = size * (n.need >= 500 ? 2.9 : 2.3) + 12
  const left = box.x + Math.max(numbers, widthOf(SIGN.unit, 14, 700) + (tight ? 13 : 18))
  const right = box.x + box.w - (tight ? 50 : narrow ? 58 : 84)
  const axis = box.y + box.h - foot
  const top = box.y + over
  const max = n.need * 2.03
  const u = (axis - top) / max
  const first = box.y + box.h + 11
  const times = first + apart + RAIL + 16
  return {
    box,
    left,
    right,
    axis,
    top,
    need: n.need,
    max,
    size,
    rails: n.cultures.map((_, i) => first + i * apart),
    flask,
    times,
    facts: facts === 'tags' ? null : { top: times + 14, one: facts === 'one' },
    tag,
    strip,
    ladder: n.ladder
      ? {
          x: w.x + strip - (narrow ? 20 : 26),
          top: box.y + LADDER,
          // The amounts are never nearer than a finger's drop can stand clear of the next one.
          bottom: Math.max(
            axis - 6,
            Math.min(box.y + LADDER + 26 * (n.ladder.rungs - 1), box.y + box.h),
          ),
        }
      : null,
    x: (notch) => left + ((right - left) * notch) / n.dueAt,
    y: (v) => axis - v * u,
    u,
  }
}
/** What there is to know about a flask in one go. */
export const together = (
  n: Night,
  i: number,
  set: Parameters<typeof factsOf>[2] = fresh(n),
  known = true,
): ReturnType<typeof factsOf>[number] =>
  factsOf(n, i, set, known).flatMap((bits, k) => (k ? [', ', ...bits] : bits))
