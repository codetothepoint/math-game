// How a shop of Halflife Hollow is laid out in any window (specs/stalls/w09-hollow-shops.md HS-06, w09-culture-room.md §5): the goal
// along the top, the scene, and the paper with the big button, beside the scene in a wide window and under it in the others. The
// window's bottom right corner is the tools' (HS-20).
// All in the drawing's units, which are dp, but for a window bigger than the picture it was designed in, where everything grows
// with it.
import { BETWEEN, buttonHigh, EDGE, footOf, marginOf, rowWide } from '../../tools/place.ts'
import { toolsOf } from '../../tools/set.ts'
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { goalCard } from './goal.ts'
import type { Place, Rect, Shape } from './kind.ts'
import { shapeOf } from './shop.ts'

/** What each arrangement was designed in. The wide one is specs/design/world-09/growth/reference/culture-room-round.png. */
const SIZE: Readonly<Record<Shape, readonly [w: number, h: number]>> = {
  wide: [1000, 430],
  square: [830, 830],
  tall: [560, 1040],
}
/** Units to one dp, everywhere the same: 1, or less where the window is bigger than the picture was. */
export function fit(w: number, h: number, safe: Edges): Fit {
  const [W, H] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const [a, b] = SIZE[shapeOf(w, h)]
  const k = Math.max(1, Math.min(W / a, H / b))
  return [W / k, H / k, 0, 0, 0]
}

export interface Split extends Place {
  readonly shape: Shape
  /** All of the window that is safe to use. */
  readonly whole: Rect
  /** Where the shop's own things are. */
  readonly scene: Rect
  /** The math: under the scene, or beside it, where it is higher than it is wide (`tall`). */
  readonly paper: Rect & { readonly tall: boolean }
  readonly board: NonNullable<Place['board']>
  readonly forReal: Rect
  readonly room: Rect
  /** Where the tools' buttons are, all of them. */
  readonly tools: Rect
}
/** What a shop may have otherwise than the Culture Room. */
export interface Share {
  /** The paper's part of a wide window, and the least and the most of it. */
  readonly col?: readonly [part: number, least: number, most: number]
  /** The paper's part of the height under the scene, and the least and the most of it. */
  readonly deep?: readonly [part: number, least: number, most: number]
  /** The big button is under the paper in every window where both are under the scene. */
  readonly under?: boolean
  /** On a low screen the paper beside the big button stays low, and Submit is at the tools' left and not over them. */
  readonly low?: boolean
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

/** Beside the tools' buttons, in dp. */
const GAP = 10
/** The tools in the window's corner: how wide they are, and from the window's safe edges to anything that stands in a line with them. */
export interface Corner {
  readonly wide: number
  readonly m: number
  /** Down to where a button's face goes, from the window's top: under it is its edge. */
  readonly foot: number
  readonly high: (submit: number) => number
  readonly dp: number
}
export function cornerOf(view: View): Corner {
  const { dp, safe } = view
  const [W, H] = [(view.right - view.left) / dp, (view.bottom - view.top) / dp]
  const m = marginOf(W, H, safe)
  return {
    wide: rowWide(toolsOf(WORLD).length) * dp,
    m: m * dp,
    foot: (H - safe.top - safe.bottom - footOf(W, H, safe)) * dp,
    high: (submit) => buttonHigh(submit / dp) * dp,
    dp,
  }
}
const WORLD = 9

export function splitOf(view: View, shape: Shape, share: Share = {}): Split {
  const { dp, safe } = view
  const [x0, y0] = [view.left + safe.left * dp, view.top + safe.top * dp]
  const W = view.right - view.left - (safe.left + safe.right) * dp
  const H = view.bottom - view.top - (safe.top + safe.bottom) * dp
  // The chevron and the menu button are the game's own, and are the same size on every screen (game.css).
  const c = cornerOf(view)
  const p = shape === 'wide' ? wide(W, H, c, share) : upright(W, H, c, share)
  return { ...shifted(p, x0, y0), shape, whole: rect(x0, y0, W, H) }
}
type Bare = Omit<Split, 'shape' | 'whole'>
/** The plans are worked out from the safe corner. */
function shifted(p: Bare, x: number, y: number): Bare {
  const by = <T extends Point>(r: T): T => ({ ...r, x: r.x + x, y: r.y + y })
  return {
    ...p,
    play: by(p.play),
    corner: by(p.corner),
    scene: by(p.scene),
    paper: by(p.paper),
    board: { ...by(p.board), face: by(p.board.face) },
    forReal: by(p.forReal),
    room: by(p.room),
    tools: by(p.tools),
    keeper: by(p.keeper),
    say: { ...by(p.say), to: by(p.say.to) },
    buttons: {
      learnHow: by(p.buttons.learnHow),
      submit: by(p.buttons.submit),
      again: by(p.buttons.again),
      next: by(p.buttons.next),
    },
  }
}
/** The big buttons: Submit, and Again and Next on `ends`, which may have the tools' place too. */
export function bigButtons(learnHow: Rect, submit: Rect, ends = submit): Place['buttons'] {
  const { x, y, w, h } = ends
  const again = (w - 10) * 0.46
  return {
    learnHow,
    submit,
    again: rect(x, y, again, h),
    next: rect(x + again + 10, y, w - 10 - again, h),
  }
}
/** Submit at the left of the tools, on a row that ends in the window's corner; and where they are. */
export function besideTools(row: Rect, c: Corner): { readonly submit: Rect; readonly tools: Rect } {
  const high = c.high(row.h)
  return {
    submit: { ...row, w: row.w - c.wide - GAP * c.dp },
    tools: rect(row.x + row.w - c.wide, row.y + row.h - high, c.wide, high),
  }
}
/** Submit over the tools, as wide as `col` and as high as is left from `top`, or as `most`. */
export function overTools(
  col: { readonly x: number; readonly w: number },
  top: number,
  most: number,
  c: Corner,
): { readonly submit: Rect; readonly tools: Rect } {
  const high = c.high(0)
  const y = c.foot - high
  const foot = y - (EDGE + BETWEEN) * c.dp
  const deep = Math.min(most, foot - top)
  return {
    submit: rect(col.x, foot - deep, col.w, deep),
    tools: rect(col.x + col.w - c.wide, y, c.wide, high),
  }
}
/** The picture, and a phone held sideways. */
function wide(W: number, H: number, c: Corner, { col: part = [0.3, 224, 360] }: Share): Bare {
  const { m, dp } = c
  const bar = 60 * dp
  // The way to the real world is at the end of the goal, or with little room there beside Learn how, and with less under it.
  const room = W - 2 * bar - 134 >= 420 || W > 760
  const under = !room && W < 600
  const real = W > 760 ? 104 : room ? 90 : 84
  const learnW = W > 760 ? 156 : 116
  const learnX = W - bar - 4 - learnW - (room || under ? (W > 760 ? 0 : 2) : real + 8)
  const learn = rect(learnX, under ? 1 : 6, learnW, W > 760 ? 48 : 46)
  const high = W < 600 ? 68 : W < 820 ? 64 : H > 370 ? 58 : 54
  const card = rect(bar + 2, 6, learn.x - 10 - bar - 2, high)
  const top = 6 + high + (H > 370 ? 12 : 8)
  const col = clamp(W * part[0], part[1], part[2])
  const x = W - m - col
  const deep = H > 340 ? 58 : 48
  const row = rect(x, c.foot - deep, col, deep)
  const { submit, tools } = besideTools(row, c)
  const from = under ? 95.5 : top
  const paper = rect(x, from, col, row.y - (under ? 3.3 : 10) - from)
  const scene = rect(m, top, x - 10 - m, H - m - top)
  return {
    ...goalCard(card, W > 760 ? 20 : 17, room ? real + 8 : 0),
    forReal: room
      ? rect(card.x + card.w - real - 8, card.y + (high - 42) / 2 - 1, real, 38)
      : under
        ? rect(learn.x, 57.1, learn.w, 31)
        : rect(learn.x + learn.w + 8, 8, real, 40),
    scene,
    paper: { ...paper, tall: true },
    room: scene,
    tools,
    buttons: bigButtons(learn, submit, row),
    play: rect(m, top, W - 2 * m, H - top),
    corner: rect(x, submit.y, col + m, H - submit.y),
  }
}
/** The unfolded phone, a phone held upright, and any other window that isn't wide. */
function upright(
  W: number,
  H: number,
  c: Corner,
  { deep: part, under = false, low: flat = false }: Share,
): Bare {
  const { m, dp } = c
  const bar = 60 * dp
  const room = W - 2 * bar
  const big = W >= 560
  // Learn how in the middle of the top bar, and the way to the real world beside it.
  const real = clamp(room * 0.42, 72, 112)
  const learnW = Math.min(room - real - 8, big ? 180 : 156)
  const lx = Math.max(bar, (W - learnW) / 2 - (big ? 0 : (real + 8) / 2))
  const learn = rect(lx, 5, learnW, 48)
  const forReal = rect(lx + learnW + 8, 8, real, 40)
  // On a low screen everything but the scene gives a little of its height.
  const low = H < 600
  const gap = low ? 7 : 10
  const high = low ? 66 : W >= 700 ? 70 : W >= 460 ? 66 : W >= 380 ? 90 : 84
  const card = rect(m, low ? 60 : 62, W - 2 * m, high)
  const top = card.y + high + gap
  const deep = low ? 52 : 58
  // Submit and the tools are beside the paper where both fit, and else under it.
  const beside = W >= 470 && !under
  const bottom = c.foot
  const share = part ?? (beside ? [0.21, 108, 210] : [0.19, 108, 150])
  const own = clamp(H * share[0], share[1], share[2])
  // Beside it, Submit over the tools, each as high as a finger.
  const least = 48 + c.high(0) + (EDGE + BETWEEN) * dp
  const inRow = beside && flat && own < least - 20
  const tall = beside && !inRow ? Math.max(least, own) : own
  const col = beside ? clamp(W * 0.3, inRow ? c.wide + GAP * dp + 100 : 150, 240) : W - 2 * m
  const y = beside ? bottom - tall : bottom - deep - gap - tall
  const paper = rect(m, y, beside ? W - 2 * m - col - 12 : W - 2 * m, tall)
  const row = inRow
    ? rect(W - m - col, bottom - Math.min(deep, tall), col, Math.min(deep, tall))
    : rect(m, bottom - deep, col, deep)
  const { submit, tools } =
    beside && !inRow ? overTools({ x: W - m - col, w: col }, y, 64, c) : besideTools(row, c)
  const scene = rect(m, top, W - 2 * m, y - gap - top)
  return {
    ...goalCard(card, W >= 700 ? 22 : 18, 0),
    forReal,
    scene,
    paper: { ...paper, tall: false },
    room: scene,
    tools,
    buttons: bigButtons(learn, submit, beside && !inRow ? submit : row),
    play: rect(m, 62, W - 2 * m, H - 62),
    corner: rect(submit.x, submit.y, W - m - submit.x, bottom - submit.y),
  }
}
