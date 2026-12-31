// specs/stalls/w04-harbor-board.md §3 and §5: every word Harbor Board shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed } from '../shop/say.ts'
import { comma } from '../shop/tens.ts'

export const OPENING = 'Smallest goes first. Paint a number that fits'
/** HB-20: where two ships are new. */
export const OPENING_TWO = 'Smallest goes first. Paint numbers that fit'
export const RESULT = {
  right: 'Yes. Out they go, smallest first.',
  big: 'Not yet. The boat behind has a smaller number.',
  small: 'Not yet. The boat in front has a bigger number.',
} as const
/** HB-01: the sign at the way out. */
export const SIGN = 'smallest first'

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function under(n: number): string {
  if (n >= 100) {
    const rest = n % 100
    return `${ONES[Math.floor(n / 100)] ?? ''} hundred${rest ? ` ${under(rest)}` : ''}`
  }
  if (n < 20) return ONES[n] ?? ''
  const one = n % 10
  return `${TENS[Math.floor(n / 10) - 2] ?? ''}${one ? `-${ONES[one] ?? ''}` : ''}`
}
/** HB-17: "four thousand, seven hundred two", with no "and". */
export function inWords(n: number): string {
  const [thousands, rest] = [Math.floor(n / 1000), n % 1000]
  if (thousands === 0) return under(rest)
  return `${under(thousands)} thousand${rest ? `, ${under(rest)}` : ''}`
}

/** A place in a number, by the zeros of what a digit there is worth. */
const PLACE = ['ones', 'tens', 'hundreds', 'thousands'] as const
export const place = (zeros: number): string => PLACE[zeros] ?? ''
/** Which new ship it is, where there are two. */
const ship = (which: number, of: number): string =>
  of < 2 ? 'the new boat' : `the ${which === 0 ? 'first' : 'second'} new boat`
export const NAME = {
  can: (d: number) => `Can of paint, ${String(d)}`,
  down: (d: number) => `Put the can with ${String(d)} down`,
  off: (d: number) => `Take the ${String(d)} back to its can`,
  square: (zeros: number, which: number, of: number, d: number | null) =>
    `The ${place(zeros)} on ${ship(which, of)}, ${d === null ? 'empty' : String(d)}`,
  paint: (zeros: number, which: number, of: number, d: number) =>
    `Paint ${String(d)} in the ${place(zeros)} on ${ship(which, of)}`,
  swap: (zeros: number, which: number, of: number) =>
    `Change places with the ${place(zeros)} on ${ship(which, of)}`,
  leave: (zeros: number) => `Leave the ${place(zeros)} as it is`,
  held: (d: number) => `You have the paint for ${String(d)}.`,
  chosen: (zeros: number) => `The ${place(zeros)}. Now a can.`,
  dropped: 'Put down.',
  painted: (which: number, of: number, digits: readonly string[]) =>
    `On ${ship(which, of)}: ${digits.map((d) => (d === '?' ? 'empty' : d)).join(', ')}.`,
  /** The line and the cans, for who can't see them. */
  line: (all: readonly (number | null)[], cans: readonly number[]) =>
    `In line, from the way out: ${listed(all.map((n) => (n === null ? 'a boat with no number' : comma(n))))}. The cans: ${listed(cans.map(String))}.`,
  out: (all: readonly number[]) => `Out they go: ${listed(all.map(comma))}.`,
  early: (called: number, bumped: number) =>
    `${comma(called)} is called, and bumps into ${comma(bumped)}, still in front of it.`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Line up the places',
      text: 'Which house comes first, 4,635 or 4,652? Start with the biggest place.',
    },
    {
      head: 'Find where they differ',
      text: 'The thousands match and the hundreds match. The tens don’t: 3 is less than 5.',
    },
    {
      head: 'Stop there',
      text: 'So 4,635 comes first. The ones can’t change that.',
    },
  ],
  [
    {
      head: 'Reading it out',
      text: 'Read up to the comma, say *thousand*, then read the rest: four thousand, six hundred thirty-five.',
    },
    {
      head: 'Zeros hold a place',
      text: 'Four thousand, six is 4,006. Without the zeros it would say 46.',
    },
    {
      head: 'One more digit',
      text: '1,000 has one more digit than 999, so it’s bigger, though every 9 is more than 1.',
    },
  ],
]
