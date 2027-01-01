// specs/stalls/w04-stained-glass.md §3 and §5: every word Stained Glass shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { TINT } from './glass.ts'
import { colorOf, cornerOf, EMPTY, foldsOf, N, type Fold, type Pane } from './panes.ts'
import { apart, halves, linesOf, pieceOf, windowOf, type Job, type Work } from './rounds.ts'

/** SW-30: the job itself, which stays there until the button is pressed. */
export const OPENING = 'Add your glass so both halves match, like in a mirror.'
export const OPENINGS = {
  2: 'Add your glass so both halves match across the fold line.',
  3: 'Turn the fold line, then make both halves match with your glass.',
  4: 'Tap a piece to turn it. Make both halves match.',
  5: 'Two fold lines. Make the window match across both of them.',
} as const
export function openingOf(j: Job): string {
  if (j.start !== null) return OPENINGS[3]
  if (two(j)) return OPENINGS[5]
  if (halves(j)) return OPENINGS[4]
  return j.folds[0] === 0 ? OPENING : OPENINGS[2]
}
/** SW-24: two lines at once. */
export const two = (j: Job): boolean => j.folds.length > 1
/** SW-07, SW-17. */
export const GO = 'Let the sun in'
export const CHANGE = 'Change it'
/** SW-31: what is on the screen. */
export const LABELS = {
  yours: 'Your glass',
  all: 'Use it all',
  drag: 'Drag it into the window',
  tap: 'Tap to turn. Drag into the window.',
  empty: 'Some places stay empty',
  line: 'Fold line',
  turn: 'Turn',
  one: 'Only one way to fold works',
  miss: 'These don’t match',
} as const
/** SW-03: said only where it is so. */
export const staysEmpty = (j: Job): boolean => j.full.filter((p) => p === EMPTY).length > 1
/** SW-16: no more than so many are marked after a miss. */
export const MARKED = 4
export const moreOf = (n: number): string => `and ${String(n)} more`
export const symmetry = (n: number): string =>
  `${String(n)} ${n === 1 ? 'line' : 'lines'} of symmetry`

// ── the result (SW §3) ──
export const RESULT = {
  right: 'Yes. Both halves match.',
  both: 'Yes. It matches across both lines.',
  pair: 'Not yet. 1 pair doesn’t match across the line.',
  pairs: 'Not yet. 3 pairs don’t match across the line.',
  fours: 'Not yet. 2 sets of four don’t match.',
} as const
/** What they all look like, with any number in them. */
export const SAYS =
  /^(Yes\. (Both halves match|It matches across both lines)|Not yet\. (1 pair doesn’t match across the line|\d+ pairs don’t match across the line|\d+ sets of four don’t match))\.$/
export function lineOf(j: Job, w: Work): string {
  const n = apart(j, w).length
  if (n === 0) return two(j) ? RESULT.both : RESULT.right
  // One set of four alone is never off: the other sets take each color by fours, and so does the whole window.
  const of = two(j) ? RESULT.fours : n === 1 ? RESULT.pair : RESULT.pairs
  return of.replace(/\d+/, String(n))
}

// ── for a screen reader, and the keys ──
const WAY: Readonly<Record<Fold, string>> = {
  0: 'upright',
  45: 'on a slant, from the bottom left to the top right',
  90: 'level',
  135: 'on a slant, from the top left to the bottom right',
}
const CORNER = ['top left', 'top right', 'bottom right', 'bottom left'] as const
const a = (word: string): string => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`
const spoken = (p: Pane): string => {
  if (p === EMPTY) return 'empty'
  const c = cornerOf(p)
  const color = TINT[colorOf(p)].name
  return c === null ? color : `half ${color}, ${CORNER[c] ?? ''}`
}
const piece = (p: Pane): string =>
  `${TINT[colorOf(p)].name} ${cornerOf(p) === null ? 'piece' : 'half pane'}`
const fills = (p: Pane): string => {
  const c = cornerOf(p)
  return c === null ? '' : ` It fills the ${CORNER[c] ?? ''}.`
}
const spot = (k: number): string =>
  `row ${String(Math.floor(k / N) + 1)}, column ${String((k % N) + 1)}`
const rows = (w: readonly Pane[]): string =>
  Array.from({ length: N }, (_, r) => {
    const row = w.slice(r * N, r * N + N)
    return `Row ${String(r + 1)}: ${row.map(spoken).join(', ')}.`
  }).join(' ')
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const lines = (all: readonly Fold[]): string =>
  all.length > 1 ? 'The fold lines are upright and level.' : `The fold line is ${WAY[all[0] ?? 0]}.`
export const NAME = {
  job: (j: Job, w: Work) =>
    `${lines(linesOf(j, w))} ${rows(windowOf(j, w))} Your glass: ${j.hand.map((p) => piece(p)).join(', ')}.${staysEmpty(j) ? ` ${LABELS.empty}.` : ''}${j.start === null ? '' : ` ${LABELS.one}.`}`,
  pick: (j: Job, w: Work, i: number) => `Pick ${a(piece(pieceOf(j, w, i)))}`,
  turn: (j: Job, w: Work, i: number) => {
    const p = pieceOf(j, w, i)
    return `Turn ${a(piece(p))}.${fills(p)}`
  },
  back: (j: Job, w: Work, i: number) => `Put the ${piece(pieceOf(j, w, i))} back on the tray`,
  put: (k: number) => `Put it in ${spot(k)}`,
  take: (j: Job, w: Work, i: number, k: number) =>
    `Take the ${piece(pieceOf(j, w, i))} out of ${spot(k)}`,
  turnAt: (j: Job, w: Work, i: number, k: number) => {
    const p = pieceOf(j, w, i)
    return `Turn the ${piece(p)} in ${spot(k)}.${fills(p)}`
  },
  line: (f: Fold) => `Turn the fold line. It is ${WAY[f]}`,
  isNow: (f: Fold) => `The fold line is ${WAY[f]}.`,
  picked: (j: Job, w: Work, i: number) => {
    const p = pieceOf(j, w, i)
    return `${capital(piece(p))} picked.${fills(p)} Now pick a place.`
  },
  placed: (j: Job, w: Work, i: number) => {
    const k = w.at[i] ?? null
    return k === null
      ? `${capital(piece(pieceOf(j, w, i)))} on the tray.`
      : `${capital(piece(pieceOf(j, w, i)))} in ${spot(k)}.`
  },
  end(j: Job, w: Work): string {
    const bad = apart(j, w)
    const made = windowOf(j, w)
    if (!bad.length)
      return `It is ${j.name.replace(/^[AT]/, (c) => c.toLowerCase())}, with ${symmetry(foldsOf(made).length)}.`
    const more = bad.length - MARKED
    return (
      bad
        .slice(0, MARKED)
        .map(
          (set) =>
            `${set.map((k) => `${capital(spot(k))}: ${spoken(made[k] ?? EMPTY)}`).join('. ')}. These don’t match.`,
        )
        .join(' ') + (more > 0 ? ` ${capital(moreOf(more))}.` : '')
    )
  },
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Fold it shut',
      text: 'Fold it along the line. When both halves land on each other, they match.',
    },
    {
      head: 'Just as far',
      text: 'A pane’s match is across the line, and just as far from it.',
    },
    {
      head: 'On a slant',
      text: 'A slanted line works too. A pane that is on the line matches itself.',
    },
    {
      head: 'Half panes flip',
      text: 'The match of a half pane points the other way, like your hand in a mirror.',
    },
  ],
  [
    {
      head: 'Its real name',
      text: 'A fold line that makes both halves match is a *line* of *symmetry*.',
    },
    {
      head: 'How many lines',
      text: 'A square has 4 lines of symmetry. A long rectangle has only 2.',
    },
    {
      head: 'None at all',
      text: 'Some shapes have none. However you fold an S, the halves don’t match.',
    },
  ],
]

const chip = (words: string): Bit => ({ chip: words, fill: '#ffd766', ink: '#2b2230' })
const footFor = (n: number): readonly Bit[] => [
  'Your window has ',
  chip(`${String(n)} fold ${n === 1 ? 'line' : 'lines'}`),
  '. How many could a round one have?',
]
/** SW-34: what the page has to do with this round. */
export const footOf = (j: Job): readonly Bit[] => footFor(two(j) ? 2 : 1)
/** SW-34, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Do real windows match like this?',
  panels: [
    {
      head: 'Roses of glass',
      text: 'The north rose window of Notre-Dame in Paris has rings of 16 and 32 pictures round its middle.',
    },
    {
      head: 'Drawn, cut, and joined',
      text: 'Glass is cut to fit a drawing called a cartoon. Strips of lead hold the pieces together.',
    },
    {
      head: 'Mirrors do it too',
      text: 'A kaleidoscope’s mirrors make bits of glass match. David Brewster invented it in 1816.',
    },
  ],
  foot: footFor(1),
} as const
