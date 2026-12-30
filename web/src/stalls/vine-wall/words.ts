// Every word the Vine Wall shows or a screen reader reads (specs/stalls/w09-vine-wall.md §3 to §6).
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import {
  averageOf,
  barsOf,
  DAYS,
  outcome,
  spotsOf,
  stringsOf,
  written,
  type Average,
  type Outcome,
  type Stretch,
} from './average.ts'
import { letterOf } from './paper.ts'
import type { Rule, Vine } from './rounds.ts'
import type { Work } from './work.ts'

/** §4: what a round asks, the first line of the banner. */
export const ASKED = 'When did the vine grow fastest?'
/** And what to do about it, the second (HS-01). */
export const OPENING = 'Pick the two photos it happened between.'
export function openingOf(round: Vine): string {
  switch (round.ask) {
    case 'fastest':
      return ASKED
    case 'slowest':
      return 'When did the vine grow slowest?'
    case 'shrink':
      return 'When did the vine shrink fastest?'
    case 'average':
      return `Which photos average exactly ${String(round.goal)} cm a day?`
    case 'steepest':
      return 'Where is this curve steepest?'
    case 'flattest':
      return 'Where is this curve flattest?'
    case 'beats':
      return `When does it first beat ${String(round.goal)} a day?`
  }
}
/** The part of the opening line that is the goal, for its gold (HS-02). It is in the line just as it stands here. */
export function goalIn(round: Vine): string | null {
  if (round.ask === 'average') return `${String(round.goal)} cm a day`
  return round.ask === 'beats' ? `${String(round.goal)} a day` : null
}
/** The same with its goal in gold. */
export function goalOf(round: Vine): readonly Bit[] {
  const line = openingOf(round)
  const goal = goalIn(round)
  if (goal === null) return [line]
  const [before = '', after = ''] = line.split(goal)
  return [before, chipOf(goal, 'goal'), after]
}
export function secondOf(round: Vine): string {
  if (round.level === 5) return 'Pick a day. Nobody took photos this time.'
  if (round.level === 4) return 'Pick the two dots it happens between.'
  return round.level === 3 ? 'Pick any two.' : OPENING
}

export const RESULT: Readonly<Record<Outcome, string>> = {
  fastest: 'Yes. That is its fastest stretch.',
  fastestNotJump: 'Yes. The biggest jump just took longer.',
  jump: 'Not yet. That jump was big, but it took days.',
  steeper: 'Not yet. Look for a steeper string.',
  slowest: 'Yes. That is its slowest stretch.',
  slowestNotJump: 'Yes. The smallest jump was just quicker.',
  smallJump: 'Not yet. That jump was small, but it was quick.',
  flatter: 'Not yet. Look for a flatter string.',
  shrank: 'Yes. That is when it shrank fastest.',
  shrankNotDrop: 'Yes. The biggest drop just took longer.',
  drop: 'Not yet. That drop was big, but it took days.',
  steeperDown: 'Not yet. Look for a steeper way down.',
  exactly: 'Yes. On average, exactly.',
  tooSteep: 'Not yet. Yours is too steep.',
  tooFlat: 'Not yet. Yours is too flat.',
  steepest: 'Yes. That is the steepest part.',
  flattest: 'Yes. That is the flattest part.',
  first: 'Yes. Every day before that was slower.',
  less: 'Not yet. That day it grew less.',
  earlier: 'Not yet. It beat that on an earlier day.',
}
export const lineFor = (round: Vine, work: Work): string => RESULT[outcome(round, work.pins)]

/** What is drawn on the things in the room. */
export const SIGN = {
  cm: (v: number) => `${String(v)} cm`,
  day: (v: number) => `day ${String(v)}`,
  /** Level 5's blank photos. */
  days: (from: number) => `day ${String(from)} to ${String(from + 1)}`,
  /** On a string. */
  each: (s: Stretch) => `${s.each.exact ? '' : '≈ '}${s.each.text} a day`,
  /** The same where there is little room: the number by itself. */
  short: (s: Stretch) => `${s.each.exact ? '' : '≈ '}${s.each.text}`,
  squares: (s: Average) => `${String(s.up)} up, ${String(s.over)} along`,
  /** HS-20a: from one dot to the next, beside an open tool. */
  dots: (from: string, to: string) => `${from} to ${to}`,
  along: (v: number) => `${String(v)} along`,
  up: (v: number) => `${String(v)} up`,
  /** On the line across level 5's bars. */
  line: (goal: number) => `${String(goal)} cm`,
} as const

const many = (v: number, one: string): string => `${String(v)} ${one}${v === 1 ? '' : 's'}`
const squares = ({ up, over }: Average): string => `${many(up, 'square')} up, ${String(over)} along`
/** A minus sign is easily missed by ear. */
function aDay(a: Average): string {
  const { text, exact } = written(a)
  return `${exact ? '' : 'about '}${text.replace('−', 'minus ')} cm a day`
}
const RULE = {
  double: (r: Extract<Rule, { kind: 'double' }>) =>
    `${String(r.start)} times 2 to the power of the days`,
  square: (r: Extract<Rule, { kind: 'square' }>) =>
    `${r.times === 1 ? '' : `${String(r.times)} times `}the days squared, plus ${String(r.plus)}`,
}
const ruleIn = (r: Rule): string => (r.kind === 'double' ? RULE.double(r) : RULE.square(r))

/** VW-41. */
export const NAME = {
  board: 'The photos',
  /** What can be pinned, by its place on the board. */
  card(round: Vine, i: number): string {
    if (round.level === 5) return SIGN.days(DAYS[i] ?? 0)
    if (round.level === 4) {
      if (i === 0) return 'dot A'
      const { up, over } = averageOf(round, [0, i])
      return `dot ${letterOf(i)}, ${many(over, 'square')} along and ${String(up)} up from dot A`
    }
    const spot = spotsOf(round)[i]
    return spot ? `${SIGN.day(spot.day)}, ${SIGN.cm(spot.cm)}` : ''
  },
  pinned: (round: Vine, i: number, on: boolean): string =>
    `${NAME.card(round, i)}${on ? ', pinned' : ''}`,
} as const

/** The job, as others see it for themselves. */
export function told(round: Vine): string {
  if (round.level === 5)
    return `The rule: its height in centimeters is ${ruleIn(round.rule)}. There are ${String(DAYS.length)} days to pick from.`
  if (round.level === 4) {
    const dots = round.dots.map((_, i) => NAME.card(round, i)).join('; ')
    return `A curve goes up over a grid of squares, through five dots: ${dots}.`
  }
  const eaten = round.ask === 'shrink' ? ' Snails eat it now and then.' : ''
  return `Five photos: ${round.photos.map((_, i) => NAME.card(round, i)).join('; ')}.${eaten}`
}
/** The result, heard before Lise's words: what theirs came to, and then every stretch (or at level 5, every day so far). */
export function cameTo(round: Vine, work: Work): string {
  if (round.level === 5) {
    const bars = barsOf(round, work.pins)
    const mine = bars.at(-1)
    const before = bars.slice(0, -1).map((b) => `${SIGN.days(b.day)}, ${SIGN.cm(b.grew)}`)
    return (
      `On ${SIGN.days(mine?.day ?? 0)} it grew ${SIGN.cm(mine?.grew ?? 0)}.` +
      (before.length > 0 ? ` Before that: ${before.join('; ')}.` : '')
    )
  }
  const { all, theirs } = stringsOf(round, work.pins)
  if (round.level === 4) {
    const which = (s: Stretch): string => `dot ${letterOf(s.from)} to dot ${letterOf(s.to)}`
    const each = all.map((s) => `${which(s)}, ${squares(s)}`).join('; ')
    return `From ${which(theirs)} it goes ${squares(theirs)}. Every stretch: ${each}.`
  }
  const day = (i: number): string => String(round.photos[i]?.day ?? 0)
  const which = (s: Stretch): string => `day ${day(s.from)} to ${day(s.to)}`
  const { up, over } = theirs
  const did = up < 0 ? `shrank ${SIGN.cm(-up)}` : `grew ${SIGN.cm(up)}`
  const each = all.map((s) => `${which(s)}, ${aDay(s)}`).join('; ')
  return `From ${which(theirs)} it ${did} in ${many(over, 'day')}: ${aDay(theirs)}. Every stretch: ${each}.`
}

/** VW-30, VW-31: Learn how, and Learn more. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'How far, and how long',
      text: 'It went 12 cm in 3 minutes. That is 4 cm each minute.',
    },
    {
      head: 'Share it out',
      text: 'Divide how much it changed by how long it took. 12 ÷ 3 = 4.',
    },
    {
      head: 'Longer isn’t faster',
      text: '14 cm sounds like more. But over 7 minutes it is only 2 a minute.',
    },
    {
      head: 'See it',
      text: 'On a graph the faster one is the steeper one.',
    },
  ],
  [
    {
      head: 'Its name',
      text: 'This is the *average* *rate* *of* *change*: the change in one thing over the change in another.',
    },
    {
      head: 'It is a slope',
      text: 'It is the *slope* of the straight line through two points of the graph.',
    },
    {
      head: 'What it hides',
      text: 'An average doesn’t say what happened in between. It could stop, race, or even go back.',
    },
  ],
]

/** VW-32: For real? */
export const REAL: {
  readonly title: string
  readonly panels: readonly LessonPage[]
  readonly foot: readonly Bit[]
} = {
  title: 'Can a plant grow that fast?',
  panels: [
    { head: 'This vine can', text: 'Kudzu can grow a foot in a single day.' },
    {
      head: 'Cameras can see it',
      text: 'Film crews take one picture, wait, and take the next.',
    },
    { head: 'Then play it fast', text: 'Weeks of growing go by in a few seconds.' },
  ],
  foot: [
    'A foot is about ',
    chipOf('30', 'much'),
    ' cm. So that is ',
    chipOf('30 cm', 'goal'),
    ' a day.',
  ],
}
