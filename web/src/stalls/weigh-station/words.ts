// specs/stalls/w04-weigh-station.md §3 and §6: every word Weigh Station shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import { listed } from '../shop/say.ts'
import { comma } from '../shop/tens.ts'
import { rollsTo, stepOf, type Stuck } from './rounds.ts'

export const OPENING = 'Catch each truck at the nearest sign'
/** WS-20: where a truck can stand just as near to two, and the hilltops have a sign too. */
export const TOP_OPENING = 'Catch each truck where it rolls down to'
/** WS-02, WS-05, WS-10: what the numbers on a card, on a hilltop and between two dips are. */
export const LABEL = {
  from: 'starts at',
  to: 'rolls to',
  /** The same two on a card too small for them. */
  near: 'from',
  till: 'to',
  top: 'halfway',
  far: 'away',
} as const
export const RESULT = {
  right: 'Yes. Every truck was caught.',
  away: 'Not yet. Look which way this truck rolled.',
} as const

const EVERY: Readonly<Record<number, string>> = {
  100: 'hundred',
  1000: 'thousand',
  10_000: 'ten thousand',
}
/** Which tow truck, where three trucks have the same number. */
const which = (s: Stuck, i: number): string =>
  `the truck at ${comma(s.trucks[i]?.at ?? 0)}` +
  (s.roads.length > 1 ? ` on the ${EVERY[stepOf(s, i)] ?? ''}s road` : '')

/** WS-24: what a sign on a card says when it is tapped, and what a screen reader says for it. */
export const MEANS = {
  about: { shown: 'means “about”', told: 'The wavy sign means “about”.' },
  umbrella: { shown: '', told: 'This truck got away.' },
} as const

export const NAME = {
  job(s: Stuck): string {
    const top = s.tops ? ' A truck exactly halfway, on the very top, rolls on, up the numbers.' : ''
    const [road] = s.roads
    if (s.roads.length > 1)
      return (
        `Three trucks are stuck at ${comma(s.trucks[0]?.at ?? 0)}, each on a road of its own. ` +
        `The dips, each with a sign, are at every ${listed(s.roads.map((r) => EVERY[r.step] ?? ''))}.${top}`
      )
    if (!road) return ''
    return (
      `Three trucks are stuck, at ${listed(s.trucks.map((t) => comma(t.at)))}. ` +
      `There is a dip with a sign at every ${EVERY[road.step] ?? ''}, from ${comma(road.first)} to ` +
      `${comma(road.first + (road.dips - 1) * road.step)}, with a hill between them.${top}`
    )
  },
  take: (s: Stuck, i: number, at: number | null) =>
    `Tow truck for ${which(s, i)}, ${at === null ? 'not sent yet' : `waiting at ${comma(at)}`}`,
  home: (s: Stuck, i: number) => `Bring back the tow truck for ${which(s, i)}`,
  leave: (s: Stuck, i: number) => `Leave the tow truck for ${which(s, i)}`,
  dip: (at: number) => `Dip at ${comma(at)}`,
  send: (at: number) => `Send it to ${comma(at)}`,
  held: (s: Stuck, i: number) => `Tow truck for ${which(s, i)}. Where to?`,
  sent: (s: Stuck, i: number, at: number) =>
    `Waiting at ${comma(at)} for ${which(s, i)}. ${comma(s.trucks[i]?.at ?? 0)} is about ${comma(at)}.`,
  back: 'It is back in the yard.',
  end(s: Stuck, ok: readonly boolean[]): string {
    return s.trucks
      .map((t, i) => {
        const to = rollsTo(t.at, stepOf(s, i))
        const way = to < t.at ? 'back' : 'on'
        return `The truck at ${comma(t.at)} rolls ${way} to ${comma(to)}, ${ok[i] ? 'and is caught' : 'into the puddle'}.`
      })
      .join(' ')
  },
} as const

export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'Two dips',
      text: '362 is between 300 and 400. The ball will roll to one of them.',
    },
    { head: 'Find the top', text: 'The top is halfway between: 350.' },
    { head: 'Which side?', text: '362 is past the top, so it rolls to 400.' },
  ],
  [
    {
      head: 'Rounding',
      text: 'That’s called *rounding*. 362 rounds to 400. The wavy sign means “is about”.',
    },
    {
      head: 'Right on the top',
      text: '350 is just as near to both. Most people round it up, to 400.',
    },
    {
      head: 'Other hills',
      text: 'With a dip at every ten, 362 rolls back to 360. Round to the place you need.',
    },
  ],
]
