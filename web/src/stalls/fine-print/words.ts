// specs/stalls/w09-fine-print.md §3 to §6: every word Fine Print shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { spoken as said, type Bit } from '../shop/board.ts'
import { WORDS } from '../shop/goal.ts'
import { chipOf } from '../shop/hollow.ts'
import { INK } from '../shop/world-09.ts'
import {
  decimal,
  dollars,
  judge,
  laterLabel,
  outcomeOf,
  partsOf,
  stays,
  staysOf,
  total,
  wholeLabel,
  type House,
  type Piece,
} from './bill.ts'
import {
  NEIGHBORS,
  type Bill,
  type ExtraId,
  type Group,
  type PartId,
  type StaysId,
} from './rounds.ts'
import { ready, type Work } from './work.ts'

export const SECOND = {
  one: 'Which one extra should come off?',
  two: 'Which two extras should come off?',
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
  // However many windows a house has, or for each one of them.
  const what = ask.kind === 'bill' ? 'any house’s bill' : 'every window'
  return [`Make ${what} `, chipOf(dollars(ask.less), 'goal'), ' less.']
}
export const openingOf = (bill: Bill): string => said(goalOf(bill)).replaceAll('\u00a0', ' ')
export const secondOf = (bill: Bill): string => (bill.cut === 1 ? SECOND.one : SECOND.two)

export const RESULT = {
  each: 'Yes. That extra was charged at every window.',
  once: 'Yes. That extra was charged only once.',
  /** FP-21: two extras. */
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
  rush: 'Yes. The rush was on everything.',
  /** FP-24. */
  payLater: 'Yes. What is owed grew every year.',
  year: 'Yes. That extra was charged every year.',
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
  const [part = 'haul-away'] = work.off
  if (part === 'rush') return RESULT.rush
  if (part === 'pay later') return RESULT.payLater
  const group = groupOf(bill, part)
  return !group ? RESULT.once : group.of === 'years' ? RESULT.year : RESULT.each
}

/** What is written on the paper and in the scene. */
export const LABEL = {
  paper: 'The bill',
  tap: 'tap an extra to cross it off',
  now: 'the new bill',
  /** Level 3, before what a miss comes to. */
  saves: 'that is',
  /** On the flag that the bar has to reach. */
  goal: WORDS.goal,
  /** By how much a miss is off, where the bill has added itself up. */
  under: (v: number) => `${dollars(v)} under`,
  over: (v: number) => `${dollars(v)} over`,
  year: (y: number) => String(y + 1),
  /** What one extra costs, once. */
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
/** What one part is and where it is paid: "screen, 20 dollars at each of 3 windows". */
function partName(bill: Bill, part: PartId): string {
  if (bill.whole?.id === part)
    return `${wholeLabel(bill.whole.id)}, times ${decimal(bill.whole.tenths)}`
  for (const t of bill.sum) {
    if (t.kind === 'each') {
      const p = t.parts.find((x) => x.id === part)
      if (p)
        return `${p.label}, ${money(p.price)} ${t.of === 'years' ? 'in' : 'at'} each of ${String(t.times)} ${t.of}`
    } else if (t.kind === 'grows') {
      if (t.part.id === part) return `${t.part.label}, ${money(t.part.price)}`
      if (part === 'pay later')
        return `${laterLabel(t.years)}, ${t.part.label} times ${decimal(t.tenths)} to the power ${String(t.years)}`
    } else if (t.part.id === part)
      return `${t.part.label}, ${money(t.part.price)}${stays(part) ? '' : ' once'}`
  }
  return part
}
export const NAME = {
  part: partName,
  /** FP-41: the button of an extra, on the paper and in the scene alike. */
  button: (bill: Bill, part: ExtraId, off: readonly ExtraId[]) =>
    `${partName(bill, part)}, ${off.includes(part) ? 'crossed off' : 'on the bill'}`,
  /** FP-04: "Glass and labor, 450 dollars, stays." */
  stays: (bill: Bill, part: StaysId) => {
    const name = partName(bill, part)
    return `${name.slice(0, 1).toUpperCase()}${name.slice(1)}, stays.`
  },
  bill: 'The bill',
  scene: 'The house',
} as const

const list = (all: readonly string[]): string => all.join('; ')
/** What the job is, after the opening line. */
export function told(bill: Bill): string {
  const fixed = staysOf(bill).map((p) => NAME.stays(bill, p))
  const extras = partsOf(bill).map((p) => partName(bill, p))
  const { ask } = bill
  const end =
    ask.kind === 'total'
      ? `It comes to ${money(ask.from)}, and ${NEIGHBORS[bill.who]} has ${money(ask.to)}.`
      : `Nobody has counted the windows: there are n. The goal is ${money(ask.less)} less ${
          ask.kind === 'bill' ? 'on any house’s bill, for any n' : 'for each window'
        }.`
  return `${fixed.join(' ')} Extras: ${list(extras)}. ${end}`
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
      text: 'They bring their own lunch, so 6 goes away four times. That is 24 less, not 6.',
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
      text: 'In the US, concert tickets must show the full price first.',
    },
    {
      head: 'Extras are up to you',
      text: 'Ask what each line is for, and which ones you can leave out.',
    },
  ],
  last: 'Find what is charged every time. That is where it adds up.',
}
