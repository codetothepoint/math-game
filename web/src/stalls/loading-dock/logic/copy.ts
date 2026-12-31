// specs/stalls/w04-loading-dock.md §4, §5: every line and label the stall shows, and every name a screen reader reads. Nothing
// is spoken. Never "wrong", never an exclamation mark (tier-adventure §3.6); a test reads them all through `ALL_COPY`.
import { CARGOES, WAYS, type Cargo, type Way } from './leftovers.ts'
import type { Load } from './rounds.ts'

/** 1000 is written 1,000. */
const s = (n: number): string =>
  n > 999 ? `${String(Math.floor(n / 1000))},${String(n % 1000).padStart(3, '0')}` : String(n)

/** LD-30: the only instruction a round gives. */
export const OPENING = 'Help Mary load every truck the same'
/** LD-04: after a good lift, with the number of the new problem. */
export const GOOD = (next: number): string => `Good. Now share ${s(next)}.`
/** LD-03: a lift there aren't enough crates for. */
export const TOO_MANY = 'Not enough crates for that.'
/** LD-40: the same where the smallest windows have no room for it all on one line. */
export const TOO_MANY_SHORT = 'Not enough crates.'
/** LD-13: the number fits the whole load, and the first pile comes first. */
export const FIRST = (n: number): string => `First share ${s(n)}.`
/** LD-07: loading is finished. */
export const THE_END = (left: number): string =>
  left ? `Only ${s(left)} left. That can't go round.` : 'Fair and square.'
/** LD-20: no more can go round, and the plates are still blank. */
export const WRITE_IT = 'Now write what each truck got.'
/** LD-20: what was written isn't what is on the trucks. */
export const NOT_YET = 'Not yet. Count a truck.'
/** LD-15: what Mary says the crates that are left are for, and what comes of each way. */
export const CARGO: Readonly<Record<Cargo, Readonly<Record<'asks' | Way, string>>>> = {
  letters: {
    asks: 'The mail must all go today.',
    wait: 'Now the mail is late.',
    trip: 'All the mail is on its way.',
    share: 'Now it is all mixed up.',
  },
  bricks: {
    asks: 'Nobody needs these bricks today.',
    wait: 'They can wait here.',
    trip: 'A long drive for so few.',
    share: 'Nobody eats bricks for lunch.',
  },
  oranges: {
    asks: 'The oranges are for the drivers.',
    wait: 'They went soft.',
    trip: 'One driver got them all.',
    share: 'The same for everyone.',
  },
}
/** LD-15: the three signs. */
export const SIGN: Readonly<Record<Way, string>> = {
  wait: 'Next boat',
  trip: 'One more trip',
  share: 'Open and share',
}

export const LABEL = {
  next: 'Next load',
  again: 'Load it again',
  lift: 'Lift',
  send: 'Send',
  learnHow: 'Learn how',
  turn: 'Next',
  back: 'Back',
  play: 'Play',
  close: 'Close the lesson',
} as const

/** CW-02, CW-09: what one click of each wheel counts, the largest first. */
export const WHEEL = [
  { place: 'thousands', counts: 'blocks' },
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
  /** LD-45: the word under the number on a sign: what it counts, or at the end, that it is left. */
  under: (n: number, left: boolean) => (left ? 'left' : n === 1 ? 'crate' : 'crates'),
  share: (crates: number, trucks: number, each: number) =>
    `${s(crates)} ÷ ${s(trucks)} = ${s(each)}`,
  /** The done parts put together: 30 + 4 = 34. */
  sum: (parts: readonly number[], each: number) => `${parts.map(s).join(' + ')} = ${s(each)}`,
  /** LD-20: the same, with the answer still to be written: 100 + 3 =. */
  sumTo: (parts: readonly number[]) => `${parts.map(s).join(' + ')} =`,
  answer: ({ crates, trucks }: Load, each: number, left: number) =>
    `${s(crates)} ÷ ${s(trucks)} = ${s(each)}${left ? ` R ${s(left)}` : ''}`,
} as const

/** 'no rows', '1 stack', '3 single crates'. */
const some = (n: number, counts: string): string =>
  `${n ? s(n) : 'no'} ${n === 1 ? counts.replace(/s$/, '') : counts}`

/** LD-44: names for a screen reader. */
export const NAME = {
  /** As a round opens, or comes back. */
  job: ({ crates, trucks }: Load, piles: readonly number[]) => {
    const all = `${s(crates)} crates, ${s(trucks)} trucks.`
    return piles.length > 1
      ? `${all} They stand as ${piles.map(s).join(' and ')}. First share ${s(piles[0] ?? 0)} between ${s(trucks)} trucks.`
      : all
  },
  /** `gave`: what each truck has, in parts where the plates are still blank (LD-20). */
  now: ({ trucks }: Load, gave: readonly number[], live: number) =>
    gave.length
      ? `${gave.map(s).join(' + ')} on each truck. Now share ${s(live)} between ${s(trucks)} trucks.`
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
  /** LD-20: what is left, and the sum to do. Never its answer. */
  write: (parts: readonly number[], left: number) =>
    `${left ? `${s(left)} left. ` : ''}${WRITE_IT} ${parts.map(s).join(' + ')}.`,
  /** The number for the plates as it is set. */
  plates: (n: number) => `${s(n)} on every plate`,
  send: (n: number) => (n ? `Send the trucks with ${s(n)} each` : 'Send'),
  /** It was off: what is on a truck, kind by kind, the largest first. */
  count: (each: number, wheels: number) => {
    const kinds = WHEEL.slice(-wheels).map(({ counts }, i) =>
      some(Math.floor(each / 10 ** (wheels - 1 - i)) % 10, counts),
    )
    return `${NOT_YET} ${kinds.join(', ').replace(/^no/, 'No')}.`
  },
  /** LD-15. */
  leftovers: (cargo: Cargo, signs: readonly Way[]) =>
    `${CARGO[cargo].asks} ${signs.map((w) => SIGN[w]).join(', ')}?`,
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

const load: Load = { crates: 137, trucks: 4 }
export const ALL_COPY: readonly string[] = [
  OPENING,
  GOOD(17),
  TOO_MANY,
  TOO_MANY_SHORT,
  FIRST(40),
  THE_END(0),
  THE_END(1),
  THE_END(8),
  WRITE_IT,
  NOT_YET,
  ...Object.values(CARGO).flatMap((c) => Object.values(c)),
  ...Object.values(SIGN),
  EACH,
  ...Object.values(LABEL),
  ...LESSON.map(plain),
  WRITE.number(1000),
  WRITE.left(1),
  WRITE.under(40, false),
  WRITE.share(120, 4, 30),
  WRITE.sum([30, 4], 34),
  WRITE.sumTo([100, 3]),
  WRITE.answer(load, 34, 1),
  WRITE.answer({ crates: 52, trucks: 4 }, 13, 0),
  NAME.job(load, [137]),
  NAME.job({ crates: 52, trucks: 4 }, [40, 12]),
  NAME.now(load, [], 137),
  NAME.now(load, [30], 17),
  NAME.now(load, [10, 20], 17),
  NAME.lifted(load, 30, 17),
  NAME.tooMany(load, 40, 137),
  NAME.tooSoon({ crates: 52, trucks: 4 }, 40),
  ...WHEEL.flatMap((w) => [
    NAME.wheel(w.place, w.counts, 3),
    NAME.wheel(w.place, w.counts, 0, true),
  ]),
  NAME.number(30),
  NAME.write([100, 3], 3),
  NAME.write([200, 20, 1], 0),
  NAME.plates(1326),
  NAME.send(0),
  NAME.send(103),
  NAME.count(1021, 4),
  NAME.count(103, 3),
  ...CARGOES.map((c) => NAME.leftovers(c, WAYS)),
  NAME.lever(0),
  NAME.lever(30),
]
