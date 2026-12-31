// Where everything is in the Glass Studio, for any window (specs/stalls/w09-glass-studio.md §6): the goal along the top, the studio
// beside the graph or over it, and the big button. The window's bottom right corner is the tools' (HS-20): the graph's paper is cut
// away there, so that the plan has the whole height of its own side. All in the drawing's units (../shop/split.ts).
import type { View } from '../../town-games/stage.ts'
import { calcAt } from '../../tools/place.ts'
import { goalCard } from '../shop/goal.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import {
  besideTools,
  bigButtons,
  cornerOf,
  overTools,
  splitOf,
  type Corner,
  type Split,
} from '../shop/split.ts'

export interface Plan extends Split {
  /** The kiln and all that is round it. */
  readonly studio: Rect
  readonly graph: Rect
  /** What is cut away of the graph's paper at its bottom right, from its left upper corner on. */
  readonly notch: { readonly x: number; readonly y: number } | null
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

/** GL-40: a wide window has room for the goal in one row, with what to do under it. */
function top(
  split: Split,
  view: View,
): Pick<Split, 'board' | 'keeper' | 'say' | 'forReal'> & {
  readonly learnHow: Rect
  readonly from: number
} {
  const { whole, board, keeper, say, forReal, buttons, scene, paper } = split
  if (split.shape !== 'wide' || whole.w <= 760)
    return {
      ...{ board, keeper, say, forReal, learnHow: buttons.learnHow },
      // In the smallest windows held sideways the two buttons are one under the other, and lower than the goal.
      from: paper.tall ? Math.max(scene.y, paper.y) : scene.y,
    }
  const bar = 60 * view.dp
  const [x, y] = [whole.x + bar + 2, whole.y + 6]
  const learnHow = rect(whole.x + whole.w - bar - 4 - 122, y, 122, 48)
  const high = whole.h > 370 ? 66 : 58
  const card = rect(x, y, learnHow.x - 10 - x, high)
  return {
    ...goalCard(card, 20, 112),
    learnHow,
    forReal: rect(card.x + card.w - 110, card.y + (high - 42) / 2 - 1, 100, 38),
    from: y + high + (whole.h > 370 ? 11 : 8),
  }
}
type Cut = Pick<Plan, 'tools' | 'notch' | 'buttons' | 'corner'> & { readonly foot: number }
/** Submit over the tools, both in the graph's right column, and what they leave of it. */
function corner(learnHow: Rect, right: number, col: number, from: number, c: Corner): Cut {
  const { submit, tools } = overTools({ x: right - col, w: col }, from, 48, c)
  const foot = c.foot + 6 * c.dp
  return {
    ...{ tools, foot },
    notch: { x: right - col - 9, y: submit.y - 10 },
    // Next where Submit was, and Again under it, where the tools were.
    buttons: { learnHow, submit, next: submit, again: { ...submit, y: tools.y, h: tools.h } },
    corner: rect(submit.x, submit.y, col, foot - submit.y),
  }
}
/** The same in the lowest windows: one beside the other, so that the limits have room over them. */
function lowCorner(learnHow: Rect, right: number, col: number, c: Corner): Cut {
  const high = c.high(48)
  const row = rect(right - col, c.foot - high, col, high)
  const { submit, tools } = besideTools(row, c)
  return {
    ...{ tools, foot: c.foot + 6 * c.dp },
    notch: { x: row.x - 8, y: row.y - 6 },
    buttons: bigButtons(learnHow, submit, row),
    corner: row,
  }
}
export function planOf(view: View, shape: Shape): Plan {
  const split = splitOf(view, shape)
  const { whole } = split
  const { learnHow, from, ...head } = top(split, view)
  const c = { ...cornerOf(view), foot: whole.y + cornerOf(view).foot }
  const [left, right] = [whole.x + c.m, whole.x + whole.w - c.m]
  const across = right - left
  const base = { ...split, ...head, play: rect(whole.x, from, whole.w, whole.y + whole.h - from) }
  // The studio beside the graph.
  if (shape === 'wide' || (whole.h < 560 && whole.w >= 460)) {
    const [roomy, lowest] = [whole.w > 760, whole.h < 340]
    const col = roomy ? clamp(whole.w * 0.178, 158, 186) : clamp(whole.w * 0.22, 118, 150)
    const cut = lowest ? lowCorner(learnHow, right, 216, c) : corner(learnHow, right, col, from, c)
    // In the narrowest of the lowest windows the graph needs all there is.
    const w = roomy ? whole.w * 0.335 : whole.w < 500 && lowest ? 0 : clamp(whole.w * 0.22, 92, 170)
    const x = left + w + (roomy ? 11 : w ? 8 : 0)
    const { foot, ...own } = cut
    return {
      ...base,
      ...own,
      studio: rect(left, from, w, foot - from),
      graph: rect(x, from, right - x, foot - from),
    }
  }
  // Over it, and so low that an open calculator, which hangs under the goal there, hides nothing of the graph (HS-20a).
  const hung = calcAt(...sizeOf(view))
  const calc = view.top + (hung.y + hung.h) * view.dp + 6
  const wide = whole.w >= 700
  const col = clamp(whole.w * 0.225, 160, 205)
  const deep = whole.h < 600 ? 52 : 58
  const under = wide ? c.foot + 6 * c.dp : c.foot - deep - 11
  const [room, least] = [under - from, wide ? 330 : 312]
  const high = under - calc >= least ? calc - from - 10 : clamp(room - least - 10, room * 0.26, 290)
  const y = from + high + 10
  const graph = rect(left, y, across, under - y)
  const studio = rect(left, from, across, high)
  if (wide) {
    const { tools, notch, buttons, corner: own } = corner(learnHow, right, col, y, c)
    return { ...base, studio, graph, tools, notch, buttons, corner: own }
  }
  const row = rect(left, c.foot - deep, across, deep)
  const { submit, tools } = besideTools(row, c)
  return {
    ...base,
    ...{ studio, graph, tools, notch: null },
    buttons: bigButtons(learnHow, submit, row),
    corner: rect(submit.x, submit.y, right - submit.x, whole.y + whole.h - submit.y),
  }
}
const sizeOf = (view: View): Parameters<typeof calcAt> => [
  (view.right - view.left) / view.dp,
  (view.bottom - view.top) / view.dp,
  view.safe,
]
