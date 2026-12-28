// What the player has made in Town Hall Errands, as plain data: which tags are in the machine, the steps it has done, and what
// stands on the order (specs/stalls/w04-town-hall-errands.md TE-02 to TE-07).
import { OPS, sum, type Answer, type Errand, type Line, type Op } from './rounds.ts'

/** How an answer is read: as it is, only the full ones, one more, or just what is left over (TE-06). */
export type Read = 'open' | 'full' | 'more' | 'rest'
export interface Work {
  /** The tag the first step began with; after that every step begins with the answer before it. */
  readonly first: number | null
  readonly steps: readonly (readonly [op: Op, tag: number])[]
  /** The tags in the slots. With an answer standing in the left one, `left` is null. */
  readonly left: number | null
  readonly right: number | null
  /** What the order has: nothing, an answer with its three readings open, or a number. */
  readonly hung: Read | null
}
export const NOTHING: Work = { first: null, steps: [], left: null, right: null, hung: null }

export interface Done {
  readonly lines: readonly Line[]
  readonly answer: Answer | null
}
/** The steps worked out, or null where they can't have been done. */
export function done(e: Errand, w: Work): Done | null {
  const lines: Line[] = []
  let now: Answer | null = null
  for (const [i, [op, t]] of w.steps.entries()) {
    const a: Answer | null = i ? now : { n: e.tags[w.first ?? -1]?.n ?? -1, rest: 0 }
    const b = e.tags[t]?.n
    if (!a || a.n < 0 || b === undefined) return null
    const to = sum(a, op, b)
    if (!to) return null
    lines.push({ a: a.n, op, b, to })
    now = to
  }
  return { lines, answer: now }
}
export const used = (w: Work): number[] => [
  ...(w.steps.length && w.first !== null ? [w.first] : []),
  ...w.steps.map(([, t]) => t),
]
/** The number on the order, if it has one. */
export function numberOf(w: Work, a: Answer | null): number | null {
  if (!a || !w.hung || w.hung === 'open') return null
  return w.hung === 'more' ? a.n + 1 : w.hung === 'rest' ? a.rest : a.n
}

/** Whatever was kept back to what a player can have made in this round, or null (BK-90). */
export function read(x: unknown, e: Errand): Work | null {
  if (typeof x !== 'object' || x === null) return null
  const { first, steps, left, right, hung } = x as Record<string, unknown>
  const tag = (t: unknown): t is number =>
    typeof t === 'number' && Number.isInteger(t) && t >= 0 && t < e.tags.length
  const slot = (t: unknown): t is number | null => t === null || tag(t)
  if (!slot(first) || !slot(left) || !slot(right) || !Array.isArray(steps)) return null
  const all = steps as unknown[]
  const fine = all.every(
    (s) => Array.isArray(s) && s.length === 2 && OPS.some((o) => o === s[0]) && tag(s[1]),
  )
  if (!fine || (first === null) !== (all.length === 0)) return null
  const w: Work = {
    first,
    steps: all as (readonly [Op, number])[],
    left,
    right,
    hung: (['open', 'full', 'more', 'rest'] as const).find((r) => r === hung) ?? null,
  }
  const each = [...used(w), left, right].filter((t) => t !== null)
  if (new Set(each).size !== each.length || (all.length > 0 && left !== null)) return null
  const at = done(e, w)
  if (!at) return null
  if (w.hung && !at.answer) return null
  return w.hung && w.hung !== 'full' && !at.answer?.rest ? null : w
}
