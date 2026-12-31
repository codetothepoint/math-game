// specs/stalls/w04-counting-house.md §3 and §5: every word Counting House shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed } from '../shop/say.ts'
import { comma, SIZES, type Size } from '../shop/tens.ts'
import { lifts, total, type Loads, type Order, type Part, type Verdict } from './rounds.ts'

export const OPENING = 'Load the exact number in the fewest lifts'
export const OPENING_TEN = 'Ten times the yellow boat, in fewest lifts'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'Yes. All aboard, in the fewest lifts.',
  tide: 'Not yet. Too many lifts, so the tide went out.',
  few: 'Not yet. The ship wants more crates.',
  many: 'Not yet. That’s too many crates.',
}
const PLACE: readonly (readonly [one: string, more: string])[] = [
  ['one', 'ones'],
  ['ten', 'tens'],
  ['hundred', 'hundreds'],
  ['thousand', 'thousands'],
]
/** "14 tens", "1 hundred". */
export const places = (n: number, s: Size): string =>
  `${comma(n)} ${PLACE[s]?.[n === 1 ? 0 : 1] ?? ''}`
const LOAD: readonly (readonly [one: string, more: string])[] = [
  ['a single crate', 'single crates'],
  ['a row of 10', 'rows of 10'],
  ['a layer of 100', 'layers of 100'],
  ['a block of 1,000', 'blocks of 1,000'],
]
const loads = (n: number, s: Size): string =>
  n === 1 ? (LOAD[s]?.[0] ?? '') : `${String(n)} ${LOAD[s]?.[1] ?? ''}`
/** "6 lifts", "1 lift". */
export const liftsOf = (n: number): string => `${String(n)} ${n === 1 ? 'lift' : 'lifts'}`

/** What is written in the room. */
export const LABEL = {
  hold: 'Hold to keep lifting',
  off: '−1',
  crates: 'crates',
  times: ['10 times', 'the yellow boat'],
  /** CH-05: on the boards over a hold whose hook is broken. */
  none: (s: Size): readonly [string, string] => ['no', PLACE[s]?.[1] ?? ''],
  wants: 'Ship wants',
  got: 'It got, in all',
  small: 'Yellow boat',
  nothing: 'Nothing aboard',
} as const
/** CH-10: the lines under the math. */
export const WHY = {
  trade: (s: Size) => `${places(10, s)} = ${places(1, (s + 1) as Size)}`,
  /** A broken hook's loads, as ten times as many of the next size down. */
  stand: (n: number, s: Size) => `${places(n, s)} = ${places(n * 10, (s - 1) as Size)}`,
  /** "14 tens = 1 hundred and 4 tens". */
  regroup: (n: number, s: Size) =>
    `${places(n, s)} = ${places(Math.floor(n / 10), (s + 1) as Size)}${n % 10 ? ` and ${places(n % 10, s)}` : ''}`,
  enough: (used: number, best: number) => `${liftsOf(used)}. ${String(best)} would do.`,
  short: (n: number) => `${comma(n)} short`,
  over: (n: number) => `${comma(n)} too many`,
  times: (n: number) => `10 × ${comma(n)} = ${comma(n * 10)}`,
} as const

const aboard = (l: Loads): string =>
  listed(SIZES.filter((s) => l[s] > 0).map((s) => loads(l[s], s))) || 'nothing'
export const NAME = {
  lift: (s: Size) => `Lift ${loads(1, s)}`,
  lift10: (s: Size) => `Lift ${loads(10, s)}`,
  back: (s: Size) => `Take back ${loads(1, s)}`,
  back10: (s: Size) => `Take back ${loads(10, s)}`,
  aboard: (l: Loads) => `Aboard: ${aboard(l)}. ${liftsOf(lifts(l))}.`,
  full: (s: Size) => `There is no more room for ${LOAD[s]?.[1] ?? ''}.`,
  wants: (n: number) => `The ship wants ${comma(n)} crates.`,
  list: (list: readonly Part[]) =>
    `The ship wants ${listed(list.map(([n, s]) => places(n, s)))} of crates.`,
  ten: (n: number) => `The yellow boat took ${comma(n)} crates. The ship wants 10 times as many.`,
  broken: (s: Size) => `The hook for ${LOAD[s]?.[1] ?? ''} is broken.`,
  result: (o: Order, l: Loads) =>
    `Aboard: ${aboard(l)}, ${comma(total(l))} crates in ${liftsOf(lifts(l))}. The ship wanted ${comma(o.target)}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Ten of these, one of those',
      text: '10 marbles fill a bag. 10 bags fill a box. Each one is ten times the last.',
    },
    {
      head: 'The digits tell you',
      text: '236 marbles are 2 boxes, 3 bags and 6 more. That’s the fewest things to carry.',
    },
    {
      head: 'No boxes? Use bags',
      text: '2 boxes hold 20 bags. So 236 is also 23 bags and 6 more.',
    },
  ],
  [
    {
      head: 'Place value',
      text: 'Where a digit stands says what it’s worth. In 236 the 2 is worth 200. That’s its *place* *value*.',
    },
    {
      head: 'Ten times as much',
      text: 'Move a digit one place to the left and it’s worth ten times as much. 30 is ten times 3.',
    },
    {
      head: 'Taken apart',
      text: 'Writing 236 as 200 + 30 + 6 is called *expanded* *form*.',
    },
  ],
]
