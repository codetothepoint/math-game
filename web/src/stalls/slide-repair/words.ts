// specs/stalls/w04-slide-repair.md §2, §3 and §5: every word Slide Repair shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { GIVEN } from '../shop/look.ts'
import { listed } from '../shop/say.ts'
import {
  fellAt,
  FIRST,
  lies,
  pieceAt,
  STRAIGHT,
  type Corner,
  type End,
  type How,
  type Lies,
  type Slide,
  type Work,
} from './rounds.ts'

/** EU-06. */
export const degrees = (d: number): string => `${String(d)}°`

// ── the job (SR-22) ──
export const OPENING = 'Measure the broken corner. Pick the piece that fits.'
export const OPENINGS = {
  1: OPENING,
  2: 'Two corners are broken. Pick a piece for each one.',
  3: 'Make the slide exactly 40° steep.',
  4: 'Measure the corner with care. The pieces are only 5° apart.',
  5: 'Pick a piece for corner 1. Bend one for corner 2.',
} as const
export const openingOf = (s: Slide): string =>
  s.job === 'build' ? OPENINGS[3].replace('40', String(s.plan)) : OPENINGS[s.level]
/** SR-07. */
export const SEND = {
  fit: 'Put it in',
  two: 'Put them in',
  build: 'Try the slide',
  bend: 'Try the slide',
} as const

// ── what Caroline says (§3) ──
export const RESULT = {
  right: 'Yes. It fits, and the slide works again.',
  both: 'Yes. Both pieces fit. What a ride.',
  built: 'Yes. Exactly as steep as the plan.',
  sharp: 'Not yet. That piece bends too much.',
  flat: 'Not yet. That piece is too straight.',
  back: 'Not yet. Count from START, where 0 is.',
  sharp1: 'Not yet. The piece at corner 1 bends too much.',
  flat1: 'Not yet. The piece at corner 1 is too straight.',
  back1: 'Not yet. At corner 1, count from START, where 0 is.',
  sharp2: 'Not yet. The piece at corner 2 bends too much.',
  flat2: 'Not yet. The piece at corner 2 is too straight.',
  back2: 'Not yet. At corner 2, count from START, where 0 is.',
  low: 'Not yet. This slide is too flat.',
  steep: 'Not yet. This slide is too steep.',
} as const
export function resultOf(s: Slide, e: End): string {
  if (e.right)
    return s.job === 'build' ? RESULT.built : s.corners.length > 1 ? RESULT.both : RESULT.right
  if (e.how === 'low' || e.how === 'steep') return RESULT[e.how]
  const how = e.how as Exclude<How, 'right'>
  if (s.corners.length === 1) return RESULT[how]
  return RESULT[e.at === 0 ? (`${how}1` as const) : (`${how}2` as const)]
}
/** SR-12. */
export const CHANGE = 'Change it'

// ── on the screen (SR-23) ──
/** On the protractor's edge, and beside a result where the numbers begin. */
export const START = 'START 0'
export const BROKEN = 'Broken corner'
export const FOOT = 'Foot of the slide'
export const PIECES = 'New pieces'
export const cornerName = (i: number): string => `Corner ${String(i + 1)}`
/** What stands at a corner. */
export const labelOf = (s: Slide, i: number): string => {
  if (s.job === 'build') return FOOT
  if (s.corners.length === 1) return BROKEN
  const wants = s.job === 'bend' && i === 1 ? `: ${degrees(s.corners[1]?.deg ?? 0)}` : ''
  return cornerName(i) + wants
}
export const pieceTag = (d: number): string => `${degrees(d)} piece`
export const PLAN = 'The plan'
export const steepOf = (d: number): string => `${degrees(d)} steep`
export const STEEP = 'Steep is counted up from the ground'
export const PULL = 'Pull'
export const TABS = ['Corner 1', 'Corner 2'] as const
/** What is done there, until corner 1 has its piece. */
export const TAB_JOBS = ['Measure', 'Bend'] as const
export const ORDER = 'Bend a piece for corner 2:'
export const LESS = '1° less'
export const MORE = '1° more'
/** Beside a result (SR-11). */
export const WHY = {
  corner: 'Corner',
  piece: 'Your piece',
  slide: 'Your slide',
  plan: PLAN,
  wider: 'The corner is wider than that.',
  narrower: 'The corner isn’t that wide.',
} as const

/** SR-04, SR-05: what the side START goes on is called. */
export function sideOf(s: Slide, c: Corner): string {
  if (s.job === 'build') return 'the ground'
  if (c.a === 0 || c.a === 180) return 'the flat part'
  return c.spot !== 'top' && c.a === c.to ? 'the bottom part' : 'the steep part'
}
/** SR-05. `where` is the corner, `side` the side START goes on. */
export const NOTES: Readonly<Record<Lies, (where: string, side: string) => string>> = {
  off: (where) => `Drag the protractor. Put its red dot on ${where}.`,
  free: (_, side) => `Turn START onto ${side}.`,
  away: (_, side) => `START points away. Turn it onto ${side}.`,
  over: (_, side) => `No number there. Turn START onto ${side}.`,
  good: () => 'Read the number at the red line. Tap that piece.',
}
export const PULL_TO = (plan: number): string =>
  `Now pull the slide until it points to ${String(plan)}.`
/** The note names the big button as it is called. */
export const allSet = (s: Slide): string => `All set. Now press ${SEND[s.job]}.`
export const ON_TO_2 = 'Corner 1 has its piece. Now tap Corner 2.'
export const BENCH = (deg: number): string =>
  `Pull the blue grip until the arm points to ${String(deg)}.`
/** Levels 3 and 5: whether it is there is for the player to see. */
export const THERE = (deg: number): string =>
  `When it points to ${String(deg)}, you’re all set. Press ${SEND.build}.`
export const THERE_1 = (deg: number): string => `When it points to ${String(deg)}, tap Corner 1.`
/** After a miss, until what didn't fit has been changed. */
export const ANOTHER = 'That piece didn’t fit. Pick another.'
export const ANOTHER_AT = (i: number): string =>
  `The piece at ${cornerName(i).toLowerCase()} didn’t fit. Pick another.`
export const BACK_TO_2 = 'The piece for corner 2 didn’t fit. Tap Corner 2.'
/** `held`: something is in hand, so what is being done isn't over. */
export function noteOf(
  s: Slide,
  w: Work,
  corners: readonly Corner[],
  on: number | null,
  turn: number,
  held = false,
): string {
  const given = w.picks.every((p) => p !== null)
  const bent = w.bend !== STRAIGHT
  const fell = fellAt(s, w)
  if (w.bench) {
    const deg = s.corners[1]?.deg ?? 0
    if (held || !bent || fell === 1) return BENCH(deg)
    return given && fell < 0 ? THERE(deg) : THERE_1(deg)
  }
  if (s.job === 'bend' && given && fell === 1) return BACK_TO_2
  if (s.job !== 'build' && given && fell < 0) return s.job === 'bend' && !bent ? ON_TO_2 : allSet(s)
  // The one it is on has its piece: on to the other. One that didn't fit is no piece.
  const has = (i: number): boolean => typeof w.picks[i] === 'number' && i !== fell
  const over = on !== null && has(on)
  const to = corners.findIndex((_, i) => !has(i))
  const where =
    s.job === 'build'
      ? 'the foot'
      : corners.length > 1
        ? `corner ${String(Math.max(0, to) + 1)}`
        : 'the corner'
  const c = on === null || over ? undefined : corners[on]
  const how = lies(c, { on, turn })
  if (s.job === 'build' && how === 'good')
    return held || w.steep === s.start || fell === 0 ? PULL_TO(s.plan) : THERE(s.plan)
  if (how === 'good' && on === fell) return s.job === 'two' ? ANOTHER_AT(fell) : ANOTHER
  return NOTES[how](where, c ? sideOf(s, c) : '')
}

// ── for a screen reader, and on the keys ──
const way = (d: number): string => {
  const at = ((d % 360) + 360) % 360
  const names = [
    'right',
    'up and right',
    'up',
    'up and left',
    'left',
    'down and left',
    'down',
    'down and right',
  ]
  return names[Math.round(at / 45) % 8] ?? ''
}
export const NAME = {
  job(s: Slide): string {
    if (s.job === 'build')
      return `The slide is ${s.start > s.plan ? 'too steep' : 'too flat'}. The plan is ${degrees(s.plan)}, counted up from the ground.`
    const list = `The pieces on the cart are ${listed(s.rack.map(degrees))}.`
    return s.job === 'bend'
      ? `${list} Corner 2 needs a piece of ${degrees(s.corners[1]?.deg ?? 0)}.`
      : list
  },
  lay: (s: Slide, i: number): string =>
    `Protractor to ${s.job === 'build' ? 'the foot of the slide' : s.corners.length > 1 ? `corner ${String(i + 1)}` : 'the broken corner'}`,
  turn: 'Turn START to the next side',
  on: 'Turn the protractor a little the way its numbers go',
  back: 'Turn the protractor a little back',
  piece: (d: number): string => `The ${degrees(d)} piece`,
  flatter: 'Make the slide 5° flatter',
  steeper: 'Make the slide 5° steeper',
  tabs: ['Measure corner 1', 'Bend a piece for corner 2'],
  less: 'Bend it 1° less',
  more: 'Bend it 1° more',
  laid(s: Slide, c: Corner | undefined, on: number | null, turn: number): string {
    if (on === null || !c) return 'The protractor is on no corner.'
    const where =
      s.job === 'build'
        ? 'the foot'
        : s.corners.length > 1
          ? `corner ${String(on + 1)}`
          : 'the corner'
    const how = lies(c, { on, turn })
    if (how === 'good')
      return `START is on a side of ${where}. The other side points to ${degrees(c.deg)}.`
    if (how === 'over')
      return `START is on a side of ${where}, but the other side is off the numbers.`
    return `The protractor is on ${where}. START points ${way(turn)}, to no side.`
  },
  given: (d: number, s: Slide, i: number): string =>
    `The ${degrees(d)} piece is for ${s.corners.length > 1 ? `corner ${String(i + 1)}` : 'the corner'}.`,
  home: (d: number): string => `The ${degrees(d)} piece is back on the cart.`,
  bent: (d: number): string => `The arm points to ${degrees(d)}.`,
  pulled: (on: boolean, d: number): string =>
    on
      ? `The slide points to ${degrees(d)}.`
      : 'The slide moves. The protractor isn’t on its foot.',
  end(s: Slide, w: Work, who: string): string {
    if (s.job === 'build') return `${who} tries the slide. It is ${degrees(w.steep)} steep.`
    const all = s.corners.map(
      (_, i) => `a ${degrees(pieceAt(s, w, i))} piece in corner ${String(i + 1)}`,
    )
    return `${who} tries the slide, with ${listed(s.corners.length > 1 ? all : [`a ${degrees(pieceAt(s, w, 0))} piece in the corner`])}.`
  },
} as const

// ── the lessons (SR-24, SR-25) ──
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    { head: 'Dot on the corner', text: 'Put the red dot where the two sides meet.' },
    {
      head: 'START on one side',
      text: 'Turn the green START edge onto one side. That side is 0.',
    },
    { head: 'Read the other side', text: 'Count up from START. The other side points to 20°.' },
    {
      head: 'Is it square?',
      text: 'A square corner is 90°. Anything wider has a bigger number.',
    },
  ],
  [
    {
      head: 'Three names',
      text: 'Under 90° is *acute*. 90° is a *right* *angle*. Over 90° is *obtuse*.',
    },
    {
      head: 'One degree at a time',
      text: 'From 20 to 30 there are ten small steps. This side points to 24°.',
    },
    {
      head: 'From the other end',
      text: 'From the other end, 10° looks like 170°. Together they make 180°.',
    },
  ],
]

/** SR-27, TS-57. */
export function footOf(s: Slide): Bit[] {
  const chip = (d: number): Bit => ({ chip: degrees(d), fill: '#fff3d0', ink: GIVEN })
  if (s.job === 'build')
    return ['Your plan says ', chip(s.plan), '. Is that gentle enough for a playground?']
  if (s.job === 'bend')
    return [
      'Your corner is ',
      chip(s.corners[1]?.deg ?? 0),
      '. An electrician could bend a pipe for it.',
    ]
  const sorted = s.rack.toSorted((a, b) => a - b)
  return [
    `You have ${String(s.rack.length)} pieces, from `,
    chip(sorted[0] ?? 0),
    ' to ',
    chip(sorted.at(-1) ?? 0),
    '. Each is named by the corner it makes.',
  ]
}
export const REAL = {
  title: 'Does anybody really measure a slide?',
  panels: [
    {
      head: 'Not too steep',
      text: 'In the US, no part of a playground slide should be steeper than 50°.',
    },
    {
      head: 'Bent by the degree',
      text: 'Electricians bend metal pipe with a tool marked 10°, 30°, 45°. It counts from straight.',
    },
    {
      head: 'Twelve twists',
      text: 'A slide in London winds 584 feet down a tower. The ride takes 40 seconds.',
    },
  ],
  foot: footOf(FIRST),
} as const
