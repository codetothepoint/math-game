// Where the number of each string goes (specs/stalls/w09-vine-wall.md §3): beside its string, clear of every other string, dot and
// number, and as near as that lets it be.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'

export interface Want {
  readonly w: number
  readonly h: number
  /** Its string. */
  readonly from: Point
  readonly to: Point
}
export interface Put extends Point {
  /** The place on the string it is about, where it is too far from it to be plain. */
  readonly tie: Point | null
}
export interface Around {
  readonly area: Rect
  /** Nothing goes on these. */
  readonly boxes: readonly Rect[]
  readonly strings: readonly (readonly [Point, Point])[]
}
const boxOf = (x: number, y: number, w: number, h: number): Rect => ({
  x: x - w / 2,
  y: y - h / 2,
  w,
  h,
})
/** How much of one lies on the other. */
const shared = (a: Rect, b: Rect, by: number): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + by) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + by)
/** How long a line runs under a box, or right beside it. */
export function under(b: Rect, p: Point, q: Point): number {
  const [dx, dy] = [q.x - p.x, q.y - p.y]
  let [t0, t1] = [0, 1]
  // One pair of sides after the other, each cuts off what is not between them.
  for (const [d, low, high] of [
    [dx, b.x - 3 - p.x, b.x + b.w + 3 - p.x],
    [dy, b.y - 3 - p.y, b.y + b.h + 3 - p.y],
  ] as const) {
    if (d === 0) {
      if (low > 0 || high < 0) return 0
      continue
    }
    const [u, v] = d > 0 ? [low / d, high / d] : [high / d, low / d]
    t0 = Math.max(t0, u)
    t1 = Math.min(t1, v)
    if (t0 >= t1) return 0
  }
  return (t1 - t0) * Math.hypot(dx, dy)
}

/** Where a dot's letter can be, in parts of its size: up and to the left before all, where a rising curve never is. */
const BESIDE = [
  [-1, -1],
  [1, 1],
  [-1.4, -1.4],
  [1.4, 1.4],
  [-1.3, -0.6],
  [1.3, 0.6],
  [-0.6, -1.3],
  [0.6, 1.3],
  [-0.9, -1.7],
  [0.9, 1.7],
  [-1.7, -0.9],
  [1.7, 0.9],
  [-1.8, -1.8],
  [1.8, 1.8],
] as const
/**
 * VW-23: the middle of each dot's letter, `size` high. It is clear of the curve and of every string there can be between two
 * dots, so it stays where it is while the player pins them and after.
 */
export function lettersBy(
  dots: readonly Point[],
  curve: readonly Point[],
  size: number,
  area: Rect,
): readonly Point[] {
  const lines = [
    ...dots.flatMap((a, i) => dots.slice(i + 1).map((b) => [a, b] as const)),
    ...curve.slice(1).map((b, i) => [curve[i] ?? b, b] as const),
  ]
  const side = size * 0.76
  return dots.map(({ x, y }) => {
    const ways = BESIDE.map(([a, b]) => ({ x: x + a * size * 0.95, y: y + b * size * 0.95 }))
    const busy = (p: Point): number => {
      const b = boxOf(p.x, p.y, side, side)
      const out = Math.max(area.x - b.x, b.x + b.w - area.x - area.w, 0)
      const off = Math.max(area.y - b.y, b.y + b.h - area.y - area.h, 0)
      const near = dots.filter(
        (d) =>
          Math.hypot(
            Math.max(b.x - d.x, 0, d.x - b.x - b.w),
            Math.max(b.y - d.y, 0, d.y - b.y - b.h),
          ) < 9,
      )
      return (
        (out + off) * 100 +
        near.length * 50 +
        lines.reduce((sum, [p1, p2]) => sum + under(b, p1, p2), 0)
      )
    }
    return ways.reduce((a, b) => (busy(b) < busy(a) ? b : a))
  })
}
const ALONG = [0.5, 0.34, 0.66, 0.18, 0.82]
const WAYS = [-1, 1].flatMap((a) => [
  [a, 0, 10] as const,
  [0, a, 8] as const,
  ...[-1, 1].map((b) => [a * 0.8, b * 0.6, 9] as const),
])
const FAR = [5, 11, 18, 27, 38, 52, 68, 86, 108, 136]

/** In the order they matter. `cost` is over 1000 where something lies on something else. */
export function place(
  wants: readonly Want[],
  { area, boxes, strings }: Around,
): { readonly all: readonly Put[]; readonly cost: number } {
  const taken: Rect[] = [...boxes]
  const ties: (readonly [Point, Point])[] = []
  let cost = 0
  const all = wants.map(({ w, h, from, to }): Put => {
    const [dx, dy] = [to.x - from.x, to.y - from.y]
    const long = Math.max(1, Math.hypot(dx, dy))
    // Straight out from its string is best, on the upper side; then any other way.
    const ways = [[dy / long, -dx / long, 0], [-dy / long, dx / long, 3], ...WAYS] as const
    let best: { put: Put; b: Rect; tie: readonly [Point, Point] | null; bad: number } | null = null
    for (const t of ALONG)
      for (const [nx, ny, less] of ways)
        for (const far of FAR) {
          let bad = far + Math.abs(t - 0.5) * 24 + less
          if (best && bad >= best.bad) break
          const on = { x: from.x + dx * t, y: from.y + dy * t }
          const half = (Math.abs(nx) * w + Math.abs(ny) * h) / 2
          const [x, y] = [on.x + nx * (half + far), on.y + ny * (half + far)]
          const b = boxOf(x, y, w, h)
          const out =
            Math.max(0, area.x - b.x) +
            Math.max(0, area.y - b.y) +
            Math.max(0, b.x + w - area.x - area.w) +
            Math.max(0, b.y + h - area.y - area.h)
          const tie = far > 20 ? ([{ x, y }, on] as const) : null
          if (out > 0) bad += 9000 + out
          for (const o of taken) if (shared(b, o, 3) > 0) bad += 2000 + shared(b, o, 3)
          for (const [p, q] of strings) bad += under(b, p, q) * 15
          for (const [p, q] of ties) bad += under(b, p, q) * 15
          if (tie) for (const o of taken) bad += under(o, { x, y }, on) * 6
          if (!best || bad < best.bad) best = { put: { x, y, tie: tie ? on : null }, b, tie, bad }
        }
    if (!best) throw new Error('nowhere to put a number')
    taken.push(best.b)
    if (best.tie) ties.push(best.tie)
    cost += best.bad
    return best.put
  })
  return { all, cost }
}
