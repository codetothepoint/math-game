// specs/stalls/w04-garden-plots.md §3 and §5: every word Garden Plots shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Level } from '../shop/climb.ts'
import type { Bit } from '../shop/board.ts'
import { GIVEN } from '../shop/look.ts'
import { listed } from '../shop/say.ts'
import {
  FIRST,
  holes,
  ONE,
  over,
  type Bed,
  type End,
  type Garden,
  type Kind,
  type Work,
} from './rounds.ts'

export const OPENING = 'Dig one hole for every seedling'
/** GP-18: what the planter digs, on its board and in what Janaki asks for. */
export const rowsOf = (n: number): string => `rows of ${String(n)}`
const loadAll = (row: number): string => `Load every tray that fills ${rowsOf(row)}`
/** Each level's, in its first round. */
export const OPENINGS: Readonly<Record<Level, string>> = {
  1: OPENING,
  2: 'Two different beds, one hole for every seedling',
  3: 'Dig two beds. One tray needs the long row',
  4: loadAll(4),
  5: 'Find every bed with one hole per seedling',
}
export const levelOf = (g: Garden): Level =>
  g.job === 'planter' ? 4 : g.job === 'shelf' ? 5 : g.fence ? 3 : g.trays.length === 2 ? 2 : 1
export const openingOf = (g: Garden): string =>
  g.job === 'planter' ? loadAll(g.row) : OPENINGS[levelOf(g)]

export const RESULT: Readonly<Record<Kind | 'emptyOne' | 'leftOne' | 'gapsOne', string>> = {
  fits: 'Yes. Every seedling has a place.',
  full: 'Yes. Every row is full.',
  all: 'Yes. Those are all the beds.',
  empty: 'Not yet. Some holes are empty.',
  emptyOne: 'Not yet. One hole is empty.',
  left: 'Not yet. Some have no hole.',
  leftOne: 'Not yet. One has no hole.',
  turned: 'Not yet. That is the same bed, turned.',
  twice: 'Not yet. That is the same bed.',
  gaps: 'Not yet. A row has gaps.',
  gapsOne: 'Not yet. A row has a gap.',
  behind: 'Not yet. A tray that fits was left behind.',
  another: 'Not yet. There is another bed.',
}

/** §3: what Janaki says. One hole or one seedling is spoken of as one. */
export function resultOf(g: Garden, w: Work, { kind, hero }: End): string {
  if (kind === 'gaps') return RESULT[(g.trays[hero] ?? 0) % g.row === g.row - 1 ? 'gapsOne' : kind]
  if (kind !== 'empty' && kind !== 'left') return RESULT[kind]
  const [n = 0, b = ONE] =
    g.job === 'shelf' ? [g.trays[0], w.shelf[hero]] : [g.trays[hero], w.beds[hero]]
  if (Math.abs(over(n, b)) !== 1) return RESULT[kind]
  return kind === 'empty' ? RESULT.emptyOne : RESULT.leftOne
}

/** What is written in the scene. */
export const PLANT = 'Plant it'
/** GP-17: on the strip, while no tray is in it. */
export const LONG = 'one long row'
/** There too, where the strip has room for it. */
export const LONG_HOW = 'one long row: drag a tray here'
/** GP-19: on the shelf, while there is room. */
export const FOUND = 'beds found'
export const times = (b: Bed): string => `${String(b.rows)} × ${String(b.cols)}`
/** GP-10: what was over. */
export const spare = (n: number, b: Bed): string => {
  const d = over(n, b)
  return d > 0
    ? `${String(holes(b))} − ${String(n)} = ${String(d)} empty`
    : `${String(n)} − ${String(holes(b))} = ${String(-d)} left`
}

const said = (b: Bed): string =>
  b.rows === 1 ? `1 row of ${String(b.cols)}` : `${String(b.rows)} rows of ${String(b.cols)}`
const tray = (g: Garden, i: number): string =>
  g.trays.length > 1 && g.job === 'beds'
    ? ` for the ${g.fence ? `tray of ${String(g.trays[i])}` : i === 0 ? 'first tray' : 'second tray'}`
    : ''
const things = (n: number, one: string, more = `${one}s`): string =>
  `${String(n)} ${n === 1 ? one : more}`

export const NAME = {
  job(g: Garden): string {
    const [n = 0] = g.trays
    const { rows, cols } = g.plot
    const room = `${String(rows)} rows of ${String(cols)}`
    if (g.job === 'planter')
      return `The planter digs rows of ${String(g.row)}. The trays have ${listed(g.trays.map(String))} seedlings.`
    if (g.job === 'shelf')
      return `The tray has ${String(n)} seedlings. One long row, 1 times ${String(n)}, is planted already. The plot is ${String(rows)} by ${String(cols)} holes.`
    if (g.fence)
      return `Three trays, with ${listed(g.trays.map(String))} seedlings. Each has a plot with room for ${room}. Over the plots is ${LONG}, for one tray.`
    return g.trays.length > 1
      ? `Two trays, each with ${String(n)} seedlings. Each has a plot with room for ${room}.`
      : `The tray has ${String(n)} seedlings. The plot has room for ${room}.`
  },
  bed: (b: Bed) => `The bed has ${said(b)}.`,
  more: (g: Garden, i: number, way: 'row' | 'col', by: 1 | -1) =>
    `${way === 'row' ? (by > 0 ? 'One more row' : 'One row fewer') : by > 0 ? 'Longer rows' : 'Shorter rows'}${tray(g, i)}`,
  toFence: (g: Garden, i: number) => `Plant the tray of ${String(g.trays[i])} in the long row`,
  fromFence: (g: Garden, i: number) => `Bring the tray of ${String(g.trays[i])} back to its plot`,
  picked: (g: Garden, i: number) =>
    `The tray of ${String(g.trays[i])}. The long row is free for it.`,
  fenced: (g: Garden, i: number) => `The tray of ${String(g.trays[i])} goes in the long row.`,
  back: (g: Garden, i: number) => `The tray of ${String(g.trays[i])} is back at its plot.`,
  load: (g: Garden, i: number) => `Load the tray of ${String(g.trays[i])}`,
  unload: (g: Garden, i: number) => `Take the tray of ${String(g.trays[i])} off`,
  loaded: (g: Garden, w: Work) => {
    const on = g.trays.filter((_, i) => w.on[i])
    return on.length
      ? `On the planter: ${listed(on.map(String))}.`
      : 'There is nothing on the planter.'
  },
  plant: (b: Bed) => `Plant it: ${said(b)}`,
  full: 'The shelf is full. Take a picture off to plant another.',
  shelved: (b: Bed) => `${said(b)} is on the shelf now.`,
  again: (b: Bed) => `${said(b)} is on the shelf already.`,
  off: (b: Bed) => `Take ${said(b)} off the shelf`,
  gone: (b: Bed) => `${said(b)} is off the shelf.`,
  end(g: Garden, w: Work, end: End): string {
    const bed = (n: number, b: Bed): string => {
      const d = over(n, b)
      return `${said(b)} has ${things(holes(b), 'hole')} for ${String(n)} seedlings${
        d === 0
          ? '.'
          : d > 0
            ? `, so ${things(d, 'hole')} ${d === 1 ? 'is' : 'are'} empty.`
            : `, so ${String(-d)} ${d === -1 ? 'has' : 'have'} no hole.`
      }`
    }
    if (g.job === 'planter')
      return g.trays
        .map((n, i) => {
          if (!w.on[i]) return end.kind === 'behind' && i === end.hero ? `${String(n)} waves.` : ''
          const [rows, rest] = [Math.floor(n / g.row), n % g.row]
          return rest
            ? `${String(n)} fills ${things(rows, 'row')} of ${String(g.row)}, and ${String(rest)} ${rest === 1 ? 'is' : 'are'} in the last one.`
            : `${String(n)} fills ${things(rows, 'row')} of ${String(g.row)}.`
        })
        .filter(Boolean)
        .join(' ')
    if (g.job === 'shelf') {
      const upTo = end.hero < 0 ? w.shelf.length : end.hero + 1
      return w.shelf
        .slice(0, upTo)
        .map((b) => bed(g.trays[0] ?? 0, b))
        .join(' ')
    }
    return g.trays
      .map((n, i) =>
        w.fence === i
          ? `${String(n)} makes one long row.`
          : bed(n, w.beds[i] ?? { rows: 1, cols: 1 }),
      )
      .join(' ')
  },
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'Rows that come out even', text: '10 buns make 2 rows of 5. No gaps, and none left.' },
    { head: 'Rows that don’t', text: '3 rows of 4 has 12 places. 2 of them stay empty.' },
    {
      head: 'Only one long row',
      text: '7 buns never fill 2 rows, or 3, or more. They only make one long row.',
    },
  ],
  [
    {
      head: 'Factors',
      text: '2 × 5 = 10, so 2 and 5 are *factors* of 10. So are 1 and 10. That’s all of them.',
    },
    {
      head: 'Prime',
      text: '7 has only two factors, 1 and 7. A number like that is *prime*.',
    },
    {
      head: 'Multiples',
      text: 'Rows of 5 make 5, 10, 15, 20 and on. Those are the *multiples* of 5.',
    },
  ],
]

/** GP-24: what the page about the real world has to do with a round's own numbers. It gives no bed away. */
export function footOf(g: Garden): Bit[] {
  const n = (v: number): Bit => ({ chip: String(v), fill: '#fff3d0', ink: GIVEN })
  const [a = 0, b = 0, c = 0] = g.trays
  if (g.job === 'planter') return ['In that tray a full row has 12. Here it has ', n(g.row), '.']
  if (g.job === 'shelf')
    return ['72 can be 6 rows of 12, or 8 of 9. How many beds can ', n(a), ' be?']
  if (g.fence) return ['One of ', n(a), ', ', n(b), ' and ', n(c), ' only makes one long row too.']
  if (g.trays.length > 1)
    return ['72 can be 6 rows of 12, or 8 of 9. Your ', n(a), ' can be two beds as well.']
  return ['Your ', n(a), ' want straight rows too, with no hole to spare.']
}
/** GP-24, TS-57. */
export const REAL = {
  title: 'Do gardeners really plant in rectangles?',
  panels: [
    {
      head: 'Seeds start in one',
      text: 'A common seed tray has 72 cells: 6 rows of 12. None goes to waste.',
    },
    {
      head: 'Rows leave room',
      text: 'Straight rows leave a path to walk on, and are easier to weed.',
    },
    {
      head: 'Some bugs like long rows',
      text: 'Some cicadas stay underground for 13 years, or 17, and nobody is sure why. Both numbers only make one long row.',
    },
  ],
  foot: footOf(FIRST),
} as const
