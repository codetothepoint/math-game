// specs/stalls/w04-science-fair.md §3 and §5: every word Science Fair shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import type { Level } from '../shop/climb.ts'
import { listed, said, saidMixed } from '../shop/say.ts'
import { INCH, LETTERS, order, type Eighths, type Fair } from './rounds.ts'
import { lineOf, valueOf, type Slot, type Verdict, type Work } from './work.ts'

export const OPENING = 'You’re the judge. Measure every plant, then pin on the ribbon.'
export const OPENINGS: Readonly<Record<Level, string>> = {
  1: OPENING,
  2: 'You’re the judge. Measure every plant, then pin on both ribbons.',
  3: 'Measure. Put every letter on the line plot. Then pin the ribbon.',
  4: 'Measure, plot, pin the ribbon. How much taller is first than second?',
  5: 'The goat ate the ledger. Add up each team from the plot.',
}
const letter = (i: number): string => LETTERS[i] ?? ''
export const TEAM = ['red', 'blue'] as const
export const SAYS = {
  wins: (i: number) => `Yes. Plant ${letter(i)} wins the blue ribbon.`,
  height: (i: number) => `Not yet. Look at plant ${letter(i)} again.`,
  taller: 'Not yet. Another plant is taller.',
  plot: (i: number) => `Not yet. Look at ${letter(i)} on the plot.`,
  amount: 'Not yet. The winner is taller by another amount.',
  more: (team: number) => `Yes. The ${TEAM[team] ?? ''} team has more in all.`,
  total: (team: number) => `Not yet. Add up the ${TEAM[team] ?? ''} team again.`,
  team: 'Not yet. The other team has more in all.',
} as const
/** The same lines as the spec has them, each with a plant or a team in it. */
export const RESULT = {
  right: SAYS.wins(2),
  first: SAYS.wins(1),
  last: SAYS.wins(4),
  height: SAYS.height(1),
  taller: SAYS.taller,
  plot: SAYS.plot(3),
  amount: SAYS.amount,
  more: SAYS.more(0),
  blue: SAYS.more(1),
  total: SAYS.total(0),
  team: SAYS.team,
} as const
/** TE-13. */
export const CHANGE = 'Change it'

/** SN-21: what is written on the things. */
export const SIGN = {
  stand: 'Plants to judge',
  rule: 'Measure from the rim to the tip',
  here: 'Drag a plant here',
  inches: 'inches',
  ledger: 'Ledger',
  plant: 'Plant',
  done: 'Measured already',
  yours: 'Yours to measure',
  whole: 'Whole inches',
  parts: 'Parts of an inch',
  blue: ['Blue ribbon:', 'the tallest plant'],
  red: ['Red ribbon:', 'the second tallest'],
  /** Where the letters go on a plot, they are what gets it. */
  plotted: ['Blue ribbon:', 'the tallest plant’s letter'],
  gold: ['Gold ribbon:', 'the team with more inches in all'],
  brief: ['tallest plant', 'second tallest', 'more inches in all'],
  measure: 'Measure',
  plot: 'Line plot',
  title: 'How tall are our plants?',
  axis: 'Height in inches',
  tray: 'Drag each letter to its height',
  unknown: ['not measured', 'yet'],
  placed: 'Every letter is on the plot',
  won: ['The winner is', 'taller than second place'],
  team: ['Red team:', 'Blue team:'],
  all: 'in all',
  wrote: 'You wrote',
} as const

/** What stands after a height, or after a slot that is still empty: 3/4 inch, 1 inch, 1 1/2 inches. */
export const unitOf = (h: Eighths | null): string =>
  h !== null && h <= INCH ? 'inch' : SIGN.inches

/** A height as a fraction of an inch in its fewest parts. */
export function simplest(h: Eighths): readonly [n: number, d: number] {
  let [n, d] = [h, INCH]
  while (n % 2 === 0 && d > 1) [n, d] = [n / 2, d / 2]
  return [n, d]
}
export function tall(h: Eighths): string {
  const [n, d] = simplest(h)
  const words = d === 1 ? String(n) : saidMixed(n, d)
  return `${words} ${h === INCH ? 'inch' : h < INCH ? 'of an inch' : 'inches'}`
}
const slot = (s: Slot | null | undefined): string => {
  const h = valueOf(s)
  return h === null ? 'empty' : tall(h)
}
/** Who is in a team: "A and B", "D, E and F". */
export const teamOf = (f: Fair, team: number): string =>
  listed(LETTERS.slice(team ? f.red : 0, team ? f.heights.length : f.red))
/** What the card of each ribbon says: its name, and who it is for. */
/** The same beside a ribbon where there is hardly any room (SN-07). */
export const briefly = (f: Fair, r: number): readonly [string, string] => [
  '',
  f.level === 5 ? SIGN.brief[2] : SIGN.brief[r ? 1 : 0],
]
export const forWhom = (f: Fair, r: number): readonly [string, string] => {
  const [name = '', who = ''] =
    f.level === 5 ? SIGN.gold : r ? SIGN.red : f.plot === 'none' ? SIGN.blue : SIGN.plotted
  return [name, who]
}
const RIBBON = (f: Fair, r: number): string => forWhom(f, r).join(' ')
export const NAME = {
  job(f: Fair): string {
    const n = f.heights.length
    if (f.level === 5) {
      const team = (from: number, to: number): string =>
        listed(f.heights.slice(from, to).map((h, i) => `${letter(from + i)} over ${tall(h)}`))
      return `On the plot the red team has ${team(0, f.red)}. The blue team has ${team(f.red, n)}.`
    }
    const done = f.heights.slice(0, f.given).map((h, i) => `plant ${letter(i)} is ${tall(h)}`)
    const all = `There are ${String(n)} plants.`
    return done.length ? `${all} Measured already: ${listed(done)}.` : all
  },
  plant: (i: number) => `Bring plant ${letter(i)} to the ruler`,
  atRuler: (i: number, h: Eighths) => {
    // The marks past the last whole inch, for who can't see them: it is the measuring, not the name of it.
    const [w, p] = [Math.floor(h / INCH), h % INCH]
    const past = p ? ` and ${String(p)} small ${p === 1 ? 'mark' : 'marks'} more` : ''
    return `Plant ${letter(i)} is at the ruler. Its tip is at ${String(w)} ${w === 1 ? 'inch' : 'inches'}${past}. Each inch has 8 small marks.`
  },
  line: (i: number, h: Eighths | null, lit: boolean) =>
    `Plant ${letter(i)} in the ledger: ${h === null ? 'empty' : tall(h)}${lit ? ', being written' : ''}`,
  whole: (n: number) => `${String(n)} whole ${n === 1 ? 'inch' : 'inches'}`,
  part: (p: Eighths) => {
    const [n, d] = simplest(p)
    return `${said(n, d)} of an inch`
  },
  wrote: (i: number, s: Slot | null | undefined) => `Plant ${letter(i)}: ${slot(s)}.`,
  sum: (f: Fair, i: number, s: Slot | null | undefined) =>
    f.level === 4
      ? `How much taller the winner is than second place: ${slot(s)}`
      : `${SIGN.team[i] ?? ''} ${teamOf(f, i)}: ${slot(s)}${valueOf(s) === null ? '' : ' in all'}`,
  ribbon: RIBBON,
  held: (f: Fair, r: number) =>
    `${RIBBON(f, r)}. ${f.level === 5 ? 'Which team gets it?' : 'Which plant gets it?'}`,
  give: (f: Fair, r: number, i: number) =>
    `Give the ${f.level === 5 ? 'gold' : r === 0 ? 'blue' : 'red'} ribbon to ${f.level === 5 ? `the ${TEAM[i] ?? ''} team` : `plant ${letter(i)}`}`,
  given: (f: Fair, r: number, i: number) =>
    `${f.level === 5 ? `The ${TEAM[i] ?? ''} team` : `Plant ${letter(i)}`} has the ${f.level === 5 ? 'gold' : r === 0 ? 'blue' : 'red'} ribbon.`,
  home: 'It is back in its place.',
  letter: (i: number) => `Take the letter ${letter(i)} to the plot`,
  taken: (i: number) => `The letter ${letter(i)}. Over which mark?`,
  mark: (i: number, h: Eighths) => `Put ${letter(i)} over ${tall(h)}`,
  over: (i: number, h: Eighths) => `${letter(i)} is over ${tall(h)}.`,
  tab: { stand: SIGN.measure, plot: SIGN.plot },
  /** What came of it, for who can't see it. Where a height is off it is only said that it is, as on the screen. */
  end(f: Fair, m: Work, v: Verdict): string {
    if (v.how === 'height') return `Plant ${letter(v.i)} is not ${slot(m.lines[v.i])} tall.`
    if (v.how === 'plot')
      return `${letter(v.i)} is over ${tall(m.plot[v.i] ?? 0)}, and its line says ${tall(f.heights[v.i] ?? 0)}.`
    if (v.how === 'amount' || v.how === 'total')
      return `You wrote ${slot(m.sums[v.how === 'total' ? v.i : 0])}.`
    if (f.level === 5)
      return `${SIGN.team[0]} ${tall(f.sums[0] ?? 0)} in all. ${SIGN.team[1]} ${tall(f.sums[1] ?? 0)} in all.`
    return `${listed(order(f.heights).map((i) => `Plant ${letter(i)} is ${tall(f.heights[i] ?? 0)}`))}.`
  },
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Count the small marks',
      text: 'Each inch has 8 small parts. This pencil is 3 inches and 1 part more: 3 {1/8}.',
    },
    {
      head: 'Longer marks have short names',
      text: '2 of the 8 parts is {1/4}. 4 of them is {1/2}, and 6 is {3/4}.',
    },
    {
      head: 'Which is more?',
      text: '{1/2} is 4 of the parts and {5/8} is 5. So 3 {5/8} is longer.',
    },
  ],
  [
    {
      head: 'A line plot',
      text: 'A *line* *plot* has a mark for every thing you measured, over its number.',
    },
    {
      head: 'How far apart?',
      text: '3 {3/4} is 3 {6/8}. Take away 3 {1/8}, and {5/8} is left.',
    },
    { head: 'End to end', text: '{5/8} and {4/8} make {9/8}. That’s 1 whole inch and {1/8} more.' },
  ],
]

const chip = (words: string): Bit => ({ chip: words, fill: '#ffe07a', ink: '#2b2230' })
const line = (h: Eighths): string => {
  const [n, d] = simplest(h)
  const [w, p] = [Math.floor(n / d), n % d]
  return p ? `${w ? `${String(w)}\u2002` : ''}${String(p)}/${String(d)}` : String(w)
}
/** SN-25, TS-57: what the page has to do with this round: a height that is in the ledger already, by whoever wrote it. */
export function footOf(f: Fair, w: Work): readonly Bit[] {
  const i = f.level === 5 ? 0 : f.heights.findIndex((_, k) => lineOf(f, w, k))
  const h = f.level === 5 ? f.heights[0] : lineOf(f, w, i)
  if (!h) return REAL.foot
  return [
    i < f.given ? `Plant ${letter(i)} is ` : `You measured plant ${letter(i)} at `,
    chip(line(h)),
    ` ${unitOf(h)}. `,
    // Only a height that has no shorter name shows what they are good for.
    h % 2
      ? 'That’s why the eighths matter.'
      : 'Measure it again in a week to see how fast it grows.',
  ]
}
export const REAL = {
  title: 'Do scientists really measure seedlings?',
  panels: [
    {
      head: 'From the rim',
      text: 'Soil sinks when you water it. So measure from the rim of the pot, every time.',
    },
    {
      head: 'The fastest of all',
      text: 'Some bamboo grows up to 35 inches in one day. You could almost watch it.',
    },
    {
      head: 'The tallest sunflower',
      text: 'In 2025 a sunflower in Indiana reached 35 feet 9 inches.',
    },
  ],
  foot: ['Yours are a few inches tall. Measure again in a week to see how fast they grow.'],
} as const
