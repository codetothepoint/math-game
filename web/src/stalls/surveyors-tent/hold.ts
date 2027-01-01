// What the player has made and has in hand, and how the strings lie when nobody holds them (specs/stalls/w04-surveyors-tent.md SV-02, SV-13).
import type { Point } from '../../town-games/stage.ts'
import { crossings, GRIP, gripAt, reach, slack, toEdge } from './field.ts'
import { along, apart, OUT, type Spot } from './lay.ts'
import type { Plan } from './plan.ts'
import { pulls, STEP, writes, type Find, type Work } from './rounds.ts'

/** What was kept, if it is something this round can have (SH-50). */
export function read(was: unknown, f: Find): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { at: a, wrote: b } = was as Record<string, unknown>
  const step = STEP[f.level]
  const ok = (x: unknown, may: (i: number) => boolean): x is (number | null)[] =>
    Array.isArray(x) &&
    x.length === f.marks.length &&
    x.every(
      (d: unknown, i) =>
        d === null ||
        (may(i) &&
          typeof d === 'number' &&
          Number.isInteger(d) &&
          d >= 0 &&
          d < 360 &&
          d % step === 0),
    )
  return ok(a, (i) => pulls(f, i)) && ok(b, (i) => writes(f, i))
    ? { at: [...a], wrote: [...b] }
    : null
}

/** What a finger has in hand. */
export type Held =
  | {
      readonly what: 'string'
      readonly i: number
      /** From the finger's direction to the string's: none, where the compass itself was touched. */
      readonly by: number
      readonly start: Point
      readonly was: Work
      /** It came down on the compass: a tap there points the string. */
      readonly dialed: boolean
      at: Point
      moved: boolean
      /** Where it really is, between two places where it can stay. */
      deg: number
      far: number
    }
  | { readonly what: 'key'; readonly way: -1 | 1; readonly i: number; since: number; ran: boolean }
  | {
      readonly what: 'wheel'
      readonly i: number
      readonly from: number
      readonly start: Point
      readonly was: Work
      by: number
    }
  | { readonly what: 'mark'; readonly i: number }

/** A string as it is drawn: which way, how far out its handle is, and how far it runs. */
export interface Way {
  deg: number
  out: number
  reach: number
}

/** Where every string is when nobody holds it. No handle lies over another. */
export function makeRests(): (p: Plan, f: Find, at: readonly (number | null)[]) => readonly Way[] {
  let laidOut: { p: Plan; all: readonly Way[] } | null = null
  let rest: { p: Plan; key: string; all: readonly Way[] } | null = null
  /** How every string lies before it is pulled. */
  const loose = (p: Plan, f: Find): readonly Way[] => {
    if (laidOut?.p === p) return laidOut.all
    const taken: Spot[] = []
    const all = f.marks.map((_, i) => {
      const from = p.marks[i] ?? { x: 0, y: 0 }
      const deg = pulls(f, i) ? slack(p, i, taken) : 0
      const out = Math.min(p.r + OUT + GRIP + 7, toEdge(from, deg, p.field, GRIP + 5))
      if (pulls(f, i)) taken.push(along(from, deg, out))
      return { deg, out, reach: out }
    })
    laidOut = { p, all }
    return all
  }
  return (p, f, at) => {
    const key = at.join()
    if (rest?.p === p && rest.key === key) return rest.all
    const spotOf = (i: number, way: Way): Spot =>
      along(p.marks[i] ?? { x: 0, y: 0 }, way.deg, way.out)
    const taken: Spot[] = crossings(p, at).map((s) => s.at)
    const crossed = taken.length
    // Those that nobody has pulled stay where they are, but for a place where strings cross, and the others make room for them.
    const still = loose(p, f).map((way, i): Way => {
      if (!pulls(f, i) || typeof at[i] === 'number') return way
      const on = taken.slice(0, crossed).some((s) => apart(s, spotOf(i, way)) < GRIP + 18)
      const out = on ? gripAt(p, i, way.deg, taken) : way.out
      const now = { deg: way.deg, out, reach: out }
      taken.push(spotOf(i, now))
      return now
    })
    /** Those that are pulled, one after another, and how close any two handles come. */
    const inTurn = (order: readonly number[]): { all: readonly Way[]; least: number } => {
      const all = [...still]
      const held = taken.slice(crossed)
      let least = Infinity
      for (const i of order) {
        const d = at[i]
        if (typeof d !== 'number') continue
        const out = gripAt(p, i, d, [...taken.slice(0, crossed), ...held])
        const now = { deg: d, out, reach: reach(p, i, d).far }
        const spot = spotOf(i, now)
        least = Math.min(least, ...held.map((h) => apart(h, spot)))
        held.push(spot)
        all[i] = now
      }
      return { all, least }
    }
    const order = [...still.keys()]
    const one = inTurn(order)
    // Where the last of them has no room left, the other way round may have.
    const two = one.least < GRIP * 2 ? inTurn(order.reverse()) : one
    const { all } = two.least > one.least ? two : one
    rest = { p, key, all }
    return all
  }
}
