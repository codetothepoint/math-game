// The Culture Room's rounds (specs/stalls/w09-culture-room.md §9): what the crew needs and when, what the flask holds, and how
// fast it doubles. Everything is counted in notches of the rail and in halvings of what is needed.
import { pick, seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export interface Culture {
  /** It holds what is needed, halved so many times. At level 2 that is the right rung. */
  readonly halvings: number
  /** Notches it takes to double, and to wake up first (level 5). */
  readonly double: number
  readonly wait: number
}
export interface Night {
  readonly id: string
  readonly level: Level
  /** Millions of cells per milliliter, where full-speed growth also ends (CR-30). */
  readonly need: number
  /** Minutes after midnight. */
  readonly crew: number
  /** Minutes from one notch to the next, how many notches there are, and which is the crew's. */
  readonly notch: number
  readonly notches: number
  readonly crewAt: number
  readonly cultures: readonly Culture[]
  /** CR-35: the most the flask can be set to is what is needed halved `first` times, and each rung is half the one above. */
  readonly ladder: { readonly first: number; readonly rungs: number } | null
  /** CR-36: readings one notch apart, from this notch on. */
  readonly yesterday: { readonly from: number; readonly readings: readonly number[] } | null
}

export const RUNGS = 5
const NEEDS = [320, 400, 480, 640, 800, 960, 1200, 1600] as const
const HOURS = [6, 7, 8, 9, 10] as const
const five = (v: number): number => Math.round(v / 5) * 5

/** CR-36: two doublings of yesterday's culture, or three where each takes one notch, to the nearest 5. */
export const curveOf = (base: number, double: number): number[] =>
  Array.from({ length: (double === 1 ? 3 : 2 * double) + 1 }, (_, i) =>
    five(base * 2 ** (i / double)),
  )

type Made = Omit<Night, 'id'>
/** A round's id has everything in it that makes it that round. */
const idOf = (n: Made): string =>
  [
    `${String(n.need)} by ${String(n.crew)}`,
    `${String(n.crewAt)} of ${String(n.notches)} x ${String(n.notch)}`,
    ...n.cultures.map(
      (c) => `${String(c.halvings)} x ${String(c.double)}${c.wait ? ` + ${String(c.wait)}` : ''}`,
    ),
    ...(n.ladder ? [`from ${String(n.ladder.first)}`] : []),
    ...(n.yesterday
      ? [`${String(n.yesterday.from)}: ${String(n.yesterday.readings[0] ?? 0)}`]
      : []),
  ].join(', ')
const made = (n: Made): Night => Object.freeze({ ...n, id: idOf(n) })

const EIGHT = {
  need: 800,
  crew: 8 * 60,
  notch: 30,
  notches: 11,
  crewAt: 8,
  ladder: null,
  yesterday: null,
} as const
const flask = (halvings: number, double: number, wait = 0): Culture => ({ halvings, double, wait })
/** CR-33. */
const FIRST: Readonly<Record<Level, Night>> = {
  1: made({ ...EIGHT, level: 1, cultures: [flask(4, 1)] }),
  2: made({
    ...EIGHT,
    level: 2,
    notches: 9,
    crewAt: 6,
    cultures: [flask(6, 1)],
    ladder: { first: 3, rungs: RUNGS },
  }),
  3: made({
    ...EIGHT,
    level: 3,
    cultures: [flask(3, 2)],
    yesterday: { from: 0, readings: curveOf(60, 2) },
  }),
  4: made({ ...EIGHT, level: 4, cultures: [flask(4, 1), flask(3, 2)] }),
  5: made({ ...EIGHT, level: 5, cultures: [flask(4, 1, 2)] }),
}

/** CR-34: how hard, from 0 to 2: more halvings, then slower doubling, then shorter notches. */
export type Step = 0 | 1 | 2
const STEPS: readonly Step[] = [0, 1, 2]
type Two = readonly [halvings: number, double: number]
type Three = readonly [halvings: number, double: number, wait: number]
const ONE: Readonly<Record<1 | 2 | 3, Readonly<Record<Step, readonly Two[]>>>> = {
  1: {
    0: [
      [2, 1],
      [3, 1],
    ],
    1: [
      [3, 1],
      [4, 1],
      [2, 2],
    ],
    2: [
      [3, 2],
      [4, 2],
      [2, 3],
      [4, 1],
    ],
  },
  2: {
    0: [
      [6, 1],
      [3, 2],
    ],
    1: [
      [4, 2],
      [3, 3],
    ],
    2: [
      [6, 1],
      [4, 2],
      [3, 3],
    ],
  },
  3: {
    0: [
      [2, 2],
      [3, 1],
    ],
    1: [
      [3, 2],
      [4, 1],
      [2, 3],
    ],
    2: [
      [4, 2],
      [2, 3],
      [3, 2],
    ],
  },
}
const PAIRS: Readonly<Record<Step, readonly (readonly [Two, Two])[]>> = {
  0: [
    [
      [3, 1],
      [2, 2],
    ],
    [
      [2, 1],
      [2, 2],
    ],
  ],
  1: [
    [
      [4, 1],
      [3, 2],
    ],
    [
      [3, 1],
      [2, 3],
    ],
    [
      [2, 2],
      [2, 3],
    ],
  ],
  2: [
    [
      [3, 2],
      [4, 1],
    ],
    [
      [4, 2],
      [2, 3],
    ],
    [
      [2, 3],
      [2, 2],
    ],
  ],
}
const SLOW: Readonly<Record<Step, readonly Three[]>> = {
  0: [
    [2, 1, 2],
    [3, 1, 1],
    [2, 1, 1],
  ],
  1: [
    [3, 1, 3],
    [4, 1, 2],
    [2, 2, 1],
    [2, 2, 2],
  ],
  2: [
    [3, 2, 1],
    [3, 2, 2],
    [2, 3, 1],
    [2, 3, 2],
    [2, 2, 3],
  ],
}

const between = (random: RandomSource, low: number, high: number): number =>
  low + Math.floor(random() * (high - low + 1))
/** Two decimals at most. */
const neat = (v: number): boolean => Number.isInteger(v * 4)

function draw(level: Level, step: Step, random: RandomSource): Night | null {
  const cultures =
    level === 4
      ? pick(random, PAIRS[step]).map(([h, d]) => flask(h, d))
      : level === 5
        ? [flask(...pick(random, SLOW[step]))]
        : [flask(...pick(random, ONE[level][step]))]
  const need = pick(random, NEEDS)
  const notch = step < 2 ? 30 : pick(random, [15, 20])
  const crew = pick(random, HOURS) * 60
  const back = cultures.map((c) => c.halvings * c.double + c.wait)
  const longest = Math.max(...back)
  if (level === 2) {
    // The glass begins when the shaker is free.
    const crewAt = longest
    const right = cultures[0]?.halvings ?? 0
    const ladder = { first: right - between(random, 1, 3), rungs: RUNGS }
    if (ladder.first < 1 || !neat(need / 2 ** (ladder.first + RUNGS - 1))) return null
    const notches = Math.min(11, Math.max(9, crewAt + between(random, 2, 3)))
    return made({ level, need, crew, notch, notches, crewAt, cultures, ladder, yesterday: null })
  }
  // CR-32: never the first notch, nor the last before the crew.
  if (Math.min(...back) < 2) return null
  const notches = between(random, 9, 11)
  const crewAt = notches - between(random, 2, 3)
  if (longest > crewAt - 1) return null
  if (cultures.some((c) => !neat(need / 2 ** c.halvings))) return null
  const all = { level, need, crew, notch, notches, crewAt, cultures, ladder: null }
  if (level !== 3) return made({ ...all, yesterday: null })
  const { double, halvings } = flask(
    ...([cultures[0]?.halvings ?? 1, cultures[0]?.double ?? 1] as const),
  )
  const base = five(between(random, need / 16, need / 5))
  const readings = curveOf(base, double)
  const last = readings.at(-1) ?? 0
  // CR-36: another amount than today's anywhere on it, so that it can't be read as today's.
  const today = need / 2 ** halvings
  if (last > (need * 3) / 4 || readings.includes(today) || base < 20) return null
  const room = crewAt - readings.length
  if (room < 0) return null
  return made({ ...all, yesterday: { from: between(random, 0, Math.min(1, room)), readings } })
}

/** So many to each step of a level. */
const MANY = 70
interface Pool {
  readonly all: readonly Night[]
  readonly steps: Readonly<Record<Step, readonly Night[]>>
}
function fill(level: Level): Pool {
  const random = seededRandom(9000 + level)
  const first = FIRST[level]
  const seen = new Map<string, Night>([[first.id, first]])
  const some = (step: Step): Night[] => {
    const mine = new Map<string, Night>()
    while (mine.size < MANY) {
      const n = draw(level, step, random)
      if (!n || seen.has(n.id)) continue
      mine.set(n.id, n)
      seen.set(n.id, n)
    }
    return [...mine.values()]
  }
  const [a = [], b = [], c = []] = STEPS.map(some)
  return { all: [...seen.values()], steps: { 0: a, 1: b, 2: c } }
}
const pools = new Map<Level, Pool>()
function poolOf(level: Level): Pool {
  const pool = pools.get(level) ?? fill(level)
  pools.set(level, pool)
  return pool
}
export const ROUNDS: Rounds<Night> & Required<Pick<Rounds<Night>, 'among'>> = {
  fixed: {
    1: FIRST[1].id,
    2: FIRST[2].id,
    3: FIRST[3].id,
    4: FIRST[4].id,
    5: FIRST[5].id,
  },
  pool: (level) => poolOf(level).all,
  // CR-34: a step on from the last one when that was right, and from a level's first round, or a miss, to the easiest.
  among(level, climb, lastId) {
    const { steps } = poolOf(level)
    const was = STEPS.find((s) => steps[s].some((n) => n.id === lastId))
    return steps[climb <= 0 || was === undefined ? 0 : was === 0 ? 1 : 2]
  },
}
export const isFirstEver = (night: Night): boolean => night === FIRST[1]
