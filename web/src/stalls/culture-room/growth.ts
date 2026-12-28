// How a culture grows, and whether it is ready (specs/stalls/w09-culture-room.md CR-10, CR-30, CR-31). Time is counted in whole
// notches, and every amount is what the order needs halved a whole number of times, which a computer holds exactly. So what is
// right is settled in whole numbers; only the curve's drawing and what a miss comes to are ever rounded.
import { comma } from '../shop/tens.ts'
import type { Culture, Night } from './rounds.ts'

/** What the player has set: the notch each flask starts at, and at level 2 how far down the ladder the amount is. */
export interface Setting {
  readonly at: readonly number[]
  readonly rung: number
}
export type Verdict = 'right' | 'less' | 'more'

export function cultureOf(night: Night, i: number): Culture {
  const found = night.cultures[i]
  if (!found) throw new Error(`no flask ${String(i)}`)
  return found
}
/** How many halvings of what is needed the flask holds: at level 2 the player's rung says. */
export const halvings = (night: Night, i: number, set: Setting): number =>
  night.ladder ? night.ladder.first + set.rung : cultureOf(night, i).halvings
export const amount = (night: Night, i: number, set: Setting): number =>
  night.need / 2 ** halvings(night, i, set)
/** Notches from when a flask starts until the cells are due, and how many of those it grows in. */
export const notchesFrom = (night: Night, i: number, set: Setting): number =>
  night.dueAt - (set.at[i] ?? night.dueAt)
export const growing = (night: Night, i: number, set: Setting): number =>
  Math.max(0, notchesFrom(night, i, set) - cultureOf(night, i).wait)

/** Notches of growth to spare when they are due, or missing, where less than nothing. Whole numbers all the way. */
export const spare = (night: Night, i: number, set: Setting): number =>
  growing(night, i, set) - halvings(night, i, set) * cultureOf(night, i).double
export function judge(night: Night, i: number, set: Setting): Verdict {
  const s = spare(night, i, set)
  return s === 0 ? 'right' : s < 0 ? 'less' : 'more'
}

/** CR-10: `t` doublings after it reached what is needed (before, where t is less than 0). Never as much as twice that. */
export const grown = (need: number, t: number): number =>
  t <= 0 ? need * 2 ** t : (2 * need * 4 ** t) / (1 + 4 ** t)
/** What a flask holds at a notch, or between two. */
export function cells(night: Night, i: number, set: Setting, when: number): number {
  const { double, wait } = cultureOf(night, i)
  const n = Math.max(0, when - (set.at[i] ?? 0) - wait)
  return grown(night.need, n / double - halvings(night, i, set))
}
/** The same had it gone on doubling: the dotted line past the bracket, and what the rule comes to. */
export function doubled(night: Night, i: number, set: Setting, when: number): number {
  const { double, wait } = cultureOf(night, i)
  const n = Math.max(0, when - (set.at[i] ?? 0) - wait)
  return night.need * 2 ** (n / double - halvings(night, i, set))
}

/** What the board writes (CR-04): what the flask held, times 2 to the minutes over the minutes to double, and the sum. */
export interface Rule {
  readonly start: number
  /** Minutes from when it starts until they are due, and those it takes to wake up, which come off them (CR-38). */
  readonly minutes: number
  readonly wait: number | null
  readonly double: number
  readonly sum: number
  /** CR-38: false where it hasn't woken by the time they are due, so that it still holds what it started with. */
  readonly awake: boolean
}
export function ruleOf(night: Night, i: number, set: Setting): Rule {
  const { double, wait } = cultureOf(night, i)
  const from = notchesFrom(night, i, set)
  return {
    start: amount(night, i, set),
    minutes: from * night.notch,
    wait: wait > 0 ? wait * night.notch : null,
    double: double * night.notch,
    sum: doubled(night, i, set, night.dueAt),
    awake: from >= wait,
  }
}

/** Every rule a round's board can come to write, so that it can be laid out for all of them at once (CR-04). */
export function rulesOf(night: Night): Rule[] {
  const [notches, rungs] = night.ladder
    ? [[0], Array.from({ length: night.ladder.rungs }, (_, k) => k)]
    : [Array.from({ length: night.dueAt + 1 }, (_, k) => k), [0]]
  return night.cultures.flatMap((_, i) =>
    notches.flatMap((at) =>
      rungs.map((rung) => ruleOf(night, i, { at: night.cultures.map(() => at), rung })),
    ),
  )
}

/** CR-01, CR-30: the bracket reaches an eighth either way. */
export const bracket = (need: number): readonly [low: number, high: number] => [
  (need * 7) / 8,
  (need * 9) / 8,
]

/** A number as people write it: 6.25, 800, 1,280. */
export const written = (v: number): string => {
  const [whole = '', rest] = String(v).split('.')
  return comma(Number(whole)) + (rest ? `.${rest}` : '')
}
/** A reading: as it is where it comes out in two decimals or fewer, and else to about two or three figures. */
export function reading(v: number): { readonly text: string; readonly exact: boolean } {
  const exact = Math.abs(v * 4 - Math.round(v * 4)) < 1e-9
  if (exact) return { text: written(Math.round(v * 4) / 4), exact }
  return { text: written(v >= 100 ? Math.round(v / 10) * 10 : Math.round(v)), exact }
}
/** 390 is 6:30. */
export const clock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60))}:${String(Math.round(minutes) % 60).padStart(2, '0')}`
export const timeAt = (night: Night, notch: number): number =>
  night.due + (notch - night.dueAt) * night.notch
