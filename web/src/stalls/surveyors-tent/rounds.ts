// specs/stalls/w04-surveyors-tent.md §3 and §4: which way each chest is from each landmark, and what comes of the directions a player
// points or writes. Everything is a whole number of degrees from North, the way a clock goes.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export const KINDS = ['oak', 'well', 'mill', 'pine', 'tower', 'hive', 'rock', 'bell'] as const
export type Kind = (typeof KINDS)[number]
/** One chest to dig up (levels 1 and 2), two of them (3), one to write about (4), and one of each (5). */
export type Job = 'dig' | 'both' | 'write' | 'mixed'
export interface Mark {
  readonly kind: Kind
  /** The direction of each chest from here, or null where the card has none. */
  readonly to: readonly (number | null)[]
}
export interface Find {
  readonly id: string
  readonly level: Level
  readonly job: Job
  readonly marks: readonly Mark[]
  /** The barn stands between this landmark and this chest. */
  readonly blocked: readonly [mark: number, chest: number] | null
}
/** SV-15 to SV-19: how many degrees apart the places are where a string can stay, or a number that is written. */
export const STEP: Readonly<Record<Level, number>> = { 1: 30, 2: 10, 3: 10, 4: 10, 5: 5 }
const JOB: Readonly<Record<Level, Job>> = { 1: 'dig', 2: 'dig', 3: 'both', 4: 'write', 5: 'mixed' }

export const turned = (deg: number): number => ((deg % 360) + 360) % 360
/** The nearest place where a string can stay. */
export const settled = (deg: number, step: number): number =>
  turned(Math.round(turned(deg) / step) * step)

/**
 * A round's id is all of it: each landmark with its direction to the first chest and to the second. "-" is none, and "#" stands
 * where the barn is in the way: with a number after it, the string is laid that way, as far as the barn.
 */
function read(id: string, level: Level): Find {
  let blocked: Find['blocked'] = null
  const marks = id.split(', ').map((row, m): Mark => {
    const [kind = '', ...to] = row.split(' ')
    const who = KINDS.find((k) => k === kind)
    if (!who) throw new Error(`no landmark ${kind}`)
    to.forEach((t, c) => {
      if (t.startsWith('#')) blocked = [m, c]
    })
    return { kind: who, to: to.map((t) => (/^#?\d+$/.test(t) ? Number(t.replace('#', '')) : null)) }
  })
  const chests = Math.max(...marks.map((m) => m.to.length))
  return {
    id,
    level,
    job: JOB[level],
    marks: marks.map((m) => ({
      ...m,
      to: Array.from({ length: chests }, (_, c) => m.to[c] ?? null),
    })),
    blocked,
  }
}
const fixed: Readonly<Record<Level, string>> = {
  1: 'oak 60, well 300',
  2: 'oak 70, well 320',
  3: 'oak 70 #, well 210 160, mill 130 130',
  4: 'oak 120, well 210, mill #160',
  5: 'oak 85 130, well 310, mill - 215',
}
const LIST: Readonly<Record<Level, readonly string[]>> = {
  1: [
    fixed[1],
    'mill 150, pine 240',
    'tower 30, oak 330',
    'well 120, hive 60',
    'rock 210, bell 300',
    'pine 90, mill 210',
    'hive 240, tower 120',
    'bell 60, rock 330',
    'oak 270, pine 150',
    'well 300, tower 210',
    'mill 30, hive 270',
    'rock 120, well 210',
    'tower 150, bell 60',
    'pine 330, oak 240',
  ],
  2: [
    fixed[2],
    'mill 110, tower 230',
    'rock 160, hive 250',
    'pine 20, bell 280',
    'well 130, oak 50',
    'hive 200, mill 100',
    'tower 340, rock 220',
    'bell 10, pine 70',
    'oak 290, well 190',
    'mill 140, rock 260',
    'hive 310, tower 40',
    'pine 170, mill 80',
    'bell 350, oak 250',
    'rock 100, pine 20',
    'well 230, bell 320',
  ],
  3: [
    fixed[3],
    'pine 260 260, tower 180 #, hive 140 210',
    'well 290 220, mill 170 170, rock # 250',
    'bell 260 #, oak 350 350, pine 230 290',
    'tower 310 310, hive 280 240, well # 30',
    'rock 230 270, bell 280 #, mill 340 340',
    'pine 180 180, oak 60 110, tower 100 #',
    'hive # 80, well 320 320, bell 280 200',
    'mill 290 210, pine # 80, rock 330 330',
    'oak 10 #, hive 70 70, tower 100 150',
    'bell 20 20, rock # 90, well 80 130',
    'mill 330 20, tower 300 300, pine # 230',
    'hive 30 350, oak # 110, bell 60 60',
  ],
  4: [
    fixed[4],
    'pine 30, tower 80, hive #340',
    'rock 210, bell #270, oak 320',
    'well #15, pine 320, mill 50',
    'tower 170, hive 140, rock #95',
    'bell 290, well 330, pine #20',
    'hive 330, oak #280, tower 240',
    'mill 110, rock 210, bell #160',
    'pine #60, well 20, hive 350',
    'tower 250, bell 130, mill #195',
    'oak 190, rock #230, well 160',
    'hive 340, mill 10, pine #300',
    'bell 240, tower #280, oak 320',
    'rock 70, pine 160, hive #110',
  ],
  5: [
    fixed[5],
    'tower 215 270, pine 285, bell - 345',
    'hive 265 150, rock 205, oak - 215',
    'mill 130 290, well 345, tower - 355',
    'rock 5 260, hive 70, pine - 155',
    'bell 295 180, oak 345, well - 285',
    'pine 150 30, mill 215, rock - 275',
    'well 235 160, tower 155, hive - 95',
    'oak 350 160, bell 65, mill - 95',
    'tower 205 80, rock 150, pine - 25',
    'hive 285 350, well 345, bell - 295',
    'mill 340 20, pine 305, oak - 335',
    'rock 55 120, bell 355, tower - 155',
  ],
}
const pools = new Map<Level, readonly Find[]>()
export const ROUNDS: Rounds<Find> = {
  fixed,
  pool(level) {
    let all = pools.get(level)
    if (!all) pools.set(level, (all = Object.freeze(LIST[level].map((id) => read(id, level)))))
    return all
  },
}

// ── what a player makes of it ──
/** Levels 1, 2, 3 and 5: where each string points, once it has been pulled. Levels 4 and 5: the directions that are written. */
export interface Work {
  readonly at: readonly (number | null)[]
  readonly wrote: readonly (number | null)[]
}
export const fresh = (f: Find): Work => ({
  at: f.marks.map(() => null),
  wrote: f.marks.map(() => null),
})
/** Whether a landmark's string is the player's to pull. */
export const pulls = (f: Find, i: number): boolean =>
  f.job === 'dig' || f.job === 'both' || (f.job === 'mixed' && i < 2)
/** Whether its direction is the player's to write. */
export const writes = (f: Find, i: number): boolean =>
  f.job === 'write' ? f.blocked?.[0] !== i : f.job === 'mixed' && i === 2
/** The chest whose direction is written. */
export const seenChest = (f: Find): number => (f.job === 'write' ? 0 : f.job === 'mixed' ? 1 : -1)
/** The direction that has to be written, and the one that is there already at level 5. */
export const written = (f: Find, i: number): number | null => {
  const c = seenChest(f)
  return c < 0 || f.blocked?.[0] === i ? null : (f.marks[i]?.to[c] ?? null)
}

/** What may be amiss with a direction, each of them only where it is so (EU-03). */
export type Slip = 'opposite' | 'counter' | 'less' | 'more' | 'list'
export function slipOf(got: number, want: readonly number[]): Slip {
  if (want.some((w) => turned(w + 180) === got)) return 'opposite'
  if (want.some((w) => turned(-w) === got)) return 'counter'
  const [w] = want
  return want.length > 1 || w === undefined ? 'list' : got < w ? 'less' : 'more'
}
export type What =
  | { readonly is: 'points'; readonly deg: number; readonly slip: Slip; readonly wrote: boolean }
  | { readonly is: 'unused' | 'elsewhere' }
export interface Verdict {
  readonly right: boolean
  readonly found: readonly boolean[]
  /** Which landmark's string, or number, is as it should be. */
  readonly good: readonly boolean[]
  /** After a miss: the landmark the keeper names, and what about it. */
  readonly mark: number
  readonly what: What
}
export function judge(f: Find, w: Work): Verdict {
  const seen = seenChest(f)
  const chests = f.marks[0]?.to.length ?? 1
  const found = Array.from({ length: chests }, (_, c) =>
    c === seen
      ? f.marks.every((_, i) => !writes(f, i) || w.wrote[i] === written(f, i))
      : f.marks.filter((m, i) => w.at[i] !== null && w.at[i] !== undefined && w.at[i] === m.to[c])
          .length > 1,
  )
  const right = found.every(Boolean)
  const good = f.marks.map((m, i) =>
    writes(f, i)
      ? w.wrote[i] === written(f, i)
      : pulls(f, i) && m.to.some((d, c) => c !== seen && d !== null && d === w.at[i]),
  )
  const end = (mark: number, what: What): Verdict => ({ right, found, good, mark, what })
  if (right) return end(0, { is: 'unused' })
  for (const [i, m] of f.marks.entries()) {
    const got = w.at[i]
    if (!pulls(f, i) || good[i] || typeof got !== 'number') continue
    const want = m.to.filter((d, c): d is number => d !== null && c !== seen)
    return end(i, { is: 'points', deg: got, slip: slipOf(got, [...new Set(want)]), wrote: false })
  }
  for (const i of f.marks.keys())
    if (pulls(f, i) && w.at[i] === null) return end(i, { is: 'unused' })
  for (const i of f.marks.keys()) {
    const [got, want] = [w.wrote[i], written(f, i)]
    if (writes(f, i) && !good[i] && typeof got === 'number' && want !== null)
      return end(i, { is: 'points', deg: got, slip: slipOf(got, [want]), wrote: true })
  }
  // Every string is on a number of its own, and yet one chest is still down there: the one with two numbers has the other.
  const two = f.marks.findIndex(
    (m) => m.to.length > 1 && m.to.every((d) => d !== null) && m.to[0] !== m.to[1],
  )
  return end(Math.max(0, two), { is: 'elsewhere' })
}
