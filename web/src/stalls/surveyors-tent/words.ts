// specs/stalls/w04-surveyors-tent.md §3 and §5: every word Surveyor's Tent shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { listed } from '../shop/say.ts'
import { TITLE } from './landmarks.ts'
import type { Find, Kind, Slip, Verdict, Work } from './rounds.ts'

export const OPENING = 'Dig up the chest where the strings cross'
export const OPENINGS = {
  dig: OPENING,
  both: 'Pick one number for each string. Then dig up both chests.',
  write: 'Tell the mole where to dig. Write two directions.',
  mixed: 'Dig up chest 1. Tell the mole where chest 2 is.',
} as const
export const RESULT = {
  right: 'Yes. There it is.',
  both: 'Yes. Both chests.',
  write: 'Yes. The mole found it.',
  mixed: 'Yes. One for you, one for the mole.',
} as const
export const CHANGE = 'Change it'
export const DIG = 'Dig'
export const THERE = 'Dig there'
/** Where one press digs up two chests. */
export const BOTH = 'Dig both'

/** SV-23: what is on the card. */
export const CARD = {
  point: 'Point each string this way:',
  both: 'Way to each chest:',
  /** The same, beside the chests, where there is no room for more. */
  way: 'Way to:',
  write: 'The chest is this way from:',
  buried: 'Chest 1 is buried:',
  mole: 'Chest 2, for the mole:',
  foot: ['Count from North,', 'the way a clock goes'],
  spot: 'Two directions, one spot.',
  yours: 'yours',
  list: 'should be',
  shut: 'blocked',
  done: 'done',
  blank: '?°',
} as const
export const WHERE = 'Where?'
/** SV-03: what one small mark of the compass counts. */
export const small = (step: number): string => `Small marks: ${String(step)}°`

const low = (k: Kind): string => TITLE[k].toLowerCase()
const deg = (d: number): string => `${String(d)}°`
const WAY: Readonly<Record<Slip, string>> = {
  opposite: 'That is the opposite way.',
  counter: 'Count from North, the way a clock goes.',
  less: 'Turn it farther.',
  more: 'Turn it back.',
  list: 'That isn’t on its list.',
}
const NEAR: Readonly<Record<Slip, string>> = {
  ...WAY,
  less: 'Turn it a little farther.',
  more: 'Turn it back a little.',
}
/** SV-10, SV-17, SV-18: what the keeper says in the end. */
export function lineOf(f: Find, v: Verdict): string {
  if (v.right) return RESULT[f.job === 'dig' ? 'right' : f.job]
  const first = f.job !== 'dig' && v.found.some(Boolean) ? 'Not yet. One chest. ' : 'Not yet. '
  const { what } = v
  const who = low(f.marks[v.mark]?.kind ?? 'oak')
  if (what.is !== 'points')
    return what.is === 'unused'
      ? `${first}Pull the ${who} string too.`
      : `${first}The ${who} string has another number.`
  const way = (what.near ? NEAR : WAY)[what.slip]
  return what.wrote
    ? `${first}You wrote ${deg(what.deg)} from the ${who}. ${way}`
    : `${first}The ${who} string points to ${deg(what.deg)}. ${way}`
}

export const NAME = {
  on: (k: Kind, by: number) => `Turn the ${low(k)} string on ${deg(by)}`,
  back: (k: Kind, by: number) => `Turn the ${low(k)} string back ${deg(by)}`,
  more: (k: Kind, by: number) => `Direction from the ${low(k)}, ${deg(by)} more`,
  less: (k: Kind, by: number) => `Direction from the ${low(k)}, ${deg(by)} less`,
  compass: (k: Kind) => `Put the compass on the ${low(k)}`,
  /** For a screen reader, which can't see the compass. */
  points: (k: Kind, d: number, barn: boolean) =>
    `The ${low(k)} string points to ${deg(d)}${barn ? ', and stops at the barn' : ''}.`,
  wrote: (k: Kind, d: number) => `From the ${low(k)} you wrote ${deg(d)}.`,
  cross: (n: number) =>
    n === 0 ? '' : n === 1 ? ' Two strings cross.' : ` Strings cross in ${String(n)} places.`,
  job(f: Find): string {
    const from = (c: number): string =>
      listed(
        f.marks.flatMap((m) => {
          const d = m.to[c]
          return d === null || d === undefined ? [] : [`${deg(d)} from the ${low(m.kind)}`]
        }),
      )
    if (f.job === 'dig') return `The chest is ${from(0)}.`
    if (f.job === 'both') return `Chest 1 is ${from(0)}. Chest 2 is ${from(1)}.`
    const laid = f.marks.flatMap((m, i) => {
      const d = m.to[f.job === 'write' ? 0 : 1]
      const given = f.job === 'mixed' && i !== 2
      return d === null || d === undefined || given || f.blocked?.[0] === i
        ? []
        : [`From the ${low(m.kind)} the string is laid to ${deg(d)}.`]
    })
    if (f.job === 'write') return laid.join(' ')
    return `Chest 1 is ${from(0)}. ${laid.join(' ')}`
  },
  dug: (good: boolean) => (good ? 'A chest comes up.' : 'There is no chest here.'),
} as const
export const made = (f: Find, w: Work): string =>
  listed(
    f.marks.flatMap((m, i) => {
      const [a, b] = [w.at[i], w.wrote[i]]
      return typeof a === 'number'
        ? [NAME.points(m.kind, a, false)]
        : typeof b === 'number'
          ? [NAME.wrote(m.kind, b)]
          : []
    }),
  )

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Start at North',
      text: 'North is 0. Every turn is counted from there, in degrees. All the way round is 360°.',
    },
    {
      head: 'The way a clock goes',
      text: 'East is 90°, South is 180°, West is 270°. Halfway to East is 45°.',
    },
    {
      head: 'Where two cross',
      text: 'One direction gives you a whole line. Two lines cross in just one spot.',
    },
  ],
  [
    {
      head: 'The proper words',
      text: 'How far it is from one direction to another is an *angle*. It is measured in *degrees*.',
    },
    {
      head: 'The angle between',
      text: 'From 45° to 135° is 90° more. That is a *right* *angle*, like the corner of a page.',
    },
    {
      head: 'Bearings',
      text: 'A direction from North is called a *bearing*. Pilots say it with three digits: 045.',
    },
  ],
]

const chip = (words: string, fill = '#ffd766'): Bit => ({ chip: words, fill, ink: '#2b2230' })
/** SV-28: what the page has to do with this round's numbers. */
export function footOf(f: Find): readonly Bit[] {
  if (f.job === 'both')
    return ['You have ', chip(String(f.marks.length)), ' strings for ', chip(String(2)), ' chests.']
  if (f.job === 'write')
    return [
      'The mole needs ',
      chip('2'),
      ' directions. With only ',
      chip('1'),
      ' it would have to dig all along a line.',
    ]
  const [a, b] = f.marks
  return [
    `From the ${low(a?.kind ?? 'oak')} it is `,
    chip(deg(a?.to[0] ?? 0), '#ffc4b8'),
    `, and from the ${low(b?.kind ?? 'well')} `,
    chip(deg(b?.to[0] ?? 0), '#c3dcf8'),
    '. Where do they cross?',
  ]
}
/** SV-28, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Who finds things with two directions?',
  panels: [
    {
      head: 'Two towers, one fire',
      text: 'Two fire lookouts each call in the direction of the smoke. The fire is where the lines cross.',
    },
    {
      head: 'Runway 9 points East',
      text: 'A runway’s number is its direction from North, without the last zero. 9 means 90°.',
    },
    {
      head: 'Everest, from six places',
      text: 'Surveyors sighted it from over 100 miles away. Radhanath Sikdar led the people who worked out its height.',
    },
  ],
  foot: [
    'With one direction you could dig all along a line. With two, in just one spot.',
  ] as readonly Bit[],
} as const
