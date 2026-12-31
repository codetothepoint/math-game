// specs/stalls/w04-price-tags.md §3 and §5: every word Price Tags shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed, said } from '../shop/say.ts'
import { cents, type Stamped, type Tag, type Verdict, type Worth } from './rounds.ts'

export const OPENING = 'The mice mixed up the tags. Fix them'
/** PT-20: where every tag is where it belongs, and only its digits are gone. */
export const CHEWED = 'The mice chewed the tags. Fix them'
/** PT-20: where they did both. */
export const BOTH = 'Mixed up and chewed. Fix the tags'
export const RESULT = {
  right: 'Sold, sold, sold.',
  low: 'Not yet. That went too fast.',
  high: 'Not yet. Nobody wants it.',
  both: 'Not yet. Too low, and too high.',
} as const
/** What stands on the shelf: what each square is, and by a thing that was priced wrong, how. */
export const SHOWN = {
  /** PT-01: over a square by itself, and where there is no room for that. */
  price: 'price, out of one dollar',
  tight: 'price, out of $1',
  /** PT-10: there instead, where a red line is round what a wrong tag said. */
  was: 'red line: your tag',
  /** Over each of two squares, where the price is over a dollar, and where there is no room for that. */
  dollar: 'one dollar',
  small: '$1',
  /** Under the fraction on a card. */
  part: 'of a dollar',
  low: 'too low',
  high: 'too high',
  gone: 'gone',
  closed: 'Closed',
  open: 'Open',
} as const

const many = (n: number, one: string, more: string): string =>
  `${String(n)} ${n === 1 ? one : more}`
/** What a thing is worth, in words. For a colored dollar only what can be seen on it (SH-33). */
function amount(w: Worth): string {
  if (w.as === 'square') {
    const [columns, squares] = [Math.floor(w.n / 10), w.n % 10]
    return `${listed(
      [
        columns ? many(columns, 'full column', 'full columns') : '',
        squares ? many(squares, 'small square', 'small squares') : '',
      ].filter(Boolean),
    )} of a dollar`
  }
  if (w.as === 'sum') return `${said(w.tenths, 10)} and ${said(w.hundredths, 100)} of a dollar`
  return w.whole ? `1 dollar and ${said(w.n, w.d)}` : `${said(w.n, w.d)} of a dollar`
}
/** A tag as it is heard: a hole has no sound of its own. */
export function spoken(t: Tag, stamp: Stamped): string {
  if (t.hole === null || stamp !== null) {
    const [a, b, c] = t.digits.map((d, i) => String(i === t.hole ? (stamp ?? d) : d))
    return `$${a ?? ''}.${b ?? ''}${c ?? ''}`
  }
  const [a, b, c] = t.digits.map((d, i) => (i === t.hole ? 'a hole' : String(d)))
  return `${a ?? ''} point ${b ?? ''}, ${c ?? ''}`
}
const up = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const HAPPENED: Readonly<Record<Verdict, (thing: string) => string>> = {
  right: (thing) => `Somebody buys ${thing}.`,
  low: (thing) => `Too low: a crowd runs off with ${thing}.`,
  high: (thing) => `Too high: a spider spins a web on ${thing}.`,
}
export const NAME = {
  stamp: (n: number) => `Stamp ${String(n)}`,
  /** A tag, by the thing it hangs beside. */
  tag: (thing: string, w: Worth, price: string) => `Tag on ${thing}, worth ${amount(w)}: ${price}`,
  worth: (thing: string, w: Worth) => `${up(thing)} is worth ${amount(w)}.`,
  hangs: (thing: string, price: string) => `${up(thing)}: ${price}.`,
  happened: (thing: string, price: string, v: Verdict, w: Worth) =>
    `${up(thing)}: ${price}. ${HAPPENED[v](thing)}${v === 'right' ? '' : ` It is worth ${said(cents(w), 100)}.`}`,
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
