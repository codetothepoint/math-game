// specs/stalls/w04-garden-plots.md §4: how many seedlings are in each tray, how big the plots are, and what comes of the beds a
// player makes. Everything is a whole number of holes.
import { seededRandom, type RandomSource } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import { shuffled } from '../shop/say.ts'
import type { Rounds } from '../shop/state.ts'

/** Rows of holes, and how many holes in each. */
export interface Bed {
  readonly rows: number
  readonly cols: number
}
export interface Garden {
  readonly id: string
  /** `beds`: each tray gets a bed (levels 1 to 3). `planter`: trays for a machine (4). `shelf`: every bed for one tray (5). */
  readonly job: 'beds' | 'planter' | 'shelf'
  readonly trays: readonly number[]
  /** The most rows and columns a bed can have. */
  readonly plot: Bed
  /** GP-17: whether one of the trays goes along the fence. */
  readonly fence: boolean
  /** GP-18: how long the planter's rows are, or 0. */
  readonly row: number
}

export const ONE: Bed = Object.freeze({ rows: 1, cols: 1 })
export const holes = (b: Bed): number => b.rows * b.cols
export const turned = (b: Bed): Bed => ({ rows: b.cols, cols: b.rows })
/** GP-16: a bed and the same bed turned are one bed. */
export const same = (a: Bed, b: Bed): boolean =>
  Math.min(a.rows, a.cols) === Math.min(b.rows, b.cols) &&
  Math.max(a.rows, a.cols) === Math.max(b.rows, b.cols)
export const inside = (b: Bed, plot: Bed): boolean =>
  b.rows >= 1 && b.cols >= 1 && b.rows <= plot.rows && b.cols <= plot.cols
/** GP-19: a bed as it goes in a plot that may be turned, since the window it was dug in was another shape. */
export const lay = (b: Bed, plot: Bed): Bed =>
  inside(b, plot) || !inside(turned(b), plot) ? b : turned(b)
/** Every bed for a number but the one long row, each once and lying down. */
export function bedsFor(n: number): Bed[] {
  const all: Bed[] = []
  for (let rows = 2; rows * rows <= n; rows++)
    if (n % rows === 0) all.push({ rows, cols: n / rows })
  return all
}
/** Those of them that a plot has room for, one way or the other. */
export const bedsIn = (n: number, plot: Bed): Bed[] =>
  bedsFor(n).filter((b) => inside(b, plot) || inside(turned(b), plot))
export const isPrime = (n: number): boolean => n > 1 && bedsFor(n).length === 0
/** Holes to spare, or below nothing seedlings to spare. */
export const over = (n: number, b: Bed): number => holes(b) - n

// ── what a player made, and what comes of it ──
export interface Work {
  /** Each tray's bed, whether or not it is by the fence. At level 5 the one that is being dug. */
  readonly beds: readonly Bed[]
  /** The tray that goes along the fence. */
  readonly fence: number | null
  /** The trays on the planter. */
  readonly on: readonly boolean[]
  /** The beds on the shelf. */
  readonly shelf: readonly Bed[]
}
export const nothing = (g: Garden): Work => ({
  beds: g.job === 'planter' ? [] : g.trays.map(() => ONE),
  fence: null,
  on: g.job === 'planter' ? g.trays.map(() => false) : [],
  shelf: [],
})
/** GP-19: what Submit judges. A bed that holds the tray but isn't planted yet goes on the shelf first, if it is a new one with room there. One that doesn't hold it was only a try. */
export function gathered(g: Garden, w: Work, room: number): Work {
  const b = w.beds[0]
  if (g.job !== 'shelf' || !b || holes(b) !== g.trays[0] || w.shelf.length >= room) return w
  return w.shelf.some((s) => same(s, b)) ? w : { ...w, beds: [ONE], shelf: [...w.shelf, b] }
}
/** GP-04. */
export const complete = (g: Garden, w: Work): boolean =>
  g.job === 'planter'
    ? w.on.includes(true)
    : g.job === 'shelf'
      ? w.shelf.length > 0
      : w.beds.every((b, i) => w.fence === i || holes(b) > 1)

export type Kind =
  /** Right. */
  | 'fits'
  | 'full'
  | 'all'
  /** Holes to spare, and seedlings to spare. */
  | 'empty'
  | 'left'
  /** Level 2: the same bed twice, turned or just as it was. */
  | 'turned'
  | 'twice'
  /** Level 4: a tray that doesn't fill its last row, and one that was left behind. */
  | 'gaps'
  | 'behind'
  /** Level 5. */
  | 'another'
export interface End {
  readonly kind: Kind
  readonly right: boolean
  /** The tray, or at level 5 the picture on the shelf, that the reason is about. */
  readonly hero: number
}
const missOf = (n: number, b: Bed): Kind | null =>
  over(n, b) > 0 ? 'empty' : over(n, b) < 0 ? 'left' : null

export function judge(g: Garden, w: Work): End {
  if (g.job === 'planter') {
    const gap = g.trays.findIndex((n, i) => w.on[i] && n % g.row !== 0)
    if (gap >= 0) return { kind: 'gaps', right: false, hero: gap }
    const behind = g.trays.findIndex((n, i) => !w.on[i] && n % g.row === 0)
    if (behind >= 0) return { kind: 'behind', right: false, hero: behind }
    return { kind: 'full', right: true, hero: w.on.indexOf(true) }
  }
  if (g.job === 'shelf') {
    const n = g.trays[0] ?? 0
    for (const [i, b] of w.shelf.entries()) {
      const miss = missOf(n, b)
      if (miss) return { kind: miss, right: false, hero: i }
    }
    return missing(g, w)
      ? { kind: 'another', right: false, hero: -1 }
      : { kind: 'all', right: true, hero: -1 }
  }
  const ends = g.trays.map((n, i) => (w.fence === i ? null : missOf(n, w.beds[i] ?? ONE)))
  // GP-17: the one with no bed at all is what the reason is about, whatever else is so.
  const lost = g.fence ? g.trays.findIndex((n, i) => isPrime(n) && w.fence !== i) : -1
  const hero = lost >= 0 && ends[lost] ? lost : ends.findIndex((e) => e !== null)
  const kind = ends[hero]
  if (kind) return { kind, right: false, hero }
  const [a, b] = w.beds
  if (!g.fence && a && b && same(a, b))
    return { kind: a.rows === b.rows ? 'twice' : 'turned', right: false, hero: 1 }
  return { kind: 'fits', right: true, hero: 0 }
}
/** GP-19: the first bed that isn't on the shelf yet. */
export const missing = (g: Garden, w: Work): Bed | null =>
  bedsFor(g.trays[0] ?? 0).find((b) => !w.shelf.some((s) => same(s, b))) ?? null

// ── the rounds ──
const size = (text: string): Bed => {
  const [cols = 0, rows = 0] = text.split('x').map(Number)
  return { rows, cols }
}
const beds = (id: string, trays: readonly number[], plot: string, fence = false): Garden =>
  Object.freeze({ id, job: 'beds', trays, plot: size(plot), fence, row: 0 })

/** GP-15: each number with a plot too small for its one long row. Only the first three can be done with 2 rows. */
const LEVEL_1 = [
  ...['12:8x5', '14:8x5', '16:8x5', '9:7x5', '15:8x5', '18:8x5', '20:9x6', '21:8x5', '24:9x6'],
  ...['25:8x6', '27:10x6', '28:9x6', '30:10x7', '32:10x7', '35:9x7', '36:10x7'],
]
/** GP-16: every number up to 48 with two beds or more that go in a plot. Two of them have a second round, in a plot of another shape. */
const LEVEL_2 = [
  ...['12:8x5', '16:9x5', '18:9x5', '20:10x5', '24:9x6', '24:12x5', '30:10x6', '36:10x7'],
  ...['36:12x6', '40:10x6', '48:12x6'],
]
const split = (id: string): readonly [number, string] => {
  const [n = '', plot = ''] = id.split(':')
  return [Number(n), plot]
}
/** GP-15: three plots beside each other leave room for this much, with squares a finger can aim at. */
const PLOT_3 = '7x4'
const from = (random: RandomSource, lo: number, hi: number): number =>
  lo + Math.floor(random() * (hi - lo + 1))
/** GP-23: 7 and 10 are the lessons'. */
const LESSON = [7, 10]

/** GP-17: one prime and two others not far from it, never both even. */
function three(random: RandomSource): Garden | null {
  const all = Array.from({ length: 3 }, () => from(random, 8, 28))
  const plain = all.filter((n) => !isPrime(n))
  if (new Set(all).size < 3 || plain.length !== 2 || all.some((n) => LESSON.includes(n)))
    return null
  if (Math.max(...all) - Math.min(...all) > 8 || plain.every((n) => n % 2 === 0)) return null
  if (plain.some((n) => bedsIn(n, size(PLOT_3)).length === 0)) return null
  return beds(all.join(), all, PLOT_3, true)
}
const planter = (id: string): Garden => {
  const [row = '', list = ''] = id.split(':')
  return Object.freeze({
    id,
    job: 'planter',
    trays: list.split(',').map(Number),
    plot: ONE,
    fence: false,
    row: Number(row),
  })
}
/** GP-18: five trays, two or three of which fill whole rows. The others miss by a little. */
function five(random: RandomSource): Garden | null {
  const row = [3, 4, 6, 7, 8, 9][from(random, 0, 5)] ?? 4
  const most = Math.min(72, row * 10)
  const full = random() < 0.5 ? 2 : 3
  const all = Array.from({ length: 5 }, (_, i) => {
    const whole = row * from(random, 2, Math.floor(most / row))
    if (i < full) return whole
    const off = from(random, 1, Math.min(3, row - 1))
    return whole + (random() < 0.5 ? off : -off)
  }).toSorted((a, b) => a - b)
  if (new Set(all).size < 5 || all.some((n) => n < 8 || n > most || LESSON.includes(n))) return null
  if (all.filter((n) => n % row === 0).length !== full) return null
  // Even rows have odd numbers out that are even as well: being even is not the answer.
  if (row % 2 === 0 && !all.some((n) => n % row !== 0 && n % 2 === 0)) return null
  return planter(`${String(row)}:${all.join()}`)
}
/** GP-19: as wide as its longest bed, and with a row to spare for the others, but where it would be the seventh. */
const every = (n: number): Garden => {
  const all = bedsFor(n)
  const rows = Math.max(5, ...all.map((b) => Math.min(b.rows + 1, 6)))
  return Object.freeze({
    id: String(n),
    job: 'shelf',
    trays: [n],
    plot: { rows, cols: Math.max(...all.map((b) => b.cols)) },
    fence: false,
    row: 0,
  })
}

/** GP-19: each has two beds or more, and none of them so long that its squares are too small on a phone held upright. */
const LEVEL_5 = [12, 16, 18, 20, 24, 28, 30, 32, 36, 45]

const FIXED: Readonly<Record<Level, string>> = {
  1: '12:8x5',
  2: '24:9x6',
  3: '14,13,15',
  4: '4:12,18,20,26,28',
  5: '12',
}
const MANY = 120
function drawn(
  first: Garden,
  seed: number,
  one: (random: RandomSource) => Garden | null,
): Garden[] {
  const all = new Map([[first.id, first]])
  const random = seededRandom(seed)
  while (all.size < MANY) {
    const g = one(random)
    if (g) all.set(g.id, g)
  }
  return [...all.values()]
}
function rounds(level: Level): readonly Garden[] {
  if (level === 1) return LEVEL_1.map((id) => beds(id, [split(id)[0]], split(id)[1]))
  if (level === 2) return LEVEL_2.map((id) => beds(id, [split(id)[0], split(id)[0]], split(id)[1]))
  if (level === 3) return drawn(beds(FIXED[3], [14, 13, 15], PLOT_3, true), 4303, three)
  if (level === 4) return drawn(planter(FIXED[4]), 4304, five)
  return LEVEL_5.map(every)
}
const pools = new Map<Level, readonly Garden[]>()
export const ROUNDS: Rounds<Garden> = {
  fixed: FIXED,
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}

/** The first round of all. */
export const FIRST: Garden = beds(FIXED[1], [12], '8x5')

/** Up and down they need more room than side by side, or one hides another's face. */
const TALL = 0.86
/**
 * GP-01: where so many seedlings stand in a tray `w` wide and `h` high: each to be seen, none in a row with others. Those further
 * back come first.
 */
export function scatter(n: number, w: number, h: number, random: RandomSource): [number, number][] {
  let best: [number, number][] = []
  let bad = Infinity
  const room = Math.sqrt((w * h) / n)
  // Level gaps between them are as good as rows, and one close behind another isn't seen: then another try is better.
  for (let turn = 0; turn < (n < 20 ? 24 : n < 40 ? 9 : 4) && bad > 0; turn++) {
    const all = spread(n, w, h, random)
    const now = levels(all, room) * 10 + crowded(all, room)
    if (now < bad) [best, bad] = [all, now]
  }
  return best
}
/** How many pairs stand so close that one hides the other's face. */
export const crowded = (all: readonly (readonly [number, number])[], room: number): number =>
  all.reduce(
    (sum, [x, y], i) =>
      sum +
      all.slice(i + 1).filter(([u, v]) => Math.hypot(x - u, (y - v) * TALL) < room * 0.74).length,
    0,
  )
/** How many level gaps there are with nobody in them. */
export function levels(all: readonly (readonly [number, number])[], room: number): number {
  const ys = all.map(([, y]) => y).toSorted((a, b) => a - b)
  return ys.slice(1).filter((y, i) => y - (ys[i] ?? 0) > room * 0.42).length
}
function spread(n: number, w: number, h: number, random: RandomSource): [number, number][] {
  // They stand along waves, so that none of what comes out even below is a row.
  const wave = Math.min(h * 0.2, Math.sqrt((w * h) / n) * 0.42)
  const [turns, start] = [1.3 + random() * 0.9, random() * 6]
  const deep = h - wave * 2
  const room = Math.sqrt((w * h) / n)
  const all: [number, number][] = []
  while (all.length < n) {
    let best: [number, number] = [0, 0]
    let far = -1
    for (let k = 0; k < 24; k++) {
      const p: [number, number] = [random() * w, random() * deep]
      const near = Math.min(...all.map(([x, y]) => Math.hypot(p[0] - x, (p[1] - y) * TALL)), 1e6)
      if (near > far) [best, far] = [p, near]
    }
    all.push(best)
  }
  // They push each other about for a while. A few of them would end in rows if they went on.
  let gap = Math.sqrt((w * deep) / n)
  for (let i = 0; i < 6; i++) gap = Math.sqrt(((w + gap) * (deep * TALL + gap)) / n)
  for (let turn = 0; turn < (n < 20 ? 7 : 60); turn++)
    for (const a of all)
      for (const b of all) {
        if (a === b) continue
        const [dx, dy] = [a[0] - b[0], a[1] - b[1]]
        const d = Math.hypot(dx, dy * TALL) || 1
        if (d >= gap) continue
        const push = ((gap - d) / d) * 0.12
        a[0] = Math.min(w, Math.max(0, a[0] + dx * push))
        a[1] = Math.min(deep, Math.max(0, a[1] + dy * push))
      }
  const loose = Math.min(h * 0.16, room * 0.3)
  for (const p of all)
    p[1] = Math.min(
      h,
      Math.max(
        0,
        p[1] +
          wave * (1 + Math.sin(start + (p[0] / w) * turns * Math.PI * 2)) +
          (random() - 0.5) * loose,
      ),
    )
  return shuffled(all, random).sort((a, b) => a[1] - b[1])
}
