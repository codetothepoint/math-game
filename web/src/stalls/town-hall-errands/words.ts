// specs/stalls/w04-town-hall-errands.md §3 and §5: every word Town Hall Errands shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { comma } from '../shop/tens.ts'
import {
  allOf,
  fullOf,
  restOf,
  rightOf,
  unitOf,
  type Answer,
  type Card,
  type Errand,
  type Line,
  type Op,
} from './rounds.ts'
import type { Keep, Row } from './tally.ts'

/** TE-20: the job itself, which stays there until Submit. */
export const OPENING = 'Everybody who comes gets a plate. How many plates?'
export const ASKS = {
  plates: OPENING,
  tables: 'Everybody who comes gets a seat. How many tables?',
  wagons: 'Everybody gets a ride home. How many wagons?',
  crates: 'We only sell full crates. How many is that?',
  pies: 'We only bake full pies. How many is that?',
  left: {
    crates: 'The pig gets the pumpkins that are left over. How many?',
    pies: 'The pig gets the apples that are left over. How many?',
  },
} as const
export const openingOf = ({ ask, kind }: Pick<Errand, 'ask' | 'kind'>): string =>
  ask === 'left' && (kind === 'crates' || kind === 'pies') ? ASKS.left[kind] : ASKS[kind]
export const HERE = 'Bring them in here'
export const TALLY = 'Tally'
/** TE-13: what is beside Next after a miss. */
export const CHANGE = 'Change it'
export const RESULT = {
  right: 'Yes. That’s just enough.',
  few: 'Not yet. That isn’t enough.',
  many: 'Not yet. That’s too many.',
} as const

/** TE-21: the job on the pad, in its two rows, and who it is for. */
export const JOB = {
  plates: ['Set out', 'plates', 'One for everybody who comes'],
  tables: ['Set out', 'tables', 'A seat for everybody who comes'],
  wagons: ['Send for', 'wagons', 'A ride home for everybody'],
  crates: ['Fill', 'crates', 'Only full ones can be sold'],
  pies: ['Bake', 'pies', 'Only full ones go in the oven'],
  left: {
    crates: ['Give the pig', 'pumpkins', 'What won’t fill a crate'],
    pies: ['Give the pig', 'apples', 'What won’t fill a pie'],
  },
} as const
export type Job = readonly [verb: string, thing: string, who: string]
export const jobOf = ({ ask, kind }: Pick<Errand, 'ask' | 'kind'>): Job =>
  ask === 'left' && (kind === 'crates' || kind === 'pies') ? JOB.left[kind] : JOB[kind]

const EACH = {
  people: 'people in each',
  pumpkins: 'pumpkins in each',
  apples: 'apples in each',
} as const
const SIZE = {
  plates: 'to a plate',
  tables: 'at each table',
  wagons: 'fit in a wagon',
  crates: 'fit in a crate',
  pies: 'fit in a pie',
} as const
const PAIR = {
  people: ['grown-ups', 'children'],
  pumpkins: ['orange pumpkins', 'white pumpkins'],
  apples: ['red apples', 'green apples'],
} as const
/** TE-02: what a card says beside its number, which is never less than 2. */
function beside(e: Errand, { what }: Card): string {
  const unit = unitOf(e.kind)
  switch (what) {
    case 'wagon':
      return 'wagons'
    case 'boat':
      return 'boats'
    case 'row':
      return 'rows'
    case 'basket':
      return 'baskets'
    case 'first':
      return PAIR[unit][0]
    case 'second':
      return PAIR[unit][1]
    case 'lot':
      return unit
    case 'more':
      return unit === 'people' ? 'on foot' : unit === 'pumpkins' ? 'more pumpkins' : 'more apples'
    case 'fewer':
      return unit === 'people' ? 'go home early' : 'eaten by the goat'
    case 'size':
      return SIZE[e.kind]
    case 'songs':
      return 'songs by the band'
    case 'flags':
      return 'flags on the hall'
    case 'kites':
      return 'kites in the sky'
  }
}
/** Its rows: its number, and how many are in each where it is in equal groups. */
export const cardWords = (e: Errand, c: Card): string[] => [
  `${comma(c.n)} ${beside(e, c)}`,
  ...(c.each === null ? [] : [`${comma(c.each)} ${EACH[unitOf(e.kind)]}`]),
]
export const SIGN: Readonly<Record<Op, string>> = { '+': '+', '-': '−', x: '×', '/': '÷' }
const SAID: Readonly<Record<Op, string>> = {
  '+': 'plus',
  '-': 'minus',
  x: 'times',
  '/': 'divided by',
}
export const reads = (a: Answer): string => comma(a.n) + (a.rest ? ` R ${comma(a.rest)}` : '')
/** "46 ÷ 4 = 11 R 2". */
export const written = (l: Line): string =>
  `${comma(l.a)} ${SIGN[l.op]} ${comma(l.b)} = ${reads(l.to)}`

const ONE = { people: 'person', pumpkins: 'pumpkin', apples: 'apple' } as const
const HOLDS = {
  plates: ['plate', 'plates'],
  tables: ['table', 'tables'],
  wagons: ['wagon', 'wagons'],
  crates: ['crate', 'crates'],
  pies: ['pie', 'pies'],
} as const
const count = (n: number, one: string, more: string): string =>
  `${comma(n)} ${n === 1 ? one : more}`

/** TE-12: what is left over at the end, and what that means for this errand. */
export function restLine(e: Errand): string {
  const rest = restOf(e)
  const unit = unitOf(e.kind)
  if (e.size === 1 || !rest) return ''
  if (e.ask === 'all')
    return `${String(rest)} people still need a ${e.kind === 'tables' ? 'table' : 'ride'}.`
  if (e.ask === 'left') return `${String(rest)} ${unit} are left for the pig.`
  return `${String(rest)} ${unit} don’t fill a ${HOLDS[e.kind][0]}.`
}
/** TE-08: what each of the three numbers of a sharing out is. */
export const READ = { full: 'full ones', more: 'one more', rest: 'left over' } as const
export const hadLine = (n: number): string => `You had ${comma(n)}.`

const cardSaid = (e: Errand, c: Card): string => cardWords(e, c).join(', ')
const lineSaid = ({ a, b, op, out }: Row): string =>
  op && out
    ? `${comma(a)} ${SAID[op]} ${comma(b)} is ${comma(out.n)}` +
      (out.rest ? `, and ${comma(out.rest)} left over` : '')
    : `${comma(a)} and ${comma(b)}, no sign yet`
/** A line that more comes after: which number goes on, where that was picked (TE-08). */
const goesOn = (r: Row): string =>
  lineSaid(r) + (r.out?.rest && r.goes !== null ? `, and ${comma(r.goes)} goes on` : '')
export const NAME = {
  /** The story. What is wanted is in the opening line. */
  story: (e: Errand): string => `${e.cards.map((c) => cardSaid(e, c)).join('. ')}.`,
  card: cardSaid,
  back: (e: Errand, c: Card) => `Take back ${cardSaid(e, c)}`,
  line: (rows: readonly Row[], i: number): string => {
    const r = rows[i]
    if (!r) return ''
    return `Line ${String(i + 1)}: ${i < rows.length - 1 ? goesOn(r) : lineSaid(r)}`
  },
  key: { '+': 'Plus', '-': 'Minus', x: 'Times', '/': 'Divide' } as Readonly<Record<Op, string>>,
  three: (a: Answer): Readonly<Record<Keep, string>> => ({
    full: `${comma(a.n)}, only the full ones`,
    more: `${comma(a.n + 1)}, one more`,
    rest: `${comma(a.rest)}, just what is left over`,
  }),
  /** What the tally says after each change. */
  tally(rows: readonly Row[]): string {
    const last = rows.at(-1)
    if (!last) return 'Nobody is on the lawn.'
    const total = (n: number): string => `The total is ${comma(n)}.`
    if (last.part === 'only') return total(last.a)
    if (!last.op) return `${comma(last.a)} and ${comma(last.b)}. Which sign goes between them?`
    return `${lineSaid(last)}. ${last.goes === null ? 'Which number goes on?' : total(last.goes)}`
  },
  /** All that the tally holds, when it is there again (TE-13, SH-08). */
  holds: (rows: readonly Row[]): string =>
    [
      'On the tally:',
      ...rows.slice(0, -1).flatMap((r) => (r.part === 'only' ? [] : [`${goesOn(r)}.`])),
      NAME.tally(rows),
    ].join(' '),
  signs: (r: Row) => `${lineSaid(r)}. Which sign goes between them?`,
  /** What the festival shows, for a screen reader (SH-33). */
  end(e: Errand, n: number): string {
    const unit = unitOf(e.kind)
    const all = allOf(e)
    const [one, more] = HOLDS[e.kind]
    const had = e.ask === 'left' ? count(n, ONE[unit], unit) : count(n, one, more)
    const what = e.ask === 'left' ? `${had} for the pig` : had
    const rest = restLine(e)
    const need =
      e.ask === 'left' ? count(rightOf(e), ONE[unit], unit) : count(rightOf(e), one, more)
    return (
      `There ${all === 1 ? 'is' : 'are'} ${count(all, ONE[unit], unit)}, and ${what}. ` +
      (e.size > 1
        ? `${String(e.size)} to a ${one} makes ${count(fullOf(e), one, more)} full. `
        : '') +
      `${rest ? `${rest} ` : ''}The number is ${need}.`
    )
  },
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'One step, then the next',
      text: '3 boats bring 5 ducks each: 15. Then 2 more swim in: 17.',
    },
    {
      head: 'Share them out',
      text: 'A nest holds 4 ducks. 17 ÷ 4 is 4 full nests, and 1 duck left.',
    },
    {
      head: 'What about the last one?',
      text: 'That duck needs a nest too. So it takes 5 nests.',
    },
  ],
  [
    {
      head: 'The remainder',
      text: 'What is left after sharing is the *remainder*. 17 ÷ 4 = 4 R 1.',
    },
    {
      head: 'It depends what you ask',
      text: 'How many full nests? 4. Nests for everyone? 5. Ducks left over? 1.',
    },
    {
      head: 'Does it make sense?',
      text: '17 is near 16, and 16 ÷ 4 = 4. So about 4 or 5 nests is right, and 40 can’t be.',
    },
  ],
]

/** TE-25, EW-04. */
export const REAL = {
  title: 'Does anybody really forget the last bus?',
  cards: [
    {
      head: '1,128 soldiers',
      text: '36 fit on a bus. How many buses? In 1982, 13-year-olds all over the country were asked.',
    },
    {
      head: 'Most of them could divide',
      text: '7 in 10 did the division: 31, and 12 left over.',
    },
    {
      head: 'But the last 12?',
      text: 'Few of them said 32. The rest left 12 soldiers standing there.',
    },
  ],
  foot: ['A number is only an answer once it fits the story.'],
} as const
/** The same line, after what one of these holds, which stands on a card of the round (EW-04). */
export function footOf(e: Errand): Bit[] {
  const given = { fill: '#fff3c4', ink: '#3a2c3f' }
  const by = e.come.way === 'groups' ? e.come : null
  const [what, n] = e.size > 1 ? [HOLDS[e.kind][0], e.size] : [by?.by ?? 'wagon', by?.each ?? 0]
  return [
    { chip: '36', ...given },
    ' fit on a bus, and ',
    { chip: comma(n), ...given },
    ` ${what === 'table' ? 'at' : 'in'} a ${what} here. ${REAL.foot[0]}`,
  ]
}
