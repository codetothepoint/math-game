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
  long: 85,
  short: 91,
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
    const high = Math.min(submit.y - 10 - SHORE - 2, (col / 246) * 284)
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
  const high = tall ? (small ? 102 : 148) : 164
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

export interface Buoy {
  readonly at: Point | null
  /** Its sign, and whether that is to the right of it. */
  readonly sign: Rect
  readonly right: boolean
  /** Both together. */
  readonly all: Rect
}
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
const meet = (a: Rect, b: Rect, by: number): boolean =>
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
export const SIGN: Sign = { pier: 96, other: 56, buoy: 82, h: 26, deep: 42 }
export const SMALL_SIGN: Sign = { pier: 76, other: 44, buoy: 62, h: 19, deep: 31 }
/** LH-19: the buoy with its sign, out of the knob's way, and as near as it can be to where it would be seen over its own mark. */
function buoyAt(
  q: Point,
  sea: Rect,
  ring: number,
  from: number,
  pier: Rect | null,
  sign: Sign,
  clear: number,
): Buoy | null {
  const right = from < 180
  const want = out(q, ring + KNOB + clear + 15, from)
  // In the smallest windows there may be room for its sign alone.
  for (const beside of [30, 0]) {
    const w = sign.buoy + beside
    const h = beside ? Math.max(36, sign.deep) : sign.deep
    let best = { far: Infinity, x: sea.x, y: sea.y }
    for (let x = sea.x + 2; x <= sea.x + sea.w - w - 2; x += 3)
      for (let y = sea.y + 2; y <= sea.y + sea.h - h - 2; y += 3) {
        const all = rect(x, y, w, h)
        const far = Math.hypot((right ? x + 15 : x + w - 15) - want.x, y + h / 2 - want.y)
        if (far < best.far && off(q, all) >= ring + KNOB + clear && !(pier && meet(all, pier, 6)))
          best = { far, x, y }
      }
    if (best.far === Infinity) continue
    const { x, y } = best
    return {
      at: beside ? { x: right ? x + 14 : x + w - 14, y: y + h / 2 } : null,
      right,
      sign: rect(right && beside ? x + 29 : x, y + (h - sign.deep) / 2, sign.buoy, sign.deep),
      all: rect(x, y, w, h),
    }
  }
  return null
}

export function plan(at: Layout, from: number): Plan {
  const f = frame(at.view, at.shape)
  const { sea } = f
  const extra = DIAL.rim + 2
  const over = KNOB * 2 + CLEAR
  const size = (half: number): number => (half - over) / extra
  // Room for the boats that wait, at the two sides or along the near edge. In the smallest windows they are only on the card.
  const most = at.shape === 'wide' ? 2 : 2.1
  const beside = Math.min(size(sea.h / 2), size(sea.w / 2 - 74), most)
  const under = Math.min(size(sea.w / 2), size((sea.h - 72) / 2), most)
  const sides = beside >= under
  const u = f.small ? size(Math.min(sea.w, sea.h) / 2 - 5) : Math.max(beside, under)
  const ring = extra * u + KNOB
  const far = reach(ring)
  const x = sea.x + sea.w / 2
  const k = clamp(u * 0.86, f.small ? 0.62 : 0.8, 1.25)
  const rest = clamp(k * 0.84, 0.66, 1.05)
  const spare = sea.h - 2 * far
  const y = f.small
    ? sea.y + far + Math.max(0, spare) * 0.5
    : sides
      ? sea.y + sea.h / 2
      : sea.y + far + Math.min(24, Math.max(0, spare - 84 * k) * 0.4)
  const q = { x, y }
  const sign = f.small ? SMALL_SIGN : SIGN

  // As near to the pier as the knob leaves room for.
  const high = sea.y + 2
  const dy = Math.max(0, y - high - sign.h)
  const gap = f.small ? far - CLEAR : far
  const aside = Math.max(27, Math.sqrt(Math.max(0, gap * gap - dy * dy)) + 1)
  const wide = Math.min(from ? sign.other : sign.pier, x - aside - sea.x - 1)
  // At level 5 of the smallest ones the pier needs no sign: nothing starts there.
  const pier =
    from && f.small ? null : rect(Math.max(sea.x + 1, x - aside - wide), high, wide, sign.h)
  const buoy = from ? buoyAt({ x, y }, sea, ring, from, pier, sign, f.small ? 0 : CLEAR) : null
  const spots: Point[] = []
  if (f.small) {
    // None.
  } else if (sides) {
    const out = Math.min(
      sea.w / 2 - (BERTH.x + 1) * rest,
      Math.max(far + (BERTH.x + 8) * rest, 190 * u),
    )
    const [top, low] = [sea.y + BERTH.up * rest, sea.y + sea.h - (BERTH.down + 2) * rest]
    for (const dy of [low, (top + low) / 2, top])
      for (const s of [1, -1]) spots.push({ x: x + s * out, y: dy })
  } else {
    const low = sea.y + sea.h - (BERTH.down + 2) * rest
    const across = sea.w / 2 - (BERTH.x + 1) * rest
    const more = across / 2 > BERTH.x * 2 * rest ? [-0.5, 0.5] : []
    for (const s of [-1, 0, 1, ...more]) spots.push({ x: x + s * across, y: low })
  }
  const berths = spots.filter((p) => {
    const b = berthBox(p, rest)
    return clearOf(q, ring, b) && !(pier && meet(b, pier, 2)) && !(buoy && meet(b, buoy.all, 2))
  })
  return { ...f, shape: at.shape, view: at.view, x, y, u, ring, berths, k, rest, pier, buoy }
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
