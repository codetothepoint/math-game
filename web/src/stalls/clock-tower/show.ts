// What happens after Submit, step by step (specs/stalls/w04-clock-tower.md §3, CL-18, CL-19).
import type { Effect } from '../../sound/clips.ts'
import { ease, lerp, type Step } from '../../town-games/stage.ts'
import type { Judged } from '../shop/kind.ts'
import {
  beforeTop,
  partsAt,
  quiet,
  rings,
  ringsAt,
  ringsTo,
  verdict,
  type Cog,
  type Job,
  type Meet,
  type Nests,
  type Ring,
} from './rounds.ts'
import { NAME, RESULT } from './words.ts'

export type Play =
  | 'dance' // As asked: one step to every ring, and a bow.
  | 'nightcap' // The first ring was off.
  | 'bump' // A later one was.
  | 'together' // Both bells: with each other.
  | 'goose' // Only the red bell.
  | 'bear' // Only the blue one.
  | 'peek' // Neither.
  | 'after' // It was over before.
  | null
/** Where a result has got to. */
export interface Show {
  /** The view has stepped back to the whole clock, and the card has grown: each from 0 to 1. */
  back: number
  card: number
  /** Where the hands are, in minutes from the top: past 60 they go round again. */
  hands: number[]
  /** The way the hand is going: from where, how far, and how much of it is behind it. */
  way: readonly [from: number, by: number, gone: number] | null
  /** Turns of the cog. */
  turn: number
  /** What has rung, and how long ago (from 0 to 1). */
  rang: number[]
  drop: number[]
  bell: number[]
  /** Which minutes have rung for each hand. */
  marks: number[][]
  doors: number
  play: Play
  /** How far out they are, the goose and the bear; how many steps they have danced; and what comes at the end. */
  out: [number, number]
  beat: number
  bow: number
  bump: number
  cheer: number
  /** The owl: how far it is out of its feathers. */
  shaken: number
  why: number
}
export const still = (hands: readonly number[] = [0]): Show => ({
  back: 0,
  card: 0,
  hands: [...hands],
  way: null,
  turn: 0,
  rang: [],
  drop: [],
  bell: [1, 1],
  marks: [[], []],
  doors: 0,
  play: null,
  out: [0, 0],
  beat: 0,
  bow: 0,
  bump: 0,
  cheer: 0,
  shaken: 0,
  why: 0,
})

/** How far a hand goes round for a cog: for the arms, as far again as it is from the top, once or twice. */
export const byOf = (at: number, c: Cog): number =>
  c.by === 'add' ? c.n : (at % 60 || 60) * (c.n - 1)

type Sound = (effect: Effect, step?: number) => void
type Add = (at: number, lasts: number, set: (t: number) => void, sound?: () => void) => void
/** A note for each ring, higher and higher. */
const note = (i: number): number => Math.min(9, i)

/** The camera, the doors and the two of them: `to` when they do what they do. */
function together(show: Show, add: Add, play: Sound, t: number): number {
  const kind = show.play
  add(
    t,
    0.55,
    (k) => (show.back = ease(k)),
    () => play('slide'),
  )
  t += 0.5
  add(
    t,
    0.3,
    (k) => (show.doors = k),
    () => play('creak'),
  )
  t += 0.2
  if (kind === 'peek') {
    add(
      t,
      0.4,
      (k) => (show.out = [k * 0.42, k * 0.42]),
      () => play('coo'),
    )
    return t + 0.6
  }
  const both = kind !== 'goose' && kind !== 'bear'
  add(
    t,
    0.45,
    (k) => (show.out = [both || kind === 'goose' ? k : 0, both || kind === 'bear' ? k : 0]),
    () => play(kind === 'bear' ? 'hop' : 'quack', 1),
  )
  t += 0.45
  if (kind !== 'together') return t + 0.35
  add(
    t,
    1.9,
    (k) => (show.beat = 1 + k * 5),
    () => play('dance'),
  )
  add(
    t,
    1.9,
    (k) => (show.cheer = k),
    () => play('bell'),
  )
  return t + 1.6
}

function ringShow(job: Ring, start: number, cog: Cog, show: Show, add: Add, play: Sound): number {
  const rang = rings({ start, cog }, job.want.length)
  const parts = partsAt(job, rang)
  show.play = parts < 0 ? 'dance' : parts === 0 ? 'nightcap' : 'bump'
  show.marks = [[], []]
  add(
    0.05,
    0.6,
    (k) => {
      show.back = show.card = ease(k)
    },
    () => play('slide'),
  )
  add(
    0.6,
    0.3,
    (k) => (show.doors = k),
    () => play('creak'),
  )
  const [first, beat] = [1, 0.74]
  let from = start
  rang.forEach((_, i) => {
    const t = first + i * beat
    if (i > 0) {
      const [a, by] = [from, byOf(rang[i - 1] ?? start, cog)]
      add(
        t - 0.46,
        0.44,
        (k) => {
          show.hands[0] = lerp(a, a + by, cog.by === 'add' ? k : ease(k))
          show.way = [a, by, cog.by === 'add' ? k : ease(k)]
          show.turn = i - 1 + k
        },
        () => play(cog.by === 'add' ? 'cog' : 'windup'),
      )
      from = a + by
    }
    add(
      t,
      0.75,
      (k) => (show.bell[0] = k),
      () => play('stone', note(i * 2)),
    )
    add(t, 0.32, (k) => {
      show.drop[i] = k
      show.rang = rang.slice(0, Math.max(show.rang.length, i + 1))
      show.marks[0] = [...show.rang]
    })
  })
  const last = first + (rang.length - 1) * beat
  let end = last + 0.75
  if (show.play === 'dance') {
    add(
      first - 0.1,
      0.4,
      (k) => (show.out = [k, k]),
      () => play('quack', 1),
    )
    rang.forEach((_, i) => {
      if (i)
        add(
          first + i * beat,
          0.4,
          (k) => (show.beat = i - 1 + k),
          () => play(i % 2 ? 'hop' : 'patter'),
        )
    })
    add(last + 0.45, 0.4, (k) => (show.bow = ease(k)))
    add(
      last + 0.4,
      1.5,
      (k) => (show.cheer = k),
      () => play('bell'),
    )
    end = last + 1.25
  } else if (show.play === 'nightcap') {
    add(
      first + 0.15,
      0.7,
      (k) => (show.out = [0, k]),
      () => play('creak'),
    )
    add(
      first + 1,
      last - first - 0.9,
      (k) => (show.beat = k * 3),
      () => play('coo'),
    )
    add(
      last + 0.45,
      0.6,
      (k) => (show.out = [0, 1 - k]),
      () => play('patter'),
    )
    add(
      last + 0.95,
      0.25,
      (k) => (show.doors = 1 - k),
      () => play('thump'),
    )
    end = last + 1.1
  } else {
    const off = first + parts * beat
    // One a little after the other, both in a hurry.
    add(
      off,
      0.5,
      (k) => (show.out = [k, show.out[1]]),
      () => play('quack', 0),
    )
    add(
      off + 0.42,
      0.42,
      (k) => (show.out = [show.out[0], k]),
      () => play('patter'),
    )
    add(
      off + 0.78,
      1.5,
      (k) => (show.bump = k),
      () => {
        play('thump')
        play('boing')
      },
    )
    end = Math.max(end, off + 1.9)
  }
  return end
}

function nestShow(job: Nests, nest: number, show: Show, add: Add, play: Sound): number {
  const last = job.nests.at(-1) ?? 0
  const all = ringsTo(job, last)
  const beat = Math.max(0.26, Math.min(0.55, 3.6 / Math.max(1, all.length - 3)))
  show.marks = [all.slice(0, 3), []]
  let t = 0.35
  all.slice(3).forEach((v, i) => {
    const from = v - job.cog.n
    add(
      t,
      beat * 0.62,
      (k) => {
        show.hands[0] = lerp(from, v, k)
        show.way = [from, job.cog.n, k]
        show.turn = i + k
      },
      () => play('cog'),
    )
    t += beat * 0.66
    add(
      t,
      0.5,
      (k) => {
        show.bell[0] = k
        if (!show.marks[0]?.includes(v)) show.marks[0] = all.slice(0, i + 4)
      },
      () => play('stone', note(i)),
    )
    if (v === nest)
      add(
        t,
        1,
        (k) => (show.shaken = k),
        () => {
          play('flap')
          play('boing')
        },
      )
    t += beat * 0.34
  })
  // On past the last ring, where the last nest is a quiet one.
  t += 0.45
  if (nest === job.nests[quiet(job)]) {
    add(
      t - 0.2,
      1.2,
      (k) => (show.cheer = k * 0.001),
      () => play('star'),
    )
    t += 0.2
  } else t += 0.35
  add(t, 0.5, (k) => (show.card = ease(k)))
  return t + 0.3
}

function meetShow(job: Meet, flag: number, show: Show, add: Add, play: Sound): number {
  const come = verdict(job, flag)
  show.play = ({ both: 'together', before: 'after', none: 'peek', one: null } as const)[come]
  if (come === 'one') show.play = ringsAt(job.bells[0], flag) ? 'goose' : 'bear'
  show.marks = [[], []]
  const was = [...show.hands]
  add(
    0.05,
    0.4,
    (k) => {
      show.hands = was.map((h, i) => lerp(h, job.bells[i]?.start ?? 0, ease(k)))
    },
    () => play('windup'),
  )
  const each = Math.min(0.13, 4.2 / flag)
  const begin = 0.5
  job.bells.forEach((b, i) => {
    for (const v of ringsTo(b, flag)) {
      const t = begin + v * each
      if (v > b.start)
        add(t - Math.min(0.2, each * 2), Math.min(0.2, each * 2), (k) => {
          show.hands[i] = lerp(v - b.cog.n, v, k)
        })
      add(
        t,
        0.45,
        (k) => {
          show.bell[i] = k
          const had = show.marks[i] ?? []
          if (!had.includes(v)) show.marks[i] = [...had, v]
        },
        () => play('stone', i ? 7 : 2),
      )
    }
  })
  let t = begin + flag * each + 0.55
  t = together(show, add, play, t)
  add(t, 0.5, (k) => (show.card = ease(k)))
  return t + 0.3
}

/** Everything a settled round shows. `touch` is called after each change. */
export function result(
  job: Job,
  made: { readonly at: number; readonly cog: Cog | null },
  show: Show,
  touch: () => void,
  sound: Sound,
): Judged {
  const steps: Step[] = []
  const add: Add = (at, lasts, set, ring) => {
    steps.push({
      at: Math.max(0, at),
      for: lasts,
      show: (k) => {
        set(k)
        touch()
      },
      ...(ring ? { sound: ring } : {}),
    })
  }
  const why = (t: number): void => {
    add(
      t,
      0.4,
      (k) => {
        show.why = k
        show.way = null
      },
      () => sound('write'),
    )
  }
  if (job.kind === 'ring') {
    const cog = made.cog ?? job.cog
    why(ringShow(job, made.at, cog, show, add, sound))
    const rang = rings({ start: made.at, cog }, job.want.length)
    const parts = partsAt(job, rang)
    return {
      right: parts < 0,
      line: parts < 0 ? RESULT.right : parts === 0 ? RESULT.first : RESULT.later,
      steps,
      told: NAME.rang(job, rang.slice(0, beforeTop({ start: made.at, cog }, rang.length))),
    }
  }
  if (job.kind === 'nests') {
    why(nestShow(job, made.at, show, add, sound))
    const right = !ringsAt(job, made.at)
    return {
      right,
      line: right ? RESULT.quiet : RESULT.shaken,
      steps,
      told: NAME.night(job, ringsTo(job, job.nests.at(-1) ?? 0)),
    }
  }
  why(meetShow(job, made.at, show, add, sound))
  const come = verdict(job, made.at)
  return { right: come === 'both', line: RESULT[come], steps, told: NAME.met(job) }
}
