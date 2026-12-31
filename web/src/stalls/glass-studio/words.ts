// specs/stalls/w09-glass-studio.md §3, §5 and GL-41: every word the Glass Studio shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import {
  heatAt,
  judge,
  lastOf,
  stretchesOf,
  type Broke,
  type Plan,
  type Round,
  type Spot,
  type Stretch,
  type Verdict,
} from './rules.ts'

/** 3½ for 3.5. */
export const hourOf = (h: number): string =>
  h % 1 ? `${h > 1 ? String(Math.floor(h)) : ''}½` : String(h)
export const hoursOf = (h: number): string =>
  h === 0.5 ? 'half an hour' : h === 1 ? '1 hour' : `${hourOf(h)} hours`
export const dropOf = (s: Stretch): string => `${String(s.drop)}° in ${hoursOf(s.hours)}`
export function rateOf(s: Stretch): string {
  const v = s.drop / s.hours
  return `${Number.isInteger(v) ? '' : 'about '}${String(Math.round(v))}°`
}

/** What is written on the screen beside what it is about. */
export const SIGN = {
  heat: ['Heat of the glass, °F', 'Glass heat, °F', 'Heat, °F'],
  hours: ['hours in the kiln', 'kiln hours', 'hours'],
  /** Over the hour that the round is about, where there is one. */
  by: (r: Round): string => (r.gas ? 'Gas runs out' : 'Shop opens'),
  rate: (n: number): string => `${String(n)}° an hour`,
  /** Over all the limits, in the lowest windows, where there is no room for the words of each. */
  most: (r: Round): string => `Most ${r.pieces.length > 1 ? 'each' : 'it'} can drop an hour:`,
  cool: ['100°: cool enough to hold', 'cool enough to hold', 'cool enough'],
  off: 'gas off',
  alone: [['cools on its own'], ['cools on', 'its own']],
  /** Over the rule of the curve; the others where there is no room for the first. */
  rule: [
    'Its heat, hours after the gas goes off:',
    'Heat, hours after gas off:',
    'Heat, hours later:',
  ],
  exponent: 'hours',
  hour: (h: number): string => `hour ${hourOf(h)}`,
  /** On the kiln's clock, when what was left to cool by itself is taken out. */
  next: 'next day',
  held: (s: Spot): string => `hour ${hourOf(s.h)}, ${String(s.t)}°`,
  kiln: 'Kiln',
  shelf: 'Finished',
} as const
/** Where a limit holds. */
export function placeOf(r: Round, i: number): string {
  const b = r.bands[i]
  const last = r.bands.length - 1
  if (!b || last === 0) return 'All the way down'
  if (i === 0) return `Above ${String(b.over)}°`
  return i === last ? `Below ${String(b.under)}°` : `${String(b.under)}° to ${String(b.over)}°`
}
/** The words of a limit, which its number (or each piece's) ends. */
export function limitOf(r: Round, i: number, short = false): string {
  return `${placeOf(r, i)} ${r.pieces.length > 1 ? 'each' : 'it'} cracks if ${short ? '' : 'it cools '}faster than`
}

// ── the goal ──
const theOf = (r: Round): string => r.pieces.map((p) => `the ${p}`).join(' and ')
const both = (r: Round): boolean => r.pieces.length > 1
export function goalOf(r: Round): string {
  if (!r.gas)
    return `Cool ${theOf(r)} before the shop opens, without\u00a0cracking\u00a0${both(r) ? 'either' : 'it'}.`
  return r.by === null
    ? `Gas costs money. Turn it off as early as you\u00a0can, without cracking ${theOf(r).replace(' ', '\u00a0')}.`
    : `The gas runs out at hour ${hourOf(r.by)}. Get ${theOf(r)} cool enough to cool by\u00a0itself without\u00a0cracking.`
}
/** GL-06: what the big buttons say. */
export const BUTTON = {
  cool: (r: Round): string => (both(r) ? 'Cool them' : 'Cool it'),
  cooling: 'Cooling',
  next: (r: Round): string => (both(r) ? 'Next two' : 'Next piece'),
  /** After a crack; the second where the first has no room on its button. */
  melt: ['Melt it and try again', 'Melt it'],
} as const
/** What to do, under the goal. */
export const openingOf = (r: Round): string =>
  `Drag the yellow dot${r.bends ? 's' : ''} to plan how ${both(r) ? 'they cool' : 'it cools'}. Then press ${BUTTON.cool(r)}.`
/** The shop's own: that of the very first round, which has one dot to drag. */
export const OPENING = 'Drag the yellow dot to plan how it cools. Then press Cool it.'

// ── what came of it (§3) ──
const RESULT = {
  cracked: (what: string, they: string, drop: string, rate: string, takes: string) =>
    `${what} ${they} dropped ${drop}. That’s ${rate} an hour${takes}.`,
  alone: (first: boolean, from: number, to: number, most: number) =>
    `It cracked on its own. In ${first ? 'the first' : 'one'} hour with no gas it dropped from ${String(from)}° to ${String(to)}°. That’s ${String(from - to)}°, and it can only take ${String(most)}°.`,
  late: (many: boolean, ready: number, by: number) =>
    `${many ? 'Both' : 'It'} came out whole, but at hour ${hourOf(ready)}. The shop opened at ${hourOf(by)}.`,
  /** The gas was on for too long: `cool`, because it was left on until the glass was less hot than it had to be. */
  long: (piece: string, over: number, cool: boolean) =>
    `It came out whole, but the gas burned ${hoursOf(over)} longer than it had to. ${cool ? `How hot can the ${piece} be when the gas goes off?` : `The ${piece} can get that cool sooner.`}`,
  held: (most: number) =>
    `Whole. On its own it never dropped more than ${String(most)}° in an hour.`,
  early: (off: number) =>
    `Whole, and the gas was off at hour ${hourOf(off)}. It can’t go off any sooner.`,
  whole: (many: boolean, ready: number, fastest: boolean) =>
    `${many ? 'Both whole' : 'Whole'}, and ready at hour ${hourOf(ready)}.${fastest ? ` ${many ? 'They' : 'Glass'} can’t cool any faster than that.` : ''}`,
} as const
const PLACE = {
  up: 'up here ',
  between: 'here ',
  down: 'down here ',
  anywhere: '',
} as const
/** What could be taken where it cracked: of one piece, or of two, which may have cracked in different bands. */
function takesOf(r: Round, [a, b]: readonly Broke[]): string {
  if (!a) return ''
  const name = (it: Broke): string => r.pieces[it.who] ?? ''
  const most = (it: Broke): string => `${String(it.most)}°`
  if (!b) return `, and ${PLACE[a.where]}it can only take ${most(a)}`
  const up = PLACE[a.where]
  return a.where === b.where
    ? `. ${up.charAt(0).toUpperCase()}${up.slice(1)}the ${name(a)} can take ${most(a)}, the ${name(b)} ${most(b)}`
    : `. The ${name(a)} can take ${most(a)} ${up}and the ${name(b)} ${most(b)} ${PLACE[b.where].trim()}`
}
export function lineOf(r: Round, plan: Plan, v: Verdict = judge(r, plan)): string {
  switch (v.kind) {
    case 'cracked': {
      const s = stretchesOf(plan)[v.at]
      const [one, other] = v.broke
      if (!s || !one) return ''
      const what = !both(r)
        ? 'It cracked here.'
        : other
          ? 'Both cracked.'
          : `The ${r.pieces[one.who] ?? ''} cracked.`
      return RESULT.cracked(what, other ? 'They' : 'It', dropOf(s), rateOf(s), takesOf(r, v.broke))
    }
    case 'alone':
      return RESULT.alone(v.hour === 0, v.from, v.to, v.most)
    case 'late':
      return r.gas
        ? RESULT.long(r.pieces[0] ?? '', v.ready - r.least, lastOf(plan).t < r.gas.safe)
        : RESULT.late(both(r), v.ready, r.by ?? r.least)
    case 'whole':
      if (!r.gas) return RESULT.whole(both(r), v.ready, v.fastest)
      return v.fastest ? RESULT.early(v.ready) : RESULT.held(v.most)
  }
}

// ── by keys and by ear (GL-41) ──
export const NAME = {
  dot: (r: Round, plan: Plan, i: number): string => {
    const s = plan[i]
    if (!s) return ''
    const what =
      i < plan.length - 1
        ? r.bends > 1
          ? `Bend ${String(i + 1)}`
          : 'The bend'
        : r.gas
          ? 'Gas off'
          : 'Cool enough to hold'
    return `${what}: ${SIGN.held(s)}. The arrow keys move it`
  },
  /** Said when a dot has moved: where it is now, and the stretches at both its ends. */
  moved: (plan: Plan, i: number): string => {
    const s = plan[i]
    return s
      ? `${SIGN.held(s)}. ${stretchesOf(plan)
          .slice(i, i + 2)
          .map(dropOf)
          .join(', then ')}`
      : ''
  },
} as const
const limitsSaid = (r: Round): string =>
  r.bands
    .map(
      (b, i) =>
        `${limitOf(r, i)} ${b.each.map((n, k) => `${SIGN.rate(n)}${b.each.length > 1 ? ` for the ${r.pieces[k] ?? ''}` : ''}`).join(', ')}.`,
    )
    .join(' ')
/** What is on the graph, after the goal and what to do. */
export const told = (r: Round, plan: Plan): string => {
  const { gas } = r
  const off = String(lastOf(plan).t)
  const end = gas
    ? gas.ruled
      ? `Its heat, hours after the gas goes off, is 100 plus (${off} minus 100) times ${gas.keeps.join('/')} to the power of the hours, where ${off} is how hot it is when the gas goes off.`
      : `With no gas, its heat over 100° is ${gas.keeps.join('/')} of what it was an hour before.`
    : `The shop opens at hour ${hourOf(r.by ?? r.least)}.`
  return `${goalOf(r)} It starts at 900°. ${limitsSaid(r)} ${end} The plan now: ${stretchesOf(plan).map(dropOf).join(', then ')}.`
}
/**
 * Every stretch and what it comes to an hour, before what the keeper says. How it cooled with no gas is said only where the run came
 * to that, and as far as it was whole: at level 5 nobody has seen it yet.
 */
export function cameTo(r: Round, plan: Plan, v: Verdict = judge(r, plan)): string {
  const all = stretchesOf(plan).map((s) => `${dropOf(s)}, ${rateOf(s)} an hour`)
  const { h } = lastOf(plan)
  const hours = v.kind === 'alone' ? v.hour + 2 : 4
  const tail =
    r.gas && v.kind !== 'cracked'
      ? ` Then with no gas, hour by hour: ${Array.from({ length: hours }, (_, k) => `${String(Math.round(heatAt(r, plan, h + k)))}°`).join(', ')}.`
      : ''
  return `The plan was ${all.join(', then ')}.${tail}`
}

/** GL-30, GL-31: Learn how, and Learn more. */
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'A big drop can still be a slow one.',
      text: 'Both fell 180°. One took three times as long.',
    },
    {
      head: 'Degrees dropped ÷ hours it took = degrees an hour.',
      text: 'That is how fast it cooled, on average.',
    },
    {
      head: 'Look at each stretch by itself.',
      text: '720° in 8 hours is 90° an hour overall. Yet one stretch in it is far steeper.',
    },
    {
      head: 'On its own it cools along a curve.',
      text: 'It drops the most in its first hour, and less in each hour after that.',
    },
  ],
  [
    {
      head: 'Its name',
      text: 'This is the *average* *rate* *of* *change*: the change in one thing over the change in another.',
    },
    {
      head: 'It is a slope',
      text: 'It is the *slope* of the straight line between two points. Going down, the slope is negative: −120. We say how fast it drops, 120° an hour.',
    },
    {
      head: 'What it hides',
      text: 'An average doesn’t say what happened in between. A curve can be steeper at one end.',
    },
  ],
]

/** GL-32. */
export const REAL: {
  readonly title: string
  readonly panels: readonly LessonPage[]
  readonly foot: string
} = {
  title: 'Does glass really crack that way?',
  panels: [
    {
      head: 'The strain hides inside',
      text: 'Glass that cools too fast hides strain inside, and it can crack at once or days later.',
    },
    {
      head: 'So it cools overnight',
      text: 'A studio lets its pieces cool overnight, or longer.',
    },
    {
      head: 'Slow first, faster later',
      text: 'A slab an inch thick may drop only 27\u00a0°F an hour at first, and 162\u00a0°F an hour near the end.',
    },
  ],
  foot: 'From Bullseye Glass’s chart for cooling thick slabs. An inch takes about 14 hours.',
}
