// Pigeon pizza's rules (specs/games/w04-hearthbake.md HG-702 to HG-707), with no screen. The pizza is the circle of radius 1
// round (0, 0); y runs down, as on a screen. Every share is the slice's true part of the pizza, never a guess.

/** A straight cut right across: the points p with p · (-sin a, cos a) = d. `a` is in [0, π). */
export interface Cut {
  readonly a: number
  readonly d: number
}
export interface Point {
  readonly x: number
  readonly y: number
}
/** One corner of a slice; `arc` says that the edge from here to the next corner is crust. */
interface Corner extends Point {
  readonly arc: boolean
}
export interface Slice {
  readonly corners: readonly Corner[]
  /** Its part of the pizza. */
  readonly share: number
  readonly middle: Point
}

export const MOST_CUTS = 4
export const PIGEONS = 4
/** HG-702: how near counts as nearly. */
const NEAR = 0.06
const TURN = (4 * Math.PI) / 180
/** HG-702: a cut shorter than half the radius isn't made. */
const FAR = Math.sqrt(1 - 0.25 ** 2)
/** HG-705: how close two pigeons' shares are to be the same, in pizzas. */
const SAME = 0.02

function line(a: number, d: number): Cut {
  let turn = a % (2 * Math.PI)
  if (turn < 0) turn += 2 * Math.PI
  const over = turn >= Math.PI - 1e-12
  if (over) turn = Math.max(0, turn - Math.PI)
  // A hair short of a whole turn, taken off a half: the same line as no turn at all.
  return turn >= Math.PI - 1e-12 ? { a: 0, d } : { a: turn, d: over ? -d : d }
}
/** How far a cut has to turn to lie along another, at most a quarter turn either way, and that other's d seen from it. */
function between(from: Cut, to: Cut): { turn: number; d: number } {
  const t = to.a - from.a
  if (t > Math.PI / 2) return { turn: t - Math.PI, d: -to.d }
  if (t <= -Math.PI / 2) return { turn: t + Math.PI, d: -to.d }
  return { turn: t, d: to.d }
}

/** The line through two points, or null where they are too close to say. */
export function through(p: Point, q: Point): Cut | null {
  const [x, y] = [q.x - p.x, q.y - p.y]
  const far = Math.hypot(x, y)
  if (far < 0.05) return null
  return line(Math.atan2(y, x), (x * p.y - y * p.x) / far)
}

/** HG-702: the places a cut can end at from a keyboard, 15 degrees apart, clockwise from the right-hand edge. */
export const MARKS = 24
export const markAt = (k: number): Point => at((k * 2 * Math.PI) / MARKS)
/** The same place as a clock says it. */
export function clock(k: number): string {
  const hour = (3 + Math.floor((((k % MARKS) + MARKS) % MARKS) / 2)) % 12 || 12
  return k % 2 ? `half past ${String(hour)}` : `${String(hour)} o'clock`
}

/** HG-702: the line a swipe lies on, or null where it never came to the pizza. */
export function swiped(p: Point, q: Point): Cut | null {
  const [x, y] = [q.x - p.x, q.y - p.y]
  const t = Math.min(1, Math.max(0, -(p.x * x + p.y * y) / (x * x + y * y || 1)))
  return Math.hypot(p.x + x * t, p.y + y * t) > 1.1 ? null : through(p, q)
}

/** HG-702: the cut as it is really made: straightened, or null where it is too short or already there. */
export function straighten(raw: Cut, made: readonly Cut[]): Cut | null {
  if (made.length >= MOST_CUTS || Math.abs(raw.d) > FAR) return null
  const known = (cut: Cut): boolean =>
    made.some((m) => {
      const to = between(cut, m)
      return Math.abs(to.turn) < TURN && Math.abs(to.d - cut.d) < NEAR
    })
  let cut = Math.abs(raw.d) < NEAR ? { ...raw, d: 0 } : raw
  // The nearest of the good angles to a cut already made; of two equally near, the later cut's.
  let best = 0
  let near = TURN
  for (const m of made)
    for (const eighth of [1, 2, 3]) {
      const { turn } = between(cut, line(m.a + (eighth * Math.PI) / 4, 0))
      if (Math.abs(turn) <= near + 1e-9) {
        near = Math.abs(turn)
        best = turn
      }
    }
  if (best) cut = line(cut.a + best, cut.d * Math.cos(best))
  return known(cut) ? null : cut
}

const side = (cut: Cut, p: Point): number => p.y * Math.cos(cut.a) - p.x * Math.sin(cut.a) - cut.d
const at = (t: number): Point => ({ x: Math.cos(t), y: Math.sin(t) })
/** The angle an arc runs through, from one corner to the next, the way the angles grow. */
function sweep(p: Point, q: Point): number {
  const t = Math.atan2(q.y, q.x) - Math.atan2(p.y, p.x)
  return t < 0 ? t + 2 * Math.PI : t
}
const HALF = (p: Point, q: Point, arc: boolean): Point =>
  arc ? at(Math.atan2(p.y, p.x) + sweep(p, q) / 2) : { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }

/** The part of a slice on one side of a cut. A slice bulges everywhere, so what is left is one piece. */
function keep(corners: readonly Corner[], cut: Cut, sign: 1 | -1): Corner[] {
  const parts: { from: Point; to: Point; arc: boolean }[] = []
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length] ?? p
    const stops: Point[] = [p]
    if (p.arc) {
      const start = Math.atan2(p.y, p.x)
      const all = sweep(p, q)
      const normal = cut.a + Math.PI / 2
      const open = Math.acos(Math.max(-1, Math.min(1, cut.d)))
      const hits = [normal - open, normal + open]
        .map((t) => (((t - start) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI))
        .filter((t) => t > 1e-9 && t < all - 1e-9)
        .sort((a, b) => a - b)
      stops.push(...hits.map((t) => at(start + t)))
    } else {
      const [u, v] = [side(cut, p), side(cut, q)]
      if (u * v < 0 && Math.abs(u) > 1e-9 && Math.abs(v) > 1e-9) {
        const t = u / (u - v)
        stops.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
      }
    }
    stops.push(q)
    for (let k = 0; k + 1 < stops.length; k++) {
      const [from, to] = [stops[k], stops[k + 1]]
      if (from && to && side(cut, HALF(from, to, p.arc)) * sign > 1e-9)
        parts.push({ from, to, arc: p.arc })
    }
  })
  // Where one part doesn't run on into the next, the cut itself closes the gap.
  const out: Corner[] = []
  parts.forEach((part, i) => {
    out.push({ ...part.from, arc: part.arc })
    const next = parts[(i + 1) % parts.length]
    if (next && Math.hypot(next.from.x - part.to.x, next.from.y - part.to.y) > 1e-9)
      out.push({ ...part.to, arc: false })
  })
  return out
}

function measure(corners: readonly Corner[]): Slice {
  let area = 0
  let x = 0
  let y = 0
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length] ?? p
    const cross = p.x * q.y - q.x * p.y
    area += cross / 2
    x += ((p.x + q.x) * cross) / 6
    y += ((p.y + q.y) * cross) / 6
    if (p.arc) {
      const t = sweep(p, q)
      const extra = (t - Math.sin(t)) / 2
      const m = HALF(p, q, true)
      const out = (4 * Math.sin(t / 2) ** 3) / (3 * (t - Math.sin(t)) || 1)
      area += extra
      x += m.x * out * extra
      y += m.y * out * extra
    }
  })
  return { corners, share: area / Math.PI, middle: { x: x / area, y: y / area } }
}

/** HG-703: every piece the cuts really make. */
export function slices(cuts: readonly Cut[]): Slice[] {
  let all: Corner[][] = [[0, 1, 2, 3].map((k) => ({ ...at((k * Math.PI) / 2), arc: true }))]
  for (const cut of cuts)
    all = all.flatMap((s) => [keep(s, cut, 1), keep(s, cut, -1)].filter((p) => p.length > 1))
  return all.map(measure).filter((s) => s.share > 1e-9)
}

export interface Meal {
  /** Who takes which slice, in order. */
  readonly bites: readonly { readonly pigeon: number; readonly slice: number }[]
  /** Each pigeon's part of the pizza. */
  readonly eaten: readonly number[]
  /** HG-705: those with the most: too full to fly. */
  readonly full: readonly number[]
  /** All four had the same. */
  readonly dance: boolean
}

/** HG-704: they take turns in a random order, each time the biggest slice left. */
export function serve(shares: readonly number[], random: () => number = Math.random): Meal {
  const order = Array.from({ length: PIGEONS }, (_, i) => ({ i, k: random() }))
    .sort((a, b) => a.k - b.k)
    .map((o) => o.i)
  const left = shares.map((share, slice) => ({ share, slice })).sort((a, b) => b.share - a.share)
  const eaten = Array.from({ length: PIGEONS }, () => 0)
  const bites = left.map(({ share, slice }, turn) => {
    const pigeon = order[turn % PIGEONS] ?? 0
    eaten[pigeon] = (eaten[pigeon] ?? 0) + share
    return { pigeon, slice }
  })
  const most = Math.max(...eaten)
  const full = eaten.flatMap((e, i) => (e >= most - SAME ? [i] : []))
  return { bites, eaten, full, dance: full.length === PIGEONS }
}

// ── what is kept (HG-707) ──
export function write(cuts: readonly Cut[]): string {
  return JSON.stringify({ v: 1, cuts: cuts.map(({ a, d }) => [a, d]) })
}
/** Null where the text is not a pizza this build can read. */
export function read(text: string): Cut[] | null {
  try {
    const o = JSON.parse(text) as { v?: unknown; cuts?: unknown } | null
    if (o?.v !== 1 || !Array.isArray(o.cuts) || o.cuts.length > MOST_CUTS) return null
    return (o.cuts as unknown[]).map((c) => {
      const [a, d] = c as [unknown, unknown]
      if (typeof a !== 'number' || typeof d !== 'number') throw new Error('not a cut')
      if (!(a >= 0 && a < Math.PI && Math.abs(d) <= 1)) throw new Error('not on the pizza')
      return { a, d }
    })
  } catch {
    return null
  }
}
