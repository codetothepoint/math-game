// What comes of a round, a step at a time, each with its sound (specs/stalls/w09-luthier.md §3, LU-23, LU-25, LU-42).
import { ease, type Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { LuthierRound } from './rounds.ts'
import type { Show } from './scene.ts'

/** LU-42: the town's notes are a scale of five from C, and the open string is its lowest: the twelfth fret is an octave up. */
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21] as const
const noteOf = (fret: number): number => NOTES.findLastIndex((n) => n <= fret)

export function stepsOf(shop: Shop, it: LuthierRound, s: Show, changed: () => void): Step[] {
  const { end } = s
  const steps: Step[] = []
  let t = 0
  const add = (lasts: number, set: (k: number) => void, sound?: () => void, then = lasts): void => {
    steps.push({
      at: t,
      for: lasts,
      show: (k) => {
        set(k)
        changed()
      },
      ...(sound ? { sound } : {}),
    })
    t += then
  }
  const ends = (): void => {
    add(
      0.5,
      (k) => (s.told = Math.max(1e-3, k)),
      () => {
        shop.play(end.right ? 'bell' : 'thump')
      },
      0.7,
    )
    add(
      end.right ? 0.9 : 0.6,
      (k) => (s.why = Math.max(1e-3, k)),
      () => {
        shop.play(end.right ? 'shine' : 'write')
      },
    )
  }
  t = 0.12
  if (end.kind === 'frets') {
    end.stops.forEach((fret, k) => {
      add(
        0.62,
        (q) => (s.made = Math.max(s.made, k + ease(q))),
        k ? undefined : () => shop.play('hop'),
      )
      add(
        0,
        () => (s.made = Math.max(s.made, k + 1)),
        () => {
          shop.play('stone', noteOf(fret))
        },
        0.28,
      )
    })
    add(
      0.4,
      (k) => (s.lens = k),
      () => shop.play('hover'),
      0.55,
    )
    ends()
    return steps
  }
  if (!end.came) {
    // "Can't be done": each thing with a root in it, one after another.
    const roots = it.kind === 'slot' ? 1 + it.rack.filter((q) => q.r).length : 1
    for (let k = 0; k < roots; k++)
      add(
        0.42,
        (q) => (s.roots = Math.max(s.roots, k + q)),
        () => shop.play('stone', 2 + k),
        0.5,
      )
    t += 0.25
    ends()
    return steps
  }
  add(
    0.85,
    (k) => (s.cover = k),
    () => shop.play('slide'),
  )
  add(
    0.45,
    (k) => (s.lens = k),
    () => shop.play('clack'),
    0.55,
  )
  add(
    1.15,
    (k) => (s.zoom = k),
    () => shop.play('cog'),
    1.25,
  )
  ends()
  return steps
}
