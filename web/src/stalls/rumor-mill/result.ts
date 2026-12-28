// What comes of a round, played out (specs/stalls/w09-rumor-mill.md §3): the graph comes over the cards, both ways run along it day by
// day with a stop at each event, and then whether that was the most, and why.
import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { Chart } from './graph.ts'

/** How far it has come: each from 0 to 1, but for the day the lines are at. */
export interface Show {
  /** The graph, over the cards. */
  over: number
  day: number
  /** Each event, or each day that is compared. */
  readonly lit: number[]
  why: number
}
/** `drawn`: something is different now. */
export function playedOut(c: Chart, s: Show, shop: Pick<Shop, 'play'>, drawn: () => void): Step[] {
  const { from, drawn: last } = c.graph
  const { right } = c
  const steps: Step[] = []
  const add = (at: number, lasts: number, set: (k: number) => void, sound?: () => void): void => {
    steps.push({
      at,
      for: lasts,
      show: (k) => {
        set(k)
        drawn()
      },
      ...(sound ? { sound } : {}),
    })
  }
  add(
    0,
    0.4,
    (k) => (s.over = k),
    () => {
      shop.play('slide')
    },
  )
  let t = 0.6
  // As long for many days as for few, and a stop at each event.
  const each = 2.3 / Math.max(1, last - from)
  let was: number = from
  const go = (to: number): void => {
    const start = was
    if (to <= start) return
    const lasts = Math.max(0.12, (to - start) * each)
    add(t, lasts, (k) => (s.day = Math.max(s.day, start + (to - start) * k)))
    t += lasts
    was = to
  }
  c.marks.forEach((m, i) => {
    go(m.day)
    // RM-42: a note for each, higher as the days go on.
    add(
      t,
      0.35,
      (k) => (s.lit[i] = Math.max(1e-3, k)),
      () => {
        shop.play('stone', Math.min(9, 2 + i * 2))
      },
    )
    t += 0.18
  })
  go(last)
  t += 0.35
  add(
    t,
    0.01,
    () => undefined,
    () => {
      shop.play(right ? 'bell' : 'thump')
    },
  )
  t += 0.3
  add(
    t,
    0.8,
    (k) => (s.why = Math.max(1e-3, k)),
    () => {
      shop.play(right ? 'shine' : 'write')
    },
  )
  return steps
}
