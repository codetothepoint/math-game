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
import type { Bit, Chip } from '../shop/board.ts'
import type { Night } from './rounds.ts'
import { DOUBLE, GOLD, INK, START, WAKE } from './skin.ts'

export const OPENING = 'When should they start?'
export const OPENINGS = {
  amount: 'How much should go in the flask?',
  both: 'When should each flask start?',
} as const
export const RESULT = {
  right: 'Yes. 800 million, right on time.',
  less: 'Not yet. Too few: they needed longer to grow.',
  more: 'Not yet. Too many: they had too long, and ran out of food.',
  lessIn: 'Not yet. Too few: there had to be more to start with.',
  moreIn: 'Not yet. Too many: there were too many to start with.',
  both: 'Yes. Both are ready, right on time.',
  rightLess: 'Not yet. A is ready. B needed longer to grow.',
  rightMore: 'Not yet. A is ready. B had too long, and ran out of food.',
  lessRight: 'Not yet. B is ready. A needed longer to grow.',
  moreRight: 'Not yet. B is ready. A had too long, and ran out of food.',
  bothLess: 'Not yet. Both needed longer to grow.',
  bothMore: 'Not yet. Both had too long, and ran out of food.',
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
  // The amount is the round's own.
  if (a === 'right') return RESULT.right.replace('800', written(n.need))
  return RESULT[!n.ladder ? a : a === 'less' ? 'lessIn' : 'moreIn']
}
export const openingOf = (n: Night): string =>
  n.ladder ? OPENINGS.amount : n.cultures.length > 1 ? OPENINGS.both : OPENING

const start = (v: string): Chip => ({ chip: v, fill: START, ink: '#fff' })
const goal = (v: number): Chip => ({ chip: written(v), fill: GOLD, ink: INK })
const minutes = (v: number | null, fill: string): Chip => ({
  chip: v === null ? '?' : String(v),
  fill,
  ink: '#fff',
})
/** CR-45: what the round is for. It stays until the result. */
export function goalOf(n: Night, set: Setting): Bit[] {
  const by = `by ${clock(n.due)}`
  if (n.ladder)
    return ['Reach ', goal(n.need), ` million cells ${by}, starting at ${clock(timeAt(n, 0))}.`]
  return n.cultures.length > 1
    ? ['Grow A and B into ', goal(n.need), ` million cells each ${by}.`]
    : [
        'Grow ',
        start(written(amount(n, 0, set))),
        ' million cells into ',
        goal(n.need),
        ` million ${by}.`,
      ]
}
/** CR-50: what there is to know about a flask, in lines. `known`: whether anybody knows how fast it doubles (CR-36). */
export function factsOf(n: Night, i: number, set: Setting, known: boolean): Bit[][] {
  const { double, wait } = cultureOf(n, i)
  const holds = start(written(amount(n, i, set)))
  const twice = minutes(known ? double * n.notch : null, DOUBLE)
  const now = n.ladder ? ` million at ${clock(timeAt(n, 0))}` : ' million to start'
  return wait
    ? [
        [holds, now],
        ['wakes up in ', minutes(wait * n.notch, WAKE), ' min'],
        ['then doubles every ', twice, ' min'],
      ]
    : [
        [holds, now],
        ['doubles every ', twice, ' min'],
      ]
}

/** What is drawn on the things in the room. */
export const SIGN = {
  yesterday: 'same cells, yesterday',
  rich: ['too many: they run out of food', 'too many'],
  unit: 'million',
  /** Over the numbers up the side in two rows, and over the upright rail in one: what all of them are. */
  up: ['million', 'cells'],
  /** Round the equation, each in the color of its number. */
  start: 'million to start',
  from: (time: string) => `million at ${time}`,
  before: (time: string) => `minutes before ${time}`,
  wake: 'minutes to wake up',
  toDouble: 'minutes to double',
  low: (v: string) => [
    `the food ran low: ${v}`,
    `food ran low: ${v}`,
    `food ran low: ${v.replace('about ', '')}`,
  ],
  asleep: (v: string) => [`still asleep: ${v}`],
  /** On the bar from a flask to when they are due, as much of it as there is room for. */
  bar: (v: number, time: string) => [
    `${String(v)} minutes before ${time}`,
    `${String(v)} minutes`,
    `${String(v)} min`,
    String(v),
  ],
} as const

const LETTER = ['A', 'B'] as const
/** Whose the equation is, on its card. */
export const cardOf = (letter: string): string => `flask ${letter}`
export const letterOf = (n: Night, i: number): string =>
  n.cultures.length > 1 ? (LETTER[i] ?? '') : ''
const flaskOf = (n: Night, i: number): string =>
  n.cultures.length > 1 ? `Flask ${letterOf(n, i)}` : 'The flask'
const million = (v: number): string => {
  const { text, exact } = reading(v)
  return `${exact ? '' : 'about '}${text} million`
}
/** Where some of the time goes on waking up, both, as the board has them (CR-38). */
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
    const need =
      `At ${clock(n.due)} there have to be ${million(n.need)} cells in every milliliter` +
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
        ? `It starts at ${clock(timeAt(n, 0))}. ${doubles}`
        : `${flaskOf(n, i)} holds ${million(amount(n, i, set))}. ${doubles}`
    })
    const { yesterday: y } = n
    const curve = y
      ? ` Yesterday’s readings of the same cells were ${y.readings.map((v, i) => `${String(v)} at ${clock(timeAt(n, y.from + i))}`).join(', ')}.`
      : ''
    return `${need} ${flasks.join(' ')}${curve}`
  },
  /** CR-58: heard before the keeper's words. What nobody had written down is known now (CR-36). */
  end: (n: Night, set: Setting) =>
    (n.yesterday ? `It doubled every ${String(cultureOf(n, 0).double * n.notch)} minutes. ` : '') +
    n.cultures
      .map((_, i) => {
        const who = n.cultures.length > 1 ? ` in ${letterOf(n, i)}` : ''
        return `At ${clock(n.due)} there were ${million(cells(n, i, set, n.dueAt))}${who}.`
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

/** CR-61: what the page about the real world has to do with a round. Only 800 is what they really had, near enough. */
export function footOf(n: Night): Bit[] {
  const grew: Bit[] = [
    'They grew about ',
    { chip: '820', fill: GOLD, ink: INK },
    ' million cells in each mL. ',
  ]
  return n.need === 800
    ? [...grew, 'That is why you need about ', goal(800), '.']
    : [...grew, 'This time you need ', goal(n.need), '.']
}
/** TS-57, CR-61: what it is for in the real world. */
export const REAL = {
  title: 'Can bacteria really fix a wall?',
  panels: [
    { head: 'Old stone wears away', text: 'Rain and salt loosen it until it cracks and crumbles.' },
    {
      head: 'Some bacteria make stone',
      text: 'They leave limestone behind, which binds the wall together.',
    },
    { head: 'It worked in Spain', text: 'A monastery in Granada was still firm two years later.' },
  ],
  foot: [
    'They grew about ',
    { chip: '820', fill: GOLD, ink: INK },
    ' million cells in each mL. That is why you need about ',
    { chip: '800', fill: GOLD, ink: INK },
    '.',
  ],
} as const
