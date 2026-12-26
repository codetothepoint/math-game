// specs/stalls/w04-pizza-counter.md §3 and §5: every word the Pizza Counter shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Verdict } from './rounds.ts'

export const OPENING = 'Give the hungriest customer the most pizza'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'Everybody’s happy.',
  hungry: 'Not yet. Someone’s still hungry.',
  twins: 'Not yet. Twins want the same.',
}
/** PZ-01: how a tummy growls, from the least hungry to the hungriest. */
export const GROWLS = ['grr', 'Grrr', 'GRRRR'] as const
export const STUFFED = 'oof'

const PART: Readonly<Record<number, readonly [one: string, more: string]>> = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['quarter', 'quarters'],
  6: ['sixth', 'sixths'],
  8: ['eighth', 'eighths'],
  12: ['twelfth', 'twelfths'],
  24: ['twenty-fourth', 'twenty-fourths'],
}
/** "3 quarters": how a slice count is said. */
export const said = (n: number, d: number): string =>
  `${String(n)} ${PART[d]?.[n === 1 ? 0 : 1] ?? `over ${String(d)}`}`

export const NAME = {
  pizza: (f: string, where: string) => `Pizza, ${f}, ${where}`,
  waiting: 'waiting',
  /** `i` of `n` in the line, least hungry first; twins stand at one point of it. */
  place: (who: string, i: number, n: number, twin: boolean, has: string) =>
    `${who}, ${i === 0 ? 'the least hungry' : i === n - 1 ? 'the hungriest' : 'hungrier'}${twin ? ', wants the same as their twin' : ''}: ${has}`,
  twin: (who: string) => `${who}’s twin`,
  nothing: 'no pizza yet',
  cutter: (f: string) => `Cut the slices smaller: ${f}`,
  now: (f: string) => `Now it is ${f}. The same amount of pizza.`,
  gave: (who: string, f: string) => `${who} has ${f}.`,
  hungry: (who: string) => `${who} is still hungry.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'More cuts, smaller pieces',
      text: 'Both bars are the same size. {1/5} is bigger than {1/10}.',
    },
    {
      head: 'Same size pieces? Count them',
      text: 'The pieces match, so just count. {2/5} is less than {4/5}.',
    },
    {
      head: 'Make the pieces match',
      text: 'Cut each fifth in two. {3/5} is the same as {6/10}. Now you can see that {7/10} is more.',
    },
    {
      head: 'Is it more than half?',
      text: '{2/5} is less than half. {6/10} is more than half. No cutting needed.',
    },
  ],
  [
    {
      head: 'The signs',
      text: '< means is *less* *than*. > means is *greater* *than*. The small end points at the smaller number.',
    },
    {
      head: 'A common denominator',
      text: 'When both have the same bottom number, that is a *common* *denominator*.',
    },
    {
      head: 'Same amount, new name',
      text: 'These are *equivalent* *fractions*. Different names, same amount.',
    },
  ],
]
