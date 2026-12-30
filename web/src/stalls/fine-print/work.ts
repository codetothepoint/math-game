// What the player has made of a round, as it is kept (specs/stalls/w09-fine-print.md FP-03, specs/stalls/w04-octus-shops.md SH-50):
// the extras crossed off, in the order they were. What is kept may be anything at all, so everything is checked.
import { judge, partsOf } from './bill.ts'
import type { Bill, ExtraId } from './rounds.ts'

export interface Work {
  /** Whose it is: many bills have a haul-away, so an extra's name alone doesn't say. */
  readonly round: string
  /** The one crossed off first is first. */
  readonly off: readonly ExtraId[]
}

export const fresh = (bill: Bill): Work => ({ round: bill.id, off: [] })

/** FP-03: crosses an extra off, or brings it back. With as many off as there may be, the one crossed off first comes back. */
export function tap(bill: Bill, work: Work, part: ExtraId): Work {
  if (!partsOf(bill).includes(part)) return work
  if (work.off.includes(part)) return { ...work, off: work.off.filter((p) => p !== part) }
  return { ...work, off: [...work.off, part].slice(-bill.cut) }
}
export const ready = (bill: Bill, work: Work): boolean => work.off.length === bill.cut
export const isRight = (bill: Bill, work: Work): boolean =>
  ready(bill, work) && judge(bill, work.off) === 'right'

/** HS-12: what Again starts with: the bill as it was left, and from the start where it was right. */
export const again = (bill: Bill, work: Work): Work | null => (isRight(bill, work) ? null : work)

export function restore(bill: Bill, x: unknown): Work {
  const start = fresh(bill)
  if (typeof x !== 'object' || x === null) return start
  const { round, off } = x as { readonly round?: unknown; readonly off?: unknown }
  if (round !== bill.id || !Array.isArray(off)) return start
  const kept = off as readonly unknown[]
  const mine = kept.flatMap((v) => partsOf(bill).filter((p) => p === v))
  const good = mine.length === kept.length && mine.length <= bill.cut
  return good && new Set(mine).size === mine.length ? { round, off: mine } : start
}
