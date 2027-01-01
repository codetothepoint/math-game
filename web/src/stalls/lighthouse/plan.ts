// Where everything in Lighthouse goes (specs/stalls/w04-lighthouse.md §5, specs/stalls/w04-fair-shops.md FR-03). One unit of the drawing is
// one dp, from the safe corner of the window. The shore is along the top of every window, and under it the sea: beside Hasan and the
// card in a wide one, and over them in the others.
import { submitAt } from '../../tools/place.ts'
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]
/** Where the water begins: under the top bar, which has the shore behind it. */
export const SHORE = 62
const EDGE = 8
/** FR-03: what is kept clear round the knob's way. */
export const CLEAR = 8
export const KNOB = 24
/** The dial, in parts of its own size: the lamp, the slice and its arrow, the numbers, the marks from their inner ends out, the rim. */
export const DIAL = {
  lamp: 25,
  arrow: 43,
  slice: 56,
  numbers: 71,
  /** How far out the numbers go at the sides. */
  end: 79,
  long: 83,
  /** The marks at each 30 where there are finer ones, and the others. */
  mid: 85,
  short: 92,
  marks: 100,
  rim: 104,
} as const
/** A boat, at size 1: half its width, and how far it goes up and down from its waterline. */
export const BERTH = { x: 47, up: 60, down: 18 } as const

interface Frame {
  readonly w: number
  readonly h: number
  readonly small: boolean
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  readonly sea: Rect
  readonly card: Rect
  /** Where the gallery that Hasan stands on ends, to the right, and its floor. */
  readonly stand: { readonly x: number; readonly y: number }
}
function frame(v: View, shape: Shape): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const wide = shape === 'wide'
  const small = wide ? w < 700 || h < 370 : shape === 'tall' && h < 700
  // Both ways out of the round share the top bar between the game's own two buttons.
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const learnHow = rect(learnX, 5, learnW, 48)
  const forReal = rect(learnX + learnW + 8, 7, realW, 42)
  const col = wide ? clamp(w * 0.265, small ? 196 : 232, 290) : 0
  const button = wide ? col - 62 + (small ? 2 : -4) : w < 380 ? 168 : 180
  const send = submitAt(W, H, safe, 54, button + 68)
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const foot = submit.y + submit.h
  if (wide) {
    const left = clamp(w * 0.165, small ? 104 : 132, 216)
    const k = Math.min((h - SHORE - (small ? 112 : 128)) / 128, left / 82)
    const keeper = { x: left / 2, y: h - 5, k, phi: 0.45 }
    // No higher than what is on it: in a high window it is just over the button.
    const high = Math.min(submit.y - 10 - SHORE - 2, (col / 246) * 296)
    const card = rect(w - EDGE - col, submit.y - 10 - high, col, high)
    const half = (col - 8) / 2
    return {
      w,
      h,
      small,
      keeper,
      say: {
        ...rect(5, SHORE, left - 2, h - 5 - 124 * k - SHORE - 14),
        rows: 7,
        size: h > 560 ? 20 : 16,
        least: small ? 11 : 13,
        tail: 'down',
        to: { x: keeper.x, y: h - 5 - 122 * k },
      },
      buttons: {
        submit,
        learnHow,
        again: rect(card.x, foot - 54, half - 6, 54),
        next: rect(card.x + half + 2, foot - 54, half + 6, 54),
      },
      forReal,
      sea: rect(left + 10, SHORE, card.x - 6 - left - 10, h - SHORE - 4),
      card,
      stand: { x: left + 4, y: h - 26 },
    }
  }
  const tall = shape === 'tall'
  const [nextW, againW] = tall ? [w < 380 ? 116 : 132, w < 380 ? 90 : 104] : [150, 118]
  const next = rect(w - 12 - nextW, foot - 54, nextW, 54)
  const again = rect(next.x - 8 - againW, foot - 54, againW, 54)
  const k = tall ? (small ? 1.3 : 1.62) : 2.1
  const x = tall ? 34 * k : 84
  const band = tall ? 54 + 10 + (small ? 50 : 60) : 84
  const high = tall ? (small ? 102 : 156) : 168
  const top = foot - band - 10 - high
  // On an unfolded phone Hasan stands as high as the card, and beside it.
  const from = tall ? EDGE : x + 36 * k
  const card = rect(from, top, w - EDGE - from, high)
  return {
    w,
    h,
    small,
    keeper: { x, y: h + (tall ? 42 : 12) * k, k, phi: 0.45 },
    say: {
      ...(tall
        ? rect(x + 30 * k, foot - band, w - 8 - x - 30 * k, band - 62)
        : rect(x + 31 * k, foot - 72, again.x - 14 - x - 31 * k, 76)),
      rows: 3,
      size: tall ? 17 : 20,
      least: small ? 11 : 13,
      tail: 'left',
      to: { x: x + 22 * k, y: foot - (tall ? 92 : 44) },
    },
    buttons: { submit, learnHow, next, again },
    forReal,
    sea: rect(4, SHORE, w - 8, top - 8 - SHORE),
    card,
    stand: { x: x + 26 * k, y: top + high + 6 },
  }
}
export function place(v: View, shape: Shape): Place {
  const f = frame(v, shape)
  const { submit } = f.buttons
  return {
    play: f.sea,
    corner: rect(submit.x, submit.y, f.w - submit.x, f.h - submit.y),
    keeper: f.keeper,
    say: f.say,
    buttons: f.buttons,
    forReal: f.forReal,
    clears: true,
  }
}

/** LH-19: the red buoy, its middle right on the line of its own number, and its sign beside it. */
export interface Buoy {
  readonly at: Point
  readonly k: number
  readonly box: Rect
  /** In the smallest windows there may be no room for it. */
  readonly sign: Rect | null
  /** The side of the sign that the buoy is on. */
  readonly side: Side
}
export type Side = 'left' | 'right' | 'top' | 'bottom'
export interface Plan extends Frame {
  readonly shape: Shape
  readonly view: View
  /** The middle of the dial, and its size. */
  readonly x: number
  readonly y: number
  readonly u: number
  /** How far out the knob's middle goes round. */
  readonly ring: number
  /** LH-23: where a boat that has been found waits: its middle, on the waterline. */
  readonly berths: readonly Point[]
  /** How big a boat is as it comes up, and as it waits. */
  readonly k: number
  readonly rest: number
  /** LH-01, LH-19: the signs, with the thing they name at one end. */
  readonly pier: Rect | null
  /** Which side of the pier its sign is on: away from the buoy. */
  readonly pierAt: 'left' | 'right'
  readonly buoy: Buoy | null
}
/** From the middle of the dial to a place on it: 0 is up, and it goes the way a clock goes. */
export const out = (
  q: { readonly x: number; readonly y: number },
  r: number,
  deg: number,
): Point => {
  const a = (deg * Math.PI) / 180
  return { x: q.x + Math.sin(a) * r, y: q.y - Math.cos(a) * r }
}
/** How far out the knob is taken to be, with what has to stay clear of it. */
export const reach = (ring: number): number => ring + KNOB + CLEAR
/** How far a box is from a point. */
export const off = (q: Point, r: Rect): number =>
  Math.hypot(Math.max(r.x - q.x, 0, q.x - r.x - r.w), Math.max(r.y - q.y, 0, q.y - r.y - r.h))
const clearOf = (q: Point, ring: number, r: Rect): boolean => off(q, r) >= reach(ring)
export const meet = (a: Rect, b: Rect, by: number): boolean =>
  a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
export const berthBox = (p: Point, k: number): Rect =>
  rect(p.x - BERTH.x * k, p.y - BERTH.up * k, BERTH.x * 2 * k, (BERTH.up + BERTH.down) * k)
/** The signs are as wide as their words. */
interface Sign {
  readonly pier: number
  /** The pier’s where turns start at the buoy. */
  readonly other: number
  readonly buoy: number
  readonly h: number
  /** The buoy’s has two rows. */
  readonly deep: number
}
export const SIGN: Sign = { pier: 98, other: 58, buoy: 78, h: 26, deep: 43 }
export const SMALL_SIGN: Sign = { pier: 78, other: 46, buoy: 60, h: 20, deep: 33 }
/** The buoy at size 1, and how far its sign is from it. */
const BUOY = { w: 34, h: 40, gap: 9 } as const
/** LH-19: the buoy right on its line, just outside the knob's way, and its sign at whichever side of it has room. */
function buoyAt(
  q: Point,
  sea: Rect,
  ring: number,
  from: number,
  pier: Rect | null,
  sign: Sign,
  clear: number,
  bare: boolean,
): Buoy | null {
  const k = sign === SMALL_SIGN ? 0.74 : 1
  const within = ring + KNOB + clear
  const inside = (r: Rect): boolean =>
    r.x >= sea.x + 1 &&
    r.y >= sea.y + 3 &&
    r.x + r.w <= sea.x + sea.w - 1 &&
    r.y + r.h <= sea.y + sea.h - 1
  const free = (r: Rect, by: number): boolean =>
    inside(r) && off(q, r) >= within && !(pier && meet(r, pier, by))
  const [w, h] = [BUOY.w * k, BUOY.h * k]
  const boxAt = (r: number): Rect => {
    const p = out(q, r, from)
    return rect(p.x - w / 2, p.y - h / 2, w, h)
  }
  let r = within
  while (off(q, boxAt(r)) < within) r++
  const box = boxAt(r)
  if (!free(box, 5)) return null
  const at = out(q, r, from)
  const gap = BUOY.gap * k
  const [W, H] = [sign.buoy, sign.deep]
  const sides: readonly Side[] =
    from < 180 ? ['left', 'bottom', 'top', 'right'] : ['right', 'bottom', 'top', 'left']
  for (const side of sides)
    for (const by of [0, 0.15, -0.15, 0.3, -0.3, 0.4, -0.4]) {
      // Slid along, but never so far that its point misses the buoy.
      const [x, y] = {
        left: [box.x + w + gap, at.y - H / 2 + by * H],
        right: [box.x - gap - W, at.y - H / 2 + by * H],
        top: [at.x - W / 2 + by * W, box.y + h + gap],
        bottom: [at.x - W / 2 + by * W, box.y - gap - H],
      }[side] as [number, number]
      const r = rect(x, y, W, H)
      if (free(r, 6)) return { at, k, box, sign: r, side }
    }
  return bare ? { at, k, box, sign: null, side: 'left' } : null
}
/** What of the buoy is in the way of others. */
export const buoyBoxes = (b: Buoy | null): readonly Rect[] =>
  b ? [b.box, ...(b.sign ? [b.sign] : [])] : []

/** The pier's sign, as near to the pier as the knob leaves room for. */
function pierSign(
  q: Point,
  sea: Rect,
  ring: number,
  small: boolean,
  from: number,
  sign: Sign,
): Rect | null {
  // At level 5 of the smallest ones the pier needs no sign: nothing starts there.
  if (from && small) return null
  const high = sea.y + 2
  const dy = Math.max(0, q.y - high - sign.h)
  const gap = ring + KNOB + (small ? 0 : CLEAR)
  const aside = Math.max(27, Math.sqrt(Math.max(0, gap * gap - dy * dy)) + 1)
  const wide = Math.min(from ? sign.other : sign.pier, q.x - aside - sea.x - 1)
  const x = Math.max(sea.x + 1, q.x - aside - wide)
  return rect(from > 180 ? 2 * q.x - x - wide : x, high, wide, sign.h)
}

type Found = Pick<Plan, 'x' | 'y' | 'u' | 'ring' | 'k' | 'rest' | 'pier' | 'buoy' | 'berths'>
export function plan(at: Layout, from: number): Plan {
  const f = frame(at.view, at.shape)
  const { sea, small } = f
  const extra = DIAL.rim + 2
  const over = KNOB * 2 + CLEAR
  const size = (half: number): number => (half - over) / extra
  // Room for the boats that wait, at the two sides or along the near edge. In the smallest windows they are only on the card.
  const most = at.shape === 'wide' ? 2 : 2.1
  const beside = Math.min(size(sea.h / 2), size(sea.w / 2 - 74), most)
  const under = Math.min(size(sea.w / 2), size((sea.h - 72) / 2), most)
  const sides = beside >= under
  const biggest = small ? size(Math.min(sea.w, sea.h) / 2 - 5) : Math.max(beside, under)
  const middle = sea.x + sea.w / 2
  const sign = small ? SMALL_SIGN : SIGN
  const waits = (q: Point, u: number, rest: number): Point[] => {
    const spots: Point[] = []
    if (sides) {
      const out = Math.min(
        sea.w / 2 - Math.abs(q.x - middle) - (BERTH.x + 1) * rest,
        Math.max(reach(extra * u + KNOB) + (BERTH.x + 8) * rest, 190 * u),
      )
      const [top, low] = [sea.y + BERTH.up * rest, sea.y + sea.h - (BERTH.down + 2) * rest]
      for (const dy of [low, (top + low) / 2, top])
        for (const s of [1, -1]) spots.push({ x: q.x + s * out, y: dy })
      return spots
    }
    const low = sea.y + sea.h - (BERTH.down + 2) * rest
    const across = sea.w / 2 - (BERTH.x + 1) * rest
    const more = across / 2 > BERTH.x * 2 * rest ? [-0.5, 0.5] : []
    for (const s of [-1, 0, 1, ...more]) spots.push({ x: middle + s * across, y: low })
    return spots
  }
  /**
   * With a dial of this size, so far to the side and so far down of where it stands by itself. `bare`: a buoy may be there without
   * its sign.
   */
  const tried = (u: number, aside = 0, more = 0, bare = false): Found | null => {
    const ring = extra * u + KNOB
    const far = reach(ring)
    const k = clamp(u * 0.86, small ? 0.62 : 0.8, 1.25)
    const rest = clamp(k * 0.84, 0.66, 1.05)
    const spare = sea.h - 2 * far
    const slack = small ? CLEAR : 0
    const own = small
      ? Math.max(0, spare) * 0.5
      : sides
        ? spare / 2
        : Math.min(24, Math.max(0, spare - 84 * k) * 0.4)
    if (more && (own + more < -slack || own + more > spare + slack)) return null
    if (aside && Math.abs(aside) > sea.w / 2 - far + slack) return null
    const q = { x: middle + aside, y: sea.y + far + own + more }
    const pier = pierSign(q, sea, ring, small, from, sign)
    const buoy = from ? buoyAt(q, sea, ring, from, pier, sign, small ? 0 : CLEAR, bare) : null
    if (from && !buoy) return null
    const berths = (small ? [] : waits(q, u, rest)).filter((p) => {
      const b = berthBox(p, rest)
      return (
        clearOf(q, ring, b) &&
        !(pier && meet(b, pier, 2)) &&
        !buoyBoxes(buoy).some((o) => meet(b, o, 2))
      )
    })
    return small || berths.length > 1 ? { ...q, u, ring, k, rest, pier, buoy, berths } : null
  }
  // LH-19: the buoy has to have room right on its line, so there the dial may be a little smaller, and not where it stands by itself.
  const away = from < 180 ? -1 : 1
  let found = tried(biggest)
  for (let u = biggest; !found && u > biggest * 0.5; u -= 0.01)
    for (const bare of small ? [false, true] : [false])
      for (const a of [0, 6, 12, 18, 24])
        for (const d of [0, 6, 12, 18, 24, 32, 40, 52, 64])
          found ??= tried(u, a * away, d, bare) ?? tried(u, a * away, -d, bare)
  if (!found) throw new Error('no room for the dial')
  return { ...f, shape: at.shape, view: at.view, ...found, pierAt: from > 180 ? 'right' : 'left' }
}
/** LH-08: where each of the boats waits: the free place nearest to where it was found. */
export function waits(q: Plan, places: readonly number[]): Point[] {
  const free = [...q.berths]
  return places.map((deg) => {
    const from = out(q, q.ring + 40, deg)
    const far = (p: Point): number => Math.hypot(p.x - from.x, p.y - from.y)
    free.sort((a, b) => far(a) - far(b))
    return free.shift() ?? from
  })
}
/** Where a boat comes up out of the fog: over its place on the dial, and all of it in the sea. */
export function risesAt(q: Plan, deg: number): Point {
  const { sea, k } = q
  const p = out(q, q.ring + 34, deg)
  return {
    x: clamp(p.x, sea.x + BERTH.x * k, sea.x + sea.w - BERTH.x * k),
    y: clamp(p.y, sea.y + (BERTH.up + 2) * k, sea.y + sea.h - (BERTH.down + 2) * k),
  }
}
/** The place on the dial that a point of the sea is at. */
export const placeOf = (q: Plan, a: Point): number =>
  (Math.atan2(a.x - q.x, q.y - a.y) * 180) / Math.PI
