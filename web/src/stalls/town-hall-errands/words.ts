// specs/stalls/w04-town-hall-errands.md §3 and §5: every word Town Hall Errands shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { comma } from '../shop/tens.ts'
import {
  allOf,
  fullOf,
  restOf,
  rightOf,
  unitOf,
  type Answer,
  type Errand,
  type Line,
  type Op,
  type Tag,
} from './rounds.ts'

export const OPENING = 'Plan it one step at a time'
/** TE-20: the lines of the orders that ask for what is left, or for only the full ones. */
export const OWN = {
  left: {
    crates: 'The pig gets what won’t fill a crate',
    pies: 'The pig gets what won’t fill a pie',
  },
  full: { crates: 'Only full crates can be sold', pies: 'Only full pies go in the oven' },
} as const
export const openingOf = ({ ask, kind }: Pick<Errand, 'ask' | 'kind'>): string =>
  ask !== 'all' && (kind === 'crates' || kind === 'pies') ? OWN[ask][kind] : OPENING
export const RESULT = {
  right: 'Yes. That’s just enough.',
  few: 'Not yet. That isn’t enough.',
  many: 'Not yet. That’s too many.',
} as const

/** TE-21. */
export const ORDER = {
  plates: 'Plates for everyone',
  tables: 'Tables for everyone',
  wagons: 'Wagons for everyone',
  crates: 'Full crates to sell',
  pies: 'Full pies to bake',
  left: 'Left for the pig',
} as const
export const orderOf = (e: Errand): string => (e.ask === 'left' ? ORDER.left : ORDER[e.kind])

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
/** TE-01: what a tag says beside its number, which is never less than 2. */
export function tagWords(e: Errand, t: Tag): string {
  const unit = unitOf(e.kind)
  switch (t.what) {
    case 'wagon':
      return 'wagons'
    case 'boat':
      return 'boats'
    case 'row':
      return 'rows'
    case 'basket':
      return 'baskets'
    case 'each':
      return EACH[unit]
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

/** TE-10: what is left over at the end, and what that means for this order. */
export function restLine(e: Errand): string {
  const rest = restOf(e)
  const unit = unitOf(e.kind)
  if (e.size === 1 || !rest) return ''
  if (e.ask === 'all')
    return `${String(rest)} people still need a ${e.kind === 'tables' ? 'table' : 'ride'}.`
  if (e.ask === 'left') return `${String(rest)} ${unit} are left for the pig.`
  return `${String(rest)} ${unit} don’t fill a ${HOLDS[e.kind][0]}.`
}
/** TE-06: what each of the three readings of an answer is. */
export const READ = { full: 'full ones', more: 'one more', rest: 'left over' } as const
export const hadLine = (n: number): string => `You had ${comma(n)}.`

export const NAME = {
  /** The story and what is wanted. */
  job: (e: Errand): string =>
    `${listed(e.tags.map((t) => `${comma(t.n)} ${tagWords(e, t)}`))}. ${orderOf(e)}: how many?`,
  tag: (e: Errand, t: Tag) => `${comma(t.n)} ${tagWords(e, t)}`,
  take: (e: Errand, t: Tag) => `Take out ${comma(t.n)} ${tagWords(e, t)}`,
  key: { '+': 'Plus', '-': 'Minus', x: 'Times', '/': 'Divide' } as Readonly<Record<Op, string>>,
  undo: (l: Line) => `Take back ${written(l)}`,
  hang: (a: Answer) => `Put ${reads(a)} on the order`,
  order: (e: Errand, n: number | null) =>
    `${orderOf(e)}: ${n === null ? 'no number yet' : comma(n)}`,
  three: (a: Answer) =>
    [
      `${comma(a.n)}, only the full ones`,
      `${comma(a.n + 1)}, one more`,
      `${comma(a.rest)}, just what is left over`,
    ] as const,
  which: 'Which number answers the order?',
  slotted: (n: number, left: boolean) => `${comma(n)} is in the ${left ? 'left' : 'right'} slot.`,
  out: (n: number) => `${comma(n)} is back with the story.`,
  did: (l: Line) =>
    `${comma(l.a)} ${SAID[l.op]} ${comma(l.b)} is ${comma(l.to.n)}` +
    `${l.to.rest ? `, and ${comma(l.to.rest)} left over` : ''}. It is in the left slot.`,
  cough: 'The machine coughs. It can’t do that one.',
  undone: (l: Line) => `${comma(l.a)} and ${comma(l.b)} are in the machine again.`,
  hung: (n: number) => `The order says ${comma(n)}.`,
  off: 'The order has no number.',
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
/** The same line, after what one of these holds, which stands on a tag of the round (EW-04). */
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
