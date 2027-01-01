// specs/stalls/w04-kite-shop.md §3 and §5: every word the Kite Shop shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { answer, differs, facing, hung, left, type Job, type Work } from './rounds.ts'
import { alike, corners, holds, pairs, type Ask } from './shapes.ts'

/** KS-30: the job itself, which stays there until Submit. */
export const OPENING = 'Ask about the lost kite. Turn over each kite it can’t be.'
export const BEST = 'Ask well about the lost kite. Turn over kites it can’t be.'
/** At level 5 there are kites of every kind, and no names. */
export const openingOf = (j: Job): string => (j.most > 3 && !j.named ? BEST : OPENING)
/** KS-05, KS-12. */
export const GO = 'Hand it over'
export const CHANGE = 'Change it'

interface Said {
  readonly asks: string
  /** In plain words. */
  readonly means: string
  readonly yes: string
  readonly no: string
  /** KS-11: how it is there, and how it isn't. */
  readonly is: string
  readonly isnt: string
}
/** KS-20. */
export const SAID: Readonly<Record<Ask, Said>> = {
  P: {
    asks: 'Any parallel sides?',
    means: 'side by side, never meet',
    yes: 'Yes. It has parallel sides.',
    no: 'No. It has no parallel sides.',
    is: 'parallel sides',
    isnt: 'no parallel sides',
  },
  D: {
    asks: 'Two pairs of parallel sides?',
    means: '2 and 2 never meet',
    yes: 'Yes. It has two pairs of parallel sides.',
    no: 'No. It doesn’t have two pairs of parallel sides.',
    is: 'two pairs of parallel sides',
    isnt: 'not two pairs of parallel sides',
  },
  R: {
    asks: 'Any perpendicular sides?',
    means: 'meet at a square corner',
    yes: 'Yes. It has perpendicular sides.',
    no: 'No. It has no perpendicular sides.',
    is: 'perpendicular sides',
    isnt: 'no perpendicular sides',
  },
  S: {
    asks: 'Any square corners?',
    means: 'like a page’s corner',
    yes: 'Yes. It has a square corner.',
    no: 'No. It has no square corner.',
    is: 'a square corner',
    isnt: 'no square corner',
  },
  W: {
    asks: 'Any wide corners?',
    means: 'wider than square',
    yes: 'Yes. It has a wide corner.',
    no: 'No. It has no wide corner.',
    is: 'a wide corner',
    isnt: 'no wide corner',
  },
  N: {
    asks: 'All corners narrow?',
    means: 'narrower than square',
    yes: 'Yes. All its corners are narrow.',
    no: 'No. Its corners aren’t all narrow.',
    is: 'all corners narrow',
    isnt: 'not all corners narrow',
  },
  E: {
    asks: 'All sides equal?',
    means: 'all the same length',
    yes: 'Yes. All its sides are equal.',
    no: 'No. Its sides aren’t all equal.',
    is: 'all sides equal',
    isnt: 'sides not all equal',
  },
  I: {
    asks: 'Any equal sides?',
    means: 'two or more the same',
    yes: 'Yes. It has equal sides.',
    no: 'No. It has no equal sides.',
    is: 'equal sides',
    isnt: 'no equal sides',
  },
  T: {
    asks: 'Just three sides?',
    means: 'a triangle',
    yes: 'Yes. It has just three sides.',
    no: 'No. It has more than three sides.',
    is: 'just three sides',
    isnt: 'more than three sides',
  },
  M: {
    asks: 'More than four sides?',
    means: 'five or more',
    yes: 'Yes. It has more than four sides.',
    no: 'No. It has four sides or fewer.',
    is: 'more than four sides',
    isnt: 'four sides or fewer',
  },
}
/** Whether all of them are triangles. */
export const threes = (j: Job): boolean => j.kites.every((k) => k.shape.p.length === 3)
/** KS-21: in plain words, and then what such a triangle is called, where all of them are triangles. */
export const KINDS: Readonly<Partial<Record<Ask, string>>> = {
  S: 'like a page’s corner: right',
  W: 'wider than square: obtuse',
  N: 'narrower than square: acute',
  I: '2 or 3 the same: isosceles',
  E: 'all 3 the same: equilateral',
}
export const meansOf = (j: Job, a: Ask): string =>
  ((threes(j) || (j.named && a === 'W')) && KINDS[a]) || SAID[a].means

/** KS-31: what is on the screen. */
export const LABELS = {
  wall: 'Kites left',
  one: 'Leave just one',
  asks: 'Questions left',
  none: 'No questions left',
  mine: 'My kite blew away. It’s one of these.',
  yes: 'Yes',
  no: 'No',
  lost: 'The lost kite',
  this: 'This kite',
} as const
/** What the child says now: to the last question, or why it is here. */
export function childSays(j: Job, w: Work): string {
  const last = w.asked.at(-1)
  return last ? SAID[last][answer(j, last) ? 'yes' : 'no'] : LABELS.mine
}
export const counted = (what: string, n: number): string => `${what}: ${String(n)}`
export const asksLeft = (j: Job, w: Work): string =>
  left(j, w) > 0 ? counted(LABELS.asks, left(j, w)) : LABELS.none

// ── the result (KS §3) ──
/** What she says of a wrong one: where it has what the lost kite hasn't, and the other way round. */
export const RESULT = {
  right: 'Yes. That’s the lost kite.',
  P1: 'Not yet. That one has parallel sides. The lost kite doesn’t.',
  P0: 'Not yet. That one has no parallel sides. The lost kite does.',
  D1: 'Not yet. That one has two pairs of parallel sides. The lost kite doesn’t.',
  D0: 'Not yet. The lost kite has two pairs of parallel sides. That one doesn’t.',
  R1: 'Not yet. That one has perpendicular sides. The lost kite doesn’t.',
  R0: 'Not yet. That one has no perpendicular sides. The lost kite does.',
  S1: 'Not yet. That one has a square corner. The lost kite doesn’t.',
  S0: 'Not yet. That one has no square corner. The lost kite does.',
  W1: 'Not yet. That one has a wide corner. The lost kite doesn’t.',
  W0: 'Not yet. That one has no wide corner. The lost kite does.',
  N1: 'Not yet. That one’s corners are all narrow. The lost kite’s aren’t.',
  N0: 'Not yet. That one’s corners aren’t all narrow. The lost kite’s are.',
  E1: 'Not yet. That one’s sides are all equal. The lost kite’s aren’t.',
  E0: 'Not yet. That one’s sides aren’t all equal. The lost kite’s are.',
  I1: 'Not yet. That one has equal sides. The lost kite doesn’t.',
  I0: 'Not yet. That one has no equal sides. The lost kite does.',
  T1: 'Not yet. That one has just three sides. The lost kite has more.',
  T0: 'Not yet. That one has more than three sides. The lost kite has three.',
  M1: 'Not yet. That one has more than four sides. The lost kite has fewer.',
  M0: 'Not yet. That one has four sides or fewer. The lost kite has more.',
} as const
export function lineOf(j: Job, w: Work, i: number): string {
  const by = i === j.lost ? null : differs(j, w, i)
  return by ? RESULT[`${by}${holds(hung(j, i).shape, by) ? 1 : 0}`] : RESULT.right
}

// ── for a screen reader, and the keys ──
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'] as const
const many = (n: number, one: string, more = `${one}s`): string =>
  `${COUNT[n] ?? String(n)} ${n === 1 ? one : more}`
/** What the others see of a kite (BB-03): its sides and its corners. */
export function told(j: Job, i: number): string {
  const { shape } = hung(j, i)
  const c = corners(shape)
  const of = (v: number): number => c.filter((q) => q === v).length
  const all = [
    [of(0), 'square'],
    [of(-1), 'narrow'],
    [of(1), 'wide'],
  ] as const
  const turns = all.filter(([n]) => n > 0).map(([n, what]) => many(n, `${what} corner`))
  const same = alike(shape).filter((lot) => lot.length > 1)
  const equal =
    same[0]?.length === shape.p.length
      ? 'all sides equal'
      : same.length
        ? same.map((lot) => `${many(lot.length, 'side')} equal`).join(' and ')
        : 'no sides equal'
  return [
    ...(j.named ? [shape.name] : []),
    many(shape.p.length, 'side'),
    listed(turns),
    many(pairs(shape).length, 'pair of parallel sides', 'pairs of parallel sides'),
    equal,
  ].join(', ')
}
export const NAME = {
  job: (j: Job): string =>
    `${String(j.kites.length)} kites hang on the wall. You can ask ${String(j.most)} questions.`,
  ask: (j: Job, w: Work, a: Ask): string =>
    w.asked.includes(a)
      ? `${SAID[a].asks} ${answer(j, a) ? LABELS.yes : LABELS.no}`
      : `Ask: ${SAID[a].asks}`,
  card: (j: Job, w: Work, i: number): string =>
    `${w.over.includes(i) ? 'Turn back' : 'Turn over'} kite ${String(i + 1)}: ${told(j, i)}`,
  asked: (j: Job, w: Work): string => `${childSays(j, w)} ${asksLeft(j, w)}.`,
  turned: (j: Job, w: Work, i: number): string =>
    `Kite ${String(i + 1)} ${w.over.includes(i) ? 'is turned over' : 'faces you again'}. ${counted(LABELS.wall, facing(j, w).length)}.`,
  end: (j: Job, i: number): string => `You hand over kite ${String(i + 1)}: ${told(j, i)}.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Side by side',
      text: 'These rails run side by side. They would never meet. They are parallel.',
    },
    {
      head: 'Three kinds of corner',
      text: 'A page’s corner is square. Some corners are narrower, and some are wider.',
    },
    {
      head: 'Ask well',
      text: 'Of 8 buttons, 4 are red. Ask “Is it red?” and half are out, yes or no.',
    },
  ],
  [
    {
      head: 'Their real names',
      text: 'Square is a *right* *angle*, 90°. Narrow is *acute*. Wide is *obtuse*.',
    },
    {
      head: 'Two lines, two words',
      text: '*Parallel* lines never meet. *Perpendicular* lines cross at right angles.',
    },
    {
      head: 'A square is more',
      text: 'A square has the corners of a *rectangle* and the sides of a *rhombus*. So it is both.',
    },
  ],
]

const chip = (words: string): Bit => ({ chip: words, fill: '#ffd766', ink: '#2b2230' })
const footFor = (n: number): readonly Bit[] => [
  'You have ',
  chip(`${String(n)} questions`),
  `. How many kites can ${String(n)} yes-or-no answers tell apart?`,
]
/** KS-35: what the page has to do with this round. */
export const footOf = ({ most }: Job): readonly Bit[] => footFor(most)
/** KS-35, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Do questions and kites do real work?',
  panels: [
    {
      head: 'Two answers at a time',
      text: 'To name a wild plant, people use a key. It gives two choices, then two more, until one is left.',
    },
    {
      head: 'A kite began a bridge',
      text: 'In 1848 a boy’s kite took the first string across the Niagara Gorge. Thicker lines followed, then a bridge.',
    },
    {
      head: 'Triangles in the air',
      text: 'In 1907 a kite made of nearly 3,400 little pyramids lifted a man over a lake. Alexander Graham Bell built it.',
    },
  ],
  foot: footFor(3),
} as const
