// The seasons that go by after Submit, a step at a time, each with its sound (specs/stalls/w09-seed-bank.md §3, SB-42).
import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { Outcome } from './grow.ts'
import type { Seed } from './rounds.ts'
import type { Show } from './screen.ts'

export const NOTHING: Show = { turn: 0, grown: 0, split: 0, met: 0, why: 0 }
export function goBy(r: Seed, it: Outcome, s: Show, play: Shop['play'], stir: () => void): Step[] {
  const steps: Step[] = []
  const add = (at: number, lasts: number, set: (t: number) => void, sound?: () => void): void => {
    steps.push({
      at,
      for: lasts,
      show: (k) => {
        set(k)
        stir()
      },
      ...(sound ? { sound } : {}),
    })
  }
  const fix = r.kind === 'fix'
  // What it would be is beside what is from the start where something has grown already.
  add(
    0,
    0.35,
    (k) => (s.turn = Math.max(1e-3, k)),
    () => {
      play('cloth')
    },
  )
  if (fix) add(0.1, 0.45, (k) => (s.split = k))
  let t = fix ? 0.55 : 0.35
  const less = it.season.by === 'times' ? it.season.n < it.season.d : it.season.add < 0
  for (let k = 0; k <= r.seasons; k++) {
    const lasts = k ? (r.seasons > 2 ? 0.78 : 0.95) : 0.4
    const from = k
    add(
      t,
      lasts,
      (q) => (s.grown = Math.max(s.grown, from + q)),
      () => {
        if (!k) play('dig')
        else play(less ? 'patter' : 'cloth')
      },
    )
    // SB-42: a rustle, and a note over it that is higher the more there are.
    if (k)
      add(
        t + lasts * 0.5,
        0,
        () => undefined,
        () => {
          play('bloom', less ? r.seasons - k + 1 : k)
        },
      )
    t += lasts
  }
  t += 0.2
  if (!it.right && !fix) {
    add(
      t,
      0.5,
      (k) => (s.split = k),
      () => {
        play('slide')
      },
    )
    t += 0.6
  }
  add(
    t,
    0.45,
    (k) => (s.met = Math.max(1e-3, k)),
    () => {
      play(it.right ? 'bell' : 'thump')
    },
  )
  t += 0.4
  add(
    t,
    0.5,
    (k) => (s.why = Math.max(1e-3, k)),
    () => {
      play(it.right ? 'shine' : 'write')
    },
  )
  return steps
}
