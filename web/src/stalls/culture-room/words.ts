// specs/stalls/w09-culture-room.md §10: every word the Culture Room shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import {
  amount,
  cells,
  clock,
  cultureOf,
  growing,
  judge,
  notchesFrom,
  reading,
  timeAt,
  type Setting,
  type Verdict,
  written,
} from './growth.ts'
import type { Night } from './rounds.ts'

export const OPENING = 'When should this flask start to grow?'
export const OPENINGS = {
  amount: 'How much should go in the flask?',
  both: 'When should each flask start to grow?',
} as const
export const RESULT = {
  right: 'Yes. Ready on time, and the crack is sealed.',
  less: 'Not yet. Too thin: it needed longer to grow.',
  more: 'Not yet. Overgrown: it had too long, and the food ran short.',
  lessIn: 'Not yet. Too thin: it needed more to start with.',
  moreIn: 'Not yet. Overgrown: it had too much to start with.',
  both: 'Yes. Both are ready on time, and the cracks are sealed.',
  rightLess: 'Not yet. A is ready. B needed longer to grow.',
  rightMore: 'Not yet. A is ready. B had too long, and its food ran short.',
  lessRight: 'Not yet. B is ready. A needed longer to grow.',
  moreRight: 'Not yet. B is ready. A had too long, and its food ran short.',
  bothLess: 'Not yet. Both needed longer to grow.',
  bothMore: 'Not yet. Both had too long, and their food ran short.',
  lessMore: 'Not yet. A needed longer to grow, and B had too long.',
  moreLess: 'Not yet. A had too long, and B needed longer to grow.',
} as const

const TWO: Readonly<Record<Verdict, Readonly<Record<Verdict, keyof typeof RESULT>>>> = {
  right: { right: 'both', less: 'rightLess', more: 'rightMore' },
  less: { right: 'lessRight', less: 'bothLess', more: 'lessMore' },
  more: { right: 'moreRight', less: 'moreLess', more: 'bothMore' },
}
export function lineFor(n: Night, set: Setting): string {
  const a = judge(n, 0, set)
  if (n.cultures.length > 1) return RESULT[TWO[a][judge(n, 1, set)]]
  return RESULT[a === 'right' || !n.ladder ? a : a === 'less' ? 'lessIn' : 'moreIn']
}
export const openingOf = (n: Night): string =>
  n.ladder ? OPENINGS.amount : n.cultures.length > 1 ? OPENINGS.both : OPENING

/** What is drawn on the things in the room. */
export const SIGN = {
  asleep: 'The flask, asleep:',
  /** Once the night has begun it isn't asleep any more. */
  started: 'Started with:',
  free: (time: string) => `Shaker free from ${time}`,
  holds: (v: number) => `${written(v)} million per mL`,
  /** Where no line over it says whose it is. */
  within: (v: number) => `In the flask: ${written(v)} million`,
  had: (v: number) => `Started with ${written(v)} million`,
  needs: (v: number, each: boolean) => `needs ${written(v)} million per mL${each ? ' each' : ''}`,
  once: 'Once warm, doubles',
  every: (minutes: number | null) => `every ${minutes === null ? '?' : String(minutes)} minutes`,
  doubles: (minutes: number | null) =>
    `doubles every ${minutes === null ? '?' : String(minutes)} min`,
  wakes: (minutes: number) => `Wakes up in ${String(minutes)} min,`,
  then: (minutes: number) => `then doubles every ${String(minutes)}`,
  /** The same in a line each, on the order's card (CR-56). */
  flask: (v: number) => `The flask: ${written(v)} million per mL`,
  both: (v: number, minutes: number) => `${written(v)} million, doubles in ${String(minutes)} min`,
  waking: (v: number, minutes: number) =>
    `${written(v)} million, wakes up in ${String(minutes)} min,`,
  woken: (minutes: number) => `then doubles every ${String(minutes)} min`,
  /** In the lab book, beside the rule: the minutes over the line, and those under it. */
  growing: 'minutes growing',
  warm: 'minutes warm',
  toDouble: 'minutes to double',
  yesterday: 'Yesterday',
  rich: 'food runs low up here',
} as const

const LETTER = ['A', 'B'] as const
export const letterOf = (n: Night, i: number): string =>
  n.cultures.length > 1 ? (LETTER[i] ?? '') : ''
const flaskOf = (n: Night, i: number): string =>
  n.cultures.length > 1 ? `Flask ${letterOf(n, i)}` : 'The flask'
const million = (v: number): string => {
  const { text, exact } = reading(v)
  return `${exact ? '' : 'about '}${text} million`
}
/** Where some of the time goes on waking up, both, as the book has them (CR-38). */
const growsFor = (n: Night, i: number, set: Setting): string =>
  (cultureOf(n, i).wait ? `${String(notchesFrom(n, i, set) * n.notch)} minutes warm, ` : '') +
  `${String(growing(n, i, set) * n.notch)} minutes to grow`
export const NAME = {
  flask: (n: Night, i: number) => `${flaskOf(n, i)}: when it starts`,
  starts: (n: Night, i: number, set: Setting) =>
    `${clock(timeAt(n, set.at[i] ?? 0))}, ${growsFor(n, i, set)}`,
  amount: 'The flask: how much goes in',
  holds: (n: Night, set: Setting) => million(amount(n, 0, set)),
  mark: (n: Night, i: number, notch: number) =>
    `Mark at ${clock(timeAt(n, notch))}${n.cultures.length > 1 ? ` for ${letterOf(n, i)}` : ''}`,
  none: 'none',
  million,
  job(n: Night, set: Setting): string {
    const crew =
      `The stone crew comes at ${clock(n.crew)} and needs ${million(n.need)} cells in every milliliter` +
      (n.cultures.length > 1 ? ' of each flask.' : '.')
    const flasks = n.cultures.map((c, i) => {
      const minutes = String(c.double * n.notch)
      const doubles = n.yesterday
        ? 'Nobody wrote down how fast it doubles.'
        : n.cultures.length > 1
          ? `It doubles every ${minutes} minutes.`
          : c.wait
            ? `Once it is warm it takes ${String(c.wait * n.notch)} minutes to wake up, and then doubles every ${minutes} minutes.`
            : `Once it is warm it doubles every ${minutes} minutes.`
      return n.ladder
        ? `The shaker is free from ${clock(timeAt(n, 0))}. ${doubles}`
        : `${flaskOf(n, i)} holds ${million(amount(n, i, set))}. ${doubles}`
    })
    const { yesterday: y } = n
    const curve = y
      ? ` Yesterday’s readings were ${y.readings.map((v, i) => `${String(v)} at ${clock(timeAt(n, y.from + i))}`).join(', ')}.`
      : ''
    return `${crew} ${flasks.join(' ')}${curve}`
  },
  /** CR-58: heard before the keeper's words. */
  end: (n: Night, set: Setting) =>
    n.cultures
      .map((_, i) => {
        const who = n.cultures.length > 1 ? ` in ${letterOf(n, i)}` : ''
        return `At ${clock(n.crew)} there were ${million(cells(n, i, set, n.crewAt))}${who}.`
      })
      .join(' '),
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Twice as much',
      text: 'This mold doubles every hour: 3, 6, 12, 24. Each step is bigger than the last.',
    },
    {
      head: 'Go backward',
      text: 'To go back an hour, take half. Before 24 there were 12, and before 12 there were 6.',
    },
    {
      head: 'Count the halvings',
      text: 'From 24 back to 3 is three halvings. So it takes three hours.',
    },
    {
      head: 'Read it off a curve',
      text: 'Find a number and its double. 20 to 40 takes two hours, so it doubles every two hours.',
    },
  ],
  [
    {
      head: 'Its name',
      text: 'This is *exponential* *growth*. Every step multiplies by the same number.',
    },
    {
      head: 'Where it starts',
      text: 'Where the curve meets the upright axis is the *y-intercept*. It is how much there was at the start: 3.',
    },
    {
      head: 'The low end',
      text: 'Go back and it halves and halves, but it never gets to zero. The line it comes close to is an *asymptote*.',
    },
  ],
]
