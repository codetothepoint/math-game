// Where everything in Rope and Tailor goes, for any window (specs/stalls/w04-rope-and-tailor.md §2, w04-fair-shops.md FR-03): bands
// from the top to the bottom, none over another. The drawing's units are the window's own pixels.
import type { View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { reachOf, type Job } from './rounds.ts'

const BAR = 58
export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const right = (r: Rect): number => r.x + r.w
export const foot = (r: Rect): number => r.y + r.h

interface Base {
  /** How much bigger than on a folded phone things are. */
  readonly u: number
  readonly place: Place
  /** Where the slate is in a wide window: on the wall with the keeper. */
  readonly slate: Rect | null
  /** Where the pictures begin there. */
  readonly from: number
  /** RO-01a: a phone on its side that is low, or as low as they get. */
  readonly low: boolean
  readonly lowest: boolean
}
/** The height of the counter: its ruler, the lane the rope has to itself, and its edges. */
const EDGE = 6
const ruleHigh = (u: number): number => 34 * u
/** Where a phone is low there is only a finger's height for the rope. */
const laneHigh = (u: number, low: boolean): number => (low ? 48 : Math.max(54, 56 * u))
/** Where the ruler is short, what it is marked in stands on a tab over its end. */
const TAB = 15
const counterHigh = (u: number, low: boolean, tab = 0): number =>
  tab + ruleHigh(u) + laneHigh(u, low) + 2 * EDGE

export function base(v: View, shape: Shape): Base {
  const { safe } = v
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [l, r, t, b] = [
    v.left + safe.left,
    v.right - safe.right,
    v.top + safe.top,
    v.bottom - safe.bottom,
  ]
  const u =
    shape === 'wide'
      ? clamp(Math.min((b - t) / 400, (r - l) / 927), 0.8, 1.45)
      : shape === 'square'
        ? clamp(Math.min((b - t) / 830, (r - l) / 830) * 1.15, 0.85, 1.4)
        : clamp(Math.min((b - t) / 860, (r - l) / 400), 0.8, 1.4)
  const at = submitAt(W, H, safe, 54, 164)
  const send = rect(v.left + at.x, v.top + at.y, at.w, at.h)
  const [foots, big, less] = [b - 68, 150, 118]
  // Both ways out of the round share the top bar, as in every shop.
  const room = r - l - 124
  const realW = clamp(room * 0.4, 80, 112)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = l + 62 + (room - learnW - realW - 8) / 2
  const buttons: Record<Name, Rect> = {
    submit: send,
    next: rect(r - 14 - big, foots, big, 54),
    again: rect(r - 26 - big - less, foots, less, 54),
    learnHow: rect(learnX, t + 5, learnW, 48),
  }
  const forReal = rect(learnX + learnW + 8, t + 7, realW, 42)
  const corner = rect(r - 176, b - 78, 176, 78)
  const [low, lowest] = [shape === 'wide' && b - t < 370, shape === 'wide' && b - t < 340]
  const top = t + BAR + (lowest ? 0 : 4)
  if (shape === 'wide') {
    // He stands behind his counter, which hides him from the waist down.
    const cut = send.y - 12 - counterHigh(u, low)
    const high = cut - top
    const play = rect(l + 12, top, r - l - 24, b - 8 - top)
    const say = { size: 17 * u, least: 13 }
    if (lowest) {
      // What he says goes over him and the slate, and he looks over his counter under it.
      const w = 236
      const slate = rect(l + 12 + 48, cut - 3 - 44, w - 48, 44)
      const k = 0.5
      const x = l + 12 + 24
      return {
        ...{ u, low, lowest },
        slate,
        from: l + 12 + w + 8,
        place: {
          play,
          corner,
          keeper: { x, y: cut + 30 * k, k, phi: 0.5, cut },
          say: {
            ...rect(l + 12, top, w, slate.y - top - 2),
            ...{ size: 14, least: 13, rows: 2, tail: 'down' },
            to: { x, y: cut - 84 * k },
          },
          buttons,
          forReal,
        },
      }
    }
    if (high < 290) {
      const k = clamp(high / 88, 0.9, 2.6)
      const x = l + 14 + 36 * k
      const from = l + 20 + 72 * k
      const w = clamp((r - l) * 0.225, clamp(r - l - 465, 128, 175), 300)
      const slate = rect(from + 4, cut - 10 - 56 * u, w - 8, 56 * u)
      return {
        ...{ u, low, lowest },
        slate,
        from: from + w + 14,
        place: {
          play,
          corner,
          keeper: { x, y: cut + 30 * k, k, phi: 0.5, cut },
          say: {
            ...rect(from + 4, top, w - 4, slate.y - top - 10),
            ...say,
            rows: 5,
            tail: 'left',
            to: { x: x + 24 * k, y: cut - 48 * k },
          },
          buttons,
          forReal,
        },
      }
    }
    const w = clamp((r - l) * 0.24, 220, 320)
    const k = clamp((high - 100 * u - 150) / 88, 1.6, 3.4)
    const x = l + 12 + w / 2
    const slate = rect(l + 14, top + 4, w - 4, 72 * u)
    return {
      ...{ u, low, lowest },
      slate,
      from: l + w + 28,
      place: {
        play,
        corner,
        keeper: { x, y: cut + 30 * k, k, phi: 0.5, cut },
        say: {
          ...rect(l + 12, foot(slate) + 14, w, cut - 90 * k - foot(slate) - 32),
          size: 20 * u,
          least: 14,
          rows: 5,
          tail: 'down',
          to: { x, y: cut - 84 * k },
        },
        buttons,
        forReal,
      },
    }
  }
  // Else he stands at the bottom left, with what he says beside him over Submit.
  const band =
    shape === 'tall'
      ? clamp((b - t) * 0.185, r - l < 350 ? 146 : 132, 200)
      : clamp((b - t) * 0.21, 146, 230)
  const k = shape === 'tall' ? clamp(band / 84, 1.3, 2.5) : clamp(band / 84, 1.6, 3)
  const [x, ground] = [l + 35 * k, b + 32 * k]
  const from = x + 34 * k + 8
  const over = b - band
  return {
    ...{ u, low, lowest },
    slate: null,
    from: 0,
    place: {
      play: rect(l + 8, top, r - l - 16, over - 6 - top),
      corner,
      keeper: { x, y: ground, k, phi: 0.5 },
      say: {
        ...rect(from, over + 4, Math.min(r - 10 - from, 420 * u), send.y - over - 14),
        rows: 3,
        size: (shape === 'tall' ? 17 : 19) * u,
        least: 13,
        tail: 'left',
        to: { x: x + 24 * k, y: ground - 78 * k },
      },
      buttons,
      forReal,
    },
  }
}
export const place = (v: View, shape: Shape): Place => base(v, shape).place

/** RO-02: the counter, its ruler, and the lane that the rope has to itself. */
export interface Counter {
  readonly all: Rect
  readonly spool: Rect
  /** Where the ruler's 0 is, and how much one inch or centimeter is there. */
  readonly x0: number
  readonly k: number
  readonly reach: number
  readonly rule: Rect
  /** How high the tab over its end is, where it has one. Else what it is marked in is on the ruler itself, after its last mark. */
  readonly tab: number
  readonly lane: Rect
  /** Half as wide as the grip. */
  readonly grip: number
}
export interface Plan {
  readonly u: number
  readonly shape: Shape
  readonly pictures: readonly Rect[]
  /** RO-18: the order is on the card with the pulls, and has a picture only once it is cut. */
  readonly onCard: boolean
  readonly slate: Rect
  readonly counter: Counter
  /** The counter's front, down to where it ends. */
  readonly front: Rect
  readonly yours: Rect
  readonly less: Rect
  readonly more: Rect
  readonly tens: readonly [less: Rect, more: Rect] | null
  /** Snip, or Add this pull. */
  readonly act: Rect | null
  /** What is left on the roll, or the card with the pulls that make the rope. */
  readonly note: Rect | null
  /** Once it is cut: what the player made, and what the order comes to. */
  readonly after: readonly [yours: Rect, order: Rect]
}

function counterIn(all: Rect, u: number, reach: number, low: boolean): Counter {
  const narrow = all.w < 500
  const [w, grip] = [(narrow ? 60 : 66) * Math.max(1, u), Math.max(20, 22 * u)]
  const spool = rect(all.x + (narrow ? 3 : 9), all.y + 7, w, all.h - 14)
  const x0 = right(spool) + grip + (narrow ? 4 : 12)
  const tab = narrow ? TAB : 0
  // After its last mark there is room for what it is marked in.
  const word = narrow ? 0 : (reach === reachOf({ unit: 'inch' }) ? 74 : 114) * Math.max(1, u * 0.95)
  const end = right(all) - (narrow ? grip + 7 : 12 + word)
  const rule = rect(x0 - 14, all.y + EDGE + tab, end - x0 + 14 + (narrow ? 21 : word), ruleHigh(u))
  return {
    all,
    tab,
    spool,
    x0,
    k: (end - x0) / reach,
    reach,
    rule,
    lane: rect(rule.x, foot(rule), rule.w, laneHigh(u, low)),
    grip,
  }
}
/** RO-01: the pictures side by side, or one over another in a high narrow place. */
function picturesIn(r: Rect, many: number): Rect[] {
  const gap = 8
  const beside = r.w / many > 230 || (r.h - gap * (many - 1)) / many < 70 || r.w > r.h * 1.3
  const [w, h] = beside
    ? [(r.w - gap * (many - 1)) / many, r.h]
    : [r.w, (r.h - gap * (many - 1)) / many]
  return Array.from({ length: many }, (_, i) =>
    beside ? rect(r.x + i * (w + gap), r.y, w, h) : rect(r.x, r.y + i * (h + gap), w, h),
  )
}

/** The pictures are never lower than this, so that the order can be read. */
const LEAST = 36
/** RO-18: the least and the most that the card with five pulls on it takes, and the button that adds one. */
const CARD = [300, 354] as const
const ADD = [80, 146] as const
export function plan({ shape, view }: Pick<Layout, 'shape' | 'view'>, job: Job): Plan {
  const { u, low, lowest, slate: wall, from, place } = base(view, shape)
  const { play, buttons } = place
  const { submit, again } = buttons
  const wide = shape === 'wide'
  const end = right(play)
  const inset = play.w < 500 ? 10 : 14
  const [first, last] = [play.x + inset, end - inset]
  const [btn, gap] = [50 * clamp(u, 1, 1.12), 6]
  const tens = job.unit === 'centimeter'
  const long = job.kind === 'long'

  // What the length and its buttons take, and what a level has beside that.
  const stop = wide ? submit.x - 12 : last
  const plate = (tens ? 172 : 128) * clamp(u, 0.94, 1.3)
  const read = long ? Math.min(plate, stop - first - 2 * btn - 16 - 8 - ADD[0]) : plate
  const keys = tens ? 4 * btn + 2 * gap : 2 * btn
  // Beside a result only Again and Next are left.
  const tail = wide ? again.x - 12 : last
  const slim = wide && tail - first < 330
  const split = tens && (slim || keys + read + 16 > stop - first)
  const block = keys + (split ? gap : read + 16)
  const note = job.kind === 'roll' ? 132 * Math.max(1, u) : long ? CARD[0] : 0
  // In a wide window the card is there first, and else it has a row of its own.
  const alone = !wide || stop - first - block - 18 - note < ADD[0]
  const act = long
    ? clamp(stop - first - block - (alone ? 8 : 18 + CARD[1]), ADD[0], ADD[1] * clamp(u, 1, 1.2))
    : note
      ? 110 * clamp(u, 0.91, 1.1)
      : 0
  const middle = (play.x + end) / 2
  // RO-18: from left to right it is this pull, the button that adds it, and the card that it is added to.
  const card = Math.min(CARD[1] * clamp(u, 1, 1.2), stop - first - block - 18 - act)
  const beside =
    note === 0 ||
    (long
      ? !alone
      : middle - block / 2 - 14 - first >= note && middle + block / 2 + 12 + act <= stop)
  // The button that adds is always right beside the length; Snip goes with what is left on the roll. On the lowest phones that is
  // a row of words alone, and Snip is beside the length too.
  const tight = lowest && !beside && !long
  const by = act && (beside || long || tight) ? act + 8 : 0
  const x =
    long && beside
      ? first + (stop - first - block - 18 - act - card) / 2
      : long
        ? clamp(middle, first + (block + by) / 2, stop - (block + by) / 2) - (block + by) / 2
        : clamp(middle, first + block / 2, stop - by - block / 2) - block / 2

  // From the bottom up.
  const row = Math.max(btn, wide ? submit.h : 50)
  const strip = wide ? 0 : 34 * Math.max(1, u)
  const space = 8
  const high = counterHigh(u, low, play.w < 500 ? TAB : 0)
  const onCard = lowest && long
  const extra = split
    ? 28 * Math.max(1, u)
    : beside
      ? 0
      : onCard
        ? submit.y + submit.h - row - 12 - high - 10 - play.y
        : long
          ? wide || view.bottom - view.top < 600
            ? 75
            : 88
          : tight
            ? 30
            : 52
  const over = (h: number): number => (h ? h + space : 0)
  const undermost = wide ? submit.y + submit.h : foot(play) - 6
  const under = undermost - over(strip)
  // What goes with the row of the length is under it. In a wide window that row is the lowest, beside Submit, and what it has no
  // room for is over the counter, under the pictures.
  const rowY = wide || split ? under - row : under - over(extra) - row
  const all = rect(play.x, rowY - (split && !wide ? over(extra) : 0) - 12 - high, play.w, high)

  const extraY = wide ? all.y - 10 - extra : split ? rowY - over(extra) : under - extra
  const [x0, x1] = wide ? [from, end] : [first, last]
  const key = (i: number, after: boolean): Rect =>
    rect(
      x + i * (btn + gap) + (after && !split ? read + 16 - gap : 0),
      rowY + (row - btn) / 2,
      btn,
      btn,
    )
  const [lessKey, moreKey] = tens ? [key(1, false), key(2, true)] : [key(0, false), key(1, true)]
  const top = rect(
    wide ? from : play.x,
    play.y,
    0,
    Math.max(LEAST, all.y - 10 - (onCard ? over(34) : wide ? over(extra) : 0) - play.y),
  )

  const narrow = split && !wide && last - first < 340
  const two = narrow || (!beside && long && !wide)
  const each = narrow ? Math.min(39, (under - foot(all) - 16) / 2) : row
  // Where that is too narrow for both in a wide window, what the order comes to is over the counter, where something has just gone.
  const above = wide && extra > 0 && (long || slim)
  const sum = Math.min(extra, onCard ? 34 : 52)
  const one = clamp((tail - first) * (long ? 0.5 : 0.36), tail - first < 260 ? 84 : 110, 380)
  // In the middle of the counter's front, where the buttons were.
  const afterY = wide ? submit.y : (foot(all) + 4 + under - (two ? 2 * each + 8 : row)) / 2
  return {
    u,
    shape,
    pictures: picturesIn({ ...top, w: end - top.x }, job.orders.length),
    onCard,
    slate: wall ?? rect(first, undermost - strip, last - first, strip),
    counter: counterIn(all, u, reachOf(job), low),
    front: rect(
      play.x,
      foot(all) - 4,
      play.w,
      (wide ? view.bottom + 20 : foot(play) + 2) - foot(all),
    ),
    yours: split
      ? rect(x0, extraY, x1 - x0, extra)
      : rect(right(lessKey) + 8, rowY, moreKey.x - right(lessKey) - 16, row),
    less: lessKey,
    more: moreKey,
    tens: tens ? [key(0, false), key(3, true)] : null,
    act: !act
      ? null
      : by
        ? rect(Math.min(right(moreKey) + (long ? 8 : 18), stop - act), rowY, act, row)
        : rect(x1 - act, extraY + (extra - 50) / 2, act, 50),
    note: !note
      ? null
      : long
        ? beside
          ? rect(right(moreKey) + 8 + act + 10, rowY - 8, card, row + 21)
          : rect(wide ? x0 : x, extraY, wide ? x1 - x0 : block + 8 + act, extra)
        : beside
          ? rect(first, rowY, x - 14 - first, row)
          : rect(x0, extraY, x1 - x0 - (tight ? 0 : act + 8), extra),
    after: above
      ? [
          rect(first, afterY, long ? tail - first : Math.min(236, tail - first), row),
          rect(x0, all.y - 10 - sum, x1 - x0, sum),
        ]
      : two
        ? [
            rect(first, afterY, last - first, each),
            rect(first, afterY + each + 8, last - first, each),
          ]
        : [
            rect(first, afterY, one, row),
            rect(first + one + 8, afterY, tail - first - one - 8, row),
          ],
  }
}
/** Where a length is on the ruler. */
export const xAt = ({ x0, k }: Pick<Counter, 'x0' | 'k'>, v: number): number => x0 + v * k
