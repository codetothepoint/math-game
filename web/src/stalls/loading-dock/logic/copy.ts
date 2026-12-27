// specs/stalls/w04-loading-dock.md §4, §5: every line and label the stall shows, and every name a screen reader reads. Nothing
// is spoken. Never "wrong", never an exclamation mark (tier-adventure §3.6); a test reads them all through `ALL_COPY`.
import type { Load } from './rounds.ts'

/** 1000 is written 1,000. */
const s = (n: number): string =>
  n > 999 ? `${String(Math.floor(n / 1000))},${String(n % 1000).padStart(3, '0')}` : String(n)

/** LD-30: the only instruction a round gives. */
export const OPENING = 'Help Mary load every truck the same'
/** LD-04: after a good lift, with the number of the new problem. */
export const GOOD = (next: number): string => `Good. Now share ${s(next)}.`
/** LD-03: a lift there aren't enough crates for. */
export const TOO_MANY = 'Not enough for that.'
/** LD-13: the number fits the whole load, and the first pile comes first. */
export const FIRST = (n: number): string => `First share ${s(n)}.`
/** LD-07: loading is finished. */
export const THE_END = (left: number): string =>
  left ? `Only ${s(left)} left. That can't go round.` : 'Fair and square.'

export const LABEL = {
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

/** LD-11: after the number the player tries, on the docket. */
export const EACH = 'each'
/** The docket's writing (LD-11), and the signs' (LD-45). */
export const WRITE = {
  number: s,
  /** What is left at the end, that can't go round. */
  left: (n: number) => `${s(n)} left`,
  share: (crates: number, trucks: number, each: number) =>
    `${s(crates)} ÷ ${s(trucks)} = ${s(each)}`,
  /** The done parts put together: 30 + 4 = 34. */
  sum: (parts: readonly number[], each: number) => `${parts.map(s).join(' + ')} = ${s(each)}`,
  answer: ({ crates, trucks }: Load, each: number, left: number) =>
    `${s(crates)} ÷ ${s(trucks)} = ${s(each)}${left ? ` R ${s(left)}` : ''}`,
} as const

/** LD-44: names for a screen reader. */
export const NAME = {
  /** As a round opens, or comes back. */
  job: ({ crates, trucks }: Load, piles: readonly number[]) => {
    const all = `${s(crates)} crates, ${s(trucks)} trucks.`
    return piles.length > 1
      ? `${all} They stand as ${piles.map(s).join(' and ')}. First share ${s(piles[0] ?? 0)} between ${s(trucks)} trucks.`
      : all
  },
  now: ({ trucks }: Load, each: number, live: number) =>
    each
      ? `${s(each)} on each truck. Now share ${s(live)} between ${s(trucks)} trucks.`
      : `Share ${s(live)} between ${s(trucks)} trucks.`,
  wheel: (place: string, counts: string, digit: number, shut = false) =>
    `${place}, ${counts}: ${shut ? 'shut' : s(digit)}`,
  number: (n: number) => `${s(n)} each`,
  lever: (n: number) => (n ? `Lift ${s(n)} each` : 'Lift'),
  /** What this lift gave, and the new problem. */
  lifted: ({ trucks }: Load, gave: number, live: number) =>
    `Good. ${s(gave)} each. Now share ${s(live)} between ${s(trucks)} trucks.`,
  tooMany: ({ trucks }: Load, n: number, live: number) =>
    `${TOO_MANY} ${s(trucks)} × ${s(n)} is ${s(trucks * n)}, and there are ${s(live)}.`,
  /** LD-13. */
  tooSoon: ({ trucks }: Load, live: number) => `${FIRST(live)} Between ${s(trucks)} trucks.`,
} as const

export interface LessonPage {
  readonly head: string
  readonly text: string
}
/** LD-31: Learn how, in marbles. */
export const LESSON: readonly LessonPage[] = [
  { head: 'Share it out', text: '65 marbles for 5 bags. Every bag gets the same.' },
  { head: 'Break it up', text: 'Give 10 to each bag. That is 50.' },
  { head: 'What is left', text: 'Now it is a smaller problem: 15 for 5 bags. 3 each.' },
  {
    head: 'When some are left',
    text: "92 marbles, 8 jars. 11 each. Only 4 are left, and that can't go round.",
  },
]
export const plain = (page: LessonPage): string => `${page.head}. ${page.text}`

const some: Load = { crates: 137, trucks: 4 }
export const ALL_COPY: readonly string[] = [
  OPENING,
  GOOD(17),
  TOO_MANY,
  FIRST(40),
  THE_END(0),
  THE_END(1),
  THE_END(8),
  EACH,
  ...Object.values(LABEL),
  ...LESSON.map(plain),
  WRITE.number(1000),
  WRITE.left(1),
  WRITE.share(120, 4, 30),
  WRITE.sum([30, 4], 34),
  WRITE.answer(some, 34, 1),
  WRITE.answer({ crates: 52, trucks: 4 }, 13, 0),
  NAME.job(some, [137]),
  NAME.job({ crates: 52, trucks: 4 }, [40, 12]),
  NAME.now(some, 0, 137),
  NAME.now(some, 30, 17),
  NAME.lifted(some, 30, 17),
  NAME.tooMany(some, 40, 137),
  NAME.tooSoon({ crates: 52, trucks: 4 }, 40),
  ...WHEEL.flatMap((w) => [
    NAME.wheel(w.place, w.counts, 3),
    NAME.wheel(w.place, w.counts, 0, true),
  ]),
  NAME.number(30),
  NAME.lever(0),
  NAME.lever(30),
]
