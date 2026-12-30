// How a patch grows, and whether it is the one the label describes (specs/stalls/w09-seed-bank.md §3, SB-20). Every number is
// a whole one or a fraction of two whole ones all the way, and only what is written beside a patch the player got otherwise is
// ever rounded.
import { comma } from '../shop/tens.ts'
import type { Card, Fix, Grow, Rule, Seed } from './rounds.ts'

/** What happens to a patch every season: so many times as many (n / d), or so many more, or fewer where `add` is under 0. */
export type Season =
  | { readonly by: 'times'; readonly n: number; readonly d: number }
  | { readonly by: 'plus'; readonly add: number }

const times = (n: number, d = 1): Season => ({ by: 'times', n, d })
const plus = (add: number): Season => ({ by: 'plus', add })
export function seasonOf(card: Card): Season {
  switch (card.what) {
    case 'turns':
      return times(card.n)
    // SB-23: the old plants are still there, so it is one more time as many than it says.
    case 'stays':
      return times(card.n + 1)
    case 'patch':
    case 'come':
      return plus(card.n)
    case 'eat':
      return plus(-card.n)
    case 'eatShare':
      return times(card.of - 1, card.of)
    case 'leaveShare':
      return times(1, card.of)
    case 'moreShare':
      return times(card.of + 1, card.of)
  }
}
export const sameSeason = (a: Season, b: Season): boolean =>
  a.by === 'times'
    ? b.by === 'times' && a.n * b.d === b.n * a.d
    : b.by === 'plus' && a.add === b.add

/** One bed after so many seasons, exactly: over / under. Mice can't eat more than there is. */
const amount = (
  start: number,
  s: Season,
  after: number,
): { readonly over: number; readonly under: number } =>
  s.by === 'times'
    ? { over: start * s.n ** after, under: s.d ** after }
    : { over: Math.max(0, start + s.add * after), under: 1 }

/** SB-20: the most plants a bed is drawn with, and the most that are drawn in full size. */
export const FULL = 100
export const BIG = 30
export interface Bed {
  /** To the nearest whole plant. `exact` is false where that isn't quite what it comes to. */
  readonly count: number
  readonly exact: boolean
  /** The count as it is written: 24, 1,280. Where it isn't exact, "about" goes before it. */
  readonly text: string
  /** How many plants to draw, whether that is all of them, and whether they are the small ones in rows of ten. */
  readonly drawn: number
  readonly all: boolean
  readonly small: boolean
}
export function bedOf(start: number, s: Season, after: number): Bed {
  const { over, under } = amount(start, s, after)
  const half = 2 * over + under
  const count = (half - (half % (2 * under))) / (2 * under)
  const drawn = Math.min(count, FULL)
  return {
    count,
    exact: over % under === 0,
    text: comma(count),
    drawn,
    all: drawn === count,
    small: drawn > BIG,
  }
}
/** The start, and then each season. */
export const bedsOf = (start: number, s: Season, seasons: number): readonly Bed[] =>
  Array.from({ length: seasons + 1 }, (_, k) => bedOf(start, s, k))

/** 4 / 5 is 0.8. Every share there is comes to two decimals at most. */
export const decimal = (n: number, d: number): string => {
  const hundredths = (n * 100) / d
  const rest = hundredths % 100
  const whole = String((hundredths - rest) / 100)
  return rest === 0 ? whole : `${whole}.${String(rest).padStart(2, '0').replace(/0$/, '')}`
}
export type Sign = '×' | '+' | '−'
/** What a season does as it is written: × and 0.8, or − and 10. Also for the tag between two beds. */
export const writtenSeason = (s: Season): { readonly sign: Sign; readonly by: string } =>
  s.by === 'times'
    ? { sign: '×', by: decimal(s.n, s.d) }
    : { sign: s.add < 0 ? '−' : '+', by: String(Math.abs(s.add)) }

/** SB-10: `3 × 2 × 2 × 2 = 24`: the start, then the sign and one number for each season, and what it comes to. */
export interface Sum {
  readonly start: string
  readonly sign: Sign
  readonly each: readonly string[]
  readonly equals: '=' | '≈'
  readonly total: string
}
export function sumOf(start: number, s: Season, seasons: number): Sum {
  const { sign, by } = writtenSeason(s)
  const last = bedOf(start, s, seasons)
  const each: string[] = []
  // Once the mice have had them all there is nothing more to take off, and what is written stays true: 13 − 10 − 3 = 0.
  let left = start
  for (let k = 0; k < seasons; k++) {
    if (sign !== '−' || left >= Number(by)) each.push(by)
    else if (left > 0) each.push(String(left))
    left = Math.max(0, left - Number(by))
  }
  return { start: String(start), sign, each, equals: last.exact ? '=' : '≈', total: last.text }
}
export const sumText = ({ start, sign, each, equals, total }: Sum): string =>
  [start, ...each.flatMap((v) => [sign, v]), equals, total].join(' ')

/** The rule in the pieces it is set in: a power has the seasons up beside `by`, a line has `× seasons` after it. */
export interface RuleParts {
  readonly form: 'power' | 'line'
  readonly start: string
  readonly sign: Sign
  readonly by: string
}
export const partsOf = (rule: Rule): RuleParts => ({
  form: rule.season.by === 'times' ? 'power' : 'line',
  start: String(rule.start),
  ...writtenSeason(rule.season),
})
/** `3 × 2^seasons`, `3 + 2 × seasons`; `turned` (SB-01) the other way round: `2^seasons × 3`, `2 × seasons + 3`. */
export function ruleText(rule: Rule, turned = false): string {
  const { form, start, sign, by } = partsOf(rule)
  const each = `${by}${form === 'power' ? '^seasons' : ' × seasons'}`
  return turned ? `${each} ${sign} ${start}` : `${start} ${sign} ${each}`
}

/** The table of §3: `old` is SB-23's own line, and the last two are level 5's. */
export type Result = 'right' | 'start' | 'seasons' | 'both' | 'old' | 'labelRight' | 'labelOff'
export interface Outcome {
  readonly right: boolean
  readonly result: Result
  /** The player's beds, and those the rule asks for, or at level 5 those that really grew. */
  readonly mine: readonly Bed[]
  readonly asked: readonly Bed[]
  /** What the player made, written out, and at the end what it should have come to: the goal (HS-03). */
  readonly sum: Sum
  readonly goal: string
  /** What the player's patch does each season, and what the asked one does, for the tags between beds. */
  readonly season: Season
  readonly askedSeason: Season
  /** SB-06: the rule that the player's patch really follows, written the way the goal is; null where the mice ran out of plants. */
  readonly follows: { readonly rule: Rule; readonly turned: boolean } | null
}

function outcome(
  result: Result,
  mine: Rule,
  asked: Rule,
  seasons: number,
  turned = false,
): Outcome {
  const takes = mine.season.by === 'plus' && mine.season.add < 0 ? -mine.season.add : 0
  return {
    right: result === 'right' || result === 'labelRight',
    result,
    mine: bedsOf(mine.start, mine.season, seasons),
    asked: bedsOf(asked.start, asked.season, seasons),
    sum: sumOf(mine.start, mine.season, seasons),
    goal: bedOf(asked.start, asked.season, seasons).text,
    season: mine.season,
    askedSeason: asked.season,
    // What is taken away can't stand first (SB-01).
    follows: takes * seasons > mine.start ? null : { rule: mine, turned: turned && takes === 0 },
  }
}
/** SB-23: they took the rule's own number for how many each plant adds. */
const isOld = (card: Card, { season }: Rule): boolean =>
  card.what === 'stays' && season.by === 'times' && season.d === 1 && card.n === season.n

export function playGrow(round: Grow, start: number, card: Card): Outcome {
  const { rule, seasons } = round
  const mine: Rule = { start, season: seasonOf(card) }
  const [begins, goes] = [start === rule.start, sameSeason(mine.season, rule.season)]
  const result = !begins
    ? goes
      ? 'start'
      : 'both'
    : goes
      ? 'right'
      : isOld(card, rule)
        ? 'old'
        : 'seasons'
  return outcome(result, mine, rule, seasons, round.turned)
}

/** SB-25: the label with the player's numbers on it. Its kind stays as it was. */
export const labelWith = (round: Fix, start: number, by: number): Rule => ({
  start,
  season: round.label.season.by === 'times' ? times(by) : plus(by),
})
export function playFix(round: Fix, start: number, by: number): Outcome {
  const { grew, seasons } = round
  const mine = labelWith(round, start, by)
  const right = mine.start === grew.start && sameSeason(mine.season, grew.season)
  return outcome(right ? 'labelRight' : 'labelOff', mine, grew, seasons)
}
/** The number that repeats on a level 5 label, where it is always a whole one. */
export const repeats = ({ season }: Rule): number => (season.by === 'times' ? season.n : season.add)

/** The rule the round is about: what is asked for, or what really grew. */
export const askedOf = (round: Seed): Rule => (round.kind === 'grow' ? round.rule : round.grew)
