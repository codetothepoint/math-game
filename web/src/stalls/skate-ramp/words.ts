// specs/stalls/w04-skate-ramp.md §3 and §5: every word Skate Ramp shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { forgotRock, offBy, steepOf, wedge, type Job, type Mystery, type Work } from './rounds.ts'

const MINUS = '−'
/** EU-06. */
export const deg = (n: number): string => `${String(n)}°`

/** SK-30: the job itself, which stays there until Submit. */
const stack = (n: number): string => `Stack wedges to make the ramp exactly ${deg(n)} steep.`
const rocky = (n: number): string => `Build on the rock. Make the ramp exactly ${deg(n)} steep.`
const secret = (n: number): string =>
  `One wedge has no number. Make the ramp exactly ${deg(n)} steep.`
const both = (n: number): string =>
  `Build on the rock. One wedge has no number. Make exactly ${deg(n)}.`
const SHARE = 'Use every wedge. Make each ramp as steep as its card says.'
export function openingOf({ needs, rock, mystery }: Job): string {
  const n = needs[0] ?? 0
  if (needs.length > 1) return SHARE
  return mystery ? (rock ? both(n) : secret(n)) : rock ? rocky(n) : stack(n)
}
/** Those of the first rounds, as the spec has them. */
export const OPENING = stack(50)
export const OPENINGS = {
  rock: rocky(70),
  mystery: secret(65),
  both: both(80),
  two: SHARE,
} as const
/** SK-05. */
export const OVER = 'That goes past straight up. Take one off first.'
/** SK-07, SK-18. */
export const GO = 'Try the jump'
export const CHANGE = 'Change it'

/** SK-31: what is on the screen. */
export const LABELS = {
  wedges: 'Wedges',
  some: 'Not all get used',
  rock: 'Rock',
  drag: 'Drag wedges here',
  land: 'Land here',
  needs: 'The jump needs',
  left: 'Left ramp needs',
  right: 'Right ramp needs',
  yours: 'Your ramp',
  nothing: 'nothing yet',
  need: 'Needs',
  made: 'Yours',
  counts: 'The rock counts too',
  low: 'is too low',
  steep: 'is too steep',
  mystery: 'The ? wedge',
} as const
/** SK-22, SK-23: what the wedge with no number makes with the others. */
export const CLUE = {
  90: ['These two make', 'a square corner: 90°'],
  180: ['These two make', 'a straight edge: 180°'],
  more: ['These three make', 'a straight edge: 180°'],
} as const
export const clueOf = ({ whole, known }: Mystery): readonly [string, string] =>
  CLUE[known.length > 1 ? 'more' : whole]

// ── the result (SK §3) ──
export const RESULT = {
  right: 'Yes. Right onto the roof.',
  low: 'Not yet. The ramp is too low. The jump ended in the hay.',
  steep: 'Not yet. The ramp is too steep. The jump went up, but not across.',
  both: 'Yes. Both land on the roof.',
  leftLow: 'Not yet. The left ramp is too low and the right one is too steep.',
  leftSteep: 'Not yet. The left ramp is too steep and the right one is too low.',
} as const
export function lineOf(j: Job, w: Work): string {
  const [off = 0] = offBy(j, w)
  if (j.needs.length > 1)
    return off === 0 ? RESULT.both : off < 0 ? RESULT.leftLow : RESULT.leftSteep
  return off === 0 ? RESULT.right : off < 0 ? RESULT.low : RESULT.steep
}

/** What is on a ramp, in the order it lies there: "25° + 33°". The wedge with no number keeps its "?" until it is told. */
export function sumOf(j: Job, w: Work, ramp: number, told = false): string {
  const wedges = (w.piles[ramp] ?? []).map((i) =>
    j.mystery?.i === i && !told ? '?' : deg(wedge(j, i)),
  )
  return [...(j.rock ? [deg(j.rock)] : []), ...wedges].join(' + ')
}
/** SK-15, SK-16: what that comes to, or in words how it stands to what is needed where the "?" isn't told. */
export function totalOf(j: Job, w: Work, ramp: number): string {
  const [s, off] = [steepOf(j, w)[ramp] ?? 0, offBy(j, w)[ramp] ?? 0]
  const hidden = j.mystery !== null && (w.piles[ramp] ?? []).includes(j.mystery.i)
  if (off && hidden) return off < 0 ? LABELS.low : LABELS.steep
  return `= ${deg(s)}`
}
/** SK-15: what stands at the end of the line up the ramp's face. Where the "?" isn't told it has no number. */
export const yoursOf = (j: Job, w: Work, ramp: number): string =>
  offBy(j, w)[ramp] && j.mystery && (w.piles[ramp] ?? []).includes(j.mystery.i)
    ? LABELS.made
    : `${LABELS.made} ${deg(steepOf(j, w)[ramp] ?? 0)}`
/** SK-16: how the mystery is worked out, or what there is to work out. */
export const clueSum = ({ whole, known }: Mystery, value: number, told: boolean): string =>
  told
    ? `${deg(whole)} ${MINUS} ${known.map(deg).join(` ${MINUS} `)} = ${deg(value)}`
    : `${known.map(deg).join(' + ')} + ? = ${deg(whole)}`

// ── for a screen reader, and the keys ──
const side = (j: Job, ramp: number): string =>
  j.needs.length < 2 ? 'the ramp' : ramp ? 'the right ramp' : 'the left ramp'
const called = (j: Job, i: number): string =>
  j.mystery?.i === i ? 'wedge with no number' : `${String(wedge(j, i))} degree wedge`
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const spokenSum = (j: Job, w: Work, ramp: number): string => {
  const on = (w.piles[ramp] ?? []).map((i) =>
    j.mystery?.i === i ? 'the wedge with no number' : String(wedge(j, i)),
  )
  const all = [...(j.rock ? [`a rock of ${String(j.rock)}`] : []), ...on]
  return all.length ? all.join(' plus ') : 'nothing'
}
export const NAME = {
  job(j: Job): string {
    const wedges = `The wedges are ${listed(
      j.rack.map((v, i) => (j.mystery?.i === i ? 'one with no number' : String(v))),
    )} degrees.`
    const needs = j.needs.map((n, k) => `${capital(side(j, k))} needs ${String(n)} degrees.`)
    const rock = j.rock ? `The rock is ${String(j.rock)} degrees.` : ''
    const clue = j.mystery
      ? `The wedge with no number and ${listed(j.mystery.known.map(String))} degrees make ${
          j.mystery.whole === 90 ? 'a square corner, 90' : 'a straight edge, 180'
        } degrees.`
      : ''
    return [...needs, rock, wedges, clue].filter(Boolean).join(' ')
  },
  put: (j: Job, i: number) => `Put the ${called(j, i)} on the ramp`,
  pick: (j: Job, i: number) => `Pick the ${called(j, i)}`,
  take: (j: Job, i: number) => `Take the ${called(j, i)} off`,
  onto: (j: Job, i: number, ramp: number) => `Put the ${called(j, i)} on ${side(j, ramp)}`,
  picked: (j: Job, i: number) => `The ${called(j, i)} is picked. Now pick a ramp.`,
  now: (j: Job, w: Work) =>
    j.needs.map((_, k) => `On ${side(j, k)}: ${spokenSum(j, w, k)}.`).join(' '),
  end: (j: Job, w: Work) =>
    [
      ...j.needs.map((n, k) => {
        const off = offBy(j, w)[k] ?? 0
        const how = off === 0 ? 'exactly right' : off < 0 ? 'too low' : 'too steep'
        return `${capital(side(j, k))} needs ${String(n)} degrees and is ${how}.`
      }),
      ...(forgotRock(j, w) ? [`${LABELS.counts}.`] : []),
    ].join(' '),
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'Side by side', text: 'Two slices, points together. 40° and 30° make 70°.' },
    {
      head: 'The missing slice',
      text: 'You need 70° and have 40°. What’s missing is 70 − 40 = 30.',
    },
    {
      head: 'A square corner',
      text: 'A square corner is 90°. One slice is 50°, so the other is 90 − 50 = 40.',
    },
    {
      head: 'A straight edge',
      text: 'A straight edge is 180°. One slice is 130°, so the other is 180 − 130 = 50.',
    },
  ],
  [
    {
      head: 'A whole turn',
      text: 'All the way round is 360 *degrees*. A quarter of it is 90°, a *right* *angle*.',
    },
    {
      head: 'Two long names',
      text: 'Two angles that make 90° are *complementary*. Two that make 180° are *supplementary*.',
    },
    {
      head: 'A letter for it',
      text: 'Sometimes the missing angle is a letter: 50 + n = 90. So n is 40.',
    },
  ],
]

const chip = (words: string): Bit => ({ chip: words, fill: '#ffd766', ink: '#2b2230' })
const footFor = (n: number): readonly Bit[] => [
  'Your jump needs ',
  chip(deg(n)),
  '. How much steeper is that than a 5° ramp?',
]
/** SK-34: what the page has to do with this round. */
export const footOf = ({ needs }: Job): readonly Bit[] => footFor(needs[0] ?? 0)
/** SK-34, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Do real ramps have to be that exact?',
  panels: [
    {
      head: 'Wheels go gently',
      text: 'In the U.S., a new wheelchair ramp may rise 1 foot for every 12 feet along. That’s under 5°.',
    },
    {
      head: 'Farthest isn’t highest',
      text: 'Shoot a ball at 30°, 45° and 60°. 45° goes the farthest, and 60° the highest.',
    },
    {
      head: 'A dog who rides',
      text: 'In 2015 Otto, a bulldog in Peru, rode his skateboard between the legs of 30 people.',
    },
  ],
  foot: footFor(50),
} as const
