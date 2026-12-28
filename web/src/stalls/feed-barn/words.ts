// specs/stalls/w04-feed-barn.md §3 and §5: every word Feed Barn shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { came, wanted, type Dinner, type Sign } from './rounds.ts'

export const OPENING = 'Feed everyone just what the sign says'
export const RESULT = {
  right: 'Yes. Everyone is full.',
  short: 'Not yet. Somebody is still hungry.',
  over: 'Not yet. That was too much hay.',
} as const

const bales = (n: number): string => `${String(n)} ${n === 1 ? 'bale' : 'bales'}`
/** What a sign says, in its two parts: the number, and against whom. */
export const SAYS = (s: Sign, who: string): readonly [big: string, rest: string, who: string] => [
  `${String(s.n)} ${s.by}`,
  s.by === 'times' ? 'as many as the' : 'than the',
  who,
]
const nameOf = (d: Dinner, i: number): string => d.eaters[i]?.who ?? ''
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
      .map((s) => `The ${nameOf(d, s.on)} gets ${SAYS(s, nameOf(d, s.of)).join(' ')}.`)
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

/** EW-04: the page For real? opens. */
export const REAL = {
  title: 'Do big horses really eat that much?',
  cards: [
    {
      head: 'They eat by weight',
      text: 'A horse eats about 2 pounds of hay a day for every 100 pounds it weighs.',
    },
    { head: 'A small pony', text: 'A pony of 500 pounds eats about 10 pounds of hay.' },
    { head: 'A big workhorse', text: 'A workhorse of 2,000 pounds eats about 40.' },
  ],
  foot: '4 times the horse, 4 times the hay. That is why a barn says “times as much”.',
} as const
