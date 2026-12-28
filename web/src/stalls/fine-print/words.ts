// specs/stalls/w09-fine-print.md §3 to §6: every word Fine Print shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { spoken as said, type Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { INK } from '../shop/world-09.ts'
import { decimal, dollars, judge, outcomeOf, total, type House, type Piece } from './bill.ts'
import { NEIGHBORS, type Bill, type Group, type PartId } from './rounds.ts'
import { ready, type Work } from './work.ts'

export const SECOND = {
  one: 'Which one part should come off?',
  two: 'Which two parts should come off?',
} as const
/** The banner's bold line: what the bill is in ink, and what it has to be in gold (HS-01, HS-02). */
export function goalOf({ ask, who }: Bill): Bit[] {
  if (ask.kind === 'total')
    return [
      `Cut ${NEIGHBORS[who]}’s bill from `,
      { chip: dollars(ask.from), fill: INK, ink: '#fff' },
      // Where the line is too long for the banner, the two go on the next one together.
      ' to\u00a0',
      chipOf(dollars(ask.to), 'goal'),
      '.',
    ]
  return [`Make every ${ask.kind} `, chipOf(dollars(ask.less), 'goal'), ' less.']
}
export const openingOf = (bill: Bill): string => said(goalOf(bill)).replaceAll('\u00a0', ' ')
export const secondOf = (bill: Bill): string => (bill.cut === 1 ? SECOND.one : SECOND.two)

export const RESULT = {
  each: 'Yes. That part was charged at every window.',
  once: 'Yes. That part was charged only once.',
  /** FP-21: two parts. */
  bothEach: 'Yes. Both were charged at each of their windows.',
  onceAndEach: 'Yes. One was charged once, the other at each of its windows.',
  tooMuch: 'Not yet. That takes off too much.',
  tooLittle: 'Not yet. That doesn’t take off enough.',
  /** FP-22. */
  everyHouse: 'Yes. It is the same for every house.',
  moreWindows: 'Yes. More windows save more.',
  grows: 'Not yet. That saves more with more windows.',
  same: 'Not yet. That saves the same for every house.',
  other: 'Not yet. That is another amount.',
  /** FP-23. */
  tax: 'Yes. The tax was on everything.',
  /** FP-24. */
  lateFee: 'Yes. The late fee grew on itself.',
  repair: 'Yes. The repair took its late fee with it.',
  month: 'Yes. That part was charged every month.',
} as const

const groupOf = (bill: Bill, part: PartId): Group | null =>
  bill.sum.find((t): t is Group => t.kind === 'each' && t.parts.some((p) => p.id === part)) ?? null
export function lineFor(bill: Bill, work: Work): string {
  const verdict = judge(bill, work.off)
  if (verdict !== 'right') return RESULT[verdict]
  if (bill.ask.kind !== 'total')
    return bill.ask.kind === 'bill' ? RESULT.everyHouse : RESULT.moreWindows
  if (work.off.length > 1)
    return work.off.every((p) => groupOf(bill, p)) ? RESULT.bothEach : RESULT.onceAndEach
  const [part = 'visit'] = work.off
  if (part === 'tax') return RESULT.tax
  if (part === 'late fee') return RESULT.lateFee
  if (part === 'repair') return RESULT.repair
  const group = groupOf(bill, part)
  return !group ? RESULT.once : group.of === 'months' ? RESULT.month : RESULT.each
}

/** What is written on the paper and in the scene. */
export const LABEL = {
  paper: 'The bill',
  tap: 'tap a part to cross it off',
  now: 'the new bill',
  /** Level 3, before what a miss comes to. */
  saves: 'that is',
  /** By how much a miss is off, where the bill has added itself up. */
  under: (v: number) => `${dollars(v)} under`,
  over: (v: number) => `${dollars(v)} over`,
  month: (m: number) => String(m + 1),
  /** What one part of a bill costs, once. */
  price: (bill: Bill, part: PartId | undefined) =>
    dollars(
      bill.sum.flatMap((t) => (t.kind === 'each' ? t.parts : [t.part])).find((p) => p.id === part)
        ?.price ?? 0,
    ),
  /** FP-40: the sign on a house nobody has counted the windows of. */
  windows: 'n windows',
  house: (h: House) => `${String(h.windows)} windows`,
  less: (h: House) => `${dollars(h.less)} less`,
} as const

const SPOKEN: readonly (readonly [RegExp, string])[] = [
  [/×/g, 'times'],
  [/−/g, 'minus'],
  [/\+/g, 'plus'],
  [/=/g, 'is'],
]
/** What is written, to be heard. */
export const spoken = (text: readonly Piece[]): string =>
  SPOKEN.reduce(
    (s, [sign, word]) => s.replace(sign, word),
    text.map((p) => (p.up ? ` to the power ${p.text}` : p.text)).join(''),
  )

const money = (v: number): string => `${dollars(v).slice(1)} dollars`
/** What one part is and where it is paid: "labor, 12 dollars at each of 3 windows". */
function partName(bill: Bill, part: PartId): string {
  if (bill.whole?.id === part)
    return `${part}, times ${decimal(bill.whole.tenths)} on the whole bill`
  for (const t of bill.sum) {
    if (t.kind === 'each') {
      const p = t.parts.find((x) => x.id === part)
      if (p)
        return `${p.label}, ${money(p.price)} ${t.of === 'months' ? 'in' : 'at'} each of ${String(t.times)} ${t.of}`
    } else if (t.kind === 'grows') {
      if (t.part.id === part) return `${t.part.label}, ${money(t.part.price)}, with its late fee`
      if (part === 'late fee')
        return `late fee, the repair times ${decimal(t.tenths)} to the power ${String(t.months)}`
    } else if (t.part.id === part) return `${t.part.label}, ${money(t.part.price)} once`
  }
  return part
}
export const NAME = {
  part: partName,
  /** FP-41: the button of a part, on the paper and in the scene alike. */
  button: (bill: Bill, part: PartId, off: readonly PartId[]) =>
    `${partName(bill, part)}, ${
      off.includes(part) || (part === 'late fee' && off.includes('repair'))
        ? 'crossed off'
        : 'on the bill'
    }`,
  bill: 'The bill',
  scene: 'The house',
} as const

const list = (all: readonly string[]): string => all.join('; ')
/** What the job is, after the opening line. */
export function told(bill: Bill): string {
  const parts = [
    ...bill.sum.flatMap((t): PartId[] =>
      t.kind === 'each'
        ? t.parts.map((p) => p.id)
        : t.kind === 'grows'
          ? [t.part.id, 'late fee']
          : [t.part.id],
    ),
    ...(bill.whole ? [bill.whole.id] : []),
  ].map((p) => partName(bill, p))
  const { ask } = bill
  const end =
    ask.kind === 'total'
      ? `It comes to ${money(ask.from)}, and ${NEIGHBORS[bill.who]} has ${money(ask.to)}.`
      : `Nobody has counted the windows: there are n. The goal is ${money(ask.less)} less ${
          ask.kind === 'bill' ? 'on every bill, for any n' : 'for each window'
        }.`
  return `On the bill: ${list(parts)}. ${end}`
}
/** What came of it, before the keeper's line (FP-41). */
export function cameTo(bill: Bill, work: Work): string {
  if (!ready(bill, work)) return ''
  const { why, houses } = outcomeOf(bill, work.off)
  const off = `Crossed off: ${list(work.off.map((p) => partName(bill, p)))}. ${spoken(why)}.`
  if (bill.ask.kind !== 'total')
    return `${off} ${houses
      .map((h) => `With ${String(h.windows)} windows the bill is ${money(h.less)} less.`)
      .join(' ')}`
  return `${off} The bill comes to ${money(total(bill, work.off))}. The goal is ${money(bill.ask.to)}.`
}

/** FP-30, FP-31. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Two kinds of cost',
      text: 'The bus is paid once. Tickets and lunches are paid for each child.',
    },
    {
      head: 'Write it down',
      text: '4 × means four of everything inside the parentheses.',
    },
    {
      head: 'Take a part away',
      text: 'Without lunch, 6 goes away four times. That is 24 less, not 6.',
    },
  ],
  [
    {
      head: 'The words for it',
      text: 'Parts that are added are *terms*. Parts that are multiplied are *factors*.',
    },
    {
      head: 'A number in front',
      text: 'In 14n the 14 is a *coefficient*: how much each one adds.',
    },
    {
      head: 'See it as one thing',
      text: 'You can treat (8 + 6) as one number, the price of one child. That is seeing the *structure*.',
    },
  ],
]

/** FP-32, HS-05. */
export const REAL: {
  readonly head: string
  readonly pages: readonly LessonPage[]
  readonly last: string
} = {
  head: 'Do real bills hide things?',
  pages: [
    {
      head: 'A small price up front',
      text: 'Some sites showed a low price, then added fees at the end.',
    },
    {
      head: 'Now there is a rule',
      text: 'In the US, tickets and short stays must show the full total first.',
    },
    {
      head: 'You can still ask',
      text: 'A bill has to add up. Ask what each line is for.',
    },
  ],
  last: 'Find what is charged every time. That is where it adds up.',
}
