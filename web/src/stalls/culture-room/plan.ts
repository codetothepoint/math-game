// Where everything is in the Culture Room, for any window (specs/stalls/w09-culture-room.md §5, CR-55 to CR-57): the goal along
// the top, the glass with its rail, and the equation with Submit, beside the glass in a wide window and under it in the others.
// All in the drawing's units, which are dp, but for a window bigger than the picture it was designed in, where everything grows
// with it.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import { evenRows } from '../shop/board.ts'
import type { Place, Rect, Shape } from '../shop/kind.ts'
import { shapeOf } from '../shop/shop.ts'
import type { Night } from './rounds.ts'
import { factsOf, SIGN } from './words.ts'
import { fresh } from './work.ts'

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

export interface Plan extends Place {
  readonly shape: Shape
  /** All of the window that is safe to use. */
  readonly whole: Rect
  /** The glass with its rail, the times under it and, with no room beside the flask, what there is to know about it. */
  readonly wall: Rect
  /** The equation, in two rows where it is beside the glass (`tall`). */
  readonly sum: Rect & { readonly tall: boolean }
  readonly board: NonNullable<Place['board']>
  readonly forReal: Rect
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })

export function planOf(view: View, shape: Shape): Plan {
  const { dp, safe } = view
  const [x0, y0] = [view.left + safe.left * dp, view.top + safe.top * dp]
  const W = view.right - view.left - (safe.left + safe.right) * dp
  const H = view.bottom - view.top - (safe.top + safe.bottom) * dp
  // The chevron and the menu button are the game's own, and are the same size on every screen (game.css).
  const p = shape === 'wide' ? wide(W, H, dp) : upright(W, H, dp)
  return { ...shifted(p, x0, y0), shape, whole: rect(x0, y0, W, H) }
}
type Bare = Omit<Plan, 'shape' | 'whole'>
/** The plans are worked out from the safe corner. */
function shifted(p: Bare, x: number, y: number): Bare {
  const by = <T extends Point>(r: T): T => ({ ...r, x: r.x + x, y: r.y + y })
  return {
    ...p,
    play: by(p.play),
    corner: by(p.corner),
    wall: by(p.wall),
    sum: by(p.sum),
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
function buttons(learnHow: Rect, submit: Rect): Place['buttons'] {
  const { x, y, w, h } = submit
  const again = (w - 10) * 0.46
  return {
    learnHow,
    submit,
    again: rect(x, y, again, h),
    next: rect(x + again + 10, y, w - 10 - again, h),
  }
}
/** The goal's card (CR-45), with Ynés in her ring at its left. `spare`: what is kept free at its right end. */
function goal(card: Rect, size: number, spare: number): Pick<Bare, 'board' | 'keeper' | 'say'> {
  const r = Math.min(32, card.h / 2 + 1, card.w * 0.075)
  const face = { x: card.x + r - 2, y: card.y + Math.min(card.h / 2, r + 4), r }
  // From her feet to the middle of her face it is 96 of her own units, and her head is about 42 high.
  const k = r / 21.5
  const x = face.x + r + 10
  return {
    board: { ...card, face },
    keeper: { x: face.x, y: face.y + 97 * k, k, phi: Math.PI / 4 },
    say: {
      ...rect(x, card.y + 3, card.x + card.w - spare - 10 - x, card.h - 6),
      rows: 4,
      size,
      least: 14,
      tail: 'left',
      to: face,
    },
  }
}

/** The picture, and a phone held sideways. */
function wide(W: number, H: number, dp: number): Bare {
  const m = W > 700 && H > 340 ? 14 : 8
  const bar = 60 * dp
  const learn = rect(W - bar - (W > 760 ? 160 : 122), 6, W > 760 ? 156 : 116, W > 760 ? 48 : 46)
  const high = W < 820 ? 64 : H > 370 ? 58 : 54
  const card = rect(bar + 2, 6, learn.x - 10 - bar - 2, high)
  // The way to the real world is at the end of the goal, or with little room there beside Submit.
  const real = card.w >= 420 ? (W > 760 ? 104 : 90) : 0
  const top = 6 + high + (H > 370 ? 12 : 8)
  const col = clamp(W * 0.3, 224, 360)
  const x = W - m - col
  const aside = real ? 0 : 88
  const deep = H > 340 ? 58 : 48
  const submit = rect(x + aside, H - m - 6 - deep, col - aside, deep)
  const sum = rect(x, top, col, submit.y - 10 - top)
  return {
    ...goal(card, W > 760 ? 20 : 17, real ? real + 8 : 0),
    forReal: real
      ? rect(card.x + card.w - real - 8, card.y + (high - 42) / 2 - 1, real, 38)
      : rect(x, submit.y + (deep - 48) / 2, 80, 48),
    wall: rect(m, top, x - 10 - m, H - m - top),
    sum: { ...sum, tall: true },
    buttons: buttons(learn, submit),
    play: rect(m, top, W - 2 * m, H - top),
    corner: rect(x, submit.y, col + m, H - submit.y),
  }
}
/** The unfolded phone, a phone held upright, and any other window that isn't wide. */
function upright(W: number, H: number, dp: number): Bare {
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
  // On a low screen everything but the graph gives a little of its height.
  const low = H < 600
  const gap = low ? 7 : 10
  const high = low ? 66 : W >= 700 ? 70 : W >= 460 ? 66 : W >= 380 ? 90 : 84
  const card = rect(m, low ? 60 : 62, W - 2 * m, high)
  const top = card.y + high + gap
  const deep = low ? 52 : 58
  // Submit is beside the equation where both fit, and else under it.
  const beside = W >= 470
  const col = beside ? clamp(W * 0.3, 150, 240) : W - 2 * m
  const bottom = H - m - 6
  const tall = beside ? clamp(H * 0.21, 108, 210) : clamp(H * 0.19, 108, 150)
  const y = beside ? bottom - tall : bottom - deep - gap - tall
  const sum = rect(m, y, beside ? W - 2 * m - col - 12 : W - 2 * m, tall)
  const submit = beside
    ? rect(W - m - col, y + (tall - 64) / 2, col, 64)
    : rect(m, bottom - deep, col, deep)
  return {
    ...goal(card, W >= 700 ? 22 : 18, 0),
    forReal,
    wall: rect(m, top, W - 2 * m, y - gap - top),
    sum: { ...sum, tall: false },
    buttons: buttons(learn, submit),
    play: rect(m, 62, W - 2 * m, H - 62),
    corner: rect(submit.x, submit.y, submit.w, submit.h),
  }
}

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
  /** Level 2's upright rail (CR-23). */
  readonly ladder: { readonly x: number; readonly top: number; readonly bottom: number } | null
  x(notch: number): number
  y(cells: number): number
  /** Units to one million. */
  readonly u: number
}
export const RAIL = 16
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
  // On the narrowest glass the graph has the room that "million" would take: the equation says it too.
  const tight = box.w < 350 && !n.ladder
  const numbers = size * (n.need >= 500 ? 2.9 : 2.3) + 12
  const left = box.x + (tight ? numbers : Math.max(numbers, widthOf(SIGN.unit, 14, 700) + 18))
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
    ladder: n.ladder
      ? {
          x: w.x + strip - (narrow ? 20 : 26),
          top: box.y + 26,
          // The amounts are never nearer than a finger's drop can stand clear of the next one.
          bottom: Math.max(
            axis - 6,
            Math.min(box.y + 26 + 26 * (n.ladder.rungs - 1), box.y + box.h),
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
