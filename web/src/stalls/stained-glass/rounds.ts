// specs/stalls/w04-stained-glass.md §4: which panes of each picture are missing, which fold lines there are, and what comes of the
// glass that a player puts in.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import {
  CELLS,
  COLORS,
  colorOf,
  cornerOf,
  EMPTY,
  flip,
  FOLDS,
  half,
  matches,
  twin,
  type Fold,
  type Pane,
} from './panes.ts'
import { PICTURES, type PictureId } from './pictures.ts'

export interface Job {
  readonly id: string
  readonly name: string
  /** The window when it is finished. */
  readonly full: readonly Pane[]
  /** The window as it is. */
  readonly win: readonly Pane[]
  /** The glass there is, by its colors. A half pane fills the top left corner until it is turned. */
  readonly hand: readonly Pane[]
  /** The fold lines along which the glass that there is makes the window match. */
  readonly folds: readonly Fold[]
  /** SW-22: where the line lies at first, where the player turns it. */
  readonly start: Fold | null
}
/** SW-22: this one's glass is half panes, and a tap turns them. */
export const halves = (j: Job): boolean => j.hand.some((p) => cornerOf(p) !== null)

/** A round as its id says it: `turtle@90:3.14.20` is the turtle without three of its panes, and its line begins level. */
export function jobOf(id: string): Job {
  const [, pic = '', start, gone = ''] = /^(\w+)(?:@(\d+))?:([\d.]+)$/.exec(id) ?? []
  const { name, folds, panes } = PICTURES[pic as PictureId]
  const missing = gone.split('.').map(Number)
  const order = (p: Pane): number => COLORS.indexOf(colorOf(p))
  return Object.freeze<Job>({
    id,
    name,
    full: panes,
    win: panes.map((p, k) => (missing.includes(k) ? EMPTY : p)),
    hand: missing
      .map((k) => panes[k] ?? EMPTY)
      .map((p) => (cornerOf(p) === null ? p : half(colorOf(p), 0)))
      .sort((a, b) => order(a) - order(b)),
    folds,
    start: start === undefined ? null : (Number(start) as Fold),
  })
}

/** The first of each shows what is new, and the others go from less glass to more (SW-25). */
const POOLS: Readonly<Record<Level, readonly Job[]>> = {
  1: [
    'butterfly:6.9.27.31',
    'mushroom:8.27.31',
    'crab:9.26.28.30',
    'owl:0.16.25.34',
    'balloon:4.12.15.32',
    'boat:8.10.23.25.33',
    'cat:13.21.26.29.34',
    'firtree:9.14.16.27.32',
    'clown:8.13.17.22.29',
    'flower:2.9.12.20.29.34',
    'frog:6.9.13.21.25.35',
    'robot:9.12.16.26.31.33',
    'heart:0.9.13.17.22.26',
    'penguin:1.9.12.16.32.34',
  ].map(jobOf),
  2: [
    'airplane:1.16.18.23',
    'koi:6.16.29.33',
    'sun:2.4.13.30',
    'rocket:12.17.20.30',
    'car:4.14.17.21.29',
    'icecream:3.11.14.19.27',
    'lake:3.12.17.20.28',
    'strawberry:2.9.13.16.20',
    'bee:3.12.14.23.26',
    'climber:12.14.16.19.27.31',
    'pencil:12.14.16.21.23.25',
    'carrot:4.9.17.19.22.27',
    'candy:6.13.16.26.28.30',
    'leaf:2.6.9.16.18.27',
  ].map(jobOf),
  3: [
    'dragonfly@0:8.12.23.27',
    'arrow@0:3.11.23',
    'turtle@90:15.20.24.27',
    'kite@0:9.14.17.22',
    'ladybug@45:9.19.21.31',
    'key@0:2.17.31.33',
    'tulip@0:2.10.15.18.33',
    'lamp@90:4.13.21.26.33',
    'castle@0:2.13.17.20.25',
    'squid@0:6.9.20.23.27',
    'brush@0:4.9.14.17.22',
    'lion@90:1.9.12.13.21.28',
    'submarine@0:13.15.17.18.20.27',
    'swallow@0:13.17.20.22.29.31',
  ].map(jobOf),
  4: [
    'house:2.7.17',
    'tent:2.17',
    'pen:17.28',
    'fox:0.29.31',
    'spaceship:3.7.32',
    'ship:1.12.35',
    'gem:4.18.25.33',
    'fish:6.17.28.33',
    'bigheart:3.5.25.32',
    'bat:3.7.28.32',
    'jet:8.17.25.30',
    'bigpencil:6.8.15.27',
    'bow:7.10.30.35',
    'bigarrow:9.21.24.26',
  ].map(jobOf),
  5: [
    'redflower:5.8.20.28',
    'bowtie:5.13.21.23.25',
    'snowflake:9.20.25.33.35',
    'eye:10.15.17.19.26',
    'sunflower:2.4.19.21.23.24',
    'drone:0.4.8.11.16.20',
    'sandglass:2.5.7.9.21.31',
    'web:12.15.22.27.30.32',
    'ball:7.15.17.19.26.33',
    'goggles:8.11.13.18.21.23.25',
    'rose:2.14.22.24.27.31.35',
    'button:4.10.17.19.24.27.32',
    'compass:3.8.13.18.21.23.25.33',
    'lollies:4.7.10.14.26.28.31.33',
  ].map(jobOf),
}
const part = (level: Level, from: number, to: number): readonly Job[] => {
  const all = POOLS[level]
  return all.slice(Math.floor(all.length * from), Math.ceil(all.length * to))
}
export const ROUNDS: Rounds<Job> = {
  fixed: {
    1: 'butterfly:6.9.27.31',
    2: 'airplane:1.16.18.23',
    3: 'dragonfly@0:8.12.23.27',
    4: 'house:2.7.17',
    5: 'redflower:5.8.20.28',
  },
  pool: (level) => POOLS[level],
  // SW-25: the easier ones first, and the harder ones once some have gone well.
  among: (level, climb) => (climb === 0 ? part(level, 0, 2 / 3) : part(level, 1 / 3, 1)),
}

// ── what a player made ──
export interface Work {
  /** How the line lies, where the player turns it. */
  readonly fold: Fold | null
  /** For each piece of glass, the place it is in, or null while it is still on the tray. */
  readonly at: readonly (number | null)[]
  /** For each piece, how many quarter turns it has had. */
  readonly turns: readonly number[]
}
export const nothing = (j: Job): Work => ({
  fold: j.start,
  at: j.hand.map(() => null),
  turns: j.hand.map(() => 0),
})
/** A piece as it is turned now. */
export function pieceOf(j: Job, w: Work, i: number): Pane {
  const p = j.hand[i] ?? EMPTY
  const c = cornerOf(p)
  return c === null ? p : half(colorOf(p), c + (w.turns[i] ?? 0))
}
/** The window with the player's glass in it. */
export function windowOf(j: Job, w: Work): Pane[] {
  const out = [...j.win]
  w.at.forEach((k, i) => {
    if (k !== null) out[k] = pieceOf(j, w, i)
  })
  return out
}
/** The line or lines that it is folded along. */
export const linesOf = (j: Job, w: Work): readonly Fold[] => (w.fold === null ? j.folds : [w.fold])
/** Whether glass can be put there: an empty place, or one where the player's own is. */
export const open = (j: Job, k: number): boolean => j.win[k] === EMPTY
export const put = (w: Work, i: number, k: number): Work => ({
  ...w,
  at: w.at.map((was, q) => (q === i ? k : was === k ? null : was)),
})
export const back = (w: Work, i: number): Work => ({
  ...w,
  at: w.at.map((was, q) => (q === i ? null : was)),
})
export const turned = (w: Work, i: number): Work => ({
  ...w,
  turns: w.turns.map((t, q) => (q === i ? (t + 1) % 4 : t)),
})
/** SW-07. */
export const complete = (w: Work): boolean => w.at.every((k) => k !== null)

/** Places that land on one another, each set once: two with one line, four with two. */
export function sets(lines: readonly Fold[]): number[][] {
  const seen = new Set<number>()
  const out: number[][] = []
  for (let k = 0; k < CELLS; k++) {
    if (seen.has(k)) continue
    const set = [k]
    for (const q of set) for (const f of lines) if (!set.includes(twin(q, f))) set.push(twin(q, f))
    for (const q of set) seen.add(q)
    out.push(set)
  }
  return out
}
/** The sets that don't match across the line or lines, in the order they are read. */
export function apart(j: Job, w: Work): number[][] {
  const made = windowOf(j, w)
  const lines = linesOf(j, w)
  return sets(lines).filter((set) => set.some((k) => lines.some((f) => !matches(made, k, f))))
}

/** Whether a window could be made to match along a line with exactly this glass, whichever way a half is turned. */
export function works(win: readonly Pane[], hand: readonly Pane[], fold: Fold): boolean {
  const left = new Map<string, number>()
  for (const p of hand) left.set(colorOf(p), (left.get(colorOf(p)) ?? 0) + 1)
  let [pairs, own] = [0, 0]
  for (const [a = 0, b] of sets([fold])) {
    const [p, q] = [win[a] ?? EMPTY, win[b ?? a] ?? EMPTY]
    if (b === undefined) {
      if (p === EMPTY) own++
      else if (flip(p, fold) !== p) return false
      continue
    }
    if (p === EMPTY && q === EMPTY) pairs++
    else if (p === EMPTY || q === EMPTY) {
      const c = colorOf(p === EMPTY ? q : p)
      const n = left.get(c) ?? 0
      if (n === 0) return false
      left.set(c, n - 1)
    } else if (flip(p, fold) !== q) return false
  }
  // What is over has to go in by twos on two empty places, or by itself on the line.
  let odd = 0
  let twos = 0
  for (const n of left.values()) {
    odd += n % 2
    twos += Math.floor(n / 2)
  }
  // Two alone on the line do as well as a pair.
  return odd <= own && twos <= pairs + Math.floor((own - odd) / 2)
}
export const waysToFold = (j: Job): Fold[] => FOLDS.filter((f) => works(j.win, j.hand, f))

/** What was kept, or null where this build can't read it. */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { fold, at, turns } = was as Record<string, unknown>
  const many = j.hand.length
  if (!Array.isArray(at) || !Array.isArray(turns)) return null
  if (at.length !== many || turns.length !== many) return null
  const places = at.filter((k): k is number => k !== null)
  if (!places.every((k) => Number.isInteger(k) && k >= 0 && k < CELLS && open(j, k))) return null
  if (new Set(places).size !== places.length) return null
  if (!turns.every((t) => Number.isInteger(t) && (t as number) >= 0 && (t as number) < 4))
    return null
  if (j.start === null ? fold !== null : !FOLDS.includes(fold as Fold)) return null
  return { fold: fold as Fold | null, at: at as (number | null)[], turns: turns as number[] }
}
