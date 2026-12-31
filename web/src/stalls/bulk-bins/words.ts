// specs/stalls/w04-bulk-bins.md §3 and §5: every word Bulk Bins shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed, said } from '../shop/say.ts'
import type { Order, Verdict } from './rounds.ts'

export const OPENING = 'Slide the gate. Just enough oats for everyone'
/** What the trough's numbers count, and how much was short or left. */
export const LABEL = { pound: 'pound', pounds: 'pounds' } as const
export const RESULT: Readonly<Record<Verdict, string>> = {
  right: 'Not an oat left over.',
  short: 'Not yet. We ran out.',
  over: 'Not yet. That’s too many.',
}
function pounds(n: number, d: number): string {
  const [whole, rest] = [Math.floor(n / d), n % d]
  if (whole === 0) return `${said(n, d)} of a pound`
  return `${String(whole)} ${whole === 1 ? 'pound' : 'pounds'}${rest ? ` and ${said(rest, d)}` : ''}`
}
export const NAME = {
  on: 'Gate on one mark',
  back: 'Gate back one mark',
  onPound: 'Gate on one pound',
  backPound: 'Gate back one pound',
  gate: (n: number, d: number) =>
    n === 0 ? 'The gate is at 0.' : `The gate is at ${pounds(n, d)}.`,
  order: (o: Order, who: readonly string[]) =>
    `${listed(
      o.kinds.map(
        (k, i) => `${String(k.count)} ${who[i] ?? 'hens'} want ${said(k.n, o.d)} of a pound each`,
      ),
    )}. The trough holds ${String(o.pounds)} pounds, marked in ${said(2, o.d).slice(2)}.`,
  full: (n: number, all: number) =>
    n === all ? 'Everybody is served.' : `${String(n)} of ${String(all)} are served.`,
  short: (n: number, d: number) => `It is ${pounds(n, d)} short.`,
  over: (n: number, d: number) => `There is ${pounds(n, d)} left, and the mice come.`,
  makes: (n: number, d: number) =>
    n < d ? `That is ${pounds(n, d)}.` : `That is ${said(n, d)}, ${pounds(n, d)}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'The same hop again and again',
      text: '4 hops of {1/7} land on {4/7}. That is 4 × {1/7}.',
    },
    {
      head: 'Bigger hops',
      text: '3 hops of 2 parts is 6 parts. 3 × {2/7} = {6/7}.',
    },
    {
      head: 'Past the end of one',
      text: '5 × 3 is 15 parts. 7 parts is one log, so 15 parts is 2 logs and {1/7}.',
    },
  ],
  [
    {
      head: 'Only the top multiplies',
      text: 'Multiply the whole number and the *numerator*. The *denominator* stays, because the size of the parts does.',
    },
    {
      head: 'Adding, the short way',
      text: '3 × {2/7} is {2/7} + {2/7} + {2/7}. Multiplying is the quick way to add the same thing.',
    },
    {
      head: 'A multiple of a small part',
      text: '{6/7} is 6 × {1/7}. Every fraction is a *multiple* of one part.',
    },
  ],
]
