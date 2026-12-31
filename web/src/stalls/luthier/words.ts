// specs/stalls/w09-luthier.md §3 to §6: every word the Luthier shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { spoken as spokenBits, type Bit } from '../shop/board.ts'
import { chipOf } from '../shop/hollow.ts'
import { judge, type Outcome, type Work } from './fit.ts'
import { marksOf, plain, power, reading, said, spoken, CM, type Length } from './lengths.ts'
import type { FretRound, LuthierRound, Square } from './rounds.ts'

/** The banner's first line, with its number on gold (HS-01, HS-02). */
export function goalLine(r: LuthierRound): readonly Bit[] {
  if (r.kind === 'tray') return ['Pick a diamond, then fill the slot.']
  const goal = chipOf(goalIn(r), 'goal')
  if (r.kind === 'frets')
    return [
      r.goal === 'half' ? 'Which jumps land exactly ' : 'Which jumps leave exactly ',
      goal,
      '?',
    ]
  return ['Fill the ', goal, r.level === 3 ? ' slot, if you can.' : ' slot exactly.']
}
export const openingOf = (r: LuthierRound): string => spokenBits(goalLine(r))
/** The goal as the banner says it, in gold (HS-02). At level 4 only the slot has it. */
export function goalIn(r: LuthierRound): string {
  if (r.kind === 'frets') return r.goal === 'half' ? 'halfway' : 'a quarter'
  return `${String(r.slot)} cm`
}
const SECOND: Readonly<Record<LuthierRound['level'], string>> = {
  1: 'The diamond stays. Add one piece or more.',
  2: 'The diamond stays. Add one piece or more.',
  3: 'Or say that it can’t be done.',
  4: 'Some diamonds are a whole number wide.',
  5: 'Jumps divide the string. Halfway is ÷ 2.',
}
const QUARTER = 'Jumps divide the string. A quarter: ÷ 4.'
/** What the shop opens with, under the goal (LU-01). */
export const OPENING = SECOND[1]
export const secondOf = (r: LuthierRound): string =>
  r.kind === 'frets' && r.goal === 'quarter' ? QUARTER : SECOND[r.level]

export const RESULT = {
  exact: 'Yes. The roots cancel, so it fits exactly.',
  near: 'Not yet. So close, but never exact.',
  long: 'Not yet. That sticks out.',
  short: 'Not yet. That leaves a gap.',
  cant: 'Yes. No set of these can cancel the root.',
  can: 'Not yet. There is a way to cancel the root.',
  rootTwo: 'Yes. Root 2 times root 2 is exactly 2.',
  diamond: 'Yes. That diamond is a whole number wide.',
  lands: 'Yes. The parts of 12 add up to a whole.',
  before: 'Not yet. That lands short of the middle.',
  past: 'Not yet. That goes past the middle.',
  beforeMark: 'Not yet. That lands short of the mark.',
  pastMark: 'Not yet. That goes past the mark.',
} as const
export function lineFor(r: LuthierRound, work: Work): string {
  const { verdict } = judge(r, work)
  if (r.kind === 'frets' && r.goal === 'quarter' && verdict === 'before') return RESULT.beforeMark
  if (r.kind === 'frets' && r.goal === 'quarter' && verdict === 'past') return RESULT.pastMark
  if (r.kind === 'tray' && work.kind === 'tray' && verdict === 'exact')
    return r.squares[work.square ?? -1]?.n === 2 ? RESULT.rootTwo : RESULT.diamond
  return RESULT[verdict]
}

/** What is written on the things in the shop. */
export const SIGN = {
  cant: 'Can’t be done',
  goal: 'goal',
  /** LU-02: under a length with a root in it: "about 0.59". */
  about: (x: Length) => said(reading(x, 2)),
  /** LU-25: what a jump divides the string by, and the same as it stands under it. */
  divides: (frets: number) => said(power(frets, 2)),
  by: (frets: number) => `÷ ${SIGN.divides(frets)}`,
  /** LU-01: at the end of the ruler. */
  unit: 'cm',
  /** LU-24: over the squares, and before the length under each. In a low tray the first says both. */
  corner: 'each goes in on its corner',
  side: 'side',
  sides: 'side shown, goes in on its corner',
  shown: 'side shown,',
  goes: 'goes in on its corner',
  frets: (n: number) => `${String(n)} ${n === 1 ? 'fret' : 'frets'}`,
  /** LU-25: the places of the jumps, before they are picked. */
  jumps: ['1st', '2nd', '3rd'],
  /** LU-10: at the lens where it fits, in two rows. */
  fits: (slot: number): readonly string[] => ['exactly', `${String(slot)} cm`],
  lands: (r: FretRound): readonly string[] => ['exactly', goalIn(r)],
  /** LU-25: at the gold mark: past it a quarter of the string is left, which is the part that sounds. */
  mark: (r: FretRound): string => (r.goal === 'half' ? 'halfway' : 'a quarter left'),
  out: (note: string): readonly string[] =>
    note.split(note.startsWith('about') ? / (?=cm )/ : / (?=too )/),
  off: (frets: number): readonly string[] => [
    SIGN.frets(Math.abs(frets)),
    frets < 0 ? 'short' : 'past',
  ],
} as const

/** LU-30, LU-31: Learn how, and Learn more. `√2` is set with its bar, and `1/3` as a fraction. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Two kinds of number',
      text: 'The side is 1. Straight across is √2, which no fraction can be.',
    },
    { head: 'Add a fraction', text: 'Add any fraction to √2 and it still isn’t one.' },
    { head: 'Take it away again', text: 'Only another √2, taken away, gets rid of it.' },
  ],
  [
    {
      head: 'The words for it',
      text: 'Fractions are *rational* numbers. √2 and π are *irrational*.',
    },
    {
      head: 'Closed',
      text: 'Add or multiply two rationals and you get a rational. They are *closed*.',
    },
    {
      head: 'Mixed',
      text: 'A rational plus an irrational is irrational. Two irrationals can go either way.',
    },
  ],
]
/** LU-32. */
export const REAL: {
  readonly head: string
  readonly pictures: readonly LessonPage[]
  readonly last: string
} = {
  head: 'Are guitars really irrational?',
  pictures: [
    {
      head: 'Every fret is a share',
      text: 'Each fret divides the string by the same number, a twelfth root of 2.',
    },
    { head: 'One lands exactly', text: 'The twelfth is exactly halfway along the string.' },
    {
      head: 'The rest never do',
      text: 'No fret before it lands on an exact fraction of the string.',
    },
  ],
  last: 'So makers cut as close as they can. No ruler has a mark for it.',
}

const cm = (x: Length): string =>
  x.r === 0 && x.a < CM
    ? `${spoken(marksOf(x))} of a centimeter`
    : `${spoken(marksOf(x))} centimeter${x.r === 0 && x.a === CM ? '' : 's'}`
const long = (x: Length): string => `${cm(x)}${x.r ? `, ${said(reading(x, 2))}` : ''}`
const sideWords = (s: Square): string => (s.root ? `root ${String(s.n)}` : String(s.n))
const INSIDE = { true: 'in the slot', false: 'on the rack' } as const
/** LU-41: the accessible names. A piece, a square and a card are buttons that say what they are and whether they are in. */
export const NAME = {
  piece: (r: LuthierRound, work: Work, i: number): string => {
    const piece = r.kind === 'frets' ? undefined : r.rack[i]
    return piece ? `Piece, ${long(piece)}, ${INSIDE[`${work.placed.includes(i)}`]}` : ''
  },
  square: (r: LuthierRound, work: Work, i: number): string => {
    const square = r.kind === 'tray' ? r.squares[i] : undefined
    if (!square) return ''
    // LU-24: not how wide it is, since that is what to find.
    return work.kind === 'tray' && work.square === i
      ? `Diamond from the square with side ${sideWords(square)}, in the slot`
      : `Square with side ${sideWords(square)}, in the tray`
  },
  card: (r: LuthierRound, work: Work, i: number): string => {
    const frets = r.kind === 'frets' ? r.cards[i] : undefined
    if (frets === undefined) return ''
    const at = work.placed.indexOf(i)
    return (
      `Jump of ${SIGN.frets(frets)}, divides the string by 2 to the ${String(frets)} twelfths, ` +
      `${SIGN.divides(frets)}, ${at < 0 ? 'not picked' : `jump ${String(at + 1)}`}`
    )
  },
  cant: SIGN.cant,
  /** LU-03: what has just gone back. */
  tooLong: 'That would stick out too far.',
  full: 'Every jump is picked.',
} as const

const listed = (all: readonly string[]): string => all.join('; ')
/** What the job is, for a screen reader, after the banner's two lines. */
export function told(r: LuthierRound): string {
  if (r.kind === 'frets')
    return (
      `Pick ${String(r.jumps)} jumps that divide the string by ${r.goal === 'half' ? '2' : '4'} together. ` +
      `The cards: ${listed(r.cards.map(SIGN.frets))}.`
    )
  const rack = `On the rack: ${listed(r.rack.map(long))}.`
  const slot = `The slot is ${cm(plain(r.slot * CM))} long.`
  return r.kind === 'slot'
    ? `${slot} The diamond in it is ${long(r.pearl)} wide. ${rack}`
    : `${slot} Squares with sides ${listed(r.squares.map(sideWords))}: each turns into a diamond as wide as its side times root 2. ${rack}`
}
/** LU-41: as the paper has it: "root 2 times root 2", and for a whole side "2 times root 2". */
const diamondWords = (s: Square): string => `${sideWords(s)} times root 2`
const sumWords = (r: LuthierRound, work: Work): string => {
  const parts = r.kind === 'frets' ? [] : work.placed.map((i) => r.rack[i] ?? plain(0))
  const pieces = parts.map((p) => spoken(marksOf(p)))
  const square =
    r.kind === 'tray' && work.kind === 'tray' ? r.squares[work.square ?? -1] : undefined
  const diamond = r.kind === 'slot' ? spoken(marksOf(r.pearl)) : square && diamondWords(square)
  return [...(diamond ? [diamond] : []), ...pieces].join(', plus ')
}
/** LU-41: the exact sum in words, and how far out it is. */
export function cameTo(r: LuthierRound, work: Work): string {
  const o: Outcome = judge(r, work)
  if (o.kind === 'frets') {
    const jumps = r.kind === 'frets' ? work.placed.map((i) => r.cards[i] ?? 0) : []
    const frets = jumps.reduce((a, b) => a + b, 0)
    const by = o.came ? said(o.came) : ''
    const off =
      o.off === 0
        ? 'exactly on the mark'
        : `${SIGN.frets(Math.abs(o.off))} ${o.off < 0 ? 'short of' : 'past'} the mark`
    return `${jumps.join(' plus ')} is ${String(frets)} twelfths. That divides the string by ${by}, ${off}.`
  }
  if (o.verdict === 'cant') return 'It can’t be done with these pieces.'
  if (o.verdict === 'can') return 'The slot is still open.'
  const comes = o.cameMarks ? `exactly ${spoken(o.cameMarks)}` : o.came ? said(o.came) : ''
  const out = o.note ? `, ${o.note.replace('cm', 'centimeters')}` : ''
  return `${sumWords(r, work)}, comes to ${comes}${out}.`
}
