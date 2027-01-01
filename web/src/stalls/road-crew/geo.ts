// The pegs of Road Crew and the straight roads over them (specs/stalls/w04-road-crew.md §2): which house a road runs by, and which
// rule two roads keep. All of it is whole numbers of pegs, so nothing is nearly so.
export type Peg = readonly [x: number, y: number]
/** RC-01: the field is so many spaces wide and deep, with a peg at each corner of them. */
export const WIDE = 12
export const DEEP = 6

export type Hue = 'Red' | 'Blue' | 'Yellow' | 'Green' | 'Purple' | 'Bridge'
/** A line goes on both ways, a ray only from its start `a` on through `b`, and the bridge stops at `a` and at `b`. */
export type Sort = 'line' | 'ray' | 'bridge'
export interface Road {
  readonly hue: Hue
  readonly sort: Sort
  readonly built: boolean
  readonly a: Peg
  readonly b: Peg
}
/** What two roads have to be to each other. `joins` is the bridge's own, and has a road at either end. */
export type Bond = 'beside' | 'square' | 'narrow' | 'wide' | 'joins'
export interface Rule {
  readonly is: Bond
  /** The road that it is about, by its place among the roads, and the one that it is held against. */
  readonly who: number
  readonly to: number
  /** `joins`: the road at its other end. */
  readonly and?: number
}
export interface River {
  readonly a: Peg
  readonly b: Peg
}

export const same = ([x, y]: Peg, [u, v]: Peg): boolean => x === u && y === v
export const inField = ([x, y]: Peg): boolean => x >= 0 && x <= WIDE && y >= 0 && y <= DEEP
/** All the pegs of the field that are so. */
export const pegsIn = (so: (p: Peg) => boolean): readonly Peg[] =>
  Array.from({ length: (WIDE + 1) * (DEEP + 1) }, (_, i): Peg => [
    i % (WIDE + 1),
    Math.floor(i / (WIDE + 1)),
  ]).filter(so)
export const way = ({ a, b }: Pick<Road, 'a' | 'b'>): Peg => [b[0] - a[0], b[1] - a[1]]
const cross = ([x, y]: Peg, [u, v]: Peg): number => x * v - y * u
const dot = ([x, y]: Peg, [u, v]: Peg): number => x * u + y * v
const from = (p: Peg, q: Peg): Peg => [q[0] - p[0], q[1] - p[1]]
/** How long it is from one peg to another, in spaces. */
export const far = (p: Peg, q: Peg): number => Math.hypot(q[0] - p[0], q[1] - p[1])

/** Whether the road runs over a peg: for ever, one way for ever, or only between its two ends. */
export function runsOver(r: Road, p: Peg): boolean {
  const [u, v] = [way(r), from(r.a, p)]
  if (cross(u, v) !== 0) return false
  if (r.sort === 'line') return true
  const along = dot(u, v)
  return along >= 0 && (r.sort === 'ray' || along <= dot(u, u))
}
/** Where two roads cross, in spaces, or null where they don't. A road that starts on another is there as well. */
export function meets(r: Road, s: Road): Peg | null {
  const [u, v] = [way(r), way(s)]
  const d = cross(u, v)
  if (d === 0) return null
  const w = from(r.a, s.a)
  const [t, k] = [cross(w, v) / d, cross(w, u) / d]
  const on = (x: number, { sort }: Road): boolean =>
    sort === 'line' || (x >= -1e-9 && (sort === 'ray' || x <= 1 + 1e-9))
  return on(t, r) && on(k, s) ? [r.a[0] + u[0] * t, r.a[1] + u[1] * t] : null
}
/** The corner between two roads that start at one place, in degrees. */
export const corner = (r: Road, s: Road): number =>
  (Math.atan2(Math.abs(cross(way(r), way(s))), dot(way(r), way(s))) * 180) / Math.PI

/** How much of the field is seen, in spaces: from its first corner to its last. */
export interface Sight {
  readonly from: Peg
  readonly to: Peg
}
const sees = ({ from: [x, y], to: [u, v] }: Sight, [a, b]: Peg): boolean =>
  a >= x && a <= u && b >= y && b <= v
/** `sight`: two roads only cross where that is seen. */
export function keeps(
  roads: readonly Road[],
  { is, who, to, and }: Rule,
  sight: Sight | null = null,
): boolean {
  const [r, s] = [roads[who], roads[to]]
  if (!r || !s) return false
  const [u, v] = [way(r), way(s)]
  switch (is) {
    case 'beside':
      // One right on top of the other isn't beside it.
      return cross(u, v) === 0 && cross(u, from(r.a, s.a)) !== 0
    case 'square': {
      const c = dot(u, v) === 0 ? meets(r, s) : null
      return c !== null && (!sight || sees(sight, c))
    }
    case 'narrow':
      return dot(u, v) > 0 && cross(u, v) !== 0
    case 'wide':
      return dot(u, v) < 0 && cross(u, v) !== 0
    case 'joins': {
      const t = and === undefined ? undefined : roads[and]
      if (!t) return false
      return (runsOver(s, r.a) && runsOver(t, r.b)) || (runsOver(t, r.a) && runsOver(s, r.b))
    }
  }
}

/** How far the river reaches to either side of its middle, in spaces. */
export const BANK = 0.62
const off = ({ a, b }: River, p: Peg): number => Math.abs(cross(from(a, b), from(a, p))) / far(a, b)
/** RC-18: a peg in the water: a house there stands on a rock, and no bridge ends there. */
export const wet = (river: River | null, p: Peg): boolean => river !== null && off(river, p) < BANK
/** Which bank a peg is on. */
export const bank = ({ a, b }: River, p: Peg): number => Math.sign(cross(from(a, b), from(a, p)))
/** Whether a road goes into the river anywhere. */
export function floods(river: River | null, r: Road): boolean {
  if (!river) return false
  const u = way(r)
  const d = cross(from(river.a, river.b), u)
  if (d === 0) return off(river, r.a) < BANK
  if (r.sort === 'line') return true
  // A ray goes into it when it starts in it, or goes toward it.
  return wet(river, r.a) || Math.sign(d) !== bank(river, r.a)
}
