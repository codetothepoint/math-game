// specs/stalls/w04-feed-barn.md §3 and §5: every word Feed Barn shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { came, wanted, type Dinner, type Sign } from './rounds.ts'

export const OPENING = 'Feed everyone just what the sign says'
/** FE-20: where a sign hangs over the dinner that is there already. */
export const BACKWARDS = 'Use the signs to feed the others'
export const RESULT = {
  right: 'Yes. Everyone is full.',
  short: 'Not yet. Somebody is still hungry.',
  over: 'Not yet. That was too much hay.',
} as const

const bales = (n: number): string => `${String(n)} ${n === 1 ? 'bale' : 'bales'}`
export type Says = readonly [lead: string, big: string, rest: string, who: string]
const nameOf = (d: Dinner, i: number): string => d.eaters[i]?.who ?? ''
/**
 * FE-02: what a sign says: the number, and against whom. One that hangs over the bigger dinner is a whole sentence, which begins
 * with the number that is there, or with whose dinner it is; or it would read as an order to feed the smaller one.
 */
export function signSays(d: Dinner, s: Sign): Says {
  const on = d.eaters[s.on]
  const lead = s.of < s.on || !on ? '' : on.given ? `${String(on.n)} is` : `The ${on.who} gets`
  return [
    lead,
    `${String(s.n)} ${s.by}`,
    s.by === 'times' ? 'as many as the' : 'than the',
    nameOf(d, s.of),
  ]
}
/** The player's own work in words, for a screen reader: a dinner or a ten at a time, and single bales. */
const work = (d: Dinner, big: number, one: number): string => {
  if (big + one === 0) return 'empty'
  const parts = []
  if (big > 0)
    parts.push(
      d.pile === 'ten'
        ? `${String(big)} ${big === 1 ? 'ten' : 'tens'}`
        : `${String(big)} ${big === 1 ? 'dinner' : 'dinners'} of ${String(d.many)}`,
    )
  if (one > 0) parts.push(bales(one))
  return parts.join(' and ')
}

export const NAME = {
  job(d: Dinner): string {
    const given = d.eaters
      .filter((e) => e.given)
      .map((e) => `The ${e.who} has ${bales(e.n)}.`)
      .join(' ')
    return `${given} ${d.signs
      .map((s) => {
        const [lead, ...rest] = signSays(d, s)
        return `${lead || `The ${nameOf(d, s.on)} gets`} ${rest.join(' ')}.`
      })
      .join(' ')}`
  },
  big: (d: Dinner) =>
    d.pile === 'ten'
      ? 'Ten bales in a net'
      : `A dinner of ${bales(d.many)}, like the ${nameOf(d, 0)}’s`,
  one: 'One bale',
  putBack: (what: string) => `Put back: ${what}`,
  trough: (d: Dinner, i: number, big: number, one: number) =>
    `The ${nameOf(d, i)}’s trough, ${work(d, big, one)}`,
  add: (d: Dinner, i: number, big: number, one: number) =>
    `Put it in the ${nameOf(d, i)}’s trough, ${work(d, big, one)}`,
  less: (d: Dinner, i: number, big: number, one: number) =>
    `Take the last off the ${nameOf(d, i)}’s trough, ${work(d, big, one)}`,
  held: (what: string) => `${what}. Whose trough?`,
  now: (d: Dinner, i: number, big: number, one: number) =>
    `The ${nameOf(d, i)}’s trough: ${work(d, big, one)}.`,
  full: (d: Dinner, i: number) => `The ${nameOf(d, i)}’s trough has no room for that.`,
  end: (d: Dinner, got: readonly number[]): string =>
    wanted(d)
      .map((i, k) => {
        const [g, want] = [got[k] ?? 0, d.eaters[i]?.n ?? 0]
        const the = `The ${nameOf(d, i)} got ${bales(g)}`
        return {
          just: `${the} and is full.`,
          short: `${the}, ${String(want - g)} short.`,
          over: `${the}, ${String(g - want)} over.`,
        }[came(g, want)]
      })
      .join(' '),
  short: (n: number) => `${String(n)} short`,
  over: (n: number) => `${String(n)} over`,
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Times as many',
      text: 'The mouse has 7 berries. The crow has 2 times as many: the same 7, 2 times.',
    },
    {
      head: 'More than',
      text: 'The fox has 2 more than the mouse: the same 7, and just 2 more.',
    },
    {
      head: 'Look at the words',
      text: '“Times as many” brings the whole lot again. “More than” only adds a few.',
    },
  ],
  [
    {
      head: 'How to write it',
      text: '14 = 2 × 7 says that 14 is 2 times as many as 7. It also says 14 is 7 times as many as 2.',
    },
    {
      head: 'Going back',
      text: 'The crow has 14, 2 times as many as the mouse. So the mouse has 14 ÷ 2 = 7.',
    },
    {
      head: 'Two ways to compare',
      text: '“Times as many” *compares* by multiplying. “More than” compares by adding.',
    },
  ],
]

/** TS-57, FE-24: what the page about the real world has to do with a round: how many times its sign says. */
export function footOf(times: number): Bit[] {
  const chip = { chip: String(times), fill: '#fff0b0', ink: '#b5301c' }
  return [chip, ' times the horse, ', chip, ' times the hay, just like on your sign.']
}
export const timesOf = (d: Dinner): number => d.signs.find((s) => s.by === 'times')?.n ?? 0
/** EW-04, TS-57: the page For real? opens. */
export const REAL = {
  title: 'Do big horses really eat that much?',
  panels: [
    {
      head: 'They eat by weight',
      text: 'A horse eats about 2 pounds of hay a day for every 100 pounds it weighs.',
    },
    { head: 'A small pony', text: 'A pony of 500 pounds eats about 10 pounds of hay.' },
    {
      head: 'A big workhorse',
      text: 'A workhorse of 2,000 pounds eats about 40: 4 times the pony, 4 times the hay.',
    },
  ],
  foot: footOf(3),
} as const
