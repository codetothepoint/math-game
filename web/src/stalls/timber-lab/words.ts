// specs/stalls/w09-timber-lab.md §3, §5 and TL-42: every word the Timber Lab shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { spoken, type Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { comma } from '../shop/tens.ts'
import { boardOf, outcome, ruleOf, type Outcome } from './mold.ts'
import { hasBeam, type Board, type Round } from './rounds.ts'
import { placeOf, standing, type Work } from './work.ts'

/** TL-24: rare carbon isn't mold, so with an old beam among them it is spots. The day is the only number in the banner, and it is blue. */
export const goalOf = (round: Round): readonly Bit[] => [
  `Line them up by ${hasBeam(round) ? 'spots' : 'mold'} on day `,
  chipOf(String(round.day), 'times'),
  '.',
]
/** What to do, under the goal. The first is the shop's own. */
export const OPENINGS = {
  mold: 'Least first. The pictures show today.',
  spots: 'Fewest first. The pictures show today.',
} as const
export const OPENING = OPENINGS.mold
export const openingOf = (round: Round): string => OPENINGS[hasBeam(round) ? 'spots' : 'mold']

export const RESULT = {
  right: 'Yes. Least to most, all the way along.',
  worstFirst: 'Yes. The worst board today ends up cleanest.',
  swap: 'Not yet. Two boards should trade places.',
  other: 'Not yet. Some counts go down along the shelf.',
} as const
export const lineOf = (o: Outcome): string => RESULT[o.worstFirst ? 'worstFirst' : o.verdict]
/** For work that is `ready`. */
export const lineFor = (round: Round, work: Work): string =>
  lineOf(outcome(round, standing(work) ?? []))

const PLACES = ['1st', '2nd', '3rd', '4th'] as const
/** What is written in the room. */
export const SIGN = {
  today: 'today',
  beam: 'old beam',
  /** Over the boards that aren't on the shelf yet, which is over them, or beside them where it stands. */
  waiting: { up: 'Drag these up', over: 'Drag these over' },
  last: { up: 'Drag this up', over: 'Drag this over' },
  place: (k: number) => PLACES[k] ?? '',
  /** At either end of the shelf. */
  ends: (round: Round): readonly [first: string, last: string] =>
    hasBeam(round) ? ['fewest spots', 'most spots'] : ['least mold', 'most mold'],
  /** Under a count. */
  spots: (day: number) => (day > 0 ? `spots on day ${String(day)}` : 'spots today'),
  /** On a board's tag while the days go by. */
  day: (day: number) => (day > 0 ? `day ${String(day)}` : SIGN.today),
} as const

const SAID: Readonly<Record<string, string>> = { '/': 'divided by', '×': 'times' }
/** A rule as it is read out: "times 0.5, to the power of 12 divided by 3. It halves every 3 days." */
function ruleSaid(b: Board, day: number): string {
  const { by, power, words } = ruleOf(b, day)
  if (by === null || !power) return words ?? ''
  const raised = power.pieces.map(({ text }) => SAID[text] ?? text).join(' ')
  return `times ${by}, to the power of ${raised}${words ? `, ${words}` : ''}`
}
export const NAME = {
  /** "320 spots of mold today, times 0.5, to the power of 3." */
  board: (round: Round, i: number): string => {
    const b = boardOf(round, i)
    const what = b.beam ? 'dots of rare carbon in an old beam' : 'spots of mold'
    return `${comma(b.start)} ${what} today, ${ruleSaid(b, round.day)}`
  },
  /** Where it is, for the end of the board's own name. */
  where: (work: Work, i: number): string => {
    const at = placeOf(work, i)
    return at === null ? 'under the shelf' : `in ${SIGN.place(at)} place`
  },
  place: (round: Round, work: Work, k: number): string => {
    const [first, last] = SIGN.ends(round)
    const end = k === 0 ? `, ${first}` : k === round.boards.length - 1 ? `, ${last}` : ''
    const there = work.shelf[k] ?? null
    return `${SIGN.place(k)} place${end}: ${there === null ? 'empty' : NAME.board(round, there)}`
  },
  under: 'Put it back under the shelf',
  /** Said when a board is taken up by keyboard. */
  taken: 'Taken up. Choose a place.',
} as const

/** What the job is, after the opening line. */
export const told = (round: Round): string =>
  `${spoken(goalOf(round))} ${round.boards
    .map((_, i) => `Board ${String(i + 1)}: ${NAME.board(round, i)}.`)
    .join(' ')}`
/** TL-42: every count from left to right, before what the keeper says. */
export function cameTo(round: Round, work: Work): string {
  const { places } = outcome(round, standing(work) ?? [])
  const all = places.map(
    ({ count, why, marked }, k) =>
      `${SIGN.place(k)}: ${count}, ${why}${marked ? ', out of order' : ''}.`,
  )
  return `Spots on day ${String(round.day)}, from left to right. ${all.join(' ')}`
}

/** TL-30, TL-31: Learn how, and Learn more. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'More than 1 grows',
      text: 'Times 1.5 each day: 20, 30, 45. More than 1 makes it grow.',
    },
    {
      head: 'Less than 1 fades',
      text: 'Times 0.75 each day: 80, 60, 45. A quarter pops, so three quarters are left.',
    },
    {
      head: 'From words to a number',
      text: 'Loses 25% means times 0.75. Gains 50% means times 1.5.',
    },
    {
      head: 'Start and share',
      text: 'Where it starts matters, and so does what happens each day.',
    },
  ],
  [
    {
      head: 'The words for it',
      text: 'More than 1 is *growth*, less than 1 is *decay*.',
    },
    {
      head: 'Half-life',
      text: 'The time it takes to halve is the *half-life*. It is always the same.',
    },
    {
      head: 'The same thing twice',
      text: 'Twice a day times 1.3 is once a day times 1.69.',
    },
  ],
]

/** TL-32. */
export const REAL: {
  readonly head: string
  readonly pictures: readonly LessonPage[]
  readonly last: string
} = {
  head: 'Do people really grow mold?',
  pictures: [
    {
      head: 'They do it on purpose',
      text: 'Forest Service researchers treat boards, then put mold on them.',
    },
    {
      head: 'Then they wait',
      text: 'In one study, bare boards were thick with mold after a week.',
    },
    {
      head: 'Old wood keeps time',
      text: 'One rare kind of carbon in wood halves every 5,730 years. That tells its age.',
    },
  ],
  last: 'Real mold isn’t this neat. But the best spray still wins over time.',
}
