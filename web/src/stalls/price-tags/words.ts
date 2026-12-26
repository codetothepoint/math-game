// specs/stalls/w04-price-tags.md §3 and §5: every word Price Tags shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed, said } from '../shop/say.ts'
import { type Tag, type Worth } from './rounds.ts'

export const OPENING = 'Stamp the right price on every tag'
export const RESULT = {
  right: 'Sold, sold, sold.',
  low: 'Not yet. That went too fast.',
  high: 'Not yet. Nobody wants it.',
  both: 'Not yet. Too low, and too high.',
} as const
const many = (n: number, one: string, more: string): string =>
  `${String(n)} ${n === 1 ? one : more}`
const PLACE = ['dollars', 'first place after the point', 'second place after the point'] as const
export const written = (t: Tag, places: number, dollars = false): string =>
  `$${String(t[0] ?? (dollars ? '_' : 0))}.${String(t[1] ?? '_')}${places === 2 && t[2] !== null ? String(t[2]) : ''}`
/** What a thing is worth, in words. */
function amount(w: Worth): string {
  if (w.as === 'coins')
    return listed(
      [
        w.dimes ? many(w.dimes, 'dime', 'dimes') : '',
        w.pennies ? many(w.pennies, 'penny', 'pennies') : '',
      ].filter(Boolean),
    )
  if (w.as === 'sum') return `${said(w.tenths, 10)} and ${said(w.hundredths, 100)} of a dollar`
  return w.whole
    ? `${many(w.whole, 'dollar', 'dollars')} and ${said(w.n, w.d)}`
    : `${said(w.n, w.d)} of a dollar`
}
export const NAME = {
  stamp: (n: number) => `Stamp ${String(n)}`,
  place: (thing: string, w: Worth, i: number, digit: number | null, framed: boolean) =>
    `Price of ${thing}, worth ${amount(w)}, ${PLACE[i] ?? ''}: ${digit === null ? 'blank' : String(digit)}${framed ? ', next to stamp' : ''}`,
  worth: (thing: string, w: Worth) => `${thing} is worth ${amount(w)}.`,
  tag: (thing: string, price: string) => `${thing}: ${price}.`,
  right: (thing: string) => `Somebody buys ${thing}.`,
  low: (thing: string) => `A crowd runs off with ${thing}.`,
  high: (thing: string) => `A spider spins a web on ${thing}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Ten steps to a mile',
      text: '4 of the 10 parts is {4/10}. As a decimal it is 0.4.',
    },
    {
      head: 'Ten little steps in each',
      text: 'Each part has 10 smaller ones. 4 big and 9 small is {49/100}, or 0.49.',
    },
    {
      head: 'Zero holds the place',
      text: '{2/100} has no big parts. Write a 0 for them: 0.02.',
    },
  ],
  [
    {
      head: 'The names of the places',
      text: 'The first place after the point is *tenths*. The next is *hundredths*.',
    },
    {
      head: 'A zero at the end',
      text: '0.4 and 0.40 are the same. A zero at the end adds nothing.',
    },
    {
      head: 'A very old idea',
      text: 'Jamshid al-Kashi wrote numbers this way 600 years ago, and used them to work out pi.',
    },
  ],
]
