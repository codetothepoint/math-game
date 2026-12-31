// specs/stalls/w04-paddock-builder.md §3 and §5: every word Paddock Builder shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { GIVEN } from '../shop/look.ts'
import { listed } from '../shop/say.ts'
import {
  cost,
  fed,
  FIRST,
  left,
  NEEDS,
  needs,
  rollOf,
  round,
  shares,
  type Beast,
  type End,
  type Herd,
  type Kind,
  type Pen,
  type Work,
} from './rounds.ts'

/** One of a kind, and more. */
export const CALLED: Readonly<Record<Beast, readonly [one: string, more: string]>> = {
  goose: ['goose', 'geese'],
  pig: ['pig', 'pigs'],
  goat: ['goat', 'goats'],
  sheep: ['sheep', 'sheep'],
  cow: ['cow', 'cows'],
  pony: ['pony', 'ponies'],
}
const one = (who: Beast): string => CALLED[who][0]
const more = (who: Beast): string => CALLED[who][1]
const big = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)
const HERD: Herd = { who: 'goat', n: 1 }
export const herdAt = (p: Pen, i: number): Herd => p.herds[i] ?? HERD

// ── the job (PB-22) ──
export const OPENING = 'Give every goat 4 squares. You have one roll of fence.'
export const OPENINGS = {
  1: OPENING,
  2: 'One roll of fence. Only one paddock has room for every goat.',
  3: 'The barn is one side. Fence in 4 squares for every goat.',
  4: 'Slide the fence to the right size, then pick its roll.',
  5: 'Goats left, sheep right. Give each enough squares. Extra grass is fine.',
} as const
export function openingOf(p: Pen): string {
  const [a, b] = [herdAt(p, 0).who, herdAt(p, 1).who]
  const said: Readonly<Record<string, string>> = {
    Goats: big(more(a)),
    goat: one(a),
    sheep: more(b),
    '4': String(NEEDS[a]),
  }
  return OPENINGS[p.level].replace(/Goats|goat|sheep|4/g, (w) => said[w] ?? w)
}

// ── what Wangari says (§3) ──
export const RESULT: Readonly<Record<Kind | 'rightSized', string>> = {
  right: 'Yes. Everybody has enough grass.',
  none: 'Not yet. Nobody has enough grass.',
  some: 'Not yet. Some have no grass.',
  one: 'Not yet. One has no grass.',
  first: 'Not yet. The goats need more grass.',
  second: 'Not yet. The goats need more grass.',
  both: 'Not yet. Both need more grass.',
  rightSized: 'Yes. The right size, and the right roll.',
  small: 'Not yet. The paddock is too small.',
  big: 'Not yet. The paddock is too big.',
  short: 'Not yet. The fence doesn’t close.',
  over: 'Not yet. There’s fence left over.',
}
export function resultOf(p: Pen, { kind }: End): string {
  if (kind === 'right') return p.job === 'sized' ? RESULT.rightSized : RESULT.right
  if (kind === 'first' || kind === 'second')
    return RESULT[kind].replace('goats', more(herdAt(p, kind === 'first' ? 0 : 1).who))
  return RESULT[kind]
}
/** PB-11. */
export const CHANGE = 'Change it'

// ── on the screen (PB-23) ──
export const LEFT = 'Fence left'
export const SQUARE = 'Each square is 1 yard by 1 yard'
export const WALL = 'Barn wall. No fence needed here'
export const ORDER = ['This paddock has to be exactly', 'square yards'] as const
export const PICK = 'Pick a roll of fence'
export const ROUND = 'The fence goes all the way round, along the hedge too'
/** PB-20: beside the roll. */
export const MIDDLE = 'The middle fence uses fence too'
export const ofYards = (n: number, all: number): string => `${String(n)} of ${String(all)} yards`
export const herdOf = ({ who, n }: Herd): string => `${String(n)} ${n === 1 ? one(who) : more(who)}`
/** In two rows. */
export const needOf = ({ who }: Herd): readonly [string, string] => [
  `Each ${one(who)} needs`,
  `${String(NEEDS[who])} squares of grass`,
]
/** PB-04: on the card, wherever a paddock with squares to spare can be right. At level 2 none is, and at level 5 it is in the job. */
export const EXTRA = 'Extra grass is fine'
export const extraOf = (p: Pen): string => (p.level === 1 || p.level === 3 ? EXTRA : '')
/** PB-19: over the number between − and +. */
export const FROM = 'From the hedge'
export const yardsOf = (n: number): string => `${String(n)} ${n === 1 ? 'yard' : 'yards'}`

// ── the math of a result (PB-10, PB-19, PB-20) ──
export const HEAD = {
  grass: 'Your grass',
  need: 'They need',
  fence: 'Your fence',
  /** Level 5: whose it is. */
  of: (kind: string) => `Grass for the ${kind}`,
  /** Level 4. */
  size: 'The size',
  round: 'All the way round',
} as const
export const MORE = 'The same fence can go round more.'
/** Level 5, where more isn’t always what is wanted. */
export const MID = 'The middle fence can move.'
export const OTHER = 'The same fence can make another shape.'
const squares = (n: number): string => `${String(n)} ${n === 1 ? 'square' : 'squares'}`
/** As the paddock is seen: so many rows, and so many squares in each. */
export const grassMath = (rows: number, cols: number): string =>
  `${String(rows)} × ${String(cols)} = ${squares(rows * cols)}`
export const needMath = (h: Herd): string =>
  `${herdOf(h)} × ${String(NEEDS[h.who])} = ${String(needs(h))} squares`
/** By its rows and columns, as they are seen. */
export function fenceMath(p: Pen, rows: number, cols: number): string {
  const [a, b] = [String(rows), String(cols)]
  const all = ` = ${String(cost(p.job, cols, rows))} yards`
  if (p.job === 'wall') return `${a} + ${b} + ${a}${all}`
  return `2 × (${a} + ${b})${p.job === 'two' ? ` + ${a}` : ''}${all}`
}
export const sizeMath = (p: Pen): string =>
  `${String(p.area)} ÷ ${String(p.side)} = ${yardsOf(p.other)}`
export const sizeAsk = (p: Pen): string => `${String(p.side)} × ? = ${String(p.area)}`
export const roundMath = (p: Pen, far: number): string =>
  `2 × (${String(p.side)} + ${String(far)}) = ${yardsOf(2 * (p.side + far))}`
export const roundAsk = (p: Pen, far: number): string => {
  const [a, b] = [String(p.side), String(far)]
  return `${a} + ${b} + ${a} + ${b} = ?`
}

// ── for a screen reader, and on the keys ──
export const NAME = {
  job(p: Pen): string {
    if (p.job === 'sized')
      return `The paddock has to be exactly ${String(p.area)} square yards. The hedge along one side is ${yardsOf(p.side)} long. The rolls have ${listed(p.rolls.map(String))} yards. ${ROUND}.`
    const all =
      p.herds.map((h) => `${herdOf(h)}. ${needOf(h).join(' ')}.`).join(' ') +
      (extraOf(p) && ` ${EXTRA}.`)
    const field = `The roll has ${yardsOf(p.roll)} of fence.`
    return `${all} ${field}${p.job === 'wall' ? ` ${WALL}.` : p.job === 'two' ? ` ${MIDDLE}.` : ''}`
  },
  made(p: Pen, w: Work, turned = false): string {
    if (p.job === 'sized')
      return `The fence is ${yardsOf(w.far)} from the hedge.${w.pick === null ? '' : ` The roll has ${yardsOf(rollOf(p, w))}.`}`
    const [a, b] = turned ? [w.h, w.w] : [w.w, w.h]
    const halves =
      p.job === 'two'
        ? ` The middle fence leaves ${yardsOf(w.mid)} for the ${more(herdAt(p, 0).who)} and ${yardsOf(w.w - w.mid)} for the ${more(herdAt(p, 1).who)}.`
        : ''
    return `The paddock is ${String(a)} by ${yardsOf(b)}.${halves} ${LEFT}: ${ofYards(left(p, w), p.roll)}.`
  },
  wider: 'One yard wider',
  narrower: 'One yard narrower',
  deeper: 'One yard deeper',
  shallower: 'One yard less deep',
  midLeft: 'Middle fence one yard to the left',
  midRight: 'Middle fence one yard to the right',
  less: 'One yard less',
  more: 'One yard more',
  roll: (n: number) => `The roll of ${yardsOf(n)}`,
  out: 'The roll is used up.',
  end(p: Pen, w: Work, end: End, turned = false): string {
    if (p.job === 'sized')
      return `${String(p.side)} by ${yardsOf(w.far)} is ${String(p.side * w.far)} square yards. All the way round is ${yardsOf(round(p, w))}, and the roll has ${yardsOf(rollOf(p, w))}.`
    void end
    const n = fed(p, w)
    const got = shares(p, w)
    return p.herds
      .map((h, i) => {
        const cols = p.job === 'two' ? (i === 0 ? w.mid : w.w - w.mid) : w.w
        const [rows, across] = turned ? [cols, w.h] : [w.h, cols]
        return `${String(rows)} ${rows === 1 ? 'row' : 'rows'} of ${String(across)} is ${squares(got[i] ?? 0)}. ${String(n[i] ?? 0)} of ${herdOf(h)} ${n[i] === 1 ? 'has' : 'have'} enough grass.`
      })
      .join(' ')
  },
} as const

// ── the lessons (PB-24, PB-25) ──
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'All the way round',
      text: 'This frame goes all the way round: 3 + 2 + 3 + 2 = 10 inches.',
    },
    { head: 'What fits inside', text: 'Inside are 2 rows of 3 squares: 2 × 3 = 6.' },
    {
      head: 'Same frame, less inside',
      text: '4 by 1 needs a frame of 10 too. But only 4 squares fit inside.',
    },
  ],
  [
    {
      head: 'Perimeter and area',
      text: 'The way round is the *perimeter*. The room inside is the *area*.',
    },
    {
      head: 'Two short rules',
      text: 'Perimeter = 2 × (length + width). Area = length × width.',
    },
    {
      head: 'A side you don’t know',
      text: 'The area is 6 and one side is 2. The other is 6 ÷ 2 = 3.',
    },
  ],
]

/** PB-27, TS-57. */
export function footOf(p: Pen): Bit[] {
  const n = (v: number): Bit => ({ chip: String(v), fill: '#fff3d0', ink: GIVEN })
  return p.job === 'sized'
    ? ['Your field needs ', n(p.area), ' square yards. How far is it round?']
    : ['You have ', n(p.roll), ' yards. How much grass can they go round?']
}
export const REAL = {
  title: 'Do farmers really care about the shape?',
  panels: [
    {
      head: 'Square saves fence',
      text: 'A square field needs the least fence of any with four sides and the same room.',
    },
    {
      head: 'But not too long',
      text: 'Farmers in Missouri are told: never more than 4 times as long as it is wide.',
    },
    {
      head: 'Bees know a trick',
      text: 'With many rooms side by side, six-sided ones need the least wall. Bees build those.',
    },
  ],
  foot: footOf(FIRST),
} as const
