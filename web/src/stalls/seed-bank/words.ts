// specs/stalls/w09-seed-bank.md §3 to §6: every word the Seed Bank shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit, Chip } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { INK } from '../shop/world-09.ts'
import { bedsOf, partsOf, ruleText, type Bed, type Result } from './grow.ts'
import type { Card, Fix, Grow, Rule, Seed, Share } from './rounds.ts'
import { outcomeOf, type Beans, type Which, type Work } from './work.ts'

/** Before the rule, which is set beside it in its own colors (`goalOf`). */
export const OPENING = 'Grow beans by this rule:'
export const OPENINGS = { fix: 'This label isn’t true. Fix one number.' } as const
export const SECOND = {
  grow: 'Plant the start. Pick what every season does.',
  fix: 'Make it match what grew.',
} as const
/** The banner's first line, with the rule in it as text. */
export const openingOf = (round: Seed): string =>
  round.kind === 'grow' ? `${OPENING} ${ruleText(round.rule, round.turned)}` : OPENINGS.fix
export const secondOf = (round: Seed): string => SECOND[round.kind]
/** SB-01: a number that doesn't say yet which of the two it is. */
const plain = (words: string): Chip => ({ chip: words, fill: '#fff', ink: INK })
/** SB-01: the banner's first line with the rule's two numbers on chips that are alike. At level 5 it is on the label. */
export function goalOf(round: Seed): Bit[] {
  if (round.kind === 'fix') return [OPENINGS.fix]
  const { form, start, sign, by } = partsOf(round.rule)
  // It stays in one row, whatever else has to go on to the next.
  const between = (s: string): string => `\u00a0${s}\u00a0`
  const each: Bit[] = [
    plain(by),
    ...(form === 'power' ? [] : [between('×')]),
    chipOf(SIGN.seasons, 'times', form === 'power'),
  ]
  const rule = round.turned
    ? [...each, between(sign), plain(start)]
    : [plain(start), between(sign), ...each]
  return [`${OPENING} `, ...rule]
}

export const RESULT: Readonly<Record<Result, string>> = {
  right: 'Yes. It grew just as the label says.',
  start: 'Not yet. The label starts with another number.',
  seasons: 'Not yet. The start is right. Look at the seasons.',
  both: 'Not yet. Look at what each number does.',
  old: 'Not yet. The old plants are still there too.',
  labelRight: 'Yes. Now the label is true.',
  labelOff: 'Not yet. Your label would grow like this.',
}
/** What Chien says. Asked for work that isn't ready, it is the line for a round with nothing right in it. */
export function lineFor(round: Seed, work: Work): string {
  const nothing: Result = round.kind === 'grow' ? 'both' : 'labelOff'
  return RESULT[outcomeOf(round, work)?.result ?? nothing]
}

const SHARE: Readonly<Record<Share, string>> = {
  2: 'half',
  4: 'a quarter',
  5: 'a fifth',
  10: 'a tenth',
}
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
/** SB-03, SB-23, SB-24: what is on a card. */
export function cardText(card: Card): string {
  switch (card.what) {
    case 'turns':
      return `Each plant turns into ${String(card.n)}`
    case 'stays':
      return `Each plant stays and adds ${String(card.n)}`
    case 'patch':
      return `The whole patch gets ${String(card.n)} more`
    case 'come':
      return `${String(card.n)} more come up`
    case 'eat':
      return `Mice eat ${String(card.n)} of them`
    case 'moreShare':
      return `${capital(SHARE[card.of])} more come up`
    case 'eatShare':
      return `Mice eat ${SHARE[card.of]} of them`
    case 'leaveShare':
      return `Mice leave ${SHARE[card.of]}`
  }
}

/** What is drawn on the things in the room. */
export const SIGN = {
  plant: 'How many at the start? Tap to plant.',
  bags: 'How many at the start? Plant from the bags.',
  many: 'How many at the start?',
  then: 'And then, every season?',
  yours: 'Your patch',
  start: 'start',
  season: (k: number) => `season ${String(k)}`,
  rule: 'The rule',
  after: (seasons: number) => `after ${String(seasons)} seasons`,
  asked: 'By the rule',
  label: 'The label',
  tap: 'Tap a number',
  seasons: 'seasons',
  plants: 'plants',
  byLabel: 'By your label',
  grew: 'What grew',
  about: (bed: Bed) => `${bed.exact ? '' : 'about '}${bed.text}`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Where it starts',
      text: 'Before any day goes by there are 6. That is the start, wherever it stands.',
    },
    {
      head: 'The same more each day',
      text: '+ 7 × days means 7 more every day: 6, 13, 20.',
    },
    {
      head: 'The same times each day',
      text: '10 raised to the days means 10 times as many every day.',
    },
  ],
  [
    {
      head: 'The words for it',
      text: 'The fixed numbers in a rule are its *parameters*.',
    },
    {
      head: 'In a line',
      text: 'In a line one is the *start* and the other the *slope*.',
    },
    {
      head: 'In a power',
      text: 'In a power one is the start and the other the *growth* *factor*.',
    },
  ],
]
/** SB-32. */
export const REAL: {
  readonly head: string
  readonly pages: readonly LessonPage[]
  readonly last: string
} = {
  head: 'Do seeds really get saved?',
  pages: [
    {
      head: 'Kept cold and dry',
      text: 'Seed banks keep seeds of thousands of kinds of plants.',
    },
    {
      head: 'They get old',
      text: 'When too few still sprout, some are planted to make new ones.',
    },
    {
      head: 'Some wait a long time',
      text: 'Six date palms grew from seeds about 2,000 years old.',
    },
  ],
  last: 'A real bean plant makes many more than two. This gardener keeps only a few.',
}

const beans = (n: number): string => (n === 1 ? '1 bean' : `${String(n)} beans`)
const SAID = { '×': 'times', '+': 'plus', '−': 'minus' } as const
/** A rule as it is said: 3 times 2 to the power of the seasons; 3 plus 2 times the seasons; or `turned`. */
export function saidRule(rule: Rule, turned = false): string {
  const { form, start, sign, by } = partsOf(rule)
  const each = `${by} ${form === 'power' ? 'to the power of' : 'times'} the seasons`
  return turned ? `${each}, ${SAID[sign]} ${start}` : `${start} ${SAID[sign]} ${each}`
}
const row = (beds: readonly Bed[]): string => beds.map(SIGN.about).join(', ')
/** SB-41. */
export const NAME = {
  /** The bed is a slider: its name, and what it says it is at. */
  bed: 'Planted at the start',
  planted: (n: number) => (n === 0 ? 'nothing yet' : beans(n)),
  bag: (by: Beans) =>
    `${by > 0 ? 'Plant' : 'Take out'} ${Math.abs(by) === 10 ? 'ten beans' : 'one bean'}`,
  cards: 'What happens every season',
  card: cardText,
  /** The label's numbers by where they stand: which is the start is the player's to say. */
  number: (which: Which, n: number) =>
    `${which === 'start' ? 'First' : 'Second'} number on the label: ${String(n)}`,
  up: 'One more',
  down: 'One less',
} as const

const COUNT = ['no', 'one', 'two', 'three'] as const
const seasonsSaid = (n: number): string => COUNT[n] ?? String(n)
/** SB-25: what really grew, as far as it can be seen. */
function grewSaid(round: Fix): string {
  const beds = bedsOf(round.grew.start, round.grew.season, round.seasons)
  return round.covered
    ? `The first bed is under straw. After that there were ${row(beds.slice(1))}.`
    : `What grew: ${row(beds)}.`
}
const growTold = (round: Grow): string =>
  `The rule on the label is ${saidRule(round.rule, round.turned)}. It grows for ${seasonsSaid(round.seasons)} seasons.`
/** The job in words, for a screen reader: what the others see for themselves. */
export const told = (round: Seed): string =>
  round.kind === 'grow'
    ? growTold(round)
    : `The label says ${saidRule(round.label)}. ${grewSaid(round)}`
/** SB-41: both rows of numbers, heard before Chien's words. */
export function cameTo(round: Seed, work: Work): string {
  const came = outcomeOf(round, work)
  if (!came) return ''
  return round.kind === 'grow'
    ? `Your patch: ${row(came.mine)}. By the rule: ${row(came.asked)}.`
    : `By your label: ${row(came.mine)}. What grew: ${row(came.asked)}.`
}
