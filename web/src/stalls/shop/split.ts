// How a shop of Halflife Hollow is laid out in any window (specs/stalls/w09-hollow-shops.md HS-06, w09-culture-room.md §5): the goal
// along the top, the scene, and the paper with the big button, beside the scene in a wide window and under it in the others.
// All in the drawing's units, which are dp, but for a window bigger than the picture it was designed in, where everything grows
// with it.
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
}
/** What a shop may have otherwise than the Culture Room. */
export interface Share {
  /** The paper's part of a wide window, and the least and the most of it. */
  readonly col?: readonly [part: number, least: number, most: number]
  /** The paper's part of the height under the scene, and the least and the most of it. */
  readonly deep?: readonly [part: number, least: number, most: number]
  /** The big button is under the paper in every window where both are under the scene. */
  readonly under?: boolean
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

export function splitOf(view: View, shape: Shape, share: Share = {}): Split {
  const { dp, safe } = view
  const [x0, y0] = [view.left + safe.left * dp, view.top + safe.top * dp]
  const W = view.right - view.left - (safe.left + safe.right) * dp
  const H = view.bottom - view.top - (safe.top + safe.bottom) * dp
  // The chevron and the menu button are the game's own, and are the same size on every screen (game.css).
  const p = shape === 'wide' ? wide(W, H, dp, share) : upright(W, H, dp, share)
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
/** The big buttons: Submit, and Again and Next where it was. */
export function bigButtons(learnHow: Rect, submit: Rect): Place['buttons'] {
  const { x, y, w, h } = submit
  const again = (w - 10) * 0.46
  return {
    learnHow,
    submit,
    again: rect(x, y, again, h),
    next: rect(x + again + 10, y, w - 10 - again, h),
  }
}
/** The picture, and a phone held sideways. */
function wide(W: number, H: number, dp: number, { col: part = [0.3, 224, 360] }: Share): Bare {
  const m = W > 700 && H > 340 ? 14 : 8
  const bar = 60 * dp
  const learn = rect(W - bar - (W > 760 ? 160 : 122), 6, W > 760 ? 156 : 116, W > 760 ? 48 : 46)
  const high = W < 600 ? 68 : W < 820 ? 64 : H > 370 ? 58 : 54
  const card = rect(bar + 2, 6, learn.x - 10 - bar - 2, high)
  // The way to the real world is at the end of the goal, or with little room there beside Submit.
  const real = card.w >= 420 ? (W > 760 ? 104 : 90) : 0
  const top = 6 + high + (H > 370 ? 12 : 8)
  const col = clamp(W * part[0], part[1], part[2])
  const x = W - m - col
  const aside = real ? 0 : 88
  const deep = H > 340 ? 58 : 48
  const submit = rect(x + aside, H - m - 6 - deep, col - aside, deep)
  const paper = rect(x, top, col, submit.y - 10 - top)
  return {
    ...goalCard(card, W > 760 ? 20 : 17, real ? real + 8 : 0),
    forReal: real
      ? rect(card.x + card.w - real - 8, card.y + (high - 42) / 2 - 1, real, 38)
      : rect(x, submit.y + (deep - 48) / 2, 80, 48),
    scene: rect(m, top, x - 10 - m, H - m - top),
    paper: { ...paper, tall: true },
    buttons: bigButtons(learn, submit),
    play: rect(m, top, W - 2 * m, H - top),
    corner: rect(x, submit.y, col + m, H - submit.y),
  }
}
/** The unfolded phone, a phone held upright, and any other window that isn't wide. */
function upright(W: number, H: number, dp: number, { deep: part, under = false }: Share): Bare {
  const m = W > 380 ? 12 : 8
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
  // Submit is beside the paper where both fit, and else under it.
  const beside = W >= 470 && !under
  const col = beside ? clamp(W * 0.3, 150, 240) : W - 2 * m
  const bottom = H - m - 6
  const share = part ?? (beside ? [0.21, 108, 210] : [0.19, 108, 150])
  const tall = clamp(H * share[0], share[1], share[2])
  const y = beside ? bottom - tall : bottom - deep - gap - tall
  const paper = rect(m, y, beside ? W - 2 * m - col - 12 : W - 2 * m, tall)
  const submit = beside
    ? rect(W - m - col, y + (tall - 64) / 2, col, 64)
    : rect(m, bottom - deep, col, deep)
  return {
    ...goalCard(card, W >= 700 ? 22 : 18, 0),
    forReal,
    scene: rect(m, top, W - 2 * m, y - gap - top),
    paper: { ...paper, tall: false },
    buttons: bigButtons(learn, submit),
    play: rect(m, 62, W - 2 * m, H - 62),
    corner: rect(submit.x, submit.y, submit.w, submit.h),
  }
}
