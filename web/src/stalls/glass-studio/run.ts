// What a plan does once it is tried, step by step (specs/stalls/w09-glass-studio.md §3): the hours go by, and then the glass cracks,
// comes out late, or goes on the shelf.
import type { Effect } from '../../sound/clips.ts'
import { ease, type Step } from '../../town-games/stage.ts'
import {
  heatAt,
  lastOf,
  stopIn,
  stretchesOf,
  type Plan,
  type Round,
  type Verdict,
} from './rules.ts'

/** How far each part of it has come. */
export interface Show {
  /** The hour the run has come to. */
  now: number | null
  /** With no gas: from where its curve leaves the graph to the next day. */
  cooled: number
  bad: number | null
  fell: number | null
  shake: number
  lines: number
  apart: number
  stamp: number
  late: number
  door: number
  hop: number
  shine: number
}
export const still = (): Show => ({
  ...{ now: null, cooled: 0, bad: null, fell: null, shake: 0, lines: 0, apart: 0 },
  ...{ stamp: 0, late: 0, door: 0, hop: 0, shine: 0 },
})
/** GL-10: the hour where a run stops: on a tick of the plan, so that the dot, the clock and the heat all say the same. */
export function stopOf(r: Round, plan: Plan, v: Verdict): number {
  if (v.kind === 'alone') return lastOf(plan).h + v.hour + 1
  if (v.kind !== 'cracked') return r.gas ? r.end : v.ready
  const s = stretchesOf(plan)[v.at]
  return s ? s.from.h + stopIn(s) : 0
}
export interface Ran {
  /** The show has something new to be drawn; or what the pills say has changed. */
  changed(): void
  told(): void
  /** The pieces are on the shelf. */
  shelved(): void
  play(effect: Effect, step?: number): void
}
export function runOf(r: Round, plan: Plan, v: Verdict, s: Show, on: Ran): readonly Step[] {
  const steps: Step[] = []
  const sound = (effect: Effect, step?: number) => (): void => {
    on.play(effect, step)
  }
  const add = (at: number, long: number, to: (k: number) => void, heard?: () => void): void => {
    const show = (k: number): void => {
      to(k)
      on.changed()
    }
    steps.push({ at, for: long, show, ...(heard ? { sound: heard } : {}) })
  }
  const stop = stopOf(r, plan, v)
  const whole = r.gas ? r.end : lastOf(plan).h
  const long = Math.max(0.9, 3.7 * (stop / Math.max(whole, 4)))
  let t = 0.15
  s.now = 0
  steps.push({ at: 0, sound: sound('steam') })
  add(t, long, (k) => (s.now = stop * k))
  for (let h = 1; h < stop; h++) steps.push({ at: t + (long * h) / stop, sound: sound('tick') })
  // The shop's door, or the last of the gas.
  const due = r.by ?? lastOf(plan).h
  if (due < stop) steps.push({ at: t + (long * due) / stop, sound: sound(r.gas ? 'sigh' : 'bell') })
  t += long
  if (v.kind === 'cracked' || v.kind === 'alone') {
    const mark = (): void => {
      if (v.kind === 'cracked') s.bad = v.at
      else s.fell = v.hour
      on.told()
    }
    add(t, 0.02, mark, sound('snap'))
    add(t, 0.6, (k) => (s.shake = k))
    add(t + 0.05, 0.42, (k) => (s.lines = Math.max(0.01, k)))
    add(t + 0.6, 0.5, (k) => (s.apart = k * k), sound('tumble'))
    add(t + 1.1, 0.35, () => undefined)
    return steps
  }
  if (r.gas) {
    add(t, 0.8, (k) => (s.cooled = k))
    t += 0.8
  }
  if (v.kind === 'late') {
    const late = (): void => {
      s.late = Math.max(s.late, 0.01)
      on.told()
    }
    add(t, 0.02, late, sound('sigh'))
    add(t, 0.4, (k) => (s.late = Math.max(0.01, k)))
    add(t + 0.4, 0.4, () => undefined)
    return steps
  }
  const stamp = (): void => {
    s.stamp = Math.max(s.stamp, 0.01)
    on.told()
  }
  add(t, 0.02, stamp, sound('stone'))
  add(t, 0.45, (k) => (s.stamp = Math.max(0.01, k)))
  add(t + 0.35, 0.4, (k) => (s.door = ease(k)), sound('creak'))
  const many = r.pieces.length > 1
  add(
    t + 0.7,
    many ? 1 : 0.75,
    (k) => {
      s.hop = k
      if (k >= 1) on.shelved()
    },
    sound('hop'),
  )
  add(t + (many ? 1.7 : 1.45), 0.7, (k) => (s.shine = k), sound('shine'))
  return steps
}
/** The hour a day after the start, when what cools by itself is taken out. */
const DAY = 24
/** Which hour it is in the kiln at this point of a run. */
export const hourNow = (s: Show): number => {
  const now = s.now ?? 0
  return now + (DAY - now) * s.cooled
}
/** And how hot what is in it is. */
export const heatNow = (r: Round, plan: Plan, s: Show): number => heatAt(r, plan, hourNow(s))
/** Two hop out one after the other. */
export const hopOf = (s: Show, i: number, many: number): number =>
  Math.max(0, Math.min(1, s.hop * (1 + 0.35 * (many - 1)) - 0.35 * i))
