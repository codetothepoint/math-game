// What stands on Dorothy's rack, what is roped off for the ship and what is written on the page (specs/stalls/w04-ledger-office.md
// §2), with everything a player can do to it. Shelves are counted from the top, the biggest first. Each move gives a new rack, or
// null where it can't be made.
import { all, digits, left, shelves, type Job } from './rounds.ts'

export interface Rack {
  /** How many stand on each shelf, those that go included. */
  readonly n: readonly number[]
  /** How many of them are right of the rope. */
  readonly goes: readonly number[]
  /** The page's digits, null where a wheel is still blank (LO-06). */
  readonly page: readonly (number | null)[]
}
/** LO-05: a shelf's room. */
export const ROOM = 19

export const worth = (many: number, shelf: number): number => 10 ** (many - 1 - shelf)
const count = (of: readonly number[]): number =>
  of.reduce((sum, n, i) => sum + n * worth(of.length, i), 0)
export const stays = (r: Rack): number[] => r.n.map((n, i) => n - (r.goes[i] ?? 0))
export const sent = (r: Rack): number => count(r.goes)
export const kept = (r: Rack): number => count(stays(r))
export const written = (r: Rack): number | null =>
  r.page.includes(null) ? null : count(r.page as readonly number[])

export function freshRack(j: Job): Rack {
  const many = shelves(j)
  const came = digits(j.came, many)
  return {
    n: digits(j.start, many).map((d, i) => d + (came[i] ?? 0)),
    goes: came.map(() => 0),
    page: came.map(() => null),
  }
}
const swap = <T>(list: readonly T[], at: number, v: T): T[] =>
  list.map((x, i) => (i === at ? v : x))

/** LO-03: one that stays bursts into ten on the shelf below. */
export function breakOpen(r: Rack, shelf: number): Rack | null {
  const below = r.n[shelf + 1]
  if (below === undefined || below > 9 || (stays(r)[shelf] ?? 0) < 1) return null
  return { ...r, n: swap(swap(r.n, shelf, (r.n[shelf] ?? 0) - 1), shelf + 1, below + 10) }
}
/** LO-04: ten that stay are tied into one on the shelf above. */
export function strap(r: Rack, shelf: number): Rack | null {
  const above = r.n[shelf - 1]
  if (above === undefined || above >= ROOM || (stays(r)[shelf] ?? 0) < 10) return null
  return { ...r, n: swap(swap(r.n, shelf, (r.n[shelf] ?? 0) - 10), shelf - 1, above + 1) }
}
/** LO-02: so many of a shelf go. */
export function rope(r: Rack, shelf: number, goes: number): Rack | null {
  const to = Math.max(0, Math.min(r.n[shelf] ?? 0, goes))
  return to === r.goes[shelf] ? null : { ...r, goes: swap(r.goes, shelf, to) }
}
/** LO-06: one more or one less. From blank those are 0 and 9. */
export function turn(r: Rack, wheel: number, by: number): Rack {
  const now = r.page[wheel] ?? null
  const to = now === null ? (by > 0 ? by - 1 : 10 + by) : now + by
  return write(r, wheel, ((to % 10) + 10) % 10)
}
export const write = (r: Rack, wheel: number, digit: number): Rack => ({
  ...r,
  page: swap(r.page, wheel, digit),
})
/** LO-07. */
export const ready = (j: Job, r: Rack): boolean =>
  !r.page.includes(null) && (j.want === 0 || r.goes.some((g) => g > 0))

/** The shelf a player has to break open when `shelf` has nothing more to give: the nearest over it with something that stays. */
export function helper(r: Rack, shelf: number): number | null {
  const s = stays(r)
  for (let i = shelf - 1; i >= 0; i--) if ((s[i] ?? 0) > 0 && breakOpen(r, i)) return i
  return null
}

export type Verdict = 'right' | 'short' | 'over' | 'more' | 'fewer'
/** §3: first the ship, against its slip, then the page, against the sum that is written on it (LO-12). */
export function judge(j: Job, r: Rack): Verdict {
  const [went, page, sum] = [sent(r), written(r) ?? 0, left(j)]
  if (went !== j.want) return went < j.want ? 'short' : 'over'
  return page === sum ? 'right' : page > sum ? 'more' : 'fewer'
}

/** What stays, and then again after each ten of it that is tied, from the ones up, until no shelf has ten (LO-15). */
export function tied(r: Rack): {
  readonly racks: readonly Rack[]
  readonly from: readonly number[]
} {
  let now: Rack = { ...r, n: stays(r), goes: r.n.map(() => 0) }
  const racks = [now]
  const from: number[] = []
  for (let i = r.n.length - 1; i > 0; i--)
    while ((now.n[i] ?? 0) > 9) {
      now = {
        ...now,
        n: now.n.map((n, k) => (k === i ? n - 10 : k === i - 1 ? n + 1 : n)),
      }
      racks.push(now)
      from.push(i)
    }
  return { racks, from }
}

/** What was kept of a round, or null where nobody can have made it. */
export function readRack(j: Job, work: unknown): Rack | null {
  if (typeof work !== 'object' || work === null) return null
  const { n, goes, page } = work as Record<keyof Rack, unknown>
  const many = shelves(j)
  const list = (x: unknown, ok: (v: unknown, i: number) => boolean): boolean =>
    Array.isArray(x) && x.length === many && x.every(ok)
  const whole = (v: unknown, most: number): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most
  if (!list(n, (v) => whole(v, ROOM))) return null
  const has = n as readonly number[]
  if (!list(goes, (v, i) => whole(v, j.want ? (has[i] ?? 0) : 0))) return null
  if (!list(page, (v) => v === null || whole(v, 9))) return null
  // Whatever is broken or strapped, there are as many as there were.
  if (count(has) !== all(j)) return null
  return { n: has, goes: goes as number[], page: page as (number | null)[] }
}
