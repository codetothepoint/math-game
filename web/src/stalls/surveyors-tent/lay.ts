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
export const markOf = (r: number): number => Math.max(r < 60 ? 22.5 : 27, Math.min(62, r * 0.4))
export const chestOf = (r: number): number => Math.max(28, Math.min(50, r * 0.4))
export const barnSize = (w: number, h: number): readonly [number, number] =>
  w < 290
    ? [50, 43]
    : Math.min(w, h) < 300 || w < 360
      ? [58, 50]
      : Math.min(w, h) < 600
        ? [72, 62]
        : [100, 86]

/** How big the dog and the finds are: as drawn at 1. */
export const bigOf = (r: number): number => Math.max(0.72, Math.min(1.5, r / 76))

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
function* tries(
  f: Find,
  far: readonly number[],
  /** Whether so much of it has its room, so that nothing is added to what can't be. */
  may: (marks: readonly Spot[], chests: readonly Spot[]) => boolean,
): Generator<Try> {
  const all = <T>(make: (d: number) => T): T[] => far.map(make)
  const only = <T extends Spot>(spots: readonly T[], chest: Spot): T[] =>
    spots.filter((m) => may([m], [chest]))
  const to = (m: number, c: number): number => f.marks[m]?.to[c] ?? 0
  const o: Spot = { x: 0, y: 0 }
  /** From a chest back to where a landmark has to be. */
  const back = (c: Spot, deg: number, d: number): Spot => along(c, deg + 180, d)
  if (f.job === 'dig')
    for (const a of far)
      for (const b of far)
        yield { marks: [back(o, to(0, 0), a), back(o, to(1, 0), b)], chests: [o] }
  else if (f.job === 'write') {
    const [one, two, three] = [0, 1, 2].map((m) =>
      only(
        all((d) => back(o, to(m, 0), d)),
        o,
      ),
    ) as [Spot[], Spot[], Spot[]]
    for (const a of one)
      for (const b of two) {
        if (!may([a, b], [o])) continue
        for (const c of three) yield { marks: [a, b, c], chests: [o] }
      }
  } else if (f.job === 'both') {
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
        if (!may([m, at], [o, next])) continue
        const seen = off === 0 ? next : o
        for (const c of far) {
          const marks: Spot[] = []
          marks[line] = m
          marks[two] = at
          marks[shut] = back(seen, to(shut, 1 - off), c)
          yield { marks, chests: [o, next] }
        }
      }
  } else {
    const others = only(
      all((d) => back(o, to(1, 0), d)),
      o,
    )
    const lasts = all((d) => back(o, to(2, 1), d))
    for (const m of only(
      all((d) => back(o, to(0, 0), d)),
      o,
    ))
      for (const c of far) {
        const two = along(m, to(0, 1), c)
        if (!may([m], [o, two])) continue
        const third = lasts
          .map((l) => ({ x: l.x + two.x, y: l.y + two.y }))
          .filter((l) => may([m, l], [o, two]))
        if (third.length === 0) continue
        for (const b of others) {
          if (!may([m, b], [o, two])) continue
          for (const l of third) yield { marks: [m, b, l], chests: [o, two] }
        }
      }
  }
}

/** The room there is in the tightest place, over what there has to be: less than 0 and it doesn't go. */
function room(
  marks: readonly Spot[],
  chests: readonly Spot[],
  r: number,
  slack: number,
  buried: boolean,
): number {
  let least = Infinity
  const [mark, chest] = [r + OUT + markOf(r) + 2 - slack, chestOf(r)]
  const sees = r + OUT + (buried ? 14 : chest) - slack
  for (let i = 0; i < marks.length; i++) {
    const a = marks[i] as Spot
    for (let j = i + 1; j < marks.length; j++)
      least = Math.min(least, apart(a, marks[j] as Spot) - mark)
    for (const c of chests) least = Math.min(least, apart(a, c) - sees)
    if (least < 0) return -1
  }
  const [c, d] = chests
  if (c && d) least = Math.min(least, apart(c, d) - chest * 2 - 14 + slack)
  return least
}
/** How far all of it has to be moved to be in the field, or null where it is too big for that. */
function shift(
  marks: readonly Spot[],
  chests: readonly Spot[],
  [w, h]: readonly [number, number],
  r: number,
  tall: boolean,
): Spot | null {
  const edge = r + OUT + 4
  const chest = chestOf(r)
  // Over a chest there is room for whoever stands beside it.
  const over = Math.max(chest + 6, tall ? 64 * bigOf(r) + 4 : 0)
  let [x0, x1, y0, y1] = [-Infinity, Infinity, -Infinity, Infinity]
  for (const p of marks) {
    x0 = Math.max(x0, edge - p.x)
    x1 = Math.min(x1, w - edge - p.x)
    y0 = Math.max(y0, edge - p.y)
    y1 = Math.min(y1, h - edge - p.y)
  }
  for (const p of chests) {
    x0 = Math.max(x0, chest + 6 - p.x)
    x1 = Math.min(x1, w - chest - 4 - p.x)
    y0 = Math.max(y0, over - p.y)
    y1 = Math.min(y1, h - chest - 4 - p.y)
  }
  return x0 > x1 || y0 > y1 ? null : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }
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
      const may = (marks: readonly Spot[], chests: readonly Spot[]): boolean =>
        shift(marks, chests, size, r, give < 0) !== null &&
        room(marks, chests, r, slack, buried) >= 0
      for (const t of tries(f, far, may)) {
        const by = shift(t.marks, t.chests, size, r, give < 0)
        if (!by) continue
        const gapOf = room(t.marks, t.chests, r, slack, buried)
        if (gapOf < 0) continue
        const move = (p: Spot): Spot => ({ x: p.x + by.x, y: p.y + by.y })
        const here: Try = { marks: t.marks.map(move), chests: t.chests.map(move) }
        // Enough between the compass and a chest for the handle, and the landmarks well apart.
        const handle =
          Math.min(...here.marks.flatMap((m) => here.chests.map((c) => apart(m, c)))) -
          r -
          OUT -
          chestOf(r) -
          40
        const most1 =
          r * 1.1 + Math.min(gapOf, EASY) + Math.min(0, handle) * 0.5 - (end - spread(here)) * 0.02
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
