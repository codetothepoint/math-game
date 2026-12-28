// How many people each way reaches, and which reaches more (specs/stalls/w09-rumor-mill.md RM-10, RM-11, RM-20, RM-24). Every
// number a round can come to is a whole one of eight digits at most, multiplied out step by step, so what is right is settled exactly.
// Only the curve between two days is ever drawn from a rounded number.
import { comma } from '../shop/tens.ts'
import type { Job, SendJob, What } from './rounds.ts'
import { cardOf, ready, type Card, type Work } from './work.ts'

/** Adds `by` every day, or multiplies by it, from `start` people on day `on`: 0 where a rule is given, 1 in level 3's tables. */
export interface Way {
  readonly kind: 'adds' | 'multiplies'
  readonly start: number
  readonly by: number
  readonly on: 0 | 1
}

/** RM-20: the latest day an event can be on, and the last that is looked at for a tie. */
export const LATEST = 20

/** The people it has reached by the end of a day, a whole number of days from `on`. */
export function reached(way: Way, day: number): number {
  if (!Number.isInteger(day) || day < way.on) throw new Error(`no day ${String(day)}`)
  let v = way.start
  for (let d = way.on; d < day; d++) v = way.kind === 'adds' ? v + way.by : v * way.by
  return v
}
/** The same at any moment between two days: only for drawing the line. */
export const curve = (way: Way, t: number): number =>
  way.kind === 'adds' ? way.start + way.by * (t - way.on) : way.start * way.by ** (t - way.on)

/**
 * RM-20: the first day of those on which what multiplies is ahead for good. One less the other is a hollow curve, so once it has
 * been behind it goes ahead only once. Null where it is never behind, isn't ahead by day 20, or is level on any day.
 */
export function aheadFrom(adds: Way, multiplies: Way): number | null {
  let last = 0
  for (let day = 1; day <= LATEST; day++) {
    const [a, m] = [reached(adds, day), reached(multiplies, day)]
    if (a === m) return null
    if (a > m) last = day
  }
  return last === 0 || last === LATEST ? null : last + 1
}

export const wayOf = (job: Job, kind: Way['kind']): Way =>
  job.ways[0].kind === kind ? job.ways[0] : job.ways[1]
/** The card whose way reaches more by that day. */
export const better = (job: Job, day: number): Card =>
  reached(job.ways[0], day) > reached(job.ways[1], day) ? 0 : 1

/** §3 and RM-24: what came of it. */
export type Result = 'right' | 'late' | 'early' | 'both' | 'before' | 'after'
export function resultOf(job: Job, work: Work): Result {
  if (job.kind === 'day') {
    if (work.kind !== 'day' || work.day === null) throw new Error('no day picked')
    return work.day === job.ahead ? 'right' : work.day < job.ahead ? 'before' : 'after'
  }
  if (!ready(job, work)) throw new Error('not every event is sent')
  const missed = job.events.filter((e, i) => cardOf(work, i) !== better(job, e.day))
  // An event the slower way was adding for is a late one, and one the slower way was multiplying for an early one.
  const late = missed.some((e) => e.day >= job.ahead)
  const early = missed.some((e) => e.day < job.ahead)
  return late && early ? 'both' : late ? 'late' : early ? 'early' : 'right'
}
export const isRight = (job: Job, work: Work): boolean =>
  ready(job, work) && resultOf(job, work) === 'right'

/** RM-10: a line of the paper, and the event's place on the graph. */
export interface Row {
  /** Its place among the round's events. */
  readonly event: number
  readonly what: What
  readonly day: number
  readonly card: Card
  readonly reached: number
  readonly text: string
  /** It couldn't have reached more. */
  readonly most: boolean
  /** What the other way would have reached: the paper writes it only where it is more. */
  readonly other: number
  readonly otherText: string
}
/** In the order of their days, as they light up. */
export function rowsOf(job: SendJob, work: Work): Row[] {
  return job.events
    .flatMap(({ what, day }, event): Row[] => {
      const card = cardOf(work, event)
      if (card === null) return []
      const [mine, other] = [reached(job.ways[card], day), reached(job.ways[card ? 0 : 1], day)]
      return [
        {
          event,
          what,
          day,
          card,
          reached: mine,
          text: comma(mine),
          most: mine > other,
          other,
          otherText: comma(other),
        },
      ]
    })
    .sort((a, b) => a.day - b.day)
}

/** RM-24: both numbers on the day that was picked, and on the day before where there is one. */
export interface Compared {
  readonly day: number
  readonly flyers: string
  readonly post: string
  readonly ahead: 'flyers' | 'post'
}
export function comparedOn(job: Job, day: number): Compared {
  const [a, m] = [reached(wayOf(job, 'adds'), day), reached(wayOf(job, 'multiplies'), day)]
  return { day, flyers: comma(a), post: comma(m), ahead: m > a ? 'post' : 'flyers' }
}
export const daysAround = (day: number): readonly number[] => (day > 1 ? [day - 1, day] : [day])

/** RM-11: the graph's axes, and where the line of what multiplies goes out of the top. */
export interface Graph {
  /** The days the level axis runs from and to, and how far along it the two lines are drawn. */
  readonly from: 0 | 1
  readonly to: number
  readonly drawn: number
  /** People at the very top, and the level lines under it. */
  readonly top: number
  readonly marks: readonly { readonly at: number; readonly text: string }[]
  /** Beside the arrow: how far it went by the last day drawn. */
  readonly over: { readonly day: number; readonly text: string } | null
}
export function graphOf(job: Job, work: Work): Graph {
  const to = job.kind === 'day' ? job.last : Math.max(...job.events.map((e) => e.day))
  // RM-24: a miss is drawn no farther than the day that was picked, because the rest would say which one is right.
  const picked = work.kind === 'day' ? work.day : null
  const drawn = picked === null || isRight(job, work) ? to : picked
  const multiplies = wayOf(job, 'multiplies')
  const most = Math.max(reached(wayOf(job, 'adds'), to), reached(multiplies, job.ahead))
  const top = Math.ceil((most * 21) / 20)
  let step = 1
  for (let i = 0; step * 5 < top; i++) step = ([1, 2, 5][i % 3] ?? 1) * 10 ** Math.floor(i / 3)
  const marks = Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step)
  const end = reached(multiplies, drawn)
  return {
    from: job.ways[0].on,
    to,
    drawn,
    top,
    marks: marks.map((at) => ({ at, text: comma(at) })),
    over: end > top ? { day: drawn, text: comma(end) } : null,
  }
}
