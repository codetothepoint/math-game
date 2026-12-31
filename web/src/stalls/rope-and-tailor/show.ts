// What comes of the ropes (specs/stalls/w04-rope-and-tailor.md §3): the scissors, each rope strung up between its poles, and then why.
import type { Effect } from '../../sound/clips.ts'
import type { Step } from '../../town-games/stage.ts'
import type { Strung } from './pictures.ts'
import { offBy, ropesOf, type Job, type Work } from './rounds.ts'

export interface Show {
  /** The scissors, from 0 to 1. */
  snip: number
  readonly pictures: { go: number; end: number }[]
  /** RO-10: the foot rulers going down, and the mark where the order ends. */
  down: number
  mark: number
  /** Whose rope is looked at at the end: the first that doesn't fit, or the first. */
  readonly of: number
}
export const still = (job: Job, of = 0): Show => ({
  snip: 0,
  pictures: job.orders.map(() => ({ go: 0, end: 0 })),
  down: 0,
  mark: 0,
  of,
})
export const strungOf = (job: Job, w: Work, show: Show, i: number): Strung => {
  const [rope, off] = [ropesOf(job, w)[i] ?? 0, offBy(job, w)[i] ?? 0]
  const { go, end } = show.pictures[i] ?? { go: 0, end: 0 }
  return {
    ...{ go, end, off },
    part: rope / (rope - off),
    tick: job.kind === 'roll' && off === 0,
  }
}

export function result(
  job: Job,
  w: Work,
  show: Show,
  draw: () => void,
  play: (sound: Effect, step?: number) => void,
): Step[] {
  const off = offBy(job, w)
  const many = job.orders.length > 1
  const [walk, stay] = many ? [0.85, 1.15] : [1.25, 2.1]
  const steps: Step[] = []
  const say = (at: number, sound: Effect, step?: number): void => {
    steps.push({ at, sound: () => play(sound, step) })
  }
  const move = (at: number, long: number, to: (t: number) => void, sound?: Effect): void => {
    steps.push({
      at,
      for: long,
      show: (t) => {
        to(t)
        draw()
      },
      ...(sound ? { sound: () => play(sound) } : {}),
    })
  }
  let t = 0
  if (job.kind !== 'roll') {
    move(0, 0.5, (k) => (show.snip = k), 'slice')
    t = 0.55
  }
  off.forEach((by, i) => {
    const mine = show.pictures[i]
    if (!mine) return
    move(t, walk, (k) => (mine.go = k), 'patter')
    say(t + 0.15, 'cloth')
    t += walk
    move(t, stay, (k) => (mine.end = k), by === 0 ? 'cloth' : by < 0 ? 'creak' : 'boing')
    if (by === 0) {
      say(t + 0.15, 'clap')
      say(t + stay * 0.75, 'coo')
    } else if (by < 0) say(t + stay * 0.3, 'creak')
    else {
      say(t + stay * 0.45, 'quack', 1)
      say(t + stay * 0.62, 'creak')
    }
    t += stay + 0.1
  })
  // And why: the rulers one after another, then where the order ends.
  const laid = 0.9
  move(t + 0.1, laid, (k) => (show.down = k), 'blocks')
  say(t + 0.4, 'blocks')
  say(t + 0.7, 'blocks')
  move(t + 0.1 + laid, 0.3, (k) => (show.mark = k), off.every((n) => n === 0) ? 'star' : 'peg')
  return steps
}
