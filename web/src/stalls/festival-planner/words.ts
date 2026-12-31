// specs/stalls/w04-festival-planner.md §3 and §5: every word Festival Planner shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { bare, inBig, inSmall, plainly, saidOf, PER, type Unit } from './amount.ts'
import {
  FIRST,
  rowOf,
  sizeOf,
  type Between,
  type Job,
  type Kind,
  type Verdict,
  type Work,
} from './job.ts'
import { nameOf } from './names.ts'

/** A time of day, from minutes after midnight. */
export const clock = (v: number): string =>
  `${String(((Math.floor(v / 60) + 11) % 12) + 1)}:${String(v % 60).padStart(2, '0')}`

export const OPENING = 'Pick acts that fill the stage exactly.'
/** What comes between the two halves of the day at level 2. */
export const BETWEEN: Readonly<
  Record<
    Between,
    { readonly it: string; readonly name: string; readonly card: string; readonly foot: string }
  >
> = {
  balloon: {
    it: 'balloon',
    name: 'Balloon',
    card: 'The balloon goes up from',
    foot: 'Your balloon goes up at',
  },
  parade: {
    it: 'parade',
    name: 'Parade',
    card: 'The parade comes by from',
    foot: 'Your parade comes by at',
  },
  dog: {
    it: 'dog walk',
    name: 'Dog walk',
    card: 'The dog has its walk from',
    foot: 'Your dog wants its walk at',
  },
}
const cap0 = (j: Job): number => j.boards[0]?.cap ?? 0
/** FV-21. */
export function openingOf(j: Job): string {
  if (j.between) return `Fill the stage before the ${BETWEEN[j.between].it} and after it, exactly.`
  if (j.kind === 'race') return `Pick races that add up to exactly ${inBig('m', cap0(j))}.`
  if (j.kind === 'tank') return 'Fill the tank exactly to the top.'
  if (j.kind === 'cart') return 'Load the cart with exactly what it carries.'
  if (j.kind === 'prize') return 'Spend the prize money, every dollar of it.'
  return j.pin ? 'Fill the time that’s left, exactly. The break stays.' : OPENING
}

/** §3 and FV-17, FV-18, with the amounts of the first rounds: `resultOf` says a round's own. */
export const RESULT = {
  stage: 'Yes. A full stage, and right on time.',
  race: 'Yes. Exactly 2 kilometers.',
  tank: 'Yes. Full to the top.',
  cart: 'Yes. A full cart.',
  prize: 'Yes. Every dollar spent.',
  stageGap: 'Not yet. The stage is empty for 15 minutes.',
  stageOver: 'Not yet. The last act runs 15 minutes over.',
  breakOver: 'Not yet. The break runs 15 minutes over.',
  showOver: 'Not yet. The show runs 1 hour 5 minutes over.',
  raceGap: 'Not yet. The race stops 50 meters short.',
  raceOver: 'Not yet. The race runs 50 meters too far.',
  goodsGap: 'Not yet. There’s room for 250 mL more.',
  goodsOver: 'Not yet. It’s 250 mL too much.',
  prizeGap: 'Not yet. There’s $2.50 left to spend.',
} as const
export function resultOf(j: Job, v: Verdict): string {
  const off = (v.sums[v.hero] ?? 0) - (j.boards[v.hero]?.cap ?? 0)
  const much = plainly(j.unit, Math.abs(off))
  const { kind } = j
  if (v.right)
    return kind === 'race'
      ? `Yes. Exactly ${inBig('m', cap0(j))}.`
      : RESULT[kind === 'day' ? 'stage' : kind]
  if (kind === 'race')
    return off < 0
      ? `Not yet. The race stops ${much} short.`
      : `Not yet. The race runs ${much} too far.`
  if (kind === 'stage' || kind === 'day')
    return off < 0
      ? `Not yet. The stage is empty for ${much}.`
      : `Not yet. The ${v.runs === 'act' ? 'last act' : v.runs} runs ${much} over.`
  if (off > 0) return `Not yet. It’s ${much} too much.`
  return kind === 'prize'
    ? `Not yet. There’s ${much} left to spend.`
    : `Not yet. There’s room for ${much} more.`
}
/** After a miss Again starts with the tickets as they were (FV-11). */
export const CHANGE = 'Change it'

// ── what stands on the screen (FV-22) ──
const until = (j: Job, b: number): readonly [string, string] => {
  const { from = 0, cap = 0 } = j.boards[b] ?? {}
  return [clock(from), clock(from + cap)]
}
/** A board's name, and what its limit is. */
export function signOf(j: Job, b: number): readonly [name: string, limit: string] {
  const [from, to] = until(j, b)
  if (j.between)
    return [`${b ? 'After' : 'Before'} the ${BETWEEN[j.between].it}:`, `${from} to ${to}`]
  if (j.kind === 'race') return ['Relay race:', inBig('m', cap0(j))]
  if (j.kind === 'tank') return ['Lemonade tank:', `holds ${inBig('mL', cap0(j))}`]
  if (j.kind === 'cart') return ['Hay cart:', `carries ${inBig('g', cap0(j))}`]
  if (j.kind === 'prize') return ['Prizes:', `spend ${bare('cent', cap0(j))}`]
  return ['Main stage:', `${from} to ${to}`]
}
/** FV-16: what comes between, from when, and until when. */
export const betweenOf = (j: Job): readonly string[] =>
  j.between ? [BETWEEN[j.between].name, until(j, 0)[1], until(j, 1)[0]] : []
const THINGS: Readonly<Record<Kind, readonly [drop: string, heading: string, one: string]>> = {
  stage: ['Drop acts here', 'Acts, and how long each one takes', 'act'],
  day: ['Drop acts here', 'Acts, and how long each one takes', 'act'],
  race: ['Drop races here', 'Races, and how far each one goes', 'race'],
  tank: ['Drop lemonade here', 'Lemonade, and how much is in each', ''],
  cart: ['Drop bales here', 'Bales, and how heavy each one is', 'bale'],
  prize: ['Drop prizes here', 'Prizes, and what each one costs', 'prize'],
}
export const dropOf = (j: Job): string => THINGS[j.kind][0]
/** On the other side of what is pinned there: it is the same stage (FV-19). */
export const ALSO = 'or here'
export const headingOf = (j: Job): string => THINGS[j.kind][1]
const chip = (text: string): Bit => ({ chip: text, fill: '#ffe493', ink: '#2b2230' })
/** FV-04: what the card says is wanted. `brief`: in few words, where there is little room. */
export function cardOf(j: Job, brief = false): readonly Bit[] {
  const [from, to] = until(j, 0)
  const spare = ` You won’t need ${j.kind === 'tank' ? 'all the lemonade' : `every ${THINGS[j.kind][2]}`}.`
  if (j.between)
    return [
      `${BETWEEN[j.between].card} `,
      chip(to),
      ' to ',
      chip(until(j, 1)[0]),
      brief ? '.' : '. Fill the stage before it and after it.',
      spare,
    ]
  if (j.kind === 'race')
    return [
      'The relay is ',
      chip(inBig('m', cap0(j))),
      ' long. Fill all of it, and no more.',
      spare,
    ]
  if (j.kind === 'tank')
    return ['The tank holds ', chip(inBig('mL', cap0(j))), '. Fill it, and spill none.', spare]
  if (j.kind === 'cart')
    return [
      'The cart carries ',
      chip(inBig('g', cap0(j))),
      '. Load all of that, and no more.',
      spare,
    ]
  if (j.kind === 'prize')
    return ['You have ', chip(bare('cent', cap0(j))), '. Spend it all, and no more.', spare]
  return [
    'Fill the stage from ',
    chip(from),
    ' to ',
    chip(to),
    '. ',
    j.pin
      ? `The ${nameOf(j.pin.who).toLowerCase()} is part of that time.${j.pin.at === 'middle' && !brief ? ' Put acts before it or after it.' : ''}`
      : 'No gaps, and nobody runs over.',
    spare,
  ]
}
/** What two units have to do with each other. */
export const SLATE: Readonly<Record<Unit, string>> = {
  min: '1 hour = 60 minutes',
  m: '1 kilometer (km) = 1,000 meters',
  mL: '1 liter = 1,000 milliliters (mL)',
  g: '1 kilogram = 1,000 grams',
  cent: '$1 = 100 cents',
}
/** FV-10: what is on a board, added up in the smaller unit. */
export const addends = (j: Job, w: Work, b: number): string =>
  rowOf(j, w, b)
    .map((i) => bare(j.unit, sizeOf(j, i)))
    .join(' + ')
/** And what that comes to. One alone is no sum. */
export const totalOf = (j: Job, v: Verdict, b: number): string =>
  `= ${inSmall(j.unit, v.sums[b] ?? 0)}`
export const sumOf = (j: Job, w: Work, v: Verdict, b: number): string =>
  rowOf(j, w, b).length > 1
    ? `${addends(j, w, b)} ${totalOf(j, v, b)}`
    : inSmall(j.unit, v.sums[b] ?? 0)
/** What it should have come to, in both units. */
export function neededOf(j: Job, b: number): string {
  const cap = j.boards[b]?.cap ?? 0
  if (j.unit === 'cent') return `You have ${bare('cent', cap)}.`
  return cap < PER[j.unit]
    ? `It’s ${inSmall(j.unit, cap)} long.`
    : `${inBig(j.unit, cap)} = ${inSmall(j.unit, cap)}`
}
/** What is missing or too much, in the scene. */
export const offOf = (j: Job, n: number): string =>
  `${plainly(j.unit, Math.abs(n))} ${n < 0 ? (j.unit === 'min' ? 'empty' : j.unit === 'm' ? 'short' : j.unit === 'cent' ? 'left' : 'more') : j.unit === 'm' ? 'too far' : j.unit === 'min' ? 'over' : 'too much'}`

// ── for a screen reader (SH-33) ──
const boardName = (j: Job, b: number): string =>
  j.between
    ? `the stage ${b ? 'after' : 'before'} the ${BETWEEN[j.between].it}`
    : {
        stage: 'the stage',
        day: 'the stage',
        race: 'the track',
        tank: 'the tank',
        cart: 'the cart',
        prize: 'the prize table',
      }[j.kind]
const said = (j: Job, i: number | null): string => {
  if (i === null) return j.pin ? `${nameOf(j.pin.who)}, ${plainly('min', j.pin.n)}, pinned` : ''
  const t = j.tickets[i]
  return t ? `${nameOf(t.who)}, ${saidOf(j.unit, t)}` : ''
}
export const NAME = {
  story: (j: Job): string =>
    `${j.boards.map((_, b) => signOf(j, b).join(' ')).join('. ')}. ${headingOf(j)}: ${j.tickets.map((_, i) => said(j, i)).join('; ')}. ${SLATE[j.unit]}.`,
  put: (j: Job, i: number) => `Put on: ${said(j, i)}`,
  off: (j: Job, i: number) => `Take off: ${said(j, i)}`,
  /** Level 2, for the keyboard: a finger drags it across. */
  across: (j: Job, i: number, b: number) =>
    `Move to ${boardName(j, b)}: ${nameOf(j.tickets[i]?.who ?? '')}`,
  now: (j: Job, w: Work): string =>
    j.boards
      .map((_, b) => {
        const row = rowOf(j, w, b)
        const name = boardName(j, b)
        return `On ${name}: ${row.length ? listed(row.map((i) => said(j, i).split(', ').slice(0, 2).join(', '))) : 'nothing yet'}.`
      })
      .join(' '),
  full: 'There is no room for more there.',
  end: (j: Job, w: Work, v: Verdict): string =>
    j.boards
      .map((_, b) => `${sumOf(j, w, v, b)}. ${neededOf(j, b)}`.replace(/([^.])$/, '$1.'))
      .join(' '),
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'Make them the same', text: '1 hour 10 minutes is 60 + 10 = 70 minutes.' },
    { head: 'Then put them together', text: '70 minutes and 25 more is 95 minutes.' },
    {
      head: 'What time is that?',
      text: '95 minutes is 1 hour 35 minutes. From 2:00, that’s 3:35.',
    },
  ],
  [
    {
      head: 'Elapsed time',
      text: 'How long something takes is its *elapsed* *time*. Jump by hours first, then by minutes.',
    },
    {
      head: 'Kilo and milli',
      text: '*Kilo* means a thousand. *Milli* means a thousandth. Both are steps of 1,000.',
    },
    {
      head: 'Parts of an hour',
      text: 'A quarter of an hour is 15 minutes. So 3/4 of an hour is 45.',
    },
  ],
]

/** FV-26, with the round's own numbers. */
export function footOf(j: Job): readonly Bit[] {
  const [from, to] = until(j, 0)
  if (j.between) return [`${BETWEEN[j.between].foot} `, chip(to), ', ready or not.']
  if (j.unit === 'min')
    return ['Your stage opens at ', chip(from), ' and closes at ', chip(to), '. Nobody waits.']
  const more = { m: 'step', mL: 'drop', g: 'straw', cent: 'cent' }[j.unit]
  return [
    'Yours has to come to ',
    chip(j.unit === 'cent' ? bare('cent', cap0(j)) : inBig(j.unit, cap0(j))),
    `, not a ${more} more.`,
  ]
}
export const REAL = {
  title: 'Does a few minutes really matter?',
  panels: [
    {
      head: '80 kinds of time',
      text: 'Around 1880 each town set its clocks by the sun. Railroads used about 80 different times.',
    },
    {
      head: 'The day of two noons',
      text: 'On November 18, 1883, the railroads changed to standard time. In some towns, noon came twice.',
    },
    {
      head: 'Six runners, one marathon',
      text: 'In a marathon relay the six legs were 5, 10, 5, 10, 5 and 7.195 kilometers: 42.195 in all.',
    },
  ],
  foot: footOf(FIRST),
} as const
