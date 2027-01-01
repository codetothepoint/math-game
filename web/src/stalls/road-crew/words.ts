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
  4: 'Put every house on a road. The bridge is a road too',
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
  most: (n: number) => `Up to ${String(n)} spaces`,
} as const
export const SIGN = {
  built: 'Red is built',
  starts: (hue: Hue) => `${hue} starts here`,
  pond: 'Pond',
  river: 'River',
  drag: 'Drag the round handles',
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
/** What stands on the card: who has to do what, in plain words, then how that is called (EU-07). */
export interface Said {
  readonly text: string
  /** What the proper word means, where the rule hasn't said it. */
  readonly plain: string
  readonly term: string
}
/** RC-26. */
export function ruleOf({ roads }: Job, { is, who, to }: Rule): Said {
  const [r, s] = [roads[who], roads[to]]
  if (!r || !s) throw new Error('a rule without its roads')
  const [a, b] = [r.hue, s.hue]
  const said = (text: string, term: string, plain = ''): Said => ({ text, plain, term })
  switch (is) {
    case 'beside':
      return said(`${a} runs beside ${b}`, 'parallel', 'never meet')
    case 'square':
      return atOne(r, s)
        ? said(`${a} and ${b} make a square corner`, 'right angle')
        : said(`${a} crosses ${b} at a square corner`, 'perpendicular')
    case 'narrow':
      return said(`${a} and ${b} make a narrow corner`, 'acute angle')
    case 'wide':
      return said(`${a} and ${b} make a wide corner`, 'obtuse angle')
    case 'joins':
      return said('Bridge AB: Red to Blue', 'line segment', 'from A to B, no further')
  }
}
/** RC-17: what the green road is, the first time there is one. */
export const RAY: Said = {
  text: 'Green starts at the pond',
  plain: 'goes on for ever',
  term: 'ray',
}
/** RC-18. */
export const DRY = 'No road in the river'
/** RC-05: the card's rows. Only what has to be kept has a ring or a tick. */
export interface Row extends Said {
  readonly about: Rule | 'ray' | 'river'
  readonly kept: (now: Standing) => boolean | null
}
export function rowsOf(job: Job): readonly Row[] {
  const rows = job.rules.map((rule, i): Row => ({
    ...ruleOf(job, rule),
    about: rule,
    kept: (now) => now.rules[i] ?? false,
  }))
  if (job.level === 3) rows.unshift({ ...RAY, about: 'ray', kept: () => null })
  if (job.river)
    rows.push({ text: DRY, plain: '', term: '', about: 'river', kept: (now) => now.dry })
  return rows
}

const spot = ([x, y]: Peg): string => `${String(x)} across, ${String(y)} down`
const who = (r: Road): string => (r.sort === 'bridge' ? 'the bridge' : r.hue)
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
  stands: (job: Job, now: Standing): string =>
    [
      `${CARD.count(now.homes.filter(Boolean).length, now.homes.length)}.`,
      ...rowsOf(job).flatMap((r) => {
        const kept = r.kept(now)
        return kept === null ? [] : [`${r.text}: ${kept ? 'yes' : 'not yet'}.`]
      }),
    ].join(' '),
  job: (job: Job, roads: readonly Road[]): string =>
    [
      `The field is 12 spaces across and 6 down. Houses stand at ${listed(job.homes.map(spot))}.`,
      ...(job.pond ? [`The pond is at ${spot(job.pond)}.`] : []),
      ...(job.river
        ? [`The river runs through ${spot(job.river.a)} and ${spot(job.river.b)}.`]
        : []),
      ...roads.map((r) => NAME.lies(r)),
      ...rowsOf(job).map((r) => `${r.text}.`),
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
  // As many as have a ring on the card.
  chip(String(rowsOf(job).filter((r) => r.about !== 'ray').length), '#c3dcf8'),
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
