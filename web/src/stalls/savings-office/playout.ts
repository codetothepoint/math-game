// How a rate is played out, a year at a time (specs/stalls/w09-savings-office.md §3, SO-42).
import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { Outcome } from './compound.ts'
import { timeline } from './part.ts'
import type { RateRound } from './rounds.ts'

export interface Show {
  /** How far the view has drawn back, so that all of it fits. */
  back: number
  /** How many stacks have been made, the one on its way in part. */
  made: number
  /** What it is over or short by, or the gold; and then why. */
  met: number
  why: number
}

/** Three to five seconds of it. `now` is what is drawn, and `touch` is called whenever that has changed. */
export function playOut(
  shop: Shop,
  r: RateRound,
  o: Outcome,
  now: Show,
  touch: () => void,
): Step[] {
  const { steps, add } = timeline(touch)
  add(
    0,
    0.5,
    (k) => (now.back = k),
    () => {
      shop.play('button')
    },
  )
  let t = 0.35
  for (let k = 1; k <= r.times; k++) {
    const last = k === r.times
    const lasts = last ? 1.25 : r.times > 3 ? 0.6 : 0.85
    add(
      t,
      lasts,
      (q) => (now.made = Math.max(now.made, k - 1 + (last ? 1 - (1 - q) ** 1.5 : q))),
      () => {
        shop.play('slide')
      },
    )
    // SO-42: a coin and a note for each, higher as it grows.
    add(
      t + lasts * (last ? 0.62 : 0.72),
      0,
      () => undefined,
      () => {
        shop.play('coin')
        shop.play('stone', r.level === 5 ? 7 - 2 * k : 1 + 2 * k)
      },
    )
    t += lasts + 0.05
  }
  t += 0.1
  add(
    t,
    0.55,
    (k) => (now.met = Math.max(1e-3, k)),
    () => {
      shop.play(o.verdict === 'right' ? 'bell' : o.verdict === 'high' ? 'pop' : 'thump')
    },
  )
  t += 0.65
  add(
    t,
    0.6,
    (k) => (now.why = Math.max(1e-3, k)),
    () => {
      shop.play(o.verdict === 'right' ? 'shine' : 'write')
    },
  )
  return steps
}
