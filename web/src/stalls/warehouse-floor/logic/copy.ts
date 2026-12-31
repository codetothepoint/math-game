// specs/stalls/w04-warehouse-floor.md §4, §5: every line and label the stall shows, and every name a screen reader reads.
// Nothing is spoken. Never "wrong", never an exclamation mark (tier-adventure §3.6); a test reads them all through `ALL_COPY`.
import { isQuay, type Bay, type Part, type Side } from './bay.ts'
import { num } from './num.ts'
import { POOL } from './rounds.ts'

/** WF-30: the only instruction a round gives. */
export const OPENING = 'Help Shakuntala order tiles for this floor'
export const OPENING_QUAY = 'Help Shakuntala order tiles for this dock'
export const openingOf = (bay: Bay): string => (isQuay(bay) ? OPENING_QUAY : OPENING)

/** WF-12: a round laid again after a missed total opens with this instead. */
export const ADD_AGAIN = 'Add the parts again.'

export const RESULT = {
  right: "That's a floor.",
  both: 'Not yet. Too many here, too few there.',
  total: `Not yet. ${ADD_AGAIN}`,
} as const

const WORDS = [
  'One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen',
  'Sixteen Seventeen Eighteen Nineteen Twenty',
]
  .join(' ')
  .split(' ')
/** §4: the true number up to twenty; past that, only that it is more. */
const howMany = (n: number): string =>
  `${WORDS[n - 1] ?? 'More than twenty'} ${n === 1 ? 'tile' : 'tiles'}`
export const spare = (n: number): string => `Not yet. ${howMany(n)} too many.`
export const short = (n: number): string => `Not yet. ${howMany(n)} short.`

export const LABEL = {
  submit: 'Submit',
  next: 'Next floor',
  again: 'Lay it again',
  learnHow: 'Learn how',
  turn: 'Next',
  back: 'Back',
  play: 'Play',
  close: 'Close the lesson',
  /** WF-01: what the numbers along the outside of the bay count. */
  tiles: 'tiles',
  /** WF-02: on the frame, until there is a line. */
  pull: 'pull a string to split it',
  /** WF-18: beside a break. */
  shorter: 'drawn shorter',
} as const

/** CW-02, CW-09: what one click of each wheel counts, the largest first. */
export const WHEEL = [
  { place: 'ten thousands', counts: 'wagons of ten stacks' },
  { place: 'thousands', counts: 'stacks of ten slabs' },
  { place: 'hundreds', counts: 'slabs' },
  { place: 'tens', counts: 'strips' },
  { place: 'ones', counts: 'single tiles' },
] as const

/** WF-13: a part's rows, shown after a miss. */
export const rowsLine = ({ w, h }: Part): string =>
  `${num(h)} ${h === 1 ? 'row' : 'rows'} of ${num(w)}`

const tiles = (n: number): string => `${num(n)} ${n === 1 ? 'tile' : 'tiles'}`
/** WF-43: names for a screen reader. */
export const NAME = {
  bay: ({ across, down }: Bay) =>
    `${isQuay({ across, down }) ? 'The dock' : 'The bay'}: ${num(across)} across, ${num(down)} down`,
  frame: (side: Side, { across, down }: Bay) =>
    side === 'across'
      ? `Add a chalk line: ${num(across)} across`
      : `Add a chalk line: ${num(down)} down`,
  line: (side: Side, at: number, before: number, after: number) =>
    `Chalk line at ${num(at)} ${side}, between ${num(before)} and ${num(after)}`,
  less: 'Move the line one tile back',
  more: 'Move the line one tile on',
  wipe: 'Wipe the line off',
  part: ({ w, h }: Part, n: number) => `Part ${num(w)} × ${num(h)}: ${n ? tiles(n) : 'blank'}`,
  total: (n: number) => `The total: ${n ? tiles(n) : 'blank'}`,
  wheel: (place: string, counts: string, digit: number) => `${place}, ${counts}: ${String(digit)}`,
  number: tiles,
  laid: ({ w, h }: Part, missing: number, over: number) =>
    `${num(w)} × ${num(h)}: ${missing ? `${tiles(missing)} short` : over ? `${tiles(over)} too many` : 'full'}`,
} as const

export interface LessonPage {
  readonly head: string
  readonly text: string
}
/** WF-31: Learn how, in sheets of stamps. */
export const LESSON: readonly LessonPage[] = [
  { head: 'Rows and columns', text: '12 stamps in a row, 6 rows. That is 12 × 6 stamps.' },
  {
    head: "Tear it where it's easy",
    text: 'Tear it at 10. Now it is 60 and 12. Put them together: 72.',
  },
  {
    head: 'Tear both ways',
    text: 'Two tears make four pieces. 100 + 50 + 20 + 10 = 180.',
  },
  {
    head: 'Your own way',
    text: '90 + 90 = 180. Any tear works. Pick one that makes it easy.',
  },
]
export const plain = (page: LessonPage): string => `${page.head}. ${page.text}`

const some: Part = { x: 0, y: 0, w: 20, h: 1 }
export const ALL_COPY: readonly string[] = [
  OPENING,
  OPENING_QUAY,
  ADD_AGAIN,
  ...Object.values(RESULT),
  ...Array.from({ length: 30 }, (_, i) => [spare(i + 1), short(i + 1)]).flat(),
  ...Object.values(LABEL),
  ...LESSON.map(plain),
  rowsLine(some),
  rowsLine({ ...some, h: 4 }),
  rowsLine({ ...some, w: 7000, h: 4 }),
  ...POOL[1].flatMap((b) => [NAME.bay(b), NAME.frame('across', b), NAME.frame('down', b)]),
  NAME.bay({ across: 7346, down: 4 }),
  NAME.line('across', 20, 20, 3),
  NAME.line('across', 7000, 7000, 346),
  NAME.less,
  NAME.more,
  NAME.wipe,
  ...WHEEL.map((w) => NAME.wheel(w.place, w.counts, 3)),
  ...[0, 1, 80].map((n) => NAME.part({ ...some, h: 4 }, n)),
  ...[1, 12, 1200].map(NAME.number),
  ...[0, 1, 900].map(NAME.total),
  NAME.laid(some, 1, 0),
  NAME.laid(some, 0, 2),
  NAME.laid(some, 0, 0),
]
