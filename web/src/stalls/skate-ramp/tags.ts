// Where the tags of Skate Ramp go (specs/stalls/w04-skate-ramp.md SK-04, SK-15, SK-21): on the wedges, beside the rock, and after the
// jump at the ends of the two lines. No two of them touch, and none is on a line.
import { wide } from '../rope-and-tailor/ink.ts'
import type { Rect } from '../shop/kind.ts'

const turn = (a: number): number => (a * Math.PI) / 180
/** How big the letters on a tag are, and the tag round them. */
export const tagSize = ({ u, small }: { u: number; small: boolean }, onRamp: boolean): number =>
  Math.max(small ? 14 : 15, Math.min(onRamp ? 26 : 25, (onRamp ? 19 : 18) * u))
/** The same after the jump, at the ends of the lines. */
export const markSize = (p: { u: number; small: boolean }): number =>
  Math.max(p.small ? 13 : 14, tagSize(p, true) * 0.9)
export const tagWide = (words: string, size: number): number =>
  Math.max(size * 1.5, wide(words, size) + size * 0.8)
export const tagHigh = (size: number): number => size * 1.36
/** How far past a wedge's edge the middle of its tag is, where it can't be on the wedge. */
export const tagOut = (u: number): number => 22 * Math.max(0.9, u)

/** How far from the point of the ramp the tags on its wedges are: on them, or past them where they are too thin for that. */
export function tagsAt(
  rack: readonly number[],
  R: number,
  u: number,
  size: number,
  two: boolean,
): number {
  const [a = 90, b = 90] = [...rack].sort((x, y) => x - y)
  // Between two ramps there is no room past them.
  return two || 0.88 * R * turn((a + b) / 2) > tagHigh(size) * 0.8 ? 0.88 * R : R + tagOut(u)
}
/** The angles at which tags of this size stand so far out, each at its own wedge or as near to it as leaves them apart. */
export function spread(
  at: readonly number[],
  r: number,
  [w, h]: readonly [number, number],
  low = 0,
): number[] {
  // The first of them stays over the ground, or over what is under it.
  const least = (Math.asin(Math.min(1, (low + h / 2 + 2) / r)) * 180) / Math.PI
  const all = at.map((a) => Math.max(a, least))
  const touch = (a: number, b: number): boolean =>
    Math.abs(Math.cos(turn(a)) - Math.cos(turn(b))) * r < w + 2 &&
    Math.abs(Math.sin(turn(a)) - Math.sin(turn(b))) * r < h + 2
  for (let n = 0; n < 80; n++) {
    let still = true
    for (let i = 0; i + 1 < all.length; i++) {
      const [a = 0, b = 0] = [all[i], all[i + 1]]
      if (!touch(a, b)) continue
      still = false
      all[i] = Math.max(least, a - 0.3)
      all[i + 1] = b + 0.3
    }
    if (still) break
  }
  return all
}

/** How big a tag is that says this. */
export const boxOf = (rows: readonly string[], size: number): [w: number, h: number] => [
  Math.max(...rows.map((t) => tagWide(t, size))),
  tagHigh(size) + (rows.length - 1) * size * 1.08,
]

/** SK-21: the rock's tag, in one line, or in two where the hay is near. `x` and `y` are its middle, from the point of the ramp. */
export interface RockTag {
  readonly rows: readonly string[]
  readonly w: number
  readonly h: number
  readonly x: number
  readonly y: number
}
export function rockTag(
  [name, angle]: readonly [string, string],
  rock: number,
  R: number,
  size: number,
  room: number,
): RockTag {
  const one = tagWide(`${name} ${angle}`, size)
  const from = R * 1.04 + 5
  const rows = from + one <= room ? [`${name} ${angle}`] : [name, angle]
  const [w, h] = boxOf(rows, size)
  return { rows, w, h, x: from + w / 2, y: Math.max(h / 2 + 3, R * Math.sin(turn(rock / 2))) }
}

// ── after the jump ──
interface Foot {
  readonly x: number
  readonly y: number
  readonly R: number
  readonly way: number
}
/** One of the two lines up from the point of the ramp, and its tag. */
export interface Mark {
  readonly angle: number
  /** In one row, or in two where there is less room to the side. */
  readonly rows: readonly string[]
  readonly long: number
  readonly tag: Rect
}
const LINE = 5
const AIR = 5
/** Whether a line from the one point to the other goes through a box. */
export function crosses(
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  r: Rect,
  by = 0,
): boolean {
  let [from, to] = [0, 1]
  for (const [p, d, lo, hi] of [
    [x0, x1 - x0, r.x - by, r.x + r.w + by],
    [y0, y1 - y0, r.y - by, r.y + r.h + by],
  ] as const) {
    if (Math.abs(d) < 1e-6) {
      if (p < lo || p > hi) return false
      continue
    }
    const [a, b] = [(lo - p) / d, (hi - p) / d]
    from = Math.max(from, Math.min(a, b))
    to = Math.min(to, Math.max(a, b))
  }
  return from <= to
}
export const apart = (a: Rect, b: Rect, by: number): boolean =>
  a.x + a.w + by <= b.x || b.x + b.w + by <= a.x || a.y + a.h + by <= b.y || b.y + b.h + by <= a.y
const inside = (a: Rect, b: Rect): boolean =>
  a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h

const tipOf = (f: Foot, { angle, long }: Pick<Mark, 'angle' | 'long'>): [number, number] => [
  f.x + f.way * long * Math.cos(turn(angle)),
  f.y - long * Math.sin(turn(angle)),
]
/** All the places there are for one line's tag, the best of them first: at its end, or beside its end. */
function places(
  f: Foot,
  /** How steep the ramp is: over it there is nothing in the way. */
  steep: number,
  angle: number,
  words: string,
  size: number,
  area: Rect,
  walls: readonly Rect[],
  /** What only a tag keeps clear of: a line may go under it. */
  over: readonly Rect[],
): { mark: Mark; cost: number }[] {
  const [cos, sin] = [Math.cos(turn(angle)), Math.sin(turn(angle))]
  // One that leans back reaches as far to its side.
  const flat = Math.abs(cos)
  const found: { mark: Mark; cost: number }[] = []
  if (!words) {
    const long = f.R + 8
    const [x, y] = tipOf(f, { angle, long })
    return [{ mark: { angle, rows: [], long, tag: { x, y, w: 0, h: 0 } }, cost: 0 }]
  }
  const add = (
    rows: readonly string[],
    [w, h]: readonly [number, number],
    long: number,
    x: number,
    y: number,
    cost: number,
  ): void => {
    const tag: Rect = { x: x - w / 2, y: y - h / 2, w, h }
    if (
      !inside(tag, area) ||
      walls.some((r) => !apart(tag, r, AIR)) ||
      over.some((r) => !apart(tag, r, AIR - 2))
    )
      return
    // Off the wedges themselves: past their edge, or over the topmost.
    const [nx, ny] = [
      Math.max(tag.x - f.x, 0, f.x - tag.x - w),
      Math.max(tag.y - f.y, 0, f.y - tag.y - h),
    ]
    const above = [0, w].every((dx) =>
      [0, h].every((dy) => {
        const [px, py] = [(tag.x + dx - f.x) * f.way, f.y - tag.y - dy]
        return py * Math.cos(turn(steep)) - px * Math.sin(turn(steep)) > AIR
      }),
    )
    if (!above && Math.hypot(nx, ny) < f.R + AIR) return
    const mark: Mark = { angle, rows, long, tag }
    if (walls.some((r) => crosses([f.x, f.y], tipOf(f, mark), r, 2))) return
    // The nearer the tag is to the end of its line, the better.
    const [tx, ty] = tipOf(f, mark)
    const gap = Math.hypot(
      Math.max(tag.x - tx, 0, tx - tag.x - w),
      Math.max(tag.y - ty, 0, ty - tag.y - h),
    )
    found.push({ mark, cost: cost + gap * 0.8 })
  }
  const parts = words.split(' ')
  for (const rows of parts.length > 1 ? [[words], parts] : [[words]]) {
    const [w, h] = boxOf(rows, size)
    // Beside it: a box's own reach across the line.
    const across = (w / 2) * sin + (h / 2) * flat + LINE + 2
    for (let past = 8; past < 130; past += 4) {
      const long = f.R + past
      const cost = past + (rows.length > 1 ? 12 : 0)
      const on = Math.min(w / 2 / Math.max(flat, 1e-3), h / 2 / Math.max(sin, 1e-3)) + 4
      add(rows, [w, h], long, f.x + f.way * (long + on) * cos, f.y - (long + on) * sin, cost)
      for (const side of [-1, 1])
        for (const back of [0, 10, 22, 36, 52]) {
          const [ax, ay] = [f.x + f.way * (long - back) * cos, f.y - (long - back) * sin]
          const [x, y] = [ax + side * f.way * across * sin, ay + side * across * cos]
          add(rows, [w, h], long, x, y, cost + 6)
        }
    }
  }
  return found.sort((a, b) => a.cost - b.cost)
}
/**
 * SK-15: the lines up the ramp's face and to where its top had to be, and where their tags go: clear of each other, of both lines, and
 * of what is in `walls` and `over`. Nothing where there is no such place.
 */
export function marks(
  f: Foot,
  asks: readonly (readonly [angle: number, words: string])[],
  size: number,
  area: Rect,
  walls: readonly Rect[],
  over: readonly Rect[] = [],
): readonly Mark[] | null {
  const [one, two] = asks.map(([angle, words]) =>
    places(f, asks[0]?.[0] ?? 0, angle, words, size, area, walls, over),
  )
  if (!one?.[0]) return null
  if (!two) return [one[0].mark]
  let best: readonly Mark[] | null = null
  let least = Infinity
  for (const a of one) {
    if (a.cost + (two[0]?.cost ?? Infinity) >= least) break
    for (const b of two) {
      if (a.cost + b.cost >= least) break
      // A line without a tag has nothing to keep off.
      if (
        (a.mark.rows.length || b.mark.rows.length) &&
        (!apart(a.mark.tag, b.mark.tag, AIR) ||
          crosses([f.x, f.y], tipOf(f, b.mark), a.mark.tag, LINE) ||
          crosses([f.x, f.y], tipOf(f, a.mark), b.mark.tag, LINE))
      )
        continue
      best = [a.mark, b.mark]
      least = a.cost + b.cost
      break
    }
  }
  return best
}
export { tipOf }
