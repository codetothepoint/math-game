// specs/stalls/w04-road-crew.md §3 and §5: every word Road Crew shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import type { Level } from '../shop/climb.ts'
import { listed } from '../shop/say.ts'
import type { Hue, Peg, Road, Rule } from './geo.ts'
import type { Job, Standing } from './rounds.ts'

export const OPENING = 'Move the roads until every house is on one'
export const OPENINGS: Readonly<Record<Level, string>> = {
  1: OPENING,
  2: OPENING,
  3: OPENING,
  4: 'Build the bridge, and put every house on a road',
  5: 'Make the corners, and put every house on a road',
}
export const RESULT = {
  right: 'Yes. Every house is on a road.',
  bridge: 'Yes. The bridge reaches both sides.',
  corners: 'Yes. Every corner is as it should be.',
} as const
export const lineOf = (level: Level): string =>
  RESULT[level === 4 ? 'bridge' : level === 5 ? 'corners' : 'right']
export const OPEN = 'Open the roads'

/** RC-26, RC-27: what is on the card and on the field. */
export const CARD = {
  head: 'Road rules',
  count: (n: number, all: number) => `${String(n)} of ${String(all)} houses on a road`,
  most: (n: number) => `At most ${String(n)} spaces long`,
} as const
export const SIGN = {
  built: 'Red is built',
  starts: (hue: Hue) => `${hue} starts here`,
  pond: 'Pond',
  river: 'River',
} as const
export const TAG = {
  beside: 'parallel',
  square: 'perpendicular',
  narrow: 'acute',
  wide: 'obtuse',
  right: 'right',
  ray: 'ray',
  segment: 'line segment',
} as const

/** Two roads that start at one place make a corner there; others cross. */
export const atOne = (r: Road, s: Road): boolean => r.sort === 'ray' && s.sort === 'ray'
/** RC-26: a rule in plain words, and its proper word. */
export function ruleOf(
  { roads, level }: Job,
  { is, who, to }: Rule,
): { readonly text: string; readonly term: string } {
  const [r, s] = [roads[who], roads[to]]
  if (!r || !s) throw new Error('a rule without its roads')
  const [a, b] = [r.hue, s.hue]
  const starts = `${a} starts at the pond`
  const lone = r.sort === 'ray' && s.sort !== 'ray'
  switch (is) {
    case 'beside':
      return lone
        ? { text: `${starts} and runs beside ${b}`, term: 'ray, parallel' }
        : // By level 4 the first half says it.
          {
            text: `${a} runs beside ${b}${level > 3 ? '' : ' and never meets it'}`,
            term: 'parallel',
          }
    case 'square':
      if (atOne(r, s)) return { text: `${a} and ${b} make a square corner`, term: 'right angle' }
      return lone
        ? { text: `${starts} and crosses ${b} at a square corner`, term: 'ray, perpendicular' }
        : { text: `${a} crosses ${b} at a square corner`, term: 'perpendicular' }
    case 'narrow':
      return { text: `${a} and ${b} make a narrow corner`, term: 'acute angle' }
    case 'wide':
      return { text: `${a} and ${b} make a wide corner`, term: 'obtuse angle' }
    case 'joins':
      return { text: 'Bridge AB goes from Red to Blue', term: 'line segment' }
  }
}

const spot = ([x, y]: Peg): string => `${String(x)} across, ${String(y)} down`
const who = (r: Road): string => (r.sort === 'bridge' ? 'The bridge' : r.hue)
export type Turn = 'left' | 'right' | 'up' | 'down'
/** For a keyboard and a screen reader. */
export const NAME = {
  grip: (r: Road, end: 0 | 1) =>
    r.sort === 'bridge'
      ? `Pick up end ${'AB'[end] ?? ''} of the bridge`
      : r.sort === 'ray'
        ? `Pick up ${r.hue}’s grip`
        : `Pick up ${r.hue}’s grip ${String(end + 1)}`,
  slide: (r: Road) => `Pick up all of ${r.sort === 'bridge' ? 'the bridge' : r.hue}`,
  move: (turn: Turn) => `Move it ${turn}`,
  lies: (r: Road) =>
    r.sort === 'bridge'
      ? `The bridge goes from ${spot(r.a)} to ${spot(r.b)}.`
      : r.sort === 'ray'
        ? `${r.hue} starts at the pond, at ${spot(r.a)}, and runs through ${spot(r.b)}.`
        : `${r.hue} runs through ${spot(r.a)} and ${spot(r.b)}.`,
  stands: (job: Job, { homes, rules }: Standing): string =>
    [
      `${CARD.count(homes.filter(Boolean).length, homes.length)}.`,
      ...job.rules.map((r, i) => `${ruleOf(job, r).text}: ${rules[i] ? 'yes' : 'not yet'}.`),
    ].join(' '),
  job: (job: Job, roads: readonly Road[]): string =>
    [
      `The field is 12 spaces across and 6 down. Houses stand at ${listed(job.homes.map(spot))}.`,
      ...(job.pond ? [`The pond is at ${spot(job.pond)}.`] : []),
      ...(job.river
        ? [`The river runs through ${spot(job.river.a)} and ${spot(job.river.b)}.`]
        : []),
      ...roads.map((r) => NAME.lies(r)),
      ...job.rules.map((r) => `${ruleOf(job, r).text}.`),
      ...(job.most ? [`The bridge is ${CARD.most(job.most).toLowerCase()}.`] : []),
    ].join(' '),
  all: (roads: readonly Road[]) => `${listed(roads.map((r) => who(r)))} are open.`,
  ready: 'The roads can be opened.',
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Side by side',
      text: 'Parallel lines stay the same distance apart. They never meet, however far they go.',
    },
    {
      head: 'A square corner',
      text: 'Perpendicular lines cross at a square corner. The corner of a page fits right in.',
    },
    {
      head: 'Slanted ones too',
      text: 'Turn one line, and the other has to turn just as much.',
    },
    {
      head: 'Narrow and wide',
      text: 'An acute corner is narrower than the page’s. An obtuse one is wider.',
    },
  ],
  [
    {
      head: 'Three kinds of straight',
      text: 'A *line* goes on both ways. A *ray* starts at a point and goes one way. A *segment* stops at both ends.',
    },
    {
      head: 'How they are written',
      text: 'Name two points on it, and put its mark on top.',
    },
    {
      head: 'In degrees',
      text: '*Acute* is less than 90°, *right* is exactly 90°, and *obtuse* is more.',
    },
  ],
]

const chip = (words: string, fill = '#ffd766'): Bit => ({ chip: words, fill, ink: '#2b2230' })
/** RC-30: what the page has to do with this round's numbers. */
export const footOf = (job: Job): readonly Bit[] => [
  'You have ',
  chip(String(job.roads.length), '#ffc4b8'),
  ' roads for ',
  chip(String(job.homes.length)),
  ' houses, and ',
  chip(String(job.rules.length), '#c3dcf8'),
  ' rules.',
]
/** RC-30, TS-57: the page on where this is done in the world. Its pictures are in real.ts, one for each panel. */
export const REAL = {
  title: 'Do real roads have rules?',
  panels: [
    {
      head: 'Square crossings',
      text: 'Road builders are told to let roads meet at 90°. At a slant, drivers must turn their heads further to look.',
    },
    {
      head: 'Rails never meet',
      text: 'Rails are kept the same distance apart. It is measured at a right angle to them.',
    },
    {
      head: '90 miles, no bend',
      text: 'One highway in Australia goes about 90 miles without a bend.',
    },
  ],
  foot: ['On paper they are lines. On the ground they are roads.'] as readonly Bit[],
} as const
