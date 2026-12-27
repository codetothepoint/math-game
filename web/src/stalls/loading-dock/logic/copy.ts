// specs/stalls/w04-loading-dock.md §4, §5: every line and label the stall shows, and every name a screen reader reads. Nothing
// is spoken. Never "wrong", never an exclamation mark (tier-adventure §3.6); a test reads them all through `ALL_COPY`.
import type { Load } from './rounds.ts'

/** LD-30: the only instruction a round gives. */
export const OPENING = 'Help Mary load every truck the same'

export const RESULT = {
  right: 'Fair and square.',
  short: 'Not yet. There is more to share.',
} as const
/** LD-08: short because there was no coal for another lift. */
export const NO_COAL = 'Out of coal. There was more to share.'
/** LD-03: a lift there aren't enough crates for. */
export const TOO_MANY = 'Not enough for that.'

export const LABEL = {
  submit: 'Submit',
  next: 'Next load',
  again: 'Load it again',
  lift: 'Lift',
  learnHow: 'Learn how',
  turn: 'Next',
  back: 'Back',
  play: 'Play',
  close: 'Close the lesson',
} as const

/** CW-02, CW-09: what one click of each wheel counts, the largest first. */
export const WHEEL = [
  { place: 'hundreds', counts: 'stacks' },
  { place: 'tens', counts: 'rows' },
  { place: 'ones', counts: 'single crates' },
] as const

/** 1000 is written 1,000. */
const s = (n: number): string =>
  n > 999 ? `${String(Math.floor(n / 1000))},${String(n % 1000).padStart(3, '0')}` : String(n)
/** The docket's writing (LD-02, LD-11, LD-12), in the pieces that are written in one ink. */
export const WRITE = {
  job: ({ crates, trucks }: Load) => `${s(crates)} ÷ ${s(trucks)}`,
  trucks: ({ trucks }: Load) => `${s(trucks)} ×`,
  takes: (n: number) => `= ${s(n)}`,
  /** LD-45: on the sign by the crates, how many are still to share, and from the first lift on the word under it. */
  still: (n: number) => s(n),
  left: 'left',
  each: 'each truck:',
  /** Its lifts added up: 30 + 4 = 34, or only 34 after one lift. */
  sum: (lifts: readonly number[], each: number) =>
    lifts.length > 1 ? `${lifts.map((n) => s(n)).join(' + ')} = ${s(each)}` : s(each),
  shared: ({ crates, trucks }: Load, each: number, left: number) =>
    `${s(trucks)} × ${s(each)}${left ? ` + ${s(left)}` : ''} = ${s(crates)}`,
  answer: ({ crates, trucks }: Load, each: number, left: number) =>
    `${s(crates)} ÷ ${s(trucks)} = ${s(each)}${left ? ` R ${s(left)}` : ''}`,
} as const

const lumps = (n: number): string =>
  n ? `${s(n)} ${n === 1 ? 'lump' : 'lumps'} of coal` : 'No coal left'
/** LD-44: names for a screen reader. */
export const NAME = {
  job: ({ crates, trucks }: Load, coal: number) =>
    `${s(crates)} crates, ${s(trucks)} trucks. ${lumps(coal)}`,
  now: (each: number, left: number, coal: number) =>
    `${s(each)} on each truck, ${s(left)} left. ${lumps(coal)}`,
  wheel: (place: string, counts: string, digit: number) => `${place}, ${counts}: ${s(digit)}`,
  number: (n: number) => `${s(n)} each`,
  lever: (n: number) => (n ? `Lift ${s(n)} each` : 'Lift'),
  /** What is on each truck now, all its lifts together. `first`: it was Submit that lifted (LD-07). */
  lifted: (each: number, left: number, coal: number, first = false) =>
    `${first ? 'Lifted first. ' : ''}${s(each)} each, ${s(left)} left. ${lumps(coal)}`,
  tooMany: ({ trucks }: Load, n: number, left: number, coal: number) =>
    `${TOO_MANY} ${s(trucks)} × ${s(n)} is ${s(trucks * n)}, and there are ${s(left)}. ${lumps(coal)}`,
  sent: (each: number, left: number) => `${s(each)} on each truck, ${s(left)} left.`,
} as const

export interface LessonPage {
  readonly head: string
  readonly text: string
}
/** LD-31: Learn how, in marbles. */
export const LESSON: readonly LessonPage[] = [
  { head: 'Share it out', text: '65 marbles, 5 bags. Every bag gets the same.' },
  {
    head: 'Give a lot at once',
    text: 'Give 10 to each bag. 5 × 10 = 50, so 15 are left.',
  },
  { head: 'Do it again', text: 'Give 3 more to each. 5 × 3 = 15. Each bag has 13.' },
  {
    head: 'When some are left',
    text: "92 marbles, 8 jars. Each jar gets 11, and 4 are left. That isn't enough for one more each.",
  },
]
export const plain = (page: LessonPage): string => `${page.head}. ${page.text}`

const some: Load = { crates: 137, trucks: 4 }
export const ALL_COPY: readonly string[] = [
  OPENING,
  ...Object.values(RESULT),
  NO_COAL,
  TOO_MANY,
  ...Object.values(LABEL),
  ...LESSON.map(plain),
  WRITE.job(some),
  WRITE.trucks(some),
  WRITE.takes(120),
  WRITE.takes(1000),
  WRITE.still(17),
  WRITE.left,
  WRITE.each,
  WRITE.sum([30, 4], 34),
  WRITE.sum([34], 34),
  WRITE.shared(some, 34, 1),
  WRITE.shared({ crates: 52, trucks: 4 }, 13, 0),
  WRITE.answer(some, 34, 1),
  WRITE.answer({ crates: 52, trucks: 4 }, 13, 0),
  ...[0, 1, 4].flatMap((coal) => [
    NAME.job(some, coal),
    NAME.now(30, 17, coal),
    NAME.lifted(30, 17, coal),
    NAME.lifted(34, 1, coal, true),
    NAME.tooMany(some, 40, 137, coal),
  ]),
  ...WHEEL.map((w) => NAME.wheel(w.place, w.counts, 3)),
  NAME.number(30),
  NAME.lever(0),
  NAME.lever(30),
  NAME.sent(34, 1),
]
