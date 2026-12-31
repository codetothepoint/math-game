// specs/stalls/w04-clock-tower.md §3 and §5: every word Clock Tower shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import type { Cog, Job, Meet, Nests, Ring, Rule } from './rounds.ts'

export const OPENING = 'Set the clock to ring at these minutes'
export const OPENINGS = {
  nests: 'Find the owl a nest that stays quiet',
  meet: 'Put the flag where both first ring together',
} as const
export const RESULT = {
  right: 'Yes. Right on time, every time.',
  first: 'Not yet. Look at the first ring.',
  later: 'Not yet. Look where it rang instead.',
  quiet: 'Yes. Not a sound all night.',
  shaken: 'Not yet. It rings there too.',
  both: 'Yes. Both together.',
  before: 'Not yet. They met before that.',
  one: 'Not yet. Only one bell rings then.',
  none: 'Not yet. No bell rings then.',
} as const

/** CL-03: in the empty place beside the clock. */
export const GEAR = 'gear'
/** CL-10: the two rows of a result: what was asked for, and what the player's clock rang at. */
export const ROWS = { asked: 'wanted', did: 'yours' } as const
/** What of the rule is on the board before it is known (CL-04). */
export const BLANK = { start: 'Start at', add: 'add' } as const
/** What a rule is, in the few words the board has (CL-04). */
export const START = (start: number): string => `${BLANK.start} ${String(start)}`
export const THEN = ({ by, n }: Cog): string =>
  by === 'add' ? `${BLANK.add} ${String(n)}` : `multiply by ${String(n)}`
export const rule = ({ start, cog }: Rule): string => `${START(start)}, ${THEN(cog)}`
/** What a cog has on it. */
export const label = ({ by, n }: Cog): string => `${by === 'add' ? '+' : '×'}${String(n)}`

/** So many last digits can be taken in at a glance. */
const DIGITS = 6
/** CL-17: what the card has in the place of the first ring past the top. */
export const PAST = ['past', '60'] as const
/** CL-10: something about a right pattern that nobody asked for. */
export function about(all: readonly number[], cog: Cog): string {
  if (cog.by === 'times') return 'Each jump is bigger than the last.'
  const first = all[0] ?? 0
  // Nine at a time goes down by one, and others have an order of their own.
  if (all.length <= DIGITS && (cog.n === 9 || (first + cog.n) % 3 === 0))
    return `The last digits go ${all.map((v) => String(v % 10)).join(', ')}.`
  if (cog.n % 2 === 0) return first % 2 ? 'They are all odd.' : 'They are all even.'
  return first % 2 ? 'Odd, even, odd, even.' : 'Even, odd, even, odd.'
}

const minutes = (all: readonly number[]): string => listed(all.map(String))
const cogName = ({ by, n }: Cog): string =>
  by === 'add'
    ? `gear with ${String(n)} ${n === 1 ? 'tooth' : 'teeth'}, add ${String(n)}`
    : `arms that multiply by ${String(n)}`
const BELL = ['red', 'blue'] as const

export const NAME = {
  job(job: Job): string {
    if (job.kind === 'ring') {
      const want = job.want.map((v, i) =>
        job.smudged.includes(i) ? 'one that is smudged' : String(v),
      )
      return `It is to ring at ${listed(want)}. The hand is at 60. On the rack are ${listed(job.rack.map((c) => `a ${cogName(c)}`.replace('a arms', 'arms')))}.`
    }
    if (job.kind === 'nests') {
      const rung = [0, 1, 2].map((i) => job.start + i * job.cog.n)
      return `The clock’s rule is: ${rule(job)}. It has rung at ${minutes(rung)}. The nests are at ${minutes(job.nests)}.`
    }
    return job.bells
      .map((b, i) => {
        const rung = [0, 1, 2].map((k) => b.start + k * b.cog.n)
        return `The ${BELL[i] ?? ''} bell’s rule is: ${rule(b)}. It rings at ${minutes(rung)}, and so on.`
      })
      .join(' ')
  },
  on: (by: number) => `Turn the hand on ${String(by)}`,
  back: (by: number) => `Turn the hand back ${String(by)}`,
  flagOn: (by: number) => `Move the flag on ${String(by)}`,
  flagBack: (by: number) => `Move the flag back ${String(by)}`,
  hand: (at: number) => `The hand is at ${String(at)}.`,
  flag: (at: number) => `The flag is at ${String(at)}.`,
  cog: (c: Cog) => `Put on the ${cogName(c)}`,
  axle: (c: Cog | null) => (c ? `Take off the ${cogName(c)}` : 'The place for a gear is empty'),
  off: 'It is back on the rack.',
  nest: (at: number) => `Nest at ${String(at)}`,
  owl: (at: number) => `The owl is in the nest at ${String(at)}.`,
  home: 'Take the owl out again',
  perch: 'The owl is back on its perch.',
  /** `all`: where it rang before the hand went past 60. */
  rang(job: Ring, all: readonly number[]): string {
    const more = all.length < job.want.length ? `, and then the hand went ${PAST.join(' ')}` : ''
    return `It rang at ${minutes(all)}${more}. It was to ring at ${minutes(job.want)}.`
  },
  night: (job: Nests, all: readonly number[]) => `${rule(job)}: it rang at ${minutes(all)}.`,
  met: (job: Meet) => `Both bells first ring together at ${String(job.at)}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'Find the jump', text: '2, 7, 12, 17. Each landing is 5 more than the last.' },
    {
      head: 'Start and rule',
      text: 'Start at 2, add 5. That says the whole pattern, as far as you like.',
    },
    {
      head: 'One jump can fool you',
      text: 'From 2 to 4 could be add 2, or double. Look at the next number too.',
    },
  ],
  [
    {
      head: 'The proper words',
      text: 'Each number is a *term*. What takes you to the next one is the *rule*.',
    },
    {
      head: 'What nobody told it',
      text: 'Start at 2, add 5: even, odd, even, odd. The rule never said that. It just happens.',
    },
    { head: 'When you multiply', text: 'Double each time and the jumps grow: 2, 4, 8, 16.' },
  ],
]

// The same colors as the clock's own: gold for what a round gives, and each bell's.
const chip = (words: string, fill = '#ffd766'): Bit => ({ chip: words, fill, ink: '#2b2230' })
const BELLS = ['#ffc4b8', '#c3dcf8'] as const
const rungAll = (many: number): readonly Bit[] => [
  'A clock knows only where to start, and which gear it has. That is enough for all ',
  chip(String(many)),
  ' rings.',
]
/** CL-24: what the page has to do with this round's numbers. It gives nothing away that the round asks for. */
export function footOf(job: Job): readonly Bit[] {
  if (job.kind === 'ring') return rungAll(job.want.length)
  if (job.kind === 'nests') {
    const n = String(job.cog.n)
    return ['This clock’s gear has ', chip(n), ' teeth, so it rings every ', chip(n), ' minutes.']
  }
  const [a, b] = job.bells.map((r, i) => chip(String(r.cog.n), BELLS[i])) as [Bit, Bit]
  return ['The red bell’s gear has ', a, ' teeth, and the blue bell’s has ', b, '.']
}
/** CL-24, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Do clocks really count with gears?',
  panels: [
    {
      head: 'Every tooth is one step',
      text: 'The teeth of a gear are all the same size, so every step is too.',
    },
    {
      head: '30 teeth, one minute',
      text: 'In many tall clocks a wheel with 30 teeth goes round once a minute.',
    },
    {
      head: 'Pins play the tune',
      text: 'In a music box, pins on a turning drum pluck the notes in order.',
    },
  ],
  foot: rungAll(5),
} as const
