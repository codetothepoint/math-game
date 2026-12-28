// The curve of level 4 (specs/stalls/w09-vine-wall.md VW-23, VW-28): through the five dots, smooth, and always upward. Between
// two dots it is two arcs of a parabola that meet in the middle, so how steep it is goes in straight lines from each dot to the
// middle and on to the next. So where the whole curve is steepest or flattest is always at a dot or in a middle, and is known
// exactly. It has to lie between the two dots that are right, or the picture would say something else than the squares do.
import type { Dot } from './rounds.ts'

/** A fraction of whole numbers, its bottom more than 0. These stay far under what a computer counts exactly. */
interface Part {
  readonly n: number
  readonly d: number
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const part = (n: number, d: number): Part => {
  const g = gcd(Math.abs(n), d)
  return { n: n / g, d: d / g }
}
const plus = (a: Part, b: Part): Part => part(a.n * b.d + b.n * a.d, a.d * b.d)
const half = (a: Part): Part => part(a.n, a.d * 2)
const less = (a: Part, b: Part): Part => plus(a, { n: -b.n, d: b.d })
const more = (a: Part, b: Part): boolean => a.n * b.d > b.n * a.d
const value = (a: Part): number => a.n / a.d

interface Slopes {
  /** At each dot. */
  readonly at: readonly Part[]
  /** Halfway along between each two. */
  readonly mid: readonly Part[]
}
function slopes(dots: readonly Dot[]): Slopes {
  const straight = dots.slice(1).map((b, i) => {
    const a = dots[i] ?? b
    return part(b.up - a.up, b.along - a.along)
  })
  // Two slopes' harmonic mean is less than twice the flatter one, which keeps every middle above 0, so it never dips.
  const at = dots.map((_, i) => {
    const [a, b] = [straight[i - 1] ?? straight[i], straight[i] ?? straight[i - 1]]
    if (!a || !b) throw new Error('a curve needs two dots')
    return part(2 * a.n * b.n, a.n * b.d + b.n * a.d)
  })
  const mid = straight.map((s, i) => {
    const [a = s, b = s] = [at[i], at[i + 1]]
    return less(plus(s, s), half(plus(a, b)))
  })
  return { at, mid }
}

/**
 * VW-28: whether the very steepest place of the curve (or the flattest) is between dots `i` and `i + 1`, by a tenth at least
 * over the middle of any other two.
 */
export function peaksIn(dots: readonly Dot[], i: number, ask: 'steepest' | 'flattest'): boolean {
  const { at, mid } = slopes(dots)
  const mine = mid[i]
  if (!mine) return false
  const over = (a: Part, b: Part): boolean => (ask === 'steepest' ? more(a, b) : more(b, a))
  const tenth = (a: Part): Part =>
    ask === 'steepest' ? part(a.n * 11, a.d * 10) : part(a.n * 10, a.d * 11)
  return at.every((s) => over(mine, s)) && mid.every((s, k) => k === i || !over(tenth(s), mine))
}

/** One arc of it, just as SVG's `Q` and canvas's `quadraticCurveTo` draw it, in squares from the grid's lower left corner. */
export interface Arc {
  readonly from: Dot
  readonly by: Dot
  readonly to: Dot
}
export function arcsOf(dots: readonly Dot[]): readonly Arc[] {
  const { at, mid } = slopes(dots)
  return dots.slice(1).flatMap((b, i) => {
    const a = dots[i] ?? b
    const [start = 0, end = 0, middle = 0] = [at[i], at[i + 1], mid[i]].map((v) =>
      v ? value(v) : 0,
    )
    const quarter = (b.along - a.along) / 4
    const by = { along: a.along + quarter, up: a.up + start * quarter }
    const to = { along: a.along + 2 * quarter, up: by.up + middle * quarter }
    const on = { along: b.along - quarter, up: b.up - end * quarter }
    return [
      { from: a, by, to },
      { from: to, by: on, to: b },
    ]
  })
}
/** The same as points, `each` to an arc, every dot among them just where it is. */
export function pointsOf(dots: readonly Dot[], each = 8): readonly Dot[] {
  const arcs = arcsOf(dots)
  const on = ({ from, by, to }: Arc, t: number): Dot => {
    const at = (a: number, b: number, c: number): number =>
      t === 1 ? c : a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t
    return { along: at(from.along, by.along, to.along), up: at(from.up, by.up, to.up) }
  }
  const [first] = dots
  if (!first) return []
  return [
    first,
    ...arcs.flatMap((arc) => Array.from({ length: each }, (_, k) => on(arc, (k + 1) / each))),
  ]
}
