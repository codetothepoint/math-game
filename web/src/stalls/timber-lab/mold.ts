// How much mold a board has on a day to come, and whether four of them stand in order (specs/stalls/w09-timber-lab.md TL-01,
// §3, TL-20). A multiplier is a whole number of hundredths and every count is a fraction of whole numbers, so nothing that is
// judged is ever rounded (HS-16). Only what is drawn between today and the day asked for is.
import { comma } from '../shop/tens.ts'
import type { Board, Round } from './rounds.ts'

/** TL-24: what the carbon-14 in an old beam takes to halve: a rare kind, and the only one that does. */
export const CARBON_YEARS = 5730
/** No year is shorter, so this many days is never too long a time for it. */
const CARBON_DAYS = CARBON_YEARS * 365

export interface Exact {
  readonly over: bigint
  readonly under: bigint
}
/** A count lies from `least` to `most`: one and the same, but for the carbon, which no fraction says exactly. */
export interface Count {
  readonly least: Exact
  readonly most: Exact
}
const exactly = (e: Exact): Count => ({ least: e, most: e })

/** How many times a board's rule has worked by a day: 12 days of "every 3 days" are 4, and 4 of "twice a day" are 8. */
export const timesBy = (b: Board, day: number): number =>
  b.beam ? day / CARBON_DAYS : (day * b.twice) / b.every

export function countOn(b: Board, day: number): Count {
  const start = BigInt(b.start)
  if (b.beam)
    // 0.5 to a power between 0 and 1 is under 1, and never less than 1 take away that power.
    return {
      least: { over: start * BigInt(CARBON_DAYS - day), under: BigInt(CARBON_DAYS) },
      most: { over: start, under: 1n },
    }
  const times = timesBy(b, day)
  if (!Number.isInteger(times)) throw new Error(`not a whole number of times: ${String(times)}`)
  return exactly({ over: start * BigInt(b.by) ** BigInt(times), under: 100n ** BigInt(times) })
}

/** Below 0 where a is less than b for certain, above 0 where it is more, and 0 where they can't be told apart. */
export function compare(a: Count, b: Count): number {
  if (a.most.over * b.least.under < b.least.over * a.most.under) return -1
  if (a.least.over * b.most.under > b.most.over * a.least.under) return 1
  return 0
}
/** What b, the bigger one, is in hundredths of a, and by how many spots it is more: whole ones, never too many. */
export const percentOf = (a: Count, b: Count): number =>
  Number((100n * b.least.over * a.most.under) / (a.most.over * b.least.under))
export const spotsMore = (a: Count, b: Count): number =>
  Number(
    (b.least.over * a.most.under - a.most.over * b.least.under) / (a.most.under * b.least.under),
  )

/** TL-27: to the nearest spot. */
export const nearest = ({ least: { over, under } }: Count): number =>
  Number((2n * over + under) / (2n * under))
/** How many spots a board ends up with. */
export const endOf = (round: Round, i: number): number =>
  nearest(countOn(boardOf(round, i), round.day))
/**
 * How many spots to draw while the days go by, `day` being any time from 0 to the round's day. It starts at the board's own
 * count and ends at exactly what `endOf` says.
 */
export function spotsOn(round: Round, i: number, day: number): number {
  const b = boardOf(round, i)
  if (day <= 0) return b.start
  if (day >= round.day) return endOf(round, i)
  return Math.round(b.start * (b.by / 100) ** timesBy(b, day))
}
/** The most spots a board has at any time, which is today or at the end: the grid they are laid out on (spots.ts). */
export const mostOf = (round: Round, i: number): number =>
  Math.max(boardOf(round, i).start, endOf(round, i))

export function boardOf(round: Round, i: number): Board {
  const b = round.boards[i]
  if (!b) throw new Error(`no board ${String(i)}`)
  return b
}
/** From least to most. Each is its place in the list. */
export const orderOf = (counts: readonly Count[]): readonly number[] =>
  counts
    .map((count, i) => ({ count, i }))
    .sort((a, b) => compare(a.count, b.count))
    .map(({ i }) => i)
/** The boards from least to most on the day asked for. Each is its place in `round.boards`. */
export const rightOrder = (round: Pick<Round, 'boards' | 'day'>): readonly number[] =>
  orderOf(round.boards.map((b) => countOn(b, round.day)))

export type Verdict = 'right' | 'swap' | 'other'
/** What one place of the shelf shows once the days have gone by, from the left. */
export interface Ended {
  readonly board: number
  /** What stands under it: "207", and what its rule does (TL-10): "gains 20% a day". */
  readonly count: string
  readonly why: string
  /** It should trade places, or it is less than the one before it. */
  readonly marked: boolean
}
export interface Outcome {
  readonly verdict: Verdict
  /** Right, and the board with the most mold today ends up with the least. */
  readonly worstFirst: boolean
  readonly places: readonly Ended[]
}
/** §3. `shelf` has a board in every place. */
export function outcome(round: Round, shelf: readonly number[]): Outcome {
  const right = rightOrder(round)
  const off = shelf.flatMap((b, k) => (b === right[k] ? [] : [k]))
  const [a = 0, b = 0] = off
  const verdict: Verdict =
    off.length === 0 ? 'right' : off.length === 2 && b - a === 1 ? 'swap' : 'other'
  const less = (k: number): boolean =>
    k > 0 && right.indexOf(shelf[k] ?? 0) < right.indexOf(shelf[k - 1] ?? 0)
  const first = round.boards[right[0] ?? 0]?.start ?? 0
  return {
    verdict,
    // At level 5 every board is as bad as the others today, so none is the worst.
    worstFirst: verdict === 'right' && round.boards.filter((o) => o.start >= first).length === 1,
    places: shelf.map((board, k) => ({
      board,
      count: comma(endOf(round, board)),
      why: whyOf(boardOf(round, board)),
      marked: verdict === 'swap' ? off.includes(k) : less(k),
    })),
  }
}

/** A multiplier as people write it: 0.5, 1.2, 2. */
export const written = (hundredths: number): string => String(hundredths / 100)

const STEP: Readonly<Record<number, string>> = { 50: 'halves', 200: 'doubles', 300: 'triples' }
/** What happens each time, in words: "loses 10%". */
const change = (by: number): string =>
  by < 100 ? `loses ${String(100 - by)}%` : `gains ${String(by - 100)}%`
/** TL-10: what a rule does. Half lost is "loses 50%" where it is a share like the others, and "halves" where it has a clock. */
export function whyOf(b: Board): string {
  if (b.beam) return `halves every ${comma(CARBON_YEARS)} years`
  if (b.twice > 1) return `${change(b.by)} twice a day`
  if (b.every > 1)
    return `${b.clock ? (STEP[b.by] ?? change(b.by)) : change(b.by)} every ${String(b.every)} days`
  return b.by > 199 ? `${STEP[b.by] ?? change(b.by)} every day` : `${change(b.by)} a day`
}

/** A part of an exponent: how many times or how long (blue), the sign between, or what it is counted in. */
export interface Piece {
  readonly text: string
  readonly is: 'time' | 'sign' | 'unit'
}
/** A board's rule, to lay out: start × by to the power, with the words beside it or under it. */
export interface Rule {
  /** Teal. */
  readonly start: string
  /** Coral. Null where the rule is only in words (TL-22), and then there is no power either. */
  readonly by: string | null
  /** Raised (HS-04), and in parentheses where it has more than one number in it. */
  readonly power: { readonly pieces: readonly Piece[]; readonly parens: boolean } | null
  readonly words: string | null
}
const time = (text: string): Piece => ({ text, is: 'time' })
const sign = (text: string): Piece => ({ text, is: 'sign' })
const unit = (text: string): Piece => ({ text, is: 'unit' })
export function ruleOf(b: Board, day: number): Rule {
  const start = comma(b.start)
  const d = time(String(day))
  if (b.words) return { start, by: null, power: null, words: whyOf(b) }
  const by = written(b.by)
  if (b.beam) {
    const pieces = [d, unit('days'), sign('/'), time(comma(CARBON_YEARS)), unit('years')]
    return { start, by, power: { pieces, parens: true }, words: whyOf(b) }
  }
  // TL-25: here the words say only how often, because the multiplier is there to be read.
  if (b.twice > 1)
    return {
      start,
      by,
      power: { pieces: [time(String(b.twice)), sign('×'), d], parens: true },
      words: 'changes twice a day',
    }
  if (b.clock || b.every > 1)
    return {
      start,
      by,
      power: { pieces: [d, sign('/'), time(String(b.every))], parens: true },
      words: b.clock ? whyOf(b) : `changes every ${String(b.every)} days`,
    }
  return { start, by, power: { pieces: [d], parens: false }, words: null }
}
