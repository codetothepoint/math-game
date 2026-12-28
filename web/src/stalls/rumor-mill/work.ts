// What the player has made of a round, as it is kept (specs/stalls/w09-rumor-mill.md RM-02, RM-03, RM-24, RM-41): which card each
// event has been sent to, or the day that was picked. What is kept may be anything at all, so everything is checked.
import { better, isRight } from './reach.ts'
import type { Job } from './rounds.ts'

/** The left card or the right one: `job.ways[card]`. */
export type Card = 0 | 1
export interface SendWork {
  readonly kind: 'send'
  /** On each card its events, by their place in `job.events`, in the order they were put down. */
  readonly cards: readonly [readonly number[], readonly number[]]
}
export interface DayWork {
  readonly kind: 'day'
  /** Null until the slider has been moved: its knob then stands on day 1. */
  readonly day: number | null
}
export type Work = SendWork | DayWork

export const fresh = (job: Job): Work =>
  job.kind === 'send' ? { kind: 'send', cards: [[], []] } : { kind: 'day', day: null }

/** The card an event is on; null while it is still among the tickets. */
export const cardOf = (work: Work, event: number): Card | null =>
  work.kind !== 'send'
    ? null
    : work.cards[0].includes(event)
      ? 0
      : work.cards[1].includes(event)
        ? 1
        : null

/** RM-02: to a card, from wherever it is; or back to the tickets with null. */
export function send(job: Job, work: Work, event: number, to: Card | null): Work {
  if (job.kind !== 'send' || work.kind !== 'send' || job.events[event] === undefined) return work
  if (cardOf(work, event) === to) return work
  const on = (card: Card): readonly number[] => {
    const rest = work.cards[card].filter((e) => e !== event)
    return card === to ? [...rest, event] : rest
  }
  return { kind: 'send', cards: [on(0), on(1)] }
}
/** RM-41: a press on a ticket: from the tickets to the first card, then the second, then back. */
export function pass(job: Job, work: Work, event: number): Work {
  const at = cardOf(work, event)
  return send(job, work, event, at === null ? 0 : at === 0 ? 1 : null)
}

/** RM-24: the slider, put on a day, or moved so many notches. It stops at either end. */
export function pickDay(job: Job, work: Work, day: number): Work {
  if (job.kind !== 'day' || work.kind !== 'day' || !Number.isFinite(day)) return work
  const to = Math.min(job.last, Math.max(1, Math.round(day)))
  return to === work.day ? work : { kind: 'day', day: to }
}
export const moveDay = (job: Job, work: Work, by: number): Work =>
  work.kind === 'day' ? pickDay(job, work, (work.day ?? 1) + by) : work

/** RM-03, RM-24. */
export const ready = (job: Job, work: Work): boolean =>
  job.kind === 'send'
    ? job.events.every((_, i) => cardOf(work, i) !== null)
    : work.kind === 'day' && work.day !== null

/** HS-12: what Again starts with: a miss as it was left, and nothing where it was right. */
export const again = (job: Job, work: Work): Work | null => (isRight(job, work) ? null : work)

/** HS-13: the hand's first move: the first event still among the tickets, to where it reaches more. */
export function firstMove(job: Job, work: Work): { event: number; card: Card } | null {
  if (job.kind !== 'send') return null
  const event = job.events.findIndex((_, i) => cardOf(work, i) === null)
  const found = job.events[event]
  return found ? { event, card: better(job, found.day) } : null
}

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : null
const list = (x: unknown): readonly unknown[] => (Array.isArray(x) ? x : [])

export function restore(job: Job, x: unknown): Work {
  const start = fresh(job)
  const o = obj(x)
  if (!o || o['kind'] !== job.kind) return start
  if (job.kind === 'day') {
    const day = o['day']
    const fits = typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= job.last
    return fits ? { kind: 'day', day } : start
  }
  const cards = list(o['cards'])
  if (cards.length !== 2 || !cards.every((c) => Array.isArray(c))) return start
  const [a, b] = cards.map(list)
  const all = [...(a ?? []), ...(b ?? [])]
  const fits = (e: unknown): e is number =>
    typeof e === 'number' && Number.isInteger(e) && job.events[e] !== undefined
  // One that is there twice, or isn't there at all, says that this is another round's.
  if (!all.every(fits) || new Set(all).size !== all.length) return start
  return { kind: 'send', cards: [(a ?? []).filter(fits), (b ?? []).filter(fits)] }
}
