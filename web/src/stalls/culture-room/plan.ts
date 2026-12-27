// Where everything is in the Culture Room, for any window (specs/stalls/w09-culture-room.md §5, CR-55 to CR-57). The glass is the
// last thing to get smaller: in a low window the lens goes first, then the dawn. All in the drawing's units, which are dp, but
// for a window bigger than the picture it was designed in, where everything grows with it.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import type { Place, Rect, Shape } from '../shop/kind.ts'
import { shapeOf } from '../shop/shop.ts'
import type { Night } from './rounds.ts'

/** What each arrangement was designed in. The wide one is specs/design/world-09/growth/reference/culture-room-round.png. */
const SIZE: Readonly<Record<Shape, readonly [w: number, h: number]>> = {
  wide: [1200, 560],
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
  /** The glass with its rail and the times under it. */
  readonly wall: Rect
  /** The top of the bench. */
  readonly bench: number
  readonly window: Rect | null
  readonly order: Rect
  /** What the flask holds and how fast it doubles: beside the lens on the bench, on a card, or, with no room, in the order. */
  readonly label: (Rect & { readonly card: boolean }) | null
  readonly lens: (Point & { readonly r: number }) | null
  readonly shaker: Rect | null
  readonly book: Rect
  readonly stone: Rect
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
/** Ynés with her feet out of sight, and how high the middle of her face is. */
const HEAD = 100

export function planOf(view: View, shape: Shape): Plan {
  const { dp, safe } = view
  const [x0, y0] = [view.left + safe.left * dp, view.top + safe.top * dp]
  const W = view.right - view.left - (safe.left + safe.right) * dp
  const H = view.bottom - view.top - (safe.top + safe.bottom) * dp
  const p =
    shape === 'wide'
      ? H >= 520 && W >= 1080
        ? wide(W, H)
        : low(W, H)
      : shape === 'square' && H >= 700 && W >= 740
        ? square(W, H)
        : shape === 'square'
          ? small(W, H)
          : tall(W, H)
  return { ...shifted(p, x0, y0), shape, whole: rect(x0, y0, W, H) }
}
type Bare = Omit<Plan, 'shape' | 'whole'>
/** The plans are worked out from the safe corner. */
function shifted(p: Bare, x: number, y: number): Bare {
  const by = <T extends Point>(r: T): T => ({ ...r, x: r.x + x, y: r.y + y })
  const { cut } = p.keeper
  return {
    ...p,
    play: by(p.play),
    corner: by(p.corner),
    wall: by(p.wall),
    bench: p.bench + y,
    window: p.window && by(p.window),
    order: by(p.order),
    label: p.label && by(p.label),
    lens: p.lens && by(p.lens),
    shaker: p.shaker && by(p.shaker),
    book: by(p.book),
    stone: by(p.stone),
    keeper: { ...by(p.keeper), ...(cut === undefined ? {} : { cut: cut + y }) },
    say: { ...by(p.say), to: by(p.say.to) },
    buttons: {
      learnHow: by(p.buttons.learnHow),
      submit: by(p.buttons.submit),
      again: by(p.buttons.again),
      next: by(p.buttons.next),
    },
  }
}
/** The big buttons: Submit at the right end of the bench, and Again and Next where it was. */
function buttons(W: number, right: number, y: number, h: number, submit: number): Place['buttons'] {
  const learn = Math.min(208, W - 136)
  const high = W > 1080 ? 50 : 46
  const [again, next, gap] = W < 300 ? [82, 90, 8] : [104, 114, 10]
  return {
    learnHow: rect((W - learn) / 2, 5, learn, high),
    submit: rect(right - submit, y, submit, h),
    again: rect(right - next - gap - again, y, again, h),
    next: rect(right - next, y, next, h),
  }
}
const BUTTONS = 228
const buttonsWide = (W: number): number => (W < 300 ? 180 : BUTTONS)
const keeper = (x: number, bench: number, k: number, sunk: number, phi: number) => ({
  x,
  y: bench + sunk,
  k,
  phi,
  cut: bench - 3,
})
const face = (k: { x: number; y: number; k: number }, side: -1 | 1): Point => ({
  x: k.x + side * 16 * k.k,
  y: k.y - HEAD * k.k,
})
const LEFT = -Math.PI / 4
const RIGHT = Math.PI / 4

/** The picture: a wide window with height to spare. */
function wide(W: number, H: number): Bare {
  const bench = H - 128
  const col = W - 375
  const k = keeper(W - 208, bench, 2.05, 56, LEFT)
  const order = rect(W - 236, 84, 206, 124)
  const y = bench + 22
  return {
    bench,
    wall: rect(34, 76, col - 19 - 34, bench - 76),
    window: rect(col + 13, 66, 108, bench - 84),
    order,
    shaker: rect(W - 160, bench - 142, 146, 140),
    keeper: k,
    // Over the window: between the glass and her face.
    say: {
      ...rect(col - 10, order.y + order.h + 12, k.x - 26 * k.k - col - 6, bench - order.y - 200),
      rows: 6,
      size: 17,
      least: 14,
      tail: 'right',
      to: face(k, -1),
    },
    lens: { x: 92, y: bench + 64, r: 43 },
    label: { ...rect(150, bench + 22, 196, 92), card: false },
    book: rect(356, y - 4, W - 768, 96),
    stone: rect(W - 388, y - 2, 96, 88),
    buttons: buttons(W, W - 34, bench + 24, 68, 186),
    play: rect(34, 76, W - 68, H - 76),
    corner: rect(W - 270, bench, 270, 128),
  }
}
/** A phone held sideways. */
function low(W: number, H: number): Bare {
  const deep = clamp(H * 0.225, 78, 110)
  const bench = H - deep
  const m = W > 840 ? 12 : 8
  // With no room on the bench for the flask's label, what it says is on the order, whose lines set how wide this is.
  const roomForLabel = W >= 800
  const col = clamp(W * 0.3, roomForLabel ? 196 : 224, 330)
  const x = W - col
  const top = 60
  const order = rect(x, top, col - m, roomForLabel ? 58 : 80)
  const roomy = bench - top > 215
  // As big as she can be under the order.
  const tallest = clamp((bench - order.y - order.h - 4) / 90, 0.9, 1.72)
  const k = roomForLabel
    ? keeper(W - 64, bench, roomy ? 1.72 : 1.3, roomy ? 62 : 40, LEFT)
    : keeper(W - 14 - 26 * tallest, bench, tallest, 34 * tallest, LEFT)
  const beside = k.x - 24 * k.k - x
  const shakerH = bench - (order.y + order.h) - 92
  const right = W - m
  const stone = 72
  const label = roomForLabel ? 172 : 0
  const bx = m + (label ? label + 8 : 0)
  const sx = right - BUTTONS - 10 - stone
  return {
    bench,
    wall: rect(m, top, x - 8 - m, bench - top),
    window: null,
    order,
    shaker:
      shakerH >= 72
        ? rect(x, bench - shakerH - 2, Math.min(beside - 2, shakerH * 1.15), shakerH)
        : null,
    keeper: k,
    say: {
      ...rect(
        x - 2,
        order.y + order.h + 6,
        beside,
        shakerH >= 72 ? 82 : bench - order.y - order.h - 12,
      ),
      rows: 5,
      size: 15,
      least: 14,
      tail: 'right',
      to: face(k, -1),
    },
    lens: null,
    label: label ? { ...rect(m + 4, bench + 12, label, deep - 18), card: false } : null,
    book: rect(bx, bench + 10, sx - 8 - bx, deep - 15),
    stone: rect(sx, bench + 12, stone, deep - 22),
    buttons: buttons(W, right, bench + (deep - 54) / 2 + 2, 54, 190),
    play: rect(m, top, W - 2 * m, H - top),
    corner: rect(right - BUTTONS, bench, BUTTONS + m, deep),
  }
}
/** The unfolded phone. */
function square(W: number, H: number): Bare {
  const bench = H - 124
  const row = 184
  const top = bench - row
  const k = keeper(80, bench, 1.72, 54, RIGHT)
  const x = 154
  const cards = top + 74
  const shaker = rect(W - 160, bench - 142, 146, 140)
  // The lens goes before the words on the cards do.
  const lens = shaker.x - 62 - 41 - 18 - x < 372 ? null : { x: shaker.x - 62, y: bench - 58, r: 41 }
  const room = (lens ? lens.x - lens.r - 18 : shaker.x - 14) - x
  const order = Math.min(204, (room - 8) / 2)
  return {
    bench,
    wall: rect(14, 64, W - 28, top - 64 - 4),
    window: null,
    order: rect(x, cards, order, bench - cards - 8),
    label: { ...rect(x + order + 8, cards, room - order - 8, bench - cards - 8), card: true },
    lens,
    shaker,
    keeper: k,
    say: {
      ...rect(x, top + 4, shaker.x - x - 16, 62),
      rows: 2,
      size: 18,
      least: 14,
      tail: 'left',
      to: face(k, 1),
    },
    book: rect(14, bench + 18, W - 28 - 236 - 108, 92),
    stone: rect(W - 14 - 236 - 98, bench + 19, 92, 86),
    buttons: buttons(W, W - 14, bench + 28, 64, 186),
    play: rect(14, 64, W - 28, H - 64),
    corner: rect(W - 250, bench, 250, 124),
  }
}
/** A small window that is about as wide as it is high. */
function small(W: number, H: number): Bare {
  const deep = 84
  const bench = H - deep
  const row = 100
  const k = keeper(46, bench, 1.02, 36, RIGHT)
  const x = 94
  const order = 216
  const top = bench - row
  const stone = W > 560 ? 60 : 44
  const sx = W - 10 - BUTTONS - 8 - stone
  return {
    bench,
    wall: rect(8, 60, W - 16, top - 60 - 2),
    window: null,
    order: rect(x, top + 6, order, row - 14),
    label: null,
    lens: null,
    shaker: null,
    keeper: k,
    say: {
      ...rect(x + order + 24, top + 6, W - x - order - 34, row - 12),
      rows: 4,
      size: 16,
      least: 14,
      tail: 'left',
      to: face(k, 1),
    },
    book: rect(8, bench + 10, sx - 16, deep - 15),
    stone: rect(sx, bench + 11, stone, deep - 22),
    buttons: buttons(W, W - 10, bench + 15, 54, 160),
    play: rect(8, 60, W - 16, H - 60),
    corner: rect(W - 10 - BUTTONS, bench, BUTTONS + 10, deep),
  }
}
/** A phone held upright (CR-56). */
function tall(W: number, H: number): Bare {
  const roomy = H >= 770
  // So small a window gives up what it can everywhere, before the glass does.
  const pinched = W < 300 && H < 600
  const m = W > 380 ? 12 : 8
  const deep = roomy ? 86 : pinched ? 66 : 74
  const bench = H - deep
  const zone = roomy ? 156 : 84
  const book = roomy ? 94 : pinched ? 62 : 76
  const half = (W - 2 * m - 8) / 2
  // The flask's own card, where its longest line fits: else its lines are on the order's, over the whole width.
  const own = roomy && half >= 182
  const cards = own ? 78 : W >= 300 ? 62 : pinched ? 76 : 80
  const by = bench - zone - book - 2
  const cy = by - 8 - cards
  const k = roomy ? keeper(58, bench, 1.38, 46, RIGHT) : keeper(42, bench, 1, 42, RIGHT)
  const x = roomy ? 116 : 84
  const right = W - m
  const stone = clamp(right - buttonsWide(W) - 14 - m, 40, 82)
  return {
    bench,
    wall: rect(m, 60, W - 2 * m, cy - 60 - 4),
    window: null,
    order: rect(m, cy, own ? half : W - 2 * m, cards),
    label: own ? { ...rect(m + half + 8, cy, half, cards), card: true } : null,
    lens: roomy ? { x: W - m - 46, y: bench - 44, r: 32 } : null,
    shaker: roomy ? rect(x + 12, bench - 82, Math.min(104, W - 230), 80) : null,
    keeper: k,
    say: {
      ...rect(x, bench - zone + 6, W - m - x, roomy ? 64 : zone - 14),
      rows: roomy ? 3 : 4,
      size: 17,
      least: 14,
      tail: 'left',
      to: face(k, 1),
    },
    book: rect(m, by, W - 2 * m, book),
    stone: rect(m, bench + 12, stone, deep - 24),
    buttons: buttons(W, right, bench + (deep - 54) / 2, 54, 164),
    play: rect(m, 60, W - 2 * m, H - 60),
    corner: rect(right - BUTTONS, bench, BUTTONS + m, deep),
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
  /** Where the words for the upright edge are: along it, over it where there is less room, or nowhere. */
  readonly unit: 'along' | 'over' | null
  readonly size: number
  /** The brass rails, one to a flask: the top of each, and the way a flask stands on it. */
  readonly rails: readonly number[]
  readonly flask: number
  /** The middle of the times. */
  readonly times: number
  /** Level 2's upright rail (CR-23). */
  readonly ladder: { readonly x: number; readonly top: number; readonly bottom: number } | null
  x(notch: number): number
  y(cells: number): number
  /** Units to one million. */
  readonly u: number
}
export const RAIL = 15
export function glassOf({ wall: w, shape }: Plan, n: Night): Glass {
  const two = n.cultures.length > 1
  const lowish = w.h < 300
  // Not even room for the words that say what the upright edge counts: the order and the flask have them.
  const tight = w.h < 230
  const narrow = w.w < 520
  const strip = n.ladder ? (narrow ? 94 : 100) : 0
  const flask = two ? (tight ? 0.4 : lowish ? 0.47 : 0.54) : lowish ? 0.55 : 0.6
  const apart = two ? 92 * flask + (tight ? 8 : 12) : 0
  const under = 11 + RAIL + 34 + apart
  const box = rect(w.x + strip, w.y, w.w - strip, w.h - under)
  const foot = Math.max(20, 92 * flask - 15)
  const along = !narrow && box.h > 200
  const size = narrow || lowish ? 14 : 16
  const left = box.x + (along ? 80 : size * (n.need >= 500 ? 2.75 : 2.3) + 12)
  const right = box.x + box.w - (shape === 'tall' ? 18 : 30)
  const axis = box.y + box.h - foot
  const top = box.y + (along ? (lowish ? 18 : 30) : tight ? 12 : 28)
  const max = n.need * 2.075
  const u = (axis - top) / max
  const first = box.y + box.h + 11
  return {
    box,
    left,
    right,
    axis,
    top,
    need: n.need,
    max,
    unit: along ? 'along' : tight || box.w < 200 ? null : 'over',
    size,
    rails: n.cultures.map((_, i) => first + i * apart),
    flask,
    times: first + apart + RAIL + 17,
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
    x: (notch) => left + ((right - left) * notch) / (n.notches - 1),
    y: (v) => axis - v * u,
    u,
  }
}
