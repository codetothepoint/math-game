// What the player has made and has in hand, and how the strings lie when nobody holds them (specs/stalls/w04-surveyors-tent.md SV-02, SV-13).
import type { Point } from '../../town-games/stage.ts'
import { crossings, GRIP, gripAt, reach, slack, toEdge } from './field.ts'
import { along, OUT, type Spot } from './lay.ts'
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
    const taken: Spot[] = crossings(p, at).map((s) => s.at)
    const all = f.marks.map((_, i): Way => {
      const d = at[i] ?? null
      const way: Way =
        d === null
          ? (loose(p, f)[i] ?? { deg: 0, out: 0, reach: 0 })
          : { deg: d, out: gripAt(p, i, d, taken), reach: reach(p, i, d).far }
      if (pulls(f, i)) taken.push(along(p.marks[i] ?? { x: 0, y: 0 }, way.deg, way.out))
      return way
    })
    rest = { p, key, all }
    return all
  }
}
