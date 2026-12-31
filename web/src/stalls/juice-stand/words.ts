// specs/stalls/w04-juice-stand.md §3 and §5: every word the Juice Stand shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Verdict } from './rounds.ts'

export const OPENING = 'Pour until the order is right'
export const LET_OUT = 'Let some out until it’s right'
/** `stayed`: over, when some had to be let out. */
export const RESULT: Readonly<Record<Verdict | 'stayed', string>> = {
  right: 'Right to the brim.',
  little: 'Not yet. That’s a little short.',
  short: 'Not yet. That’s short.',
  over: 'Not yet. It ran over.',
  stayed: 'Not yet. Too much stayed in the jug.',
}
/** JC-01: what each part of the order is, and how much the measuring cup holds. */
export const LABEL = {
  /** On the clay one: the glass one beside it has a handle too. */
  jug: 'jug',
  have: 'in the jug',
  pour: 'you pour',
  let: 'you let out',
  want: 'the order',
  /** Where juice is let out there is no measuring cup to say what the numbers are parts of. */
  cupsIn: 'cups in jug',
  cupsWanted: 'cups ordered',
  whole: '1 cup',
} as const
export const NAME = {
  pour: 'Pour one part from the measuring cup',
  let: 'Let one part out of the tap',
  undo: 'Tip back what you poured',
  back: 'Put back what you let out',
  poured: (f: string) => `Poured ${f}.`,
  out: (f: string) => `Let out ${f}.`,
  empty: 'The measuring cup is empty.',
  dry: 'There is no more in the clay jug.',
  none: 'Nothing poured yet.',
  noneOut: 'Nothing let out yet.',
  order: (have: string, want: string, out: boolean) =>
    `In the clay jug: ${have}. The order is ${want} of a cup in all.${out ? ' There is too much in it.' : ''}`,
  got: (f: string) => `The glass got ${f} of a cup.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Same size parts add up',
      text: '4 parts and 3 more is 7 parts. {4/12} + {3/12} = {7/12}.',
    },
    {
      head: 'How much more?',
      text: 'From 5 parts up to 9 parts is 4 more. So it needs {4/12}.',
    },
    {
      head: 'More than one tank',
      text: '12 parts fill one tank. 14 parts is 1 tank and {2/12}.',
    },
    {
      head: 'Taking away',
      text: 'Start at 11 parts and stop at 6. That lets out 5. {11/12} - {5/12} = {6/12}.',
    },
  ],
  [
    {
      head: 'Sum and difference',
      text: 'Adding gives a *sum*. Taking away gives a *difference*.',
    },
    {
      head: 'The bottom number stays',
      text: 'Only the top numbers add. The bottom number is the *size* of a part, and that doesn’t change.',
    },
    {
      head: 'Trade a whole',
      text: 'To take 5 parts from 1 {2/12}, open the whole one: it is 12 parts, so you have 14.',
    },
  ],
]
