// specs/stalls/w04-fabric-shop.md §3 and §5: every word the Fabric Shop shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Card, Verdict } from './rounds.ts'

export const OPENING = 'Cut the cloth a brand new way'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'That’s a new one.',
  taken: 'Not yet. We have that one.',
  card: 'Not yet. Look at the card.',
}
/** FB-04: what an order card says; `{2/6}` is a stacked fraction. */
export function cardWords(card: Card, yard: number): string {
  if (card.kind === 'flags') return `${String(card.many)} flags`
  if (card.kind === 'longest') return `No flag longer than {${String(card.most)}/${String(yard)}}`
  return 'One flag is a whole yard'
}
export const NAME = {
  snip: (after: string) => `Snip after ${after}`,
  pin: (after: string) => `Pin it back after ${after}`,
  strip: (length: string) => `A strip ${length} of a yard long`,
  card: (words: string) => `The card says: ${words}`,
  wall: (ways: string) => `On the wall: ${ways}`,
  bare: 'Nothing on the wall yet',
  pieces: (all: string) => `Now it is ${all}.`,
  whole: 'It is all in one piece again.',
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
