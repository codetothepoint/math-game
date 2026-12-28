// specs/stalls/w04-bakery.md §8: every line and label the Bakery shows, and every name a screen
// reader reads. Nothing is spoken. Never "wrong", never an exclamation mark (tier-adventure §3.6);
// a test reads them all through `ALL_COPY`.
import { ALL_ROUNDS, type PileId } from './rounds.ts'
import type { Band } from './result.ts'
import type { Fraction } from './fraction.ts'

/** BK-60: the only instruction a round gives. */
export const OPENING = 'Help Ada make up for missing measuring cups'
/** BK-122. */
export const JUG_FULL = "That's all the jug holds."
/** BK-43. */
export const RESULT: Readonly<Record<Band, string>> = {
  proper: "That's a proper loaf.",
  flat: 'Not yet. A bit flat.',
  pancake: "Not yet. That's a pancake.",
  tight: 'Not yet. A bit tight.',
  brick: "Not yet. That's a brick.",
}
/** BK-44: a measure that can't make the amount, by how many are on the bench. */
export const OTHER_MEASURE = 'Not yet. Try the other measure.'
export const ANOTHER_MEASURE = 'Not yet. Try another measure.'

export const LABEL = {
  submit: 'Submit',
  next: 'Next batch',
  again: 'Bake again',
  learnHow: 'Learn how',
  learnMore: 'Learn more',
  turn: 'Next',
  back: 'Back',
  play: 'Play',
  close: 'Close the lesson',
} as const

/** BK-61: the bench's pieces in words. */
export const PILE_NAME: Readonly<Record<PileId, string>> = {
  '1/2': 'half a cup',
  '1/3': 'a third of a cup',
  '1/4': 'a quarter of a cup, also said a fourth',
  '1/8': 'one eighth of a cup',
  '+': 'plus',
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']

/** BK-61: an amount of flour in words. */
export function inWords(amount: Fraction): string {
  const { n, d } = amount
  if (d === 1) return n === 1 ? 'one cup' : `${COUNT[n] ?? String(n)} cups`
  if (d === 2 && n === 1) return 'half a cup'
  if (d === 8) return `${COUNT[n] ?? String(n)} ${n === 1 ? 'eighth' : 'eighths'} of a cup`
  const part = d === 3 ? 'third' : 'quarter'
  return n === 1 ? `a ${part} of a cup` : `${COUNT[n] ?? String(n)} ${part}s of a cup`
}

/** BK-61: the same while a finger holds it. Quarters are said both ways. */
export function heldWords(amount: Fraction): string {
  const words = inWords(amount)
  if (amount.d !== 4) return words
  return `${words}, also said ${amount.n === 1 ? 'a fourth' : `${COUNT[amount.n] ?? String(amount.n)} fourths`}`
}

/** What a screen reader reads for the things on the bench, the board and the wall (GF-31). */
export const NAME = {
  recipe: (amount: Fraction) => `The recipe needs ${inWords(amount)}`,
  card: (pile: PileId) => `Card: ${PILE_NAME[pile]}`,
  slot: 'Empty space',
  gap: 'Put the plus here',
} as const

export interface LessonPage {
  readonly head: string
  /** `{1/6}` is set as a stacked fraction, `*word*` in bold. */
  readonly text: string
}

/** BK-133 and BK-135: the two lessons, Learn how and Learn more. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'What the bottom number means',
      text: '6 equal scoops fill this cup. So 1 scoop is {1/6} of the cup.',
    },
    {
      head: 'More parts, smaller parts',
      text: 'If it takes more scoops to fill the cup, each scoop is smaller.',
    },
    {
      head: 'Add scoops to reach the line',
      text: 'Add {1/6} scoops until you reach the line. 3 scoops make {3/6}.',
    },
    {
      head: 'Same amount, two names',
      text: '{3/6} and {1/2} reach the same line. They are the same amount.',
    },
  ],
  [
    {
      head: 'Names for the two numbers',
      text: 'The *numerator* counts the parts you have. The *denominator* tells how many equal parts make the whole.',
    },
    {
      head: 'A fraction is a division',
      text: 'Share 1 loaf among 5 plates. Each plate gets 1 ÷ 5, or {1/5} of the loaf. The answer to a division is the *quotient*.',
    },
    {
      head: 'Adding with the same denominator',
      text: '{1/5} and {2/5} both have the denominator 5. That is a *common* *denominator*. Add the numerators: 1 + 2 = 3. The answer is the *sum*.',
    },
    {
      head: "Sometimes it's written like this",
      text: 'You may see any of these. They all mean the same amount.',
    },
  ],
]

/** The words drawn into the lessons' pictures. */
export const LESSON_WORDS = [
  '1 scoop',
  '6 fill the cup',
  'numerator',
  '3 parts full',
  'denominator',
  '5 equal parts',
  'quotient',
  'common denominator',
  'sum',
  'one fourth',
  'one quarter',
] as const

/** A lesson page as a screen reader reads it. */
export function plain(page: LessonPage): string {
  // "1.02^12" is read as "1.02 to the power of 12".
  const words = page.text.replace(/\^\(?([\w./]+)\)?/g, ' to the power of $1')
  return `${page.head}. ${words.replace(/[{}*]/g, '')}`
}

export const ALL_COPY: readonly string[] = [
  OPENING,
  JUG_FULL,
  ...Object.values(RESULT),
  OTHER_MEASURE,
  ANOTHER_MEASURE,
  ...Object.values(LABEL),
  ...Object.values(PILE_NAME),
  ...LESSONS.flat().map(plain),
  ...LESSON_WORDS,
  NAME.slot,
  NAME.gap,
  ...(Object.keys(PILE_NAME) as PileId[]).map((pile) => NAME.card(pile)),
  ...ALL_ROUNDS.flatMap(({ amount: a }) => [inWords(a), heldWords(a), NAME.recipe(a)]),
]
