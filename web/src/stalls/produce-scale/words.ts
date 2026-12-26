// specs/stalls/w04-produce-scale.md §3 and §5: every word the Produce Scale shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed } from '../shop/say.ts'
import type { Verdict } from './rounds.ts'

export const OPENING = 'Find the weight that balances'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'Perfectly balanced.',
  light: 'Not yet. That’s too light.',
  heavy: 'Not yet. That’s too heavy.',
}
export const NAME = {
  try: (w: string) => `Try ${w} pounds`,
  answer: (w: string) => `Answer ${w} pounds`,
  used: (w: string) => `${w} pounds`,
  slate: 'The answer: blank',
  slateNext: 'The answer: blank, next to fill',
  slateHas: (w: string) => `The answer: ${w} pounds. Take it back`,
  on: (thing: string) => `On the pan: ${thing}.`,
  rack: (all: readonly string[], tries: number) =>
    `On the rack: ${listed(all)}. ${tries === 1 ? 'One try' : `${String(tries)} tries`} left.`,
  light: (w: string, thing: string) => `${w} is lighter than ${thing}.`,
  heavy: (w: string, thing: string) => `${w} is heavier than ${thing}.`,
  right: (w: string, thing: string) => `${w} balances ${thing}.`,
  is: (w: string) => `The answer: ${w}.`,
  why: (thing: string, w: string) => `Lightest to heaviest, ${thing} is ${w}.`,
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
    {
      head: 'Try the middle',
      text: 'Checking the one in the middle tells you which half to forget.',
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
      head: 'Half each time',
      text: 'Try the middle and half are gone. With 20 tries you could find one weight in a million.',
    },
  ],
]
