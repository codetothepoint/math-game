// specs/stalls/w04-rope-and-tailor.md §3 and §5: every word Rope and Tailor shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { laid, offBy, ropesOf, type Job, type Order, type Unit, type Work } from './rounds.ts'

/** RO-20: the job itself, which stays there until Submit. */
export const OPENING = 'Cut the rope to fit. The ruler is in inches.'
export const OPENINGS = {
  roll: 'Snip a rope for each order. They share one roll.',
  ribbon: 'Cut the ribbon to fit. The ruler is in centimeters.',
  long: 'This order is longer than the ruler. Pull, add, and pull again.',
} as const
/** RO-17: in place of that while the roll is empty and somebody has no rope yet. */
export const STUCK = 'No rope left. Put one back.'
export const openingOf = ({ kind, unit }: Job): string =>
  unit === 'centimeter' ? OPENINGS.ribbon : kind === 'one' ? OPENING : OPENINGS[kind]
/** RO-11: what is beside Next after a miss. */
export const CHANGE = 'Change it'

const NAMES: Readonly<Record<Unit, readonly [one: string, more: string]>> = {
  yard: ['yard', 'yards'],
  foot: ['foot', 'feet'],
  inch: ['inch', 'inches'],
  meter: ['meter', 'meters'],
  centimeter: ['centimeter', 'centimeters'],
}
export const unitName = (n: number, unit: Unit): string => NAMES[unit][n === 1 ? 0 : 1]
/** "36 inches". */
export const count = (n: number, unit: Unit): string => `${String(n)} ${unitName(n, unit)}`
/** "2 1/2 feet", "half a meter". The number stays in one piece: no row ends in it. */
const amount = (n: number, unit: Unit): string =>
  Number.isInteger(n)
    ? count(n, unit)
    : n < 1
      ? `half a ${NAMES[unit][0]}`
      : `${String(Math.floor(n))}\u00a01/2 ${NAMES[unit][1]}`
export const says = (o: Order): string => o.parts.map((p) => amount(p.n, p.unit)).join(' ')
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

export const THING = { inch: 'rope', centimeter: 'ribbon' } as const
export const thingOf = ({ unit }: Pick<Job, 'unit'>): 'rope' | 'ribbon' => THING[unit]

/** RO-21: what is on the screen beside the orders. */
export const LABELS = {
  roll: { inch: 'Rope', centimeter: 'Ribbon' },
  unit: { inch: 'inches', centimeter: 'centimeters' },
  yours: { inch: 'Your rope', centimeter: 'Your ribbon' },
  pull: 'This pull',
  order: 'The order',
  goes: { inch: 'The rope goes here', centimeter: 'The ribbon goes here' },
  left: 'Rope left on the roll',
  soFar: 'All of your rope, in inches',
  added: 'added',
  onRuler: 'on the ruler',
  back: 'put back',
  snip: 'Snip',
  add: 'Add this pull',
} as const
/** RO-04. */
export const SLATE = {
  inch: ['1 foot = 12 inches', '1 yard = 3 feet'],
  centimeter: ['1 meter = 100 centimeters'],
} as const

// ── the result (RO §3) ──
const fits = (o: Order, unit: Unit): string => `Yes. ${capital(says(o))} is ${count(o.long, unit)}.`
const far = (by: number, unit: Unit): string =>
  `${count(Math.abs(by), unit)} ${by < 0 ? 'short' : 'too long'}.`
const EVERY = 'Yes. Every rope reaches.'
const which = (o: Order, by: number): string =>
  `Not yet. The rope for ${says(o)} is ${far(by, 'inch')}`
export function lineOf(job: Job, w: Work): string {
  const off = offBy(job, w)
  const i = off.findIndex((n) => n !== 0)
  const [o, first] = [job.orders[Math.max(0, i)], job.orders[0]]
  if (!o || !first) return ''
  if (i < 0) return job.kind === 'roll' ? EVERY : fits(first, job.unit)
  const by = off[i] ?? 0
  return job.kind === 'roll' ? which(o, by) : `Not yet. It’s ${far(by, job.unit)}`
}
const plainly = (long: number, ...parts: Order['parts']): Order => ({ long, parts })
const YARD = plainly(36, { n: 1, unit: 'yard' })
/** The lines of the first rounds, as the spec has them: the others are said in the same way. */
export const RESULT = {
  right: fits(plainly(36, { n: 3, unit: 'foot' }), 'inch'),
  two: fits(plainly(60, { n: 1, unit: 'yard' }, { n: 2, unit: 'foot' }), 'inch'),
  pulled: fits(plainly(144, { n: 4, unit: 'yard' }), 'inch'),
  short: `Not yet. It’s ${far(-4, 'inch')}`,
  long: `Not yet. It’s ${far(4, 'inch')}`,
  every: EVERY,
  one: which(YARD, -4),
  ribbon: fits(plainly(140, { n: 1, unit: 'meter' }, { n: 40, unit: 'centimeter' }), 'centimeter'),
} as const

/** RO-10: how the order comes to its inches: "5 × 12 + 6 = 66". */
export function sumOf(o: Order): string {
  const { many, each, rest } = laid(o)
  const over = rest ? ` + ${String(rest)}` : ''
  if (many === 0) return `${String(each)} ÷ ${String(each / rest)} = ${String(o.long)}`
  if (many === 1 && rest) return `${String(each)}${over} = ${String(o.long)}`
  return `${String(many)} × ${String(each)}${over} = ${String(o.long)}`
}

// ── for a screen reader, and the keys ──
export const NAME = {
  job(job: Job): string {
    const what = thingOf(job)
    if (job.kind === 'roll')
      return `The orders are ${listed(job.orders.map(says))}. ${LABELS.left}: ${count(
        job.orders.reduce((n, o) => n + o.long, 0),
        job.unit,
      )}.`
    return `The order is ${job.orders.map(says).join('')} of ${what}. ${SLATE[job.unit].join('. ')}.`
  },
  more: (by: number, unit: Unit) => `${count(by, unit)} more`,
  less: (by: number, unit: Unit) => `${count(by, unit)} less`,
  yours: (job: Job, n: number) => `${LABELS.yours[job.unit]}: ${count(n, job.unit)}.`,
  snip: (o: Order) => `${LABELS.snip} it for the order of ${says(o)}`,
  add: LABELS.add,
  given: (o: Order, n: number, left: number) =>
    `The order of ${says(o)} has ${count(n, 'inch')}. ${LABELS.left}: ${count(left, 'inch')}.`,
  back: (o: Order, n: number) => `Put the ${count(n, 'inch')} for ${says(o)} back on the roll`,
  returned: (left: number) => `It is back on the roll. ${LABELS.left}: ${count(left, 'inch')}.`,
  loop: (n: number) => `Take back the pull of ${count(n, 'inch')}`,
  soFar: (held: readonly number[]) =>
    held.length ? `${LABELS.soFar}: ${held.join(' plus ')}.` : 'No pull is added yet.',
  end: (job: Job, w: Work) =>
    ropesOf(job, w)
      .map((n, i) => {
        const o = job.orders[i]
        return o ? `The order is ${says(o)}. The ${thingOf(job)} is ${count(n, job.unit)}.` : ''
      })
      .join(' '),
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'One big, many small', text: '1 foot is as long as 12 inches laid end to end.' },
    { head: 'Two of them', text: 'So 2 feet is 2 × 12 = 24 inches.' },
    { head: 'And a bit more', text: '2 feet 1 inch is 24 + 1 = 25 inches.' },
  ],
  [
    {
      head: 'Units',
      text: 'Yards, feet and inches are *units*. The smaller the unit, the more of them it takes.',
    },
    { head: 'A table of them', text: 'A table helps: every number of feet times 12.' },
    {
      head: 'By tens and hundreds',
      text: '1 meter is 100 centimeters. So 3 meters is 3 × 100 = 300.',
    },
  ],
]

const chip = (words: string): Bit => ({ chip: words, fill: '#ffd766', ink: '#2b2230' })
const footFor = (order: string, unit: string): readonly Bit[] => [
  'Your order says ',
  chip(order),
  ', and the ruler says ',
  chip(unit),
  '. Somebody has to change one into the other.',
]
/** RO-25: what the page has to do with this round's order. */
export const footOf = (job: Job): readonly Bit[] =>
  footFor(job.orders[0] ? says(job.orders[0]) : '', LABELS.unit[job.unit])
/** RO-25, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Did mixing up units ever go badly?',
  panels: [
    {
      head: 'Lost at Mars',
      text: 'In 1999 a spacecraft was lost at Mars. One team’s numbers were metric, and one team’s weren’t.',
    },
    {
      head: 'Both on one tape',
      text: 'Many tailors’ tapes have inches on one side and centimeters on the other.',
    },
    {
      head: 'Three grains long',
      text: 'Long ago in England, an inch was three grains of barley, end to end.',
    },
  ],
  foot: footFor('3 feet', LABELS.unit.inch),
} as const
