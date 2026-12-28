// specs/stalls/w09-savings-office.md: every word the Savings Office shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { spoken as read, type Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { comma } from '../shop/tens.ts'
import {
  dialed,
  firstStack,
  judge,
  judgeOffers,
  onPaper,
  outcome,
  paperOf,
  rateText,
  type Outcome,
  type Written,
} from './compound.ts'
import {
  rateAt,
  type Offer,
  type OffersRound,
  type RateRound,
  type SavingsRound,
  type Times,
} from './rounds.ts'
import { percentOf, type OffersWork, type RateWork, type Work } from './work.ts'

const dollars = (v: number): string => `$${comma(v)}`
/** Level 3's year: how it is split, what a part is called and how many months it has. */
const PART = {
  2: { every: 'each half', pick: 'for each half', months: 6 },
  3: { every: 'every four months', pick: 'for every four months', months: 4 },
  4: { every: 'every quarter', pick: 'for each quarter', months: 3 },
} as const

/** The banner's second line in the shop's first round (HS-01). */
export const OPENING = 'Pick one yearly rate for both years.'
/** The banner's first line: the start in teal, where it has one, and the goal in gold (HS-02). */
export function goalOf(r: SavingsRound): readonly Bit[] {
  if (r.kind === 'offers') return ['Which offer pays the most in a year?']
  const start = chipOf(dollars(r.start), 'much')
  const need = outcome(r, r.percent).goal
  const goal = chipOf(need, 'goal')
  // SO-22: what it becomes and not what it grows by, so that the banner, the scene and the paper have the same number.
  if (r.level === 3) return ['Reach ', goal, ` in a year, in ${String(r.times)} equal steps.`]
  if (r.thing) return [`This ${r.thing} drops from `, start, ' to ', goal, '.']
  return ['Grow ', start, ' into ', goal, ` in ${String(r.times)} years.`]
}
export const openingOf = (r: SavingsRound): string => read(goalOf(r))
/** Its second. */
export function secondOf(r: SavingsRound): string {
  if (r.kind === 'offers') return 'Put them on the same clock first.'
  if (r.level === 3) return `Pick the rate ${PART[r.times].pick}.`
  if (r.level === 5) return 'Pick the share it loses every year.'
  return `Pick one yearly rate for ${r.times === 2 ? 'both years' : 'all three years'}.`
}

export const RESULT = {
  right: 'Yes. The same rate each time, right on the line.',
  high: 'Not yet. Each year grows the new money too.',
  low: 'Not yet. It stops short of the line.',
  /** Level 3, where the times are parts of one year. */
  highPart: 'Not yet. Each part grows the new money too.',
  /** Level 4. */
  best: 'Yes. On one clock you can see it.',
  dial: 'Not yet. Count how often it pays in a year.',
  ribbon: 'Not yet. Look at the yearly numbers.',
  /** Level 5. */
  dropped: 'Yes. The same share each time, right on the line.',
  above: 'Not yet. It loses less when there is less left.',
  below: 'Not yet. It drops below the line.',
} as const
export function lineFor(r: SavingsRound, work: Work): string {
  if (r.kind === 'offers') {
    if (work.kind !== 'offers') return RESULT.dial
    const { verdict } = judgeOffers(r, work.dials, work.ribbon)
    return RESULT[verdict === 'right' ? 'best' : verdict]
  }
  const verdict = work.kind === 'rate' ? judge(r, percentOf(r, work)) : 'low'
  if (r.level === 5)
    return RESULT[verdict === 'right' ? 'dropped' : verdict === 'high' ? 'above' : 'below']
  return RESULT[r.level === 3 && verdict === 'high' ? 'highPart' : verdict]
}

/**
 * SO-10: why it went past, where the gain was shared out evenly. Null anywhere else. Where that is all there is over the line
 * it names what lifts off: "+$4.84: 22% of the $22".
 */
export function whyOf(r: RateRound, percent: number): string | null {
  const { even } = outcome(r, percent)
  if (!even) return null
  const { each, rest } = even
  const rate = `${String(percent)}%`
  if (r.times > 2)
    return r.level === 5
      ? `The later years lost ${rest.text} less`
      : `Growing the growth adds ${rest.text}`
  return even.all
    ? `+${rest.text}: ${rate} of the ${each}`
    : `${rate} of the ${each} is ${rest.text}`
}

/** What is drawn on the things in the shop. */
export const SIGN = {
  /** Under the stacks: 0 is now. */
  after(r: RateRound, k: number): string {
    if (k === 0) return 'now'
    if (r.level === 3 && k < r.times) return `after ${String(k * PART[r.times].months)} months`
    const years = r.level === 3 ? 1 : k
    return `after ${String(years)} ${years === 1 ? 'year' : 'years'}`
  },
  /** On each arrow. */
  rate: (r: RateRound, percent: number) => `${r.level === 5 ? '−' : '+'}${String(percent)}%`,
  /** Beside the slider. */
  slider: (r: RateRound) =>
    r.level === 5
      ? 'loss each year'
      : r.level === 3
        ? `growth ${PART[r.times].every}`
        : 'growth each year',
  notch: (percent: number) => `${String(percent)}%`,
  question: '?',
  /** What came on top in a year, or at level 5 off it. */
  change: (r: RateRound, by: string) =>
    by.startsWith('≈ ') ? '' : `${r.level === 5 ? '−' : '+'}${by}`,
  /** What lifts off over the line, and the gap under it. */
  over: (by: Written) => `${by.text} over`,
  short: (by: Written) => `${by.text} short`,
  /** On the paper (SO-03). */
  start: 'to start',
  base: (r: RateRound, percent: number) =>
    r.level === 3 ? null : `1 ${r.level === 5 ? '−' : '+'} ${String(percent)}%`,
  exponent: (r: RateRound) => (r.level === 3 ? 'times a year' : 'years'),
  /** After what it comes to. At level 3 that is a plain number, so it says what percent that is (SO-22): "= 148.84%". */
  unit: (r: RateRound, percent: number) =>
    r.level === 3 ? [`= ${outcome(r, percent).end.text.replace('≈ ', '')}`] : ['dollars'],
  /** SO-23: a card. */
  letter: ['A', 'B', 'C'],
  offer: (o: Offer) => [rateText(o.tenths), CLOCK[o.times]] as const,
  dial: 'times a year',
  /** Over the yearly numbers on the paper, and beside the ribbon while it lies on the desk. */
  year: 'In one year',
  each: 'a year',
  ribbon: 'the best offer',
} as const
/** How each clock is said on its card. */
export const CLOCK: Readonly<Record<Times, string>> = {
  1: 'every year',
  2: 'every six months',
  3: 'every four months',
  4: 'every quarter',
  6: 'every two months',
  12: 'every month',
}

// ── by ear (SO-41) ──
const PLACE = ['First', 'Second', 'Third'] as const
/** "$1,367.63" is 1,367.63 dollars, "144%" is 144 percent, and ≈ is about. */
export const spoken = (text: string): string =>
  text
    .replace(/≈ /g, 'about ')
    .replace(/\$([\d,.]*\d)/g, (_, v: string) => `${v} ${v === '1' ? 'dollar' : 'dollars'}`)
    .replace(/%/g, ' percent')
const clockTime = (r: RateRound, k: number): string =>
  SIGN.after(r, k).replace(/^after 1 year$/, 'after a year')

export const NAME = {
  slider: (r: RateRound) => (r.level === 5 ? 'What it loses each time' : 'The rate each time'),
  /** "22 percent, 122 dollars after a year" */
  value: (r: RateRound, work: RateWork) => {
    const percent = percentOf(r, work)
    return `${String(percent)} percent, ${spoken(firstStack(r, percent).text)} ${clockTime(r, 1)}`
  },
  card(r: OffersRound, i: number): string {
    const o = r.offers[i]
    return `${PLACE[i] ?? ''} offer: ${o ? spoken(SIGN.offer(o).join(' ')) : ''}`
  },
  dial: (r: OffersRound, i: number) => `${NAME.card(r, i)}. Times a year`,
  dialValue(r: OffersRound, work: OffersWork, i: number): string {
    const [o, t] = [r.offers[i], work.dials[i]]
    if (!o || !t) return 'not set'
    return `${String(t)} ${t === 1 ? 'time' : 'times'} a year, ${spoken(dialed(o, t).year.text)} a year`
  },
  ribbon: (i: number) => `Gold ribbon on the ${(PLACE[i] ?? '').toLowerCase()} offer`,
  /** What stands on the paper. */
  paper(r: RateRound, percent: number): string {
    const { start, base, exponent, goal } = paperOf(r, percent)
    return `${start ? `${start} times ` : ''}${base.replace('+', 'plus').replace('%', ' percent')}${start ? '' : ','} to the power of ${exponent}. The goal is ${goal}${r.level === 3 ? `, which is ${spoken(outcome(r, percent).goal)}` : ''}.`
  },
  /** The same once it has been played out. */
  paperEnd(r: RateRound, percent: number): string {
    const { text, exact } = onPaper(r, percent)
    return `${NAME.paper(r, percent)} It comes to ${exact ? '' : 'about '}${text}.`
  },
} as const

/** What the job is, after the banner's lines: what the others see for themselves. */
export function told(r: SavingsRound): string {
  if (r.kind === 'offers')
    return (
      `Three offers: ${r.offers.map((o) => spoken(SIGN.offer(o).join(' '))).join(', ')}. ` +
      'Set each dial to how many times a year it pays, and put the ribbon on the best one.'
    )
  const { from, gap, notches } = r.slider
  const slider = `The slider goes from ${String(from)} to ${String(rateAt(r.slider, notches - 1))} percent, ${String(gap)} apart.`
  const { goal } = outcome(r, r.percent)
  const [now, then] = [outcome(r, r.percent).stacks[0]?.text ?? '', clockTime(r, r.times)]
  const need =
    r.level === 3
      ? `What there is now is ${spoken(now)}, and it has to be ${spoken(goal)} ${then}.`
      : r.thing
        ? `The ${r.thing} is worth ${spoken(now)} now, and has to come down to ${spoken(goal)} ${then}.`
        : `There are ${spoken(now)} now, and they have to be ${spoken(goal)} ${then}.`
  return `${need} ${slider}`
}
const offBy = (o: Outcome): string => {
  if (!o.off) return `That is the goal.`
  const where = o.verdict === 'high' ? 'over' : 'under'
  return `That is ${spoken(o.off.text)} ${where} the goal of ${spoken(o.goal)}.`
}
/** What came of it, before the keeper's line. It never says what would have been right (HS-11). */
export function cameTo(r: SavingsRound, work: Work): string {
  if (r.kind === 'offers') {
    if (work.kind !== 'offers') return ''
    const { dials } = judgeOffers(r, work.dials, work.ribbon)
    return r.offers
      .map((o, i) => {
        const t = work.dials[i]
        const card = `${PLACE[i] ?? ''} offer, ${spoken(SIGN.offer(o).join(' '))}`
        // SO-23: a wrong dial's card has its calendar, with a mark for each payment.
        if (!dials[i])
          return `${card}: the dial says ${String(t ?? 'nothing')}, and its calendar has a payment ${CLOCK[o.times]}.`
        return `${card}: ${t ? spoken(dialed(o, t).year.text) : ''} a year.`
      })
      .join(' ')
  }
  if (work.kind !== 'rate') return ''
  const percent = percentOf(r, work)
  const o = outcome(r, percent)
  const stacks = o.stacks.slice(1).map((s, k) => `${clockTime(r, k + 1)} ${spoken(s.text)}`)
  const why = whyOf(r, percent)
  return `At ${String(percent)} percent: ${stacks.join(', ')}. ${offBy(o)}${why ? ` ${spoken(why)}.` : ''}`
}

/** SO-30, SO-31: Learn how, then Learn more. `^` raises what follows it, to the end of its number or its parentheses. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Bigger by a share',
      text: '10% bigger means times 1.1. A picture 100 wide comes out 110 wide.',
    },
    {
      head: 'Do it again',
      text: 'Again: 110 × 1.1 = 121. The new part grew too, so it isn’t 120.',
    },
    {
      head: 'Write it short',
      text: 'Multiplying by the same number twice is a power. The small 2 counts how many times.',
    },
    {
      head: 'Go backward',
      text: 'To find the rate, ask which number times itself makes 1.21.',
    },
  ],
  [
    { head: 'Its name', text: 'Growing the growth too is called *compound* growth.' },
    {
      head: 'Change the clock',
      text: 'Times 1.02 each month is times 1.02^12 each year. Same growth, *another* *form*.',
    },
    {
      head: 'Go the other way',
      text: 'A half as an exponent undoes a square. 1.21^(1/2) is 1.1.',
    },
  ],
]
/** SO-30, SO-31: the math drawn in the lessons' pictures, by book and page. */
export const LESSON_MATH = {
  short: '100 × 1.1^2 = 121',
  clock: ['1.02^12', '(1.02^12)^t'],
  back: '1.21^(1/2) = 1.1',
} as const

/** SO-32: For real? */
export const REAL = {
  head: 'Does it matter how often?',
  pictures: [
    {
      head: 'Card debt grows daily',
      text: 'Many cards add interest every day, on yesterday’s interest too.',
    },
    {
      head: '2% a month isn’t 24%',
      text: 'Twelve months of 2% make about 27% in a year.',
    },
    {
      head: 'So compare by the year',
      text: 'Put every offer on the same clock before you choose.',
    },
  ],
  last: 'Most savings accounts pay far less than 20%. Big rates just make it easy to see.',
} as const
