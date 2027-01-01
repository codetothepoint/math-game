// Where the landmarks, the chests and the barn stand on a field of any size (specs/stalls/w04-surveyors-tent.md SV-06). A round says
// only which way each chest is from each landmark. How far off it is, the window decides: so every string and every number is
// exact, and on a phone held upright the field is as roomy as on one held sideways. In dp, from the field's corner; y goes down.
import type { Find } from './rounds.ts'

export interface Spot {
  readonly x: number
  readonly y: number
}
export interface Lay {
  readonly marks: readonly Spot[]
  readonly chests: readonly Spot[]
  /** The barn's middle. */
  readonly barn: Spot | null
  /** How big the ring of the compass is, to its rim. */
  readonly r: number
  /** What was let go of the room there should be: nothing, but on the smallest phones. */
  readonly slack: number
  readonly size: readonly [w: number, h: number]
}
/** The badges on the compass's rim stand so far out of it. */
export const OUT = 11
/** Round a landmark, and round a chest with its number: they get bigger with the compass. */
export const markOf = (r: number): number => Math.max(r < 60 ? 22.5 : 27, Math.min(44, r * 0.4))
export const chestOf = (r: number): number => Math.max(28, Math.min(44, r * 0.4))
export const barnSize = (w: number, h: number): readonly [number, number] =>
  Math.min(w, h) < 300 || w < 360 ? [58, 50] : [72, 62]

/** How big the dog and the finds are: as drawn at 1. */
export const bigOf = (r: number): number => Math.max(0.72, Math.min(1.2, r / 76))

/** One step that way, in degrees from North as a clock goes. */
export const way = (deg: number): Spot => {
  const a = (deg * Math.PI) / 180
  return { x: Math.sin(a), y: -Math.cos(a) }
}
export const along = (p: Spot, deg: number, far: number): Spot => {
  const u = way(deg)
  return { x: p.x + u.x * far, y: p.y + u.y * far }
}
export const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y)
/** Degrees from North from one place to another. */
export const bearing = (from: Spot, to: Spot): number =>
  ((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360
/** How far along each of two lines they cross, or null where they never do. */
export function cross(a: Spot, da: number, b: Spot, db: number): readonly [number, number] | null {
  const [u, v] = [way(da), way(db)]
  const d = u.x * v.y - u.y * v.x
  if (Math.abs(d) < 1e-6) return null
  const [x, y] = [b.x - a.x, b.y - a.y]
  return [(x * v.y - y * v.x) / d, (x * u.y - y * u.x) / d]
}
/** How far along a line from `p` the box round `c` begins, or null where the line passes it. */
export function hits(
  p: Spot,
  deg: number,
  c: Spot,
  [w, h]: readonly [number, number],
): number | null {
  const u = way(deg)
  let [lo, hi] = [0, Infinity]
  for (const [from, step, mid, half] of [
    [p.x, u.x, c.x, w / 2],
    [p.y, u.y, c.y, h / 2],
  ] as const) {
    if (Math.abs(step) < 1e-9) {
      if (Math.abs(from - mid) > half) return null
      continue
    }
    const [a, b] = [(mid - half - from) / step, (mid + half - from) / step]
    lo = Math.max(lo, Math.min(a, b))
    hi = Math.min(hi, Math.max(a, b))
  }
  return lo <= hi ? lo : null
}
/** From a place to the nearest point of a box. */
const toBox = (p: Spot, c: Spot, [w, h]: readonly [number, number]): number =>
  Math.hypot(Math.max(0, Math.abs(p.x - c.x) - w / 2), Math.max(0, Math.abs(p.y - c.y) - h / 2))

interface Try {
  readonly marks: readonly Spot[]
  readonly chests: readonly Spot[]
}
/** Every way of putting a round down, as far as its directions leave open, a first chest at 0, 0. */
function* tries(f: Find, far: readonly number[]): Generator<Try> {
  const to = (m: number, c: number): number => f.marks[m]?.to[c] ?? 0
  const o: Spot = { x: 0, y: 0 }
  /** From a chest back to where a landmark has to be. */
  const back = (c: Spot, deg: number, d: number): Spot => along(c, deg + 180, d)
  if (f.job === 'dig')
    for (const a of far)
      for (const b of far)
        yield { marks: [back(o, to(0, 0), a), back(o, to(1, 0), b)], chests: [o] }
  else if (f.job === 'write')
    for (const a of far)
      for (const b of far)
        for (const c of far)
          yield {
            marks: [back(o, to(0, 0), a), back(o, to(1, 0), b), back(o, to(2, 0), c)],
            chests: [o],
          }
  else if (f.job === 'both') {
    // One landmark is in line with both. One has a number for each, and that settles where it is. The barn is before the third.
    const line = f.marks.findIndex((m) => m.to[0] !== null && m.to[0] === m.to[1])
    const [shut = 0, off = 0] = f.blocked ?? []
    const two = 3 - line - shut
    for (const a of far)
      for (const b of far) {
        const m = back(o, to(line, 0), a)
        const next = along(m, to(line, 0), b)
        const x = cross(o, to(two, 0) + 180, next, to(two, 1) + 180)
        if (!x || x[0] <= 0 || x[1] <= 0) continue
        const at = along(o, to(two, 0) + 180, x[0])
        const seen = off === 0 ? next : o
        for (const c of far) {
          const marks: Spot[] = []
          marks[line] = m
          marks[two] = at
          marks[shut] = back(seen, to(shut, 1 - off), c)
          yield { marks, chests: [o, next] }
        }
      }
  } else
    for (const a of far)
      for (const b of far)
        for (const c of far)
          for (const d of far) {
            const m = back(o, to(0, 0), a)
            const two = along(m, to(0, 1), c)
            yield { marks: [m, back(o, to(1, 0), b), back(two, to(2, 1), d)], chests: [o, two] }
          }
}

/** The room there is in the tightest place, over what there has to be: less than 0 and it doesn't go. */
function room(t: Try, r: number, slack: number, buried: boolean): number {
  let least = Infinity
  const [mark, chest] = [markOf(r), chestOf(r)]
  const need = (d: number, by: number): boolean => (least = Math.min(least, d - by + slack)) >= 0
  for (const [i, a] of t.marks.entries()) {
    for (const b of t.marks.slice(i + 1)) if (!need(apart(a, b), r + OUT + mark + 2)) return -1
    for (const c of t.chests) if (!need(apart(a, c), r + OUT + (buried ? 14 : chest))) return -1
  }
  const [c, d] = t.chests
  if (c && d && !need(apart(c, d), chest * 2 + 14)) return -1
  return least
}
/** Moved to where all of it is in the field, or null. */
function into(t: Try, [w, h]: readonly [number, number], r: number, tall: boolean): Try | null {
  const high = tall ? 64 * bigOf(r) + 4 : 0
  const edge = r + OUT + 4
  const chest = chestOf(r)
  const fit = (k: 'x' | 'y', size: number): number | null => {
    // Over a chest there is room for whoever stands beside it.
    const over = k === 'y' ? Math.max(chest + 6, high) : chest + 6
    const lo = Math.max(...t.marks.map((p) => edge - p[k]), ...t.chests.map((p) => over - p[k]))
    const hi = Math.min(
      ...t.marks.map((p) => size - edge - p[k]),
      ...t.chests.map((p) => size - chest - 4 - p[k]),
    )
    return lo > hi ? null : (lo + hi) / 2
  }
  const [x, y] = [fit('x', w), fit('y', h)]
  if (x === null || y === null) return null
  const move = (p: Spot): Spot => ({ x: p.x + x, y: p.y + y })
  return { marks: t.marks.map(move), chests: t.chests.map(move) }
}
/** Where the barn stops the one string it has to, and no other that the card speaks of. */
function barnFor(
  f: Find,
  t: Try,
  size: readonly [number, number],
  box: readonly [number, number],
  r: number,
  slack: number,
): { at: Spot; room: number } | null {
  if (!f.blocked) return null
  const [i, c] = f.blocked
  const [from, to] = [t.marks[i], t.chests[c]]
  if (!from || !to) return null
  const [deg, far] = [bearing(from, to), apart(from, to)]
  let best: { at: Spot; room: number } | null = null
  for (let k = 0.3; k < 0.95; k += 0.05)
    for (const side of [0, -10, 10, -18, 18]) {
      const p = along(along(from, deg, far * k), deg + 90, side)
      if (
        p.x < box[0] / 2 + 8 ||
        p.x > size[0] - box[0] / 2 - 8 ||
        p.y < box[1] / 2 + 16 ||
        p.y > size[1] - box[1] / 2 - 8
      )
        continue
      let least = Math.min(
        ...t.marks.map((m) => toBox(m, p, box) - r - OUT - 2 + slack),
        ...t.chests.map((m) => toBox(m, p, box) - (f.job === 'both' ? 22 : chestOf(r) + 2) + slack),
      )
      if (least < 0) continue
      const wide: readonly [number, number] = [box[0] + 16, box[1] + 16]
      for (const [j, m] of f.marks.entries())
        for (const [e, d] of m.to.entries()) {
          if (d === null || (j === i && e === c)) continue
          const [a, b] = [t.marks[j], t.chests[e]]
          if (!a || !b) continue
          const at = hits(a, d, p, wide)
          if (at !== null && at < apart(a, b) + chestOf(r)) least = -1
        }
      const at = hits(from, deg, p, [box[0] - 14, box[1] - 14])
      if (least >= 0 && at !== null && at < far && (!best || least > best.room))
        best = { at: p, room: least }
    }
  return best
}

/** What a comfortable gap is: more than this and nobody notices. */
const EASY = 34
/**
 * What may be let go of, one after another: first the height over a chest, for whoever stands beside it, and then, where a window is
 * too small (FR-07), some of the room between things.
 */
const SLACKS = [-1, 0, 12, 24, 38, 54, 72] as const
/** Between `most` and `least`, the biggest compass with which everything has its room. */
export function lay(
  f: Find,
  w: number,
  h: number,
  most: number,
  least: number,
  worst = 99,
): Lay | null {
  const size = [w, h] as const
  const box = barnSize(w, h)
  const end = Math.hypot(w, h)
  /** A chest that can't be seen needs no room but for the ring where the strings cross. */
  const buried = f.job === 'dig' || f.job === 'both'
  const gap = end / { dig: 48, both: 26, write: 20, mixed: 13 }[f.job]
  for (const give of SLACKS) {
    if (give > worst) break
    const slack = Math.max(0, give)
    let best: { lay: Lay; score: number } | null = null
    for (let r = most; r >= least; r -= 5) {
      if (best && best.score > r * 1.1 + EASY) break
      const far: number[] = []
      for (
        let d = r + OUT + (buried ? 15 : chestOf(r) + 1) - slack;
        d < Math.min(end - r, w * 0.8 + 60);
        d += gap
      )
        far.push(d)
      for (const t of tries(f, far)) {
        const gapOf = room(t, r, slack, buried)
        if (gapOf < 0) continue
        const here = into(t, size, r, give < 0)
        if (!here) continue
        // Enough between the compass and a chest for the flag, and the landmarks well apart.
        const flag =
          Math.min(...here.marks.flatMap((m) => here.chests.map((c) => apart(m, c)))) -
          r -
          OUT -
          chestOf(r) -
          40
        const most1 =
          r * 1.1 + Math.min(gapOf, EASY) + Math.min(0, flag) * 0.5 - (end - spread(here)) * 0.02
        if (best && most1 <= best.score) continue
        const barn = barnFor(f, here, size, box, r, slack)
        if (f.blocked && !barn) continue
        const score = most1 - Math.min(gapOf, EASY) + Math.min(gapOf, barn?.room ?? EASY, EASY)
        if (!best || score > best.score)
          best = { score, lay: { ...here, barn: barn?.at ?? null, r, slack, size } }
      }
    }
    if (best) return best.lay
  }
  return null
}
const spread = ({ marks, chests }: Try): number => {
  const all = [...marks, ...chests]
  const wide = (k: 'x' | 'y'): number =>
    Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]))
  return Math.hypot(wide('x'), wide('y'))
}
