// specs/stalls/w04-coin-counter.md §3 and §5: every word the Coin Counter shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Verdict } from './rounds.ts'

export const OPENING = 'Pay the exact price to win a prize'
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'To the penny.',
  short: 'Not yet. It wants more.',
  over: 'Not yet. That’s too much.',
}
const many = (n: number, one: string, more: string): string =>
  `${String(n)} ${n === 1 ? one : more}`
export const NAME = {
  dimes: (n: number) => many(n, 'dime', 'dimes'),
  pennies: (n: number) => many(n, 'penny', 'pennies'),
  /** CC-02: what each tray is. */
  dollar: 'one dollar',
  /** CC-04: what the paper strip is for, and CC-01: what the coins' marks are parts of. */
  strip: 'paid so far',
  part: 'dollar',
  /** CC-05: what the lever does. */
  lever: 'pay',
  dime: 'Put a dime in',
  penny: 'Put a penny in',
  dimeBack: 'Take a dime back',
  pennyBack: 'Take a penny back',
  inside: (a: string, b: string) => `In the machine: ${a} and ${b}.`,
  price: (n: number, purse: string, inside: string | null) =>
    `The price is ${String(n)} hundredths of a dollar. In the purse: ${purse}.${inside === null ? '' : ` ${inside}`}`,
  now: (inside: string, price: number, purse: string) =>
    `${inside} The price is ${String(price)} hundredths. In the purse: ${purse}.`,
  paid: (n: number) => `That makes ${String(n)} hundredths.`,
  won: (what: string) => `The prize is ${what}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Ten strips, a hundred boxes',
      text: 'One strip is {1/10} of the square. One box is {1/100}.',
    },
    {
      head: 'One strip is ten boxes',
      text: '{1/10} is the same as {10/100}.',
    },
    {
      head: 'Add strips and boxes',
      text: '6 strips are 60 boxes. One more makes 61. {6/10} + {1/100} = {61/100}.',
    },
  ],
  [
    {
      head: 'A dollar in parts',
      text: '*Cent* means a hundredth. A penny is {1/100} of a dollar, and a dime is {1/10}.',
    },
    {
      head: 'Change the name to add',
      text: 'To add tenths and hundredths, turn the tenths into hundredths first.',
    },
    {
      head: 'Sometimes it’s written like this',
      text: 'You may see any of these. They are the same amount.',
    },
  ],
]
