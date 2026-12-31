// specs/stalls/w04-produce-scale.md §3 and §5: every word the Produce Scale shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed } from '../shop/say.ts'

export const OPENING = 'Stack the crates, heaviest at the bottom'
export const RESULT = {
  right: 'Steady as a rock.',
  squash: 'Not yet. Something got squashed.',
} as const
/** PS-10: what is written round the bars and the math. */
export const LABEL = {
  unit: 'lb',
  pound: '1 pound',
  pounds: '2 pounds',
  bottom: 'bottom, heaviest',
  top: 'top, lightest',
  /** After a miss, where the first is not the heaviest. */
  low: 'bottom',
  high: 'top',
} as const
/** Where a crate is in the stack, `at` places up from the bottom one of `of`. */
const place = (at: number, of: number): string =>
  at === 0
    ? 'at the bottom'
    : at === of - 1
      ? 'at the top'
      : `${['', 'second', 'third', 'fourth'][at] ?? ''} from the bottom`
export const NAME = {
  take: (w: string, what: string, at: number, of: number) =>
    `Take the ${w} pound crate of ${what}, ${place(at, of)}`,
  back: (w: string) => `Leave the ${w} pound crate where it is`,
  put: (w: string, there: string, at: number, of: number) =>
    `Put the ${w} pound crate ${place(at, of)}, where ${there} is`,
  held: (w: string) => `You have the ${w} pound crate.`,
  left: (w: string) => `The ${w} pound crate stays.`,
  stack: (all: readonly string[]) => `From the bottom up: ${listed(all)}.`,
  crate: (w: string, what: string) => `${w} pounds of ${what}`,
  stands: (all: readonly string[]) => `The stack stands. ${NAME.stack(all)}`,
  squashed: (w: string, on: string) => `${w} goes flat: ${on} is heavier, and stands on it.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Tenths first',
      text: '6 tenths is more than 4 tenths. 0.6 > 0.4.',
    },
    {
      head: 'Look at the same place',
      text: '0.58 has only 5 tenths. 0.6 has 6. So 0.6 is longer, even with fewer numbers.',
    },
    {
      head: 'Fill in a zero',
      text: '0.6 is the same as 0.60. Now compare 60 and 58.',
    },
  ],
  [
    {
      head: 'Greater and less',
      text: '0.6 is *between* 0.58 and 0.64: greater than one and less than the other.',
    },
    {
      head: 'There’s always one between',
      text: 'Between 0.5 and 0.6 are 0.51, 0.52 and more. You can always look closer.',
    },
    {
      head: 'A zero that matters',
      text: '0.06 has no tenths, only 6 hundredths. 0.6 is ten times as long.',
    },
  ],
]
