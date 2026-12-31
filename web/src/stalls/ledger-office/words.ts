// specs/stalls/w04-ledger-office.md §3 and §5: every word the Ledger Office shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { comma } from '../shop/tens.ts'
import type { Verdict } from './rack.ts'
import type { Job } from './rounds.ts'

export const OPENING = 'Send the crates. Write how many stay'
export const OPENINGS = {
  came: 'Crates came in. Write how many there are',
  both: 'Some came. Send some. Write what stays',
} as const
export const RESULT: Readonly<Record<Verdict | 'all' | 'allMore' | 'allFewer', string>> = {
  right: 'Yes. The ship is full and the page is right.',
  all: 'Yes. Every crate is on the page.',
  short: 'Not yet. The ship is short of crates.',
  over: 'Not yet. The ship got too many crates.',
  more: 'Not yet. The page says more than what’s left.',
  fewer: 'Not yet. There are more left than the page says.',
  // LO-10: where no ship takes any, nothing is left over.
  allMore: 'Not yet. The page says more than there are.',
  allFewer: 'Not yet. There are more than the page says.',
}
/** What is written in the room. */
export const LABEL = {
  send: 'Send',
  came: 'Came in',
  here: 'on the shelves now',
  pull: 'send',
  stays: 'Write what stays',
  many: 'Write how many',
  break: 'Break 1',
  strap: 'Strap 10',
  wanted: 'Wanted',
  left: 'Left',
  total: 'In all',
  keeps: 'Should stay',
  board: 'On board',
  sent: 'You sent',
  wrote: 'You wrote',
} as const
/** The shelves from the ones up: their name on the rack's edge, and what stands there. */
export const SHELF = ['ones', 'tens', 'hundreds', 'thousands'] as const
const THING = [
  ['crate', 'crates'],
  ['row of ten', 'rows of ten'],
  ['layer of a hundred', 'layers of a hundred'],
  ['block of a thousand', 'blocks of a thousand'],
] as const
const things = (n: number, size: number): string =>
  `${String(n)} ${THING[size]?.[n === 1 ? 0 : 1] ?? ''}`
export const NAME = {
  more: (size: number, goes: number, n: number) =>
    `Rope one more of the ${SHELF[size] ?? ''}. ${String(goes)} of ${String(n)} go`,
  fewer: (size: number, goes: number, n: number) =>
    `Rope one fewer of the ${SHELF[size] ?? ''}. ${String(goes)} of ${String(n)} go`,
  break: (size: number) =>
    `Break a ${THING[size]?.[0] ?? ''} into ten ${THING[size - 1]?.[1] ?? ''}`,
  strap: (size: number) =>
    `Strap ten ${THING[size]?.[1] ?? ''} into a ${THING[size + 1]?.[0] ?? ''}`,
  up: (size: number, d: number | null) =>
    `The page’s ${SHELF[size] ?? ''}, one up. Now ${d === null ? 'blank' : String(d)}`,
  down: (size: number, d: number | null) =>
    `The page’s ${SHELF[size] ?? ''}, one down. Now ${d === null ? 'blank' : String(d)}`,
  goes: (goes: number, size: number) =>
    goes === 0 ? `None of the ${SHELF[size] ?? ''} go.` : `${things(goes, size)} to the ship.`,
  shelf: (n: number, size: number) => `The shelf has ${things(n, size)}.`,
  empty: 'There are no more here. A bigger one can be broken open.',
  last: 'There are no more here.',
  full: (size: number) => `There is no more room with the ${SHELF[size] ?? ''}.`,
  broke: (size: number) =>
    `A ${THING[size]?.[0] ?? ''} breaks into ten ${THING[size - 1]?.[1] ?? ''}.`,
  tied: (size: number) => `Ten ${THING[size]?.[1] ?? ''} make a ${THING[size + 1]?.[0] ?? ''}.`,
  page: (digits: readonly (number | null)[]) =>
    `The page says ${digits.map((d) => (d === null ? 'blank' : String(d))).join(' ')}.`,
  job: ({ start, came, want }: Job) =>
    [
      came
        ? `There were ${comma(start)} crates and ${comma(came)} came.`
        : `There are ${comma(start)} crates.`,
      ...(want ? [`The ship wants ${comma(want)}.`] : []),
    ].join(' '),
  rack: (n: readonly number[]) =>
    `On the shelves: ${n.map((v, i) => things(v, n.length - 1 - i)).join(', ')}.`,
  sent: (went: number, want: number) =>
    went === want
      ? `The ship wanted ${comma(want)} and got them.`
      : `The ship wanted ${comma(want)} and got ${comma(went)}.`,
  counted: (page: number, stay: number) =>
    page === stay
      ? `${comma(stay)} are on the shelves, and the page says so.`
      : `${comma(stay)} are on the shelves, and the page says ${comma(page)}.`,
  sum: (page: number, sum: number) =>
    page === sum
      ? 'The sum on the page is right.'
      : `The sum on the page comes to ${comma(sum)}, and the page says ${comma(page)}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Not enough ones',
      text: 'You have $52 and want a hat for $27. That takes 7 ones, and you have only 2.',
    },
    {
      head: 'Trade a ten',
      text: 'Trade one ten for 10 ones. It’s still $52: 4 tens and 12 ones.',
    },
    {
      head: 'Now pay',
      text: '12 ones take away 7 leaves 5. 4 tens take away 2 leaves 2. You have $25 left.',
    },
  ],
  [
    {
      head: 'On paper',
      text: 'The small numbers show the trade: 4 tens and 12 ones. It’s called *regrouping*.',
    },
    {
      head: 'Adding trades the other way',
      text: '8 ones and 6 ones make 14. Trade ten of them for 1 ten. So 38 + 26 is 64.',
    },
    {
      head: 'Check it',
      text: 'Put back what went. 25 + 27 = 52, so nothing got lost.',
    },
  ],
]
