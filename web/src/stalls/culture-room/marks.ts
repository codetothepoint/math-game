// The marks a player plots on the glass (specs/stalls/w09-culture-room.md CR-03, CR-40): one to a notch for each flask, at a
// height that snaps to a halving of what is needed, or to a sixteenth of it. Nothing judges them.
import type { Night } from './rounds.ts'

export interface Mark {
  readonly notch: number
  readonly value: number
}
export type Marks = readonly Mark[]

/** The lowest halving a mark can stand at: the ladder's lowest rung, or six halvings down, in two decimals at most. */
const lowest = (n: Night): number => {
  if (n.ladder) return n.ladder.first + n.ladder.rungs - 1
  let k = 0
  while (k < 6 && Number.isInteger((n.need / 2 ** (k + 1)) * 4)) k++
  return k
}
/** Every height a mark can have, from the highest: what is needed twice over, down through sixteenths, and then halvings. */
export function heights(n: Night): readonly number[] {
  const all = new Set<number>()
  for (let i = 32; i >= 3; i--) all.add((n.need * i) / 16)
  for (let k = 3; k <= lowest(n); k++) all.add(n.need / 2 ** k)
  return [...all].sort((a, b) => b - a)
}
export const isHalving = (n: Night, v: number): boolean => Number.isInteger(Math.log2(n.need / v))

/** Halvings this close together on the glass are as far apart as this for a finger, in dp. */
const APART = 11
/** A halving takes hold of a finger this near, in dp. */
const PULL = 9
/**
 * Where each halving is for a finger, in dp over the bottom line, where `u` is the dp to one million. It is where it is
 * drawn, until they come too close together to tell apart: from there each is a fixed way lower, on under the bottom line.
 */
export function reachOf(n: Night, u: number): ReadonlyMap<number, number> {
  const out = new Map<number, number>([[n.need * 2, n.need * 2 * u]])
  let last = Infinity
  for (let k = 0; k <= lowest(n); k++) {
    const v = n.need / 2 ** k
    last = Math.min(v * u, last - APART)
    out.set(v, last)
  }
  return out
}
/** Where a height is for a finger. */
export const reach = (n: Night, u: number, v: number): number => reachOf(n, u).get(v) ?? v * u
/** The height for a finger `up` dp over the bottom line. */
export function snap(n: Night, u: number, up: number): number {
  const halves = [...reachOf(n, u)]
  const [value, at] = halves.reduce((a, b) => (Math.abs(b[1] - up) < Math.abs(a[1] - up) ? b : a))
  if (Math.abs(at - up) <= PULL || up < ((n.need * 3) / 16) * u) return value
  return heights(n)
    .filter((v) => v >= (n.need * 3) / 16)
    .reduce((a, b) => (Math.abs(b * u - up) < Math.abs(a * u - up) ? b : a))
}
/** CR-58: the next height up or down, or the next halving. From nothing it starts at what is needed. */
export function step(n: Night, from: number | null, by: 1 | -1, halving = false): number {
  if (from === null) return n.need
  const all = halving ? heights(n).filter((v) => isHalving(n, v)) : heights(n)
  const next = by > 0 ? all.findLast((v) => v > from) : all.find((v) => v < from)
  return next ?? from
}

export const markAt = (marks: Marks, notch: number): Mark | null =>
  marks.find((m) => m.notch === notch) ?? null
/** With this one in its place, or, where `value` is null, without one there. */
export const withMark = (marks: Marks, notch: number, value: number | null): Marks =>
  [
    ...marks.filter((m) => m.notch !== notch),
    ...(value === null ? [] : [Object.freeze({ notch, value })]),
  ].sort((a, b) => a.notch - b.notch)
