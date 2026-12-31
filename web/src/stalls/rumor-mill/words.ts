// specs/stalls/w09-rumor-mill.md §3 to §6: every word the Rumor Mill shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { comma } from '../shop/tens.ts'
import {
  comparedOn,
  daysAround,
  reached,
  resultOf,
  rowsOf,
  type Result,
  type Way,
} from './reach.ts'
import type { Job, What } from './rounds.ts'
import { cardOf, type Card, type Work } from './work.ts'

/** §4: the banner's two lines: what the round is for, and what to do. */
export const OPENINGS = {
  send: 'Reach the most people by each event.',
  day: 'When does the post first get ahead?',
} as const
export const SECONDS = {
  send: 'By flyer, or by online post?',
  ways: 'By Way A, or by Way B?',
  day: 'Pick the first day it reaches more.',
} as const
/** What a shop's first round asks under its goal (HS-01). */
export const OPENING = SECONDS.send
/** RM-22: nobody has said what the two ways are. */
export const unnamed = (job: Job): boolean => job.level === 3
export const openingOf = (job: Job): string => OPENINGS[job.kind]
export const secondOf = (job: Job): string =>
  job.kind === 'day' ? SECONDS.day : unnamed(job) ? SECONDS.ways : SECONDS.send

/** §3, RM-22 and RM-24. */
export const RESULT = {
  right: 'Yes. Everybody heard in time.',
  late: 'Not yet. By then the post was ahead.',
  early: 'Not yet. That soon, the post was still small.',
  both: 'Not yet. Some went the slower way.',
  saw: 'Yes. You saw which one multiplies.',
  lateWay: 'Not yet. The one that multiplies was ahead.',
  earlyWay: 'Not yet. The one that adds was still ahead.',
  first: 'Yes. From that day on it stays ahead.',
  before: 'Not yet. The flyers are still ahead that day.',
  after: 'Not yet. It was ahead before that.',
} as const
const WAYS: Partial<Readonly<Record<Result, keyof typeof RESULT>>> = {
  right: 'saw',
  late: 'lateWay',
  early: 'earlyWay',
}
export function lineFor(job: Job, work: Work): string {
  const result = resultOf(job, work)
  if (job.kind === 'day') return RESULT[result === 'right' ? 'first' : result]
  return RESULT[(unnamed(job) ? WAYS[result] : undefined) ?? result]
}

/** A piece of a rule, and what its color says it is (HS-02): what there is at first, what happens every time, how long. */
export interface Piece {
  readonly text: string
  readonly means: 'start' | 'every' | 'days' | null
  /** Raised, as an exponent is (HS-04). */
  readonly up?: true
}
/** RM-01: `people = 500 + 200 × days`, `people = 10 × 2^days`. Level 3 has a table instead (RM-22). */
export function ruleOf(way: Way): readonly Piece[] {
  const plain = (text: string): Piece => ({ text, means: null })
  const start: Piece = { text: comma(way.start), means: 'start' }
  const by: Piece = { text: comma(way.by), means: 'every' }
  if (way.kind === 'multiplies')
    return [plain('people ='), start, plain('×'), by, { text: 'days', means: 'days', up: true }]
  const added = [by, plain('×'), { text: 'days', means: 'days' } as const]
  return [plain('people ='), ...(way.start ? [start, plain('+')] : []), ...added]
}
/** RM-22: the table's three days. */
export const tableOf = (way: Way): readonly { readonly day: string; readonly text: string }[] =>
  [1, 2, 3].map((day) => ({ day: `day ${String(day)}`, text: comma(reached(way, day)) }))

const TIMES: Readonly<Record<number, string>> = { 2: 'doubles', 3: 'triples' }
const times = (way: Way): string => TIMES[way.by] ?? `is multiplied by ${String(way.by)}`
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** What is written on the things in the room. */
export const SIGN = {
  card: (job: Job, card: Card): string =>
    unnamed(job)
      ? (['Way A', 'Way B'] as const)[card]
      : job.ways[card].kind === 'adds'
        ? 'Flyers'
        : 'A post',
  /** Under the card's name, a line each. At level 3 it is what the table counts (RM-22). */
  says: (job: Job, card: Card): readonly string[] => {
    const way = job.ways[card]
    if (unnamed(job)) return ['people so far']
    if (way.kind === 'multiplies')
      return [`starts with ${comma(way.start)} people,`, `${times(way)} every day`]
    const more = [`reach ${comma(way.by)} more`, 'people every day']
    return way.start ? [`start with ${comma(way.start)} people,`, ...more] : more
  },
  tickets: 'Drag each event',
  event: (what: What): string => upper(what),
  /** On a ticket, before "day" and its number on a blue chip: the same as the graph says under it. */
  on: 'on',
  day: (day: number): string => `day ${String(day)}`,
  /** RM-24: the calendar's page, and what is on it until a day is picked. */
  save: 'Save the date',
  none: '?',
  reached: 'You reached',
  by: (job: Job, card: Card): string =>
    unnamed(job)
      ? `by ${SIGN.card(job, card)}`
      : job.ways[card].kind === 'adds'
        ? 'by flyer'
        : 'by post',
  /** RM-10: at an event that could have reached more. */
  other: (job: Job, card: Card, text: string): string => `${SIGN.by(job, card ? 0 : 1)}: ${text}`,
  /** RM-11: the graph's upright axis, its days, and the names on its two lines. */
  people: 'people reached',
  axis: 'day',
  /** Beside the arrow at its top. */
  over: (text: string, day: number): string => `${text} on day ${String(day)}`,
  line: (job: Job, card: Card): string =>
    unnamed(job) ? SIGN.card(job, card) : job.ways[card].kind === 'adds' ? 'flyers' : 'the post',
} as const

/** RM-41: by keys and by ear. */
const spokenRule = (way: Way): string =>
  way.kind === 'multiplies'
    ? `people equals ${comma(way.start)} times ${String(way.by)} to the power of days`
    : `people equals ${way.start ? `${comma(way.start)} plus ` : ''}${comma(way.by)} times days`
const spokenWay = (job: Job, card: Card): string => {
  const way = job.ways[card]
  const name = SIGN.card(job, card)
  return unnamed(job)
    ? `${name}, ${SIGN.says(job, card).join(' ')}: ${tableOf(way)
        .map((t) => `${t.text} on ${t.day}`)
        .join(', ')}.`
    : `${name} ${SIGN.says(job, card).join(' ')}: ${spokenRule(way)}.`
}
const eventOf = (job: Job, event: number): { what: string; day: number } => {
  const e = job.kind === 'send' ? job.events[event] : undefined
  if (!e) throw new Error(`no event ${String(event)}`)
  return { what: SIGN.event(e.what), day: e.day }
}
export const NAME = {
  /** The ticket's button: its event, its day and where it is. */
  event(job: Job, work: Work, event: number): string {
    const { what, day } = eventOf(job, event)
    const at = cardOf(work, event)
    return `${what}, on ${SIGN.day(day)}: ${at === null ? 'not sent yet' : SIGN.by(job, at)}`
  },
  card: spokenWay,
  slider: 'Save the date: the day',
  picked: (work: Work): string =>
    work.kind === 'day' && work.day !== null ? SIGN.day(work.day) : 'not picked yet',
} as const

/** The job in words, after the banner's two lines. */
export function told(job: Job): string {
  const ways = `${spokenWay(job, 0)} ${spokenWay(job, 1)}`
  if (job.kind === 'day') return `${ways} The days go from 1 to ${String(job.last)}.`
  const events = job.events.map((_, i) => {
    const { what, day } = eventOf(job, i)
    return `${what} on ${SIGN.day(day)}`
  })
  return `${ways} The events: ${events.join(', ')}.`
}
/** What came of it, heard before the keeper's words. */
export function cameTo(job: Job, work: Work): string {
  if (work.kind === 'day')
    return daysAround(work.day ?? 1)
      .map((day) => comparedOn(job, day))
      .map((c) => `On day ${String(c.day)}: flyers ${c.flyers}, the post ${c.post}.`)
      .join(' ')
  if (job.kind !== 'send') return ''
  return rowsOf(job, work)
    .map((r) => {
      const [mine, other] = [SIGN.by(job, r.card), SIGN.by(job, r.card ? 0 : 1)]
      return `${SIGN.event(r.what)}, day ${String(r.day)}: ${r.text} ${mine}, and ${r.otherText} ${other}.`
    })
    .join(' ')
}

/** RM-30, RM-31. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Add the same',
      text: 'This jar gets 30 more each time: 30, 60, 90, 120.',
    },
    {
      head: 'Multiply by the same',
      text: 'This one doubles: 4, 8, 16, 32. Its steps get bigger and bigger.',
    },
    {
      head: 'Check the third number',
      text: '30, 60 could be either. The next number tells you which.',
    },
    {
      head: 'It always catches up',
      text: 'However big the first steps, doubling passes adding in the end.',
    },
  ],
  [
    {
      head: 'The words for it',
      text: 'Adding the same is *linear*. Multiplying by the same is *exponential*.',
    },
    {
      head: 'How to tell',
      text: 'Linear has equal *differences*. Exponential has equal *ratios*.',
    },
    {
      head: 'A head start',
      text: 'A head start moves the crossing later. It never stops it.',
    },
  ],
]

/** RM-32: For real? */
export const REAL: {
  readonly head: string
  readonly pictures: readonly LessonPage[]
  readonly last: string
} = {
  head: 'Does word really spread like that?',
  pictures: [
    {
      head: 'Dare three friends',
      text: 'In 2014 the Ice Bucket Challenge asked each person to dare three more.',
    },
    {
      head: 'It took off',
      text: 'Facebook counted 2.4 million videos by August 17, and 17 million by September 1.',
    },
    {
      head: 'Then it ran out',
      text: 'It can’t go on like that. Sooner or later everyone has been asked.',
    },
  ],
  last: 'Rumors, colds and chain letters all start out this way.',
}
