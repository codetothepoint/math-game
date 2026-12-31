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
}
/** The height of the counter: its rule, the lane the rope has to itself, and its edges. */
const EDGE = 6
const ruleHigh = (u: number): number => 34 * u
const laneHigh = (u: number): number => (u < 0.8 ? 48 : Math.max(54, 56 * u))
/** Where the rule is short, what it is marked in stands on a tab over its start. */
const TAB = 15
export const counterHigh = (u: number, tab = 0): number =>
  tab + ruleHigh(u) + laneHigh(u) + 2 * EDGE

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
  const [low, big, less] = [b - 68, 150, 118]
  // Both ways out of the round share the top bar, as in every shop.
  const room = r - l - 124
  const realW = clamp(room * 0.4, 80, 112)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = l + 62 + (room - learnW - realW - 8) / 2
  const buttons: Record<Name, Rect> = {
    submit: send,
    next: rect(r - 14 - big, low, big, 54),
    again: rect(r - 26 - big - less, low, less, 54),
    learnHow: rect(learnX, t + 5, learnW, 48),
  }
  const forReal = rect(learnX + learnW + 8, t + 7, realW, 42)
  const corner = rect(r - 176, b - 78, 176, 78)
  const top = t + BAR + 4
  if (shape === 'wide') {
    // He stands behind his counter, which hides him from the waist down.
    const cut = send.y - 12 - counterHigh(u)
    const high = cut - top
    const play = rect(l + 12, top, r - l - 24, b - 8 - top)
    const say = { size: 17 * u, least: 13 }
    if (high < 290) {
      const k = clamp(high / 88, 0.9, 2.6)
      const x = l + 14 + 36 * k
      const from = l + 20 + 72 * k
      const w = clamp((r - l) * 0.225, 128, 300)
      const slate = rect(from + 4, cut - 10 - 56 * u, w - 8, 56 * u)
      return {
        u,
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
      u,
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
    u,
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

/** RO-02: the counter, its rule, and the lane that the rope has to itself. */
export interface Counter {
  readonly all: Rect
  readonly spool: Rect
  /** Where the rule's 0 is, and how much one inch or centimeter is there. */
  readonly x0: number
  readonly k: number
  readonly reach: number
  readonly rule: Rect
  /** How high the tab over its start is, where it has one. */
  readonly tab: number
  readonly lane: Rect
  /** Half as wide as the grip. */
  readonly grip: number
}
export interface Plan {
  readonly u: number
  readonly shape: Shape
  readonly pictures: readonly Rect[]
  readonly slate: Rect
  readonly counter: Counter
  /** All of the counter's top, and its front down to where it ends: it stays as it is while an open notepad has a part of it. */
  readonly top: Rect
  readonly front: Rect
  readonly yours: Rect
  readonly less: Rect
  readonly more: Rect
  readonly tens: readonly [less: Rect, more: Rect] | null
  /** Snip or Hold. */
  readonly act: Rect | null
  /** What is left on the roll, or the pulls that are held. */
  readonly note: Rect | null
  /** Once it is cut: what the player made, and what the order comes to. */
  readonly after: readonly [yours: Rect, order: Rect]
}

function counterIn(all: Rect, u: number, reach: number): Counter {
  const narrow = all.w < 500
  const [w, grip] = [(narrow ? 56 : 66) * Math.max(1, u), Math.max(20, 22 * u)]
  const spool = rect(all.x + (narrow ? 3 : 9), all.y + 7, w, all.h - 14)
  const x0 = right(spool) + grip + (narrow ? 4 : 12)
  const end = right(all) - (narrow ? grip + 3 : grip + 14)
  const tab = narrow ? TAB : 0
  const rule = rect(x0 - 13, all.y + EDGE + tab, end - x0 + 26, ruleHigh(u))
  return {
    all,
    tab,
    spool,
    x0,
    k: (end - x0) / reach,
    reach,
    rule,
    lane: rect(rule.x, foot(rule), rule.w, laneHigh(u)),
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
const LEAST = 44
export function plan(at: Layout, job: Job): Plan {
  const usual = lay(at, job, false)
  // Where an open notepad leaves little, the slate goes up beside the pictures, and the counter is as low as it can be.
  return (usual.pictures[0]?.h ?? 0) < 66 ? lay(at, job, true) : usual
}
function lay({ play: room, shape, view }: Layout, job: Job, tight: boolean): Plan {
  const { u, slate: wall, from, place } = base(view, shape)
  const { submit, again } = place.buttons
  // SH-36: an open notepad leaves the shop's things less room.
  const less = room.x > place.play.x + 1 || room.h < place.play.h - 1
  const wide = shape === 'wide'
  const [left, end] = [wide && less ? Math.max(room.x, right(place.say) + 8) : room.x, right(room)]
  const play: Rect = { ...room, x: left, w: end - left }
  const inset = play.w < 500 ? 10 : 14
  const [first, last] = [play.x + inset, end - inset]
  const [btn, gap] = [50 * clamp(u, 1, 1.12), 6]
  const tens = job.unit === 'centimeter'
  const long = job.kind === 'long'

  // What the length and its buttons take, and what a level has beside that.
  const stop = wide ? submit.x - 12 : last
  const read = (tens ? 172 : 128) * clamp(u, 0.94, 1.3)
  const keys = tens ? 4 * btn + 2 * gap : 2 * btn
  const split = tens && keys + read + 16 > stop - first
  const block = keys + (split ? gap : read + 16)
  const note = job.kind === 'roll' ? 132 * Math.max(1, u) : long ? 272 : 0
  const act = note
    ? clamp(long ? stop - first - block - 8 : Infinity, 72, clamp(100 * u, 100, 120))
    : 0
  const middle = (play.x + end) / 2
  const beside =
    note === 0 ||
    ((wide || !long) &&
      middle - block / 2 - 14 - first >= note &&
      middle + block / 2 + 12 + act <= stop)
  // Hold is always right beside the length; Snip goes with what is left on the roll.
  const by = act && (beside || long) ? act + 8 : 0
  const x = clamp(middle, first + block / 2, stop - by - block / 2) - block / 2

  // From the bottom up.
  const row = Math.max(btn, wide ? submit.h : 50)
  const shelved = tight && (wide || job.orders.length === 1)
  const strip = (wide && !less) || shelved ? 0 : (tight ? 26 : less ? 30 : 34) * Math.max(1, u)
  const extra = split
    ? wide
      ? btn
      : 26 * Math.max(1, u)
    : beside
      ? 0
      : long
        ? tight
          ? 66
          : 74
        : 52
  const space = tight ? 6 : 8
  const over = (h: number): number => (h ? h + space : 0)
  const lowest = wide ? submit.y + submit.h : foot(play) - 6
  const stripY = wide ? lowest - row - over(extra) - over(strip) : lowest - strip
  const low = wide ? lowest : lowest - over(strip)
  // In a wide window the row with the length is the lowest, beside Submit. Else what goes with it is under it.
  const [rowY, extraY] =
    wide || split ? [low - row, low - row - space - extra] : [low - over(extra) - row, low - extra]
  const [lengthY, keysY] = split ? (wide ? [rowY, extraY] : [extraY, rowY]) : [rowY, rowY]
  const under = Math.min(rowY, extra ? extraY : rowY, strip && wide ? stripY : rowY)
  const small = tight ? 0.79 : less ? Math.min(u, 0.9) : u
  const high = counterHigh(small, play.w < 500 ? TAB : 0)
  const all = rect(play.x, under - (tight ? 8 : 12) - high, play.w, high)

  const kx = split && wide ? (first + last - block) / 2 : x
  const key = (i: number, after: boolean): Rect =>
    rect(
      kx + i * (btn + gap) + (after && !split ? read + 16 - gap : 0),
      keysY + (split && wide ? 0 : (row - btn) / 2),
      btn,
      btn,
    )
  const [lessKey, moreKey] = tens ? [key(1, false), key(2, true)] : [key(0, false), key(1, true)]
  const top = rect(wide && !less ? from : play.x, play.y, 0, Math.max(LEAST, all.y - 10 - play.y))
  const width = end - top.x
  // The slate beside the pictures, where it has no row of its own.
  const shelf = shelved ? Math.min(176, width * (job.orders.length > 1 ? 0.3 : 0.46)) : 0
  const slate =
    wide && !less && wall
      ? wall
      : shelf
        ? rect(end - shelf, top.y, shelf, top.h)
        : rect(first, stripY, last - first, strip)

  // Beside a result only Again and Next are left.
  const tail = wide ? again.x - 12 : last
  const two = !beside && long && !wide
  const one = clamp((tail - first) * (long ? 0.5 : 0.36), 110, 380)
  const afterY = wide ? submit.y : rowY
  return {
    u,
    shape,
    pictures: picturesIn({ ...top, w: width - (shelf ? shelf + 8 : 0) }, job.orders.length),
    slate,
    counter: counterIn(all, small, reachOf(job)),
    top: { ...all, x: place.play.x, w: end - place.play.x },
    front: rect(
      place.play.x,
      foot(all) - 4,
      end - place.play.x,
      (wide ? view.bottom + 20 : foot(play) + 2) - foot(all),
    ),
    yours: split
      ? rect(first, lengthY, (wide ? stop : last) - first, wide ? row : extra)
      : rect(right(lessKey) + 8, lengthY, moreKey.x - right(lessKey) - 16, row),
    less: lessKey,
    more: moreKey,
    tens: tens ? [key(0, false), key(3, true)] : null,
    act: !act
      ? null
      : by
        ? rect(Math.min(right(moreKey) + (beside ? 18 : 8), stop - act), rowY, act, row)
        : rect(last - act, extraY + (extra - 50) / 2, act, 50),
    note: !note
      ? null
      : beside
        ? rect(first, rowY - (long ? 5 : 0), x - 14 - first, row + (long ? 17 : 0))
        : rect(first, extraY, last - first - (long ? 0 : act + 8), extra),
    after: two
      ? [rect(first, rowY, last - first, row), rect(first, extraY, last - first, 52)]
      : [rect(first, afterY, one, row), rect(first + one + 8, afterY, tail - first - one - 8, row)],
  }
}
/** Where a length is on the rule. */
export const xAt = ({ x0, k }: Pick<Counter, 'x0' | 'k'>, v: number): number => x0 + v * k
