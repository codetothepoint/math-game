// specs/stalls/w04-road-crew.md §4: the jobs of each level, and when the roads can be opened. A job is its roads as they lie at first, the
// rules they have to keep, and the houses that want one.
import type { Level } from '../shop/climb.ts'
import type { Round, Rounds } from '../shop/state.ts'
import {
  far,
  floods,
  inField,
  keeps,
  runsOver,
  same,
  wet,
  type Bond,
  type Hue,
  type Peg,
  type River,
  type Road,
  type Rule,
  type Sort,
} from './geo.ts'

export interface Job extends Round {
  readonly level: Level
  readonly roads: readonly Road[]
  readonly rules: readonly Rule[]
  readonly homes: readonly Peg[]
  readonly river: River | null
  /** Where every ray starts. */
  readonly pond: Peg | null
  /** RC-19: how long the bridge may be, in spaces. */
  readonly most: number
}
/** How much there is to read on the card: a rule for each, and more for a long one. */
export const weight = (job: Job): number =>
  job.rules.length +
  job.rules.filter(({ is }) => is === 'joins').length * 0.5 +
  (job.level === 3 || job.level === 4 ? job.roads.filter((r) => r.sort === 'ray').length * 0.3 : 0)
/** Both pegs of each road that can be moved, as the roads come. */
export interface Work {
  readonly at: readonly (readonly [Peg, Peg])[]
}

const HUES: readonly Hue[] = ['Red', 'Blue', 'Yellow', 'Green', 'Purple', 'Bridge']
const BONDS: Readonly<Record<string, Bond>> = {
  '//': 'beside',
  '+': 'square',
  '<': 'narrow',
  '>': 'wide',
}
function peg(text = ''): Peg {
  const [x = NaN, y = NaN] = text.split(',').map(Number)
  if (!inField([x, y])) throw new Error(`no peg ${text}`)
  return [x, y]
}
/**
 * A round's id is all of it. Each road is its two pegs, with `built` and `ray` where it is that, or how long a bridge may be.
 * `blue//red` is beside, `blue+red` at a square corner, `blue<red` at a narrow one and `blue>red` at a wide one.
 */
export function readJob(id: string, level: Level): Job {
  const roads: Road[] = []
  const rules: Rule[] = []
  let homes: readonly Peg[] = []
  let river: River | null = null
  let most = 0
  const at = (name = ''): number => roads.findIndex((r) => r.hue.toLowerCase() === name)
  for (const part of id.split('; ')) {
    const [what = '', ...rest] = part.split(' ')
    const [, who, bond = '', to] = /^([a-z]+)(\/\/|\+|<|>)([a-z]+)$/.exec(what) ?? []
    const is = BONDS[bond]
    if (is) rules.push({ is, who: at(who), to: at(to) })
    else if (what === 'homes') homes = rest.map(peg)
    else if (what === 'river') river = { a: peg(rest[0]), b: peg(rest[1]) }
    else {
      const hue = HUES.find((h) => h.toLowerCase() === what)
      if (!hue) throw new Error(`no road ${what}`)
      const sort: Sort = hue === 'Bridge' ? 'bridge' : rest.includes('ray') ? 'ray' : 'line'
      roads.push({ hue, sort, built: rest.includes('built'), a: peg(rest[0]), b: peg(rest[1]) })
      if (sort === 'bridge') {
        most = Number(rest[2])
        rules.push({ is: 'joins', who: roads.length - 1, to: at('red'), and: at('blue') })
      }
    }
  }
  const pond = roads.find((r) => r.sort === 'ray')?.a ?? null
  return { id, level, roads, rules, homes, river, pond, most }
}

const fixed: Readonly<Record<Level, string>> = {
  1: 'red 0,5 12,5 built; blue 2,3 5,2; yellow 7,4 11,2; blue//red; yellow+red; homes 11,5 3,1 5,1 9,0 9,2',
  2: 'red 0,1 12,5 built; blue 2,4 5,4; yellow 9,5 11,2; blue//red; yellow+red; homes 6,3 7,1 4,0 8,5 9,2',
  3: 'red 6,2 9,2; blue 7,6 10,5; green 3,1 1,3 ray; blue//red; green+red; homes 9,4 7,5 11,3 11,1 1,6 5,5 4,3',
  4: 'red 0,5 12,5 built; blue 6,1 9,2; bridge 7,4 9,4 4; river 0,3 12,3; blue//red; homes 2,5 4,3 2,1 9,1',
  5: 'red 6,5 12,5 ray built; green 6,5 5,2 ray; blue 6,5 9,6 ray; green<red; blue>red; homes 9,3 2,1 10,5 12,1 4,3',
}
/** RC-16: three roads the first time, and then a second pair. */
const PAIR: readonly string[] = [
  'red 0,0 1,3 built; blue 9,1 7,1; yellow 5,0 4,2; blue+red; yellow//red; homes 0,0 4,5 3,2 10,2',
  'red 2,6 5,4 built; blue 11,6 9,3; yellow 1,2 1,4; blue//red; yellow+red; homes 12,4 3,1 2,6 9,6',
  'red 5,0 8,2 built; blue 6,6 6,3; yellow 2,6 1,2; blue//red; yellow+red; homes 3,6 5,0 0,4 5,5',
  'red 1,3 4,4 built; blue 12,5 11,2; yellow 1,4 3,5; blue+red; yellow//red; homes 10,6 12,1 8,1 7,4',
  'red 4,6 6,5 built; blue 0,0 4,1; yellow 12,4 10,1; blue+red; yellow//red; homes 11,0 5,3 12,5 6,5',
  'red 0,1 3,2 built; blue 4,6 1,3; yellow 11,1 8,1; blue//red; yellow+red; homes 7,2 9,4 2,3 8,5',
]
const PAIRS: readonly string[] = [
  'red 3,6 6,4 built; blue 6,0 9,3; yellow 4,4 6,6; purple 12,3 9,1; blue//red; yellow+red; purple//yellow; homes 9,4 1,0 5,6 3,6 4,2 1,4',
  'red 2,1 5,3 built; blue 4,4 7,6; yellow 9,0 7,0; purple 9,2 12,5; blue+red; yellow//red; purple//blue; homes 0,5 5,3 4,5 10,1',
  'red 0,0 3,2 built; blue 2,4 0,6; yellow 9,5 6,6; purple 7,3 10,2; blue+red; yellow//red; purple//blue; homes 11,0 4,0 12,2 7,2 6,4',
  'red 4,5 7,3 built; blue 5,3 6,0; yellow 1,0 2,3; purple 8,4 12,5; blue+red; yellow//red; purple//blue; homes 7,6 10,4 5,1 2,1 10,1',
  'red 0,5 1,4 built; blue 12,4 12,2; yellow 6,4 7,0; purple 4,4 2,1; blue//red; yellow+red; purple//yellow; homes 2,3 9,5 10,4 10,1 5,4 9,0',
  'red 0,0 3,1 built; blue 7,1 8,4; yellow 3,2 5,0; purple 9,2 5,3; blue//red; yellow+red; purple//yellow; homes 5,5 8,6 10,0 0,0 12,6',
  'red 0,3 1,4 built; blue 10,3 6,2; yellow 3,3 2,0; purple 10,6 8,4; blue//red; yellow+red; purple//yellow; homes 0,3 12,5 11,6 6,0 5,5 2,2',
  'red 1,1 3,2 built; blue 5,4 6,1; yellow 1,5 0,2; purple 9,3 7,6; blue+red; yellow//red; purple//blue; homes 3,0 11,2 5,1 8,1 1,1 6,5 12,0',
  'red 10,6 11,3 built; blue 0,0 1,2; yellow 7,2 9,1; purple 11,6 7,5; blue//red; yellow+red; purple//yellow; homes 3,3 9,5 12,0 5,1 0,6 8,2',
  'red 2,4 5,2 built; blue 0,4 2,1; yellow 9,3 9,5; purple 7,3 7,5; blue+red; yellow//red; purple//blue; homes 12,3 4,6 8,0 10,2 2,6 10,0',
]
const LIST: Readonly<Record<Level, readonly string[]>> = {
  1: [
    fixed[1],
    'red 0,4 1,4 built; blue 12,5 11,1; yellow 5,0 6,3; blue+red; yellow//red; homes 4,6 9,4 10,6 2,5',
    'red 0,1 1,1 built; blue 9,4 7,5; yellow 1,2 4,4; blue//red; yellow+red; homes 3,1 4,3 5,4 4,6',
    'red 7,0 7,1 built; blue 12,2 11,6; yellow 1,6 4,4; blue+red; yellow//red; homes 3,1 5,0 11,1 5,5 7,4',
    'red 9,0 9,1 built; blue 1,4 0,6; yellow 7,4 6,2; blue//red; yellow+red; homes 9,0 3,6 2,5 6,5 3,2',
    'red 0,2 1,2 built; blue 6,4 4,5; yellow 12,6 10,3; blue+red; yellow//red; homes 7,1 5,5 7,4 8,2',
    'red 1,0 1,1 built; blue 3,4 0,5; yellow 0,1 3,1; blue+red; yellow//red; homes 11,0 1,4 11,5 8,3',
    'red 0,3 1,3 built; blue 5,0 4,4; yellow 0,1 0,4; blue+red; yellow//red; homes 6,6 3,0 12,6 2,3 3,5',
    'red 0,1 1,1 built; blue 9,3 6,6; yellow 8,6 5,3; blue+red; yellow//red; homes 2,6 12,1 7,6 6,5 6,2',
    'red 3,0 3,1 built; blue 8,4 7,2; yellow 7,0 9,2; blue//red; yellow+red; homes 5,6 6,2 2,2 3,0 5,3',
    'red 0,4 1,4 built; blue 7,3 4,1; yellow 6,1 9,3; blue//red; yellow+red; homes 9,1 4,4 8,0 8,3',
    'red 11,0 11,1 built; blue 5,4 2,3; yellow 9,3 7,1; blue//red; yellow+red; homes 1,6 4,2 1,1 11,4 7,2',
  ],
  2: [fixed[2], ...PAIR, ...PAIRS],
  3: [
    fixed[3],
    'red 8,1 9,3 built; blue 8,4 5,1; green 3,4 6,4 ray; blue//red; green+red; homes 7,2 5,3 10,5 12,3',
    'red 9,0 10,1 built; blue 4,3 4,1; yellow 0,3 2,2; green 5,5 2,6 ray; blue//red; green+red; yellow//green; homes 7,3 0,1 11,2 11,5 10,4 1,0',
    'red 0,3 2,1; blue 6,5 10,5; green 7,1 7,3 ray; blue+red; green//red; homes 1,6 2,2 10,3 5,0',
    'red 2,5 1,2; blue 4,0 6,3; green 3,1 7,0 ray; blue+red; green+blue; homes 5,3 8,1 11,2 6,4 12,1 11,4',
    'red 1,5 4,4 built; blue 4,2 7,5; green 8,1 10,4 ray; blue+red; green//red; homes 5,2 4,6 10,2 2,3',
    'red 5,6 8,5 built; blue 7,0 8,2; yellow 4,2 2,5; green 5,1 2,3 ray; blue//red; green+red; yellow//green; homes 0,5 12,6 10,0 6,4 5,6 9,2',
    'red 2,5 3,3 built; blue 1,2 4,3; green 7,1 5,1 ray; blue+red; green+blue; homes 8,3 5,5 2,5 12,5',
    'red 6,1 9,3 built; blue 0,1 3,0; green 3,5 1,4 ray; blue//red; green+red; homes 11,2 5,2 9,3 8,0',
    'red 8,0 9,3 built; blue 1,2 3,5; green 3,3 1,4 ray; blue+red; green//red; homes 6,6 12,4 2,0 10,6',
    'red 5,1 8,3 built; blue 7,1 3,1; yellow 2,5 3,3; green 11,2 11,0 ray; blue//red; green+red; yellow//green; homes 9,5 1,3 6,3 8,0 11,5',
    'red 3,6 5,3 built; blue 8,0 9,3; green 7,3 4,2 ray; blue+red; green//red; homes 9,0 5,6 2,4 3,6',
    'red 0,0 3,2 built; blue 6,2 10,2; green 8,1 12,0 ray; blue+red; green+blue; homes 11,1 6,4 9,4 11,3',
  ],
  4: [
    fixed[4],
    'red 2,6 3,5 built; blue 10,3 8,4; bridge 0,6 0,5 5; river 0,4 1,3; blue//red; homes 2,0 1,3 2,4 1,1 2,6',
    'red 3,0 3,1 built; blue 1,3 4,6; bridge 8,5 7,3 6; river 5,0 5,1; blue//red; homes 3,0 5,2 7,6 7,4 4,3',
    'red 2,4 5,5 built; blue 7,2 8,0; bridge 12,3 10,3 5; river 1,1 4,2; blue//red; homes 3,2 10,2 7,1 8,6',
    'red 0,3 2,4 built; blue 2,2 2,0; bridge 8,0 7,0 5; river 0,0 2,1; blue//red; homes 7,2 8,4 4,5 5,1',
    'red 9,6 10,5 built; blue 5,5 5,2; bridge 8,4 7,3 5; river 5,6 6,5; blue//red; homes 3,6 11,4 8,1 8,3 9,4',
    'red 1,6 2,4 built; blue 11,5 7,5; bridge 12,2 12,3 5; river 4,6 5,4; blue//red; homes 5,4 4,3 8,1 1,6',
    'red 0,0 1,0 built; blue 4,6 1,5; bridge 10,3 10,4 5; green 1,3 5,4 ray; river 0,2 1,2; blue//red; green+blue; homes 11,5 1,6 10,0 7,2 7,4 4,5',
    'red 10,6 11,5 built; blue 6,3 6,0; bridge 12,1 10,1 5; green 10,3 7,6 ray; river 8,6 9,5; blue//red; green+blue; homes 9,5 8,1 12,4 7,4 7,0',
    'red 1,2 3,1 built; blue 8,2 11,2; bridge 9,6 8,6 5; green 9,1 7,4 ray; river 1,4 3,3; blue//red; green+blue; homes 11,5 12,1 3,4 2,6 2,3 3,1',
    'red 5,0 5,1 built; blue 8,5 11,4; bridge 2,1 2,3 4; green 2,5 0,3 ray; river 3,0 3,1; blue//red; green+blue; homes 5,3 1,2 1,0 3,1 0,5',
    'red 1,0 1,1 built; blue 8,3 11,2; bridge 8,0 6,0 5; green 5,1 5,3 ray; river 4,0 4,1; blue//red; green+blue; homes 10,1 4,3 2,3 6,5 1,0',
    'red 5,0 6,1 built; blue 7,0 10,1; bridge 1,3 0,5 5; green 2,1 2,5 ray; river 3,0 4,1; blue//red; green+blue; homes 5,0 0,3 3,4 4,5 7,4',
    'red 0,4 3,5 built; blue 10,4 7,1; bridge 12,0 11,1 5; green 7,3 4,2 ray; river 2,2 5,3; blue//red; green+blue; homes 1,2 5,1 11,3 6,6 8,0',
  ],
  5: [
    fixed[5],
    'red 5,3 9,5 ray built; green 5,3 3,6 ray; blue 5,3 6,5 ray; green<red; blue>red; homes 0,3 9,5 7,3 10,3 2,3',
    'red 10,2 9,3 ray built; blue 10,2 12,4 ray; green 10,2 10,6 ray; blue<red; green>red; homes 12,2 5,2 0,2 8,4',
    'red 7,5 6,3 ray built; blue 7,5 11,4 ray; green 7,5 4,4 ray; blue<red; green>red; homes 6,3 4,3 9,5 11,5 1,1',
    'red 7,4 9,2 ray built; green 7,4 9,6 ray; blue 7,4 11,5 ray; yellow 0,4 3,2; green<red; blue>red; yellow//green; homes 5,4 2,6 7,0 9,2 3,4',
    'red 6,2 10,2 ray built; blue 6,2 3,0 ray; green 6,2 7,6 ray; yellow 9,6 12,3; blue<red; green>red; yellow//green; homes 8,1 9,4 11,2 4,6 6,5',
    'red 5,2 1,6 ray built; blue 5,2 7,2 ray; green 5,2 4,6 ray; yellow 10,1 11,4; blue<red; green>red; yellow//blue; homes 2,5 7,4 5,6 5,0 5,4',
    'red 8,2 7,3 ray built; blue 8,2 12,2 ray; green 8,2 10,4 ray; yellow 3,3 5,3; blue<red; green>red; yellow+blue; homes 5,2 8,0 4,6 1,4 1,1 2,2',
    'red 2,4 5,1 ray built; green 2,4 4,6 ray; blue 2,4 6,5 ray; yellow 9,4 12,3; green<red; blue>red; yellow//blue; homes 6,2 6,0 4,4 0,4 11,2',
    'red 5,4 11,1 ray built; green 5,4 4,6 ray; blue 5,4 6,6 ray; yellow 8,1 10,0; green<red; blue>red; yellow+green; homes 5,1 3,4 7,2 11,1 2,2 1,4',
    'red 5,2 12,2 ray built; blue 5,2 4,5 ray; green 5,2 8,3 ray; yellow 2,6 0,5; blue<red; green>red; yellow+red; homes 8,1 7,0 8,5 9,2 1,6 3,4',
    'red 6,4 2,2 ray built; blue 6,4 5,6 ray; green 6,4 5,1 ray; yellow 8,2 11,0; blue<red; green>red; yellow+green; homes 12,4 1,4 9,4 0,1 11,3 4,4',
    'red 7,1 11,5 ray built; green 7,1 4,2 ray; blue 7,1 8,5 ray; yellow 1,2 2,4; green<red; blue>red; yellow//blue; homes 7,4 8,3 3,3 10,4 7,6 4,1',
    'red 4,1 5,2 ray built; green 4,1 1,0 ray; blue 4,1 3,3 ray; yellow 11,2 10,5; green<red; blue+red; yellow//green; homes 6,1 8,5 2,3 12,1 0,5 9,4 12,4',
    'red 5,2 5,0 ray built; blue 5,2 8,3 ray; green 5,2 4,6 ray; yellow 1,6 3,4; blue<red; green+red; yellow//green; homes 11,2 5,0 9,6 1,0 2,6 3,1',
    'red 2,4 9,4 ray built; blue 2,4 0,3 ray; green 2,4 5,2 ray; yellow 11,1 12,5; blue<red; green+red; yellow//blue; homes 2,1 4,5 6,6 12,1 10,4 10,0',
    'red 2,1 12,1 ray built; green 2,1 0,3 ray; blue 2,1 4,3 ray; yellow 7,4 11,3; green<red; blue+red; yellow+green; homes 4,2 2,4 7,5 7,1 6,3',
    'red 6,1 9,1 ray built; blue 6,1 4,0 ray; green 6,1 3,4 ray; yellow 12,3 9,6; blue<red; green+red; yellow+red; homes 10,0 10,2 6,6 9,3 9,1 12,5 6,4',
  ],
}
const made = new Map<Level, readonly Job[]>()
const pool = (level: Level): readonly Job[] => {
  const all = made.get(level) ?? LIST[level].map((id) => readJob(id, level))
  made.set(level, all)
  return all
}
let pairs: { readonly first: readonly Job[]; readonly then: readonly Job[] } | null = null
export const ROUNDS: Rounds<Job> = {
  fixed,
  pool,
  /** RC-16. */
  among(level, climb) {
    if (level !== 2) return pool(level)
    pairs ??= {
      first: pool(2).filter((j) => j.roads.length === 3),
      then: pool(2).filter((j) => j.roads.length === 4),
    }
    return climb > 0 ? pairs.then : pairs.first
  },
}
/** SH-01: the first move of the first round ever that is right: Blue's second grip, to this peg. */
export const FIRST = { road: 1, end: 1, to: [5, 1] as Peg } as const

// ── what the player makes of it ──
export const fresh = (job: Job): Work => ({
  at: job.roads.flatMap((r) => (r.built ? [] : [[r.a, r.b] as const])),
})
/** All the roads of the job, as the player has them. */
export function laid(job: Job, { at }: Work): readonly Road[] {
  let i = 0
  return job.roads.map((r) => {
    if (r.built) return r
    const [a, b] = at[i++] ?? [r.a, r.b]
    return { ...r, a, b }
  })
}
/** Whether a road can have its two pegs there. */
export function may(job: Job, r: Road, a: Peg, b: Peg): boolean {
  if (!inField(a) || !inField(b) || same(a, b)) return false
  if (r.sort === 'ray') return same(a, r.a)
  return r.sort !== 'bridge' || (far(a, b) <= job.most && !wet(job.river, a) && !wet(job.river, b))
}
/** RC-04: a house on a road. The one in the river can only be reached by the bridge. */
export const served = (job: Job, roads: readonly Road[], p: Peg): boolean =>
  roads.some((r) => runsOver(r, p) && (r.sort === 'bridge' || !wet(job.river, p)))
export interface Standing {
  readonly homes: readonly boolean[]
  readonly rules: readonly boolean[]
  /** RC-08: every house, and every rule, and no road in the water. */
  readonly done: boolean
}
export function judge(job: Job, work: Work): Standing {
  const roads = laid(job, work)
  const homes = job.homes.map((p) => served(job, roads, p))
  const rules = job.rules.map((r) => keeps(roads, r))
  const dry = !roads.some((r) => r.sort !== 'bridge' && floods(job.river, r))
  return { homes, rules, done: dry && homes.every(Boolean) && rules.every(Boolean) }
}
export const solved = (job: Job, roads: readonly Road[]): boolean =>
  job.homes.every((p) => served(job, roads, p)) &&
  job.rules.every((r) => keeps(roads, r)) &&
  !roads.some((r) => r.sort !== 'bridge' && floods(job.river, r))

/** What was kept, if it can be this round's. */
export function readWork(x: unknown, job: Job): Work | null {
  const at = (x as { at?: unknown } | null | undefined)?.at
  const mine = job.roads.filter((r) => !r.built)
  if (!Array.isArray(at) || at.length !== mine.length) return null
  const pegs = at.map((pair: unknown, i) => {
    if (!Array.isArray(pair) || pair.length !== 2) return null
    const two = pair.map((p: unknown) =>
      Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v))
        ? ([p[0], p[1]] as Peg)
        : null,
    )
    const [a, b] = two
    const r = mine[i]
    return a && b && r && may(job, r, a, b) ? ([a, b] as const) : null
  })
  return pegs.every((p) => p !== null) ? { at: pegs } : null
}
