// How a result plays out (specs/stalls/w09-vine-wall.md §3, VW-42): the photos on their way, each string or bar with its note, then
// the player's own, and then what it means.
import type { Effect } from '../../sound/clips.ts'
import { ease, type Step } from '../../town-games/stage.ts'
import { nothing, type Climbed, type Grew, type Grown, type Show } from './graph.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** Everything that a round's result is drawn from. */
export type End =
  | ({ readonly kind: 'photos' } & Grown)
  | ({ readonly kind: 'squares' } & Climbed)
  | ({ readonly kind: 'bars' } & Grew)

export function stepsOf(
  it: End,
  right: boolean,
  play: (effect: Effect, step?: number) => void,
  touched: () => void,
): { readonly show: Show; readonly steps: readonly Step[] } {
  const steps: Step[] = []
  // The curve is a graph already: nothing has to go anywhere.
  const still = it.kind === 'squares'
  const bars = it.kind === 'bars'
  const many = bars ? it.picked + 1 : 4
  const s = nothing(bars ? 8 : 4)
  const add = (at: number, lasts: number, set: (k: number) => void, sound?: () => void): void => {
    steps.push({
      at,
      for: lasts,
      show(k) {
        set(k)
        touched()
      },
      ...(sound ? { sound } : {}),
    })
  }
  let t = still ? 0.1 : 1.15
  add(
    0.02,
    still ? 0.08 : 1.05,
    (k) => (s.slide = k),
    () => {
      play('slide')
    },
  )
  // VW-42: higher where it is steeper.
  const note = (step: number): void => {
    play('stone', clamp(step, 0, 9))
  }
  const each = bars ? clamp(2.6 / many, 0.3, 0.45) : 0.36
  for (let i = 0; i < many; i++) {
    const of = bars ? i + 1 : (it.all[i]?.note ?? 0) * 2 + 1
    add(
      t,
      each * 0.9,
      (k) => (s.each[i] = ease(k)),
      () => {
        note(of)
      },
    )
    t += each
  }
  t += 0.12
  add(
    t,
    0.4,
    (k) => (s.mine = ease(k)),
    bars
      ? undefined
      : () => {
          note(it.theirs.note * 2 + 1)
        },
  )
  t += 0.5
  add(
    t,
    0.6,
    (k) => (s.met = k),
    () => {
      play(right ? 'bell' : 'thump')
    },
  )
  t += 0.5
  add(
    t,
    0.9,
    (k) => (s.why = k),
    () => {
      play(right ? 'shine' : 'write')
    },
  )
  return { show: s, steps }
}
