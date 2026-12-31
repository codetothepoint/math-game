// How long each part of a result takes (specs/stalls/w04-festival-planner.md §3), in seconds from Submit. What is seen at any moment is
// worked out from these alone, so that a result that is hurried ends just as one that isn't.
import type { Effect } from '../../sound/clips.ts'
import type { Step } from '../../town-games/stage.ts'
import { rowOf, sizeOf, type End, type Job, type Verdict, type Work } from './job.ts'

export interface Cue {
  readonly at: number
  readonly for: number
}
/** One act, leg, jug, bale or prize, with what stands before it. */
export interface Turn extends Cue {
  readonly b: number
  readonly i: number | null
  readonly from: number
  readonly n: number
  readonly last: boolean
}
export interface Script {
  readonly j: Job
  readonly w: Work
  readonly v: Verdict
  readonly turns: readonly Turn[]
  /** What becomes of each board: a tick, a cricket or a donkey. */
  readonly ends: readonly (Cue & { readonly end: End })[]
  /** The tickets go to their places. */
  readonly go: Cue
  readonly curtain: Cue
  /** Hats in the air, where all of it is right. */
  readonly joy: Cue | null
  readonly why: Cue
  readonly all: number
}
export const part = (t: number, c: Cue): number => Math.max(0, Math.min(1, (t - c.at) / c.for))
/**
 * What an act is drawn at: so many drawings a second, as in a cartoon. Where it is goes on smoothly, and only its drawing is anew.
 */
export const beat = (t: number): number => Math.round(t * 14) / 14
export const smooth = (k: number): number => k * k * (3 - 2 * k)

export function script(j: Job, w: Work, v: Verdict): Script {
  const rows = j.boards.map((_, b) => rowOf(j, w, b))
  const many = rows.reduce((sum, r) => sum + r.length, 0)
  const each = Math.max(0.62, Math.min(j.kind === 'race' ? 1.15 : 1, 5 / many))
  const turns: Turn[] = []
  const ends: (Cue & { end: End })[] = []
  let t = 1.35
  rows.forEach((row, b) => {
    let from = 0
    row.forEach((i, k) => {
      const n = sizeOf(j, i)
      turns.push({ b, i, from, n, at: t, for: each, last: k === row.length - 1 })
      from += n
      t += each
    })
    const end = v.ends[b] ?? 'just'
    const long = end === 'just' ? 0.35 : 1.35
    ends.push({ at: t, for: long, end })
    t += long
  })
  const joy = v.right ? { at: t - 0.25, for: 1.7 } : null
  if (joy) t = joy.at + joy.for
  const why = { at: t - (joy ? 0.9 : 0.35), for: 0.45 }
  return {
    j,
    w,
    v,
    turns,
    ends,
    go: { at: 0.1, for: 0.65 },
    curtain: { at: 0.75, for: 0.55 },
    joy,
    why,
    all: Math.max(t, why.at + why.for),
  }
}

/** What a turn sounds like. */
const ACT: Readonly<Record<string, Effect>> = {
  goose: 'quack',
  band: 'proper',
  juggle: 'peg',
  pie: 'munch',
  pigs: 'dance',
  goats: 'bleat',
  puppets: 'squeak',
  cat: 'purr',
  mouse: 'creak',
  cow: 'dance',
  tea: 'glug',
  snack: 'munch',
  nap: 'yawn',
}
const DONE: Readonly<Record<Job['kind'], Effect>> = {
  stage: 'patter',
  day: 'patter',
  race: 'patter',
  tank: 'pour',
  cart: 'thump',
  prize: 'coin',
}
/** All of it as the stage plays it: one long movement, and what is heard on the way. */
export function stepsOf(
  s: Script,
  show: (t: number) => void,
  play: (e: Effect, step?: number) => void,
): Step[] {
  const heard = (at: number, e: Effect, step?: number): Step => ({
    at,
    sound: () => {
      play(e, step)
    },
  })
  const { j } = s
  const steps: Step[] = [
    {
      at: 0,
      for: s.all,
      show: (k) => {
        show(k * s.all)
      },
    },
    heard(s.go.at, 'cloth'),
  ]
  if (j.unit === 'min') steps.push(heard(s.curtain.at, 'slide'))
  for (const t of s.turns) {
    const who = t.i === null ? (j.pin?.who ?? '') : (j.tickets[t.i]?.who ?? '')
    steps.push(heard(t.at + 0.05, ACT[who] ?? DONE[j.kind]))
  }
  s.ends.forEach((e) => {
    if (e.end === 'just') steps.push(heard(e.at, 'bell'))
    else if (j.unit === 'min') steps.push(heard(e.at + 0.2, e.end === 'gap' ? 'squeak' : 'sigh'))
    else if (j.kind === 'race') steps.push(heard(e.at + 0.1, e.end === 'gap' ? 'sigh' : 'tumble'))
    else if (j.kind === 'tank') steps.push(heard(e.at + 0.1, e.end === 'gap' ? 'drip' : 'splash'))
    else
      steps.push(heard(e.at + 0.1, e.end === 'gap' ? 'sigh' : j.kind === 'cart' ? 'creak' : 'back'))
  })
  if (s.joy) steps.push(heard(s.joy.at, 'clap'), heard(s.joy.at + 0.15, 'star'))
  steps.push(heard(s.why.at, 'write'))
  return steps
}
