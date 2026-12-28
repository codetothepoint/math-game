// What the player has made of a round, as it is kept (specs/stalls/w09-vine-wall.md VW-02, specs/stalls/w04-octus-shops.md SH-50):
// which photos have a pin, in the order they were put in. What is kept may be anything at all.
import { DAYS, isRight } from './average.ts'
import type { Vine } from './rounds.ts'

export interface Work {
  /** The round it belongs to, so that no other round's pins are ever taken for its own. */
  readonly round: string
  /** Oldest first. */
  readonly pins: readonly number[]
}
/** How many can be pinned: two photos or dots, or at level 5 one day. */
export const pinsFor = (round: Vine): 1 | 2 => (round.level === 5 ? 1 : 2)
/** How many there are to pin. */
export const placesOf = (round: Vine): number =>
  round.level === 5 ? DAYS.length : round.level === 4 ? round.dots.length : round.photos.length

export const fresh = (round: Vine): Work => ({ round: round.id, pins: [] })
/** VW-02: a tap pins it, or takes its pin out. One too many moves the pin that was put in first. */
export function pin(round: Vine, work: Work, i: number): Work {
  if (!Number.isInteger(i) || i < 0 || i >= placesOf(round)) return work
  if (work.pins.includes(i)) return { ...work, pins: work.pins.filter((p) => p !== i) }
  return { ...work, pins: [...work.pins, i].slice(-pinsFor(round)) }
}
export const ready = (round: Vine, work: Work): boolean => work.pins.length === pinsFor(round)
/** HS-12: what Again starts with: a miss as it was left, and nothing where it was right. */
export const again = (round: Vine, work: Work): Work | null =>
  isRight(round, work.pins) ? null : work

export function restore(round: Vine, x: unknown): Work {
  const start = fresh(round)
  if (typeof x !== 'object' || x === null || !('pins' in x) || !('round' in x)) return start
  const { pins } = x
  if (x.round !== round.id || !Array.isArray(pins) || pins.length > pinsFor(round)) return start
  // Each goes in as a tap would, and one that is no photo, or is there twice, spoils the lot.
  const kept = (pins as readonly unknown[]).reduce<Work>(
    (w, p) => (typeof p === 'number' ? pin(round, w, p) : w),
    start,
  )
  return kept.pins.length === pins.length ? kept : start
}
