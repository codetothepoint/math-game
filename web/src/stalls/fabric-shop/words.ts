// specs/stalls/w04-fabric-shop.md §3 and §5: every word the Fabric Shop shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed, said, saidMixed } from '../shop/say.ts'
import type { Verdict } from './rounds.ts'

export const OPENING = 'Sew a scarf of just the right length'
/** FB-20: where somebody has the same length on already. */
export const TWIN = 'Same length as the twin, a different mix'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'A perfect fit.',
  short: 'Not yet. That’s a chilly neck.',
  long: 'Not yet. Who turned off the lights?',
  twin: 'Not yet. Which one is which?',
}
const all = (pieces: readonly number[], d: number): string => listed(pieces.map((n) => said(n, d)))
/** "5 sixths of a yard", "1 and 2 quarters of a yard". */
const long = (n: number, d: number): string => `${saidMixed(n, d)} of a yard`
export const NAME = {
  /** Drawn on the board and the tag. */
  wanted: { one: 'yard', more: 'yards' },
  yards: (n: number) => (n === 1 ? '1 yard' : `${String(n)} yards`),
  brr: 'brrr',
  /** FB-07: at the head of the line. */
  end: 'end here',
  /** Read by a screen reader. */
  sew: (n: number, d: number) => `Sew on ${said(n, d)}`,
  off: (n: number, d: number) => `Take off ${said(n, d)}`,
  now: (pieces: readonly number[], d: number) =>
    pieces.length > 0 ? `The scarf is ${all(pieces, d)}.` : 'The scarf has nothing on it.',
  full: 'It runs off the end of the board, and goes back.',
  job: (who: string, n: number, d: number) => `The ${who} needs a scarf ${long(n, d)} long.`,
  twin: (who: string, pieces: readonly number[], d: number) =>
    `The other ${who} has one on made of ${all(pieces, d)}.`,
  board: (yards: number, d: number) =>
    `The board is ${yards === 1 ? '1 yard' : '2 yards'} long, marked in ${said(2, d).slice(2)}.`,
  line: (n: number, d: number) => `A line at ${saidMixed(n, d)} says end here.`,
  basket: (pieces: readonly number[], d: number) => `In the basket: ${all(pieces, d)}.`,
  fits: (n: number, d: number) => `The scarf is ${long(n, d)}, right up to the chin.`,
  short: (n: number, d: number, by: number) =>
    `The scarf is ${long(n, d)}. That is ${said(by, d)} short, and the top of the neck is bare.`,
  long: (n: number, d: number, by: number) =>
    `The scarf is ${long(n, d)}. That is ${said(by, d)} too long, and goes over the eyes.`,
  same: (n: number, d: number) =>
    `The scarf is ${long(n, d)}, made of the same lengths as the twin’s.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'One part at a time',
      text: 'Every part is {1/9}. Four of them make {4/9}.',
    },
    {
      head: 'Break it up',
      text: '{4/9} = {1/9} + {3/9}. It is still {4/9}.',
    },
    {
      head: 'Another way',
      text: 'There are more ways. Only the top numbers split. The bottom number stays.',
    },
  ],
  [
    {
      head: 'Unit fractions',
      text: '{1/9} is a *unit* *fraction*: one part. Every fraction is made of them.',
    },
    {
      head: 'Longer than one',
      text: '{9/9} is one whole, so {11/9} is 1 and {2/9}. That is a *mixed* *number*.',
    },
    {
      head: 'How many ways?',
      text: 'If one piece counts too, 2 parts have 2 ways, 3 have 3, 4 have 5 and 5 have 7. A man named Ramanujan found a rule that comes very close for all the rest.',
    },
  ],
]
