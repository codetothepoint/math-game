// What the paper writes (specs/stalls/w09-vine-wall.md VW-03, VW-24): the player's average as it stands, never worked out before
// the result. Its colors are the town's (specs/stalls/w09-hollow-shops.md HS-02).
import {
  averageOf,
  growth,
  heightAt,
  inOrder,
  signed,
  spotsOf,
  written,
  type Written,
} from './average.ts'
import type { Rule, Vine } from './rounds.ts'

/** HS-02: teal, coral, blue and gold, and the paper's own ink for signs. */
export type Ink = 'much' | 'every' | 'long' | 'goal' | 'plain'
export interface Piece {
  readonly text: string
  readonly ink: Ink
  /** An exponent, raised (HS-04). */
  readonly up?: true
}
/** Over or under the line: one number less another. Null: an empty box, for a photo not pinned yet. */
export interface Line {
  readonly label: string
  readonly later: string | null
  readonly earlier: string | null
  readonly unit: string
}
/** What stands after the sign until the player submits: a goal, dashed (HS-03), or only what is asked. */
export type End =
  | { readonly sign: '=' | '>'; readonly goal: string; readonly unit: string }
  | { readonly sign: '='; readonly asks: string }
export type Paper =
  | { readonly kind: 'photos'; readonly top: Line; readonly under: Line; readonly end: End }
  /** VW-29: the dots' letters, and no numbers. */
  | {
      readonly kind: 'squares'
      readonly top: string
      readonly under: string
      readonly from: string | null
      readonly to: string | null
      readonly end: End
    }
  | {
      readonly kind: 'rule'
      readonly rule: readonly Piece[]
      readonly label: string
      /** Null until a day is pinned. */
      readonly less: readonly Piece[] | null
      /** As long as that can be, whatever day it is. */
      readonly most: readonly Piece[]
      readonly end: End
    }

/** Small words under a miss at level 5, before the number it has to beat (TS-58). */
export const MORE = 'you need more than '
/** Between the letters of two dots. */
export const TO = 'to'
export const letterOf = (dot: number): string => 'ABCDE'.charAt(dot)

const plain = (text: string): Piece => ({ text, ink: 'plain' })
/** The rule's right side, with `days` or a number of them in it. */
function side(rule: Rule, days: string): readonly Piece[] {
  if (rule.kind === 'double')
    return [
      { text: String(rule.start), ink: 'much' },
      plain('×'),
      { text: '2', ink: 'every' },
      { text: days, ink: 'long', up: true },
    ]
  return [
    ...(rule.times === 1 ? [] : [{ text: String(rule.times), ink: 'every' } as const, plain('×')]),
    { text: days, ink: 'long' },
    { text: '2', ink: 'plain', up: true },
    plain('+'),
    { text: String(rule.plus), ink: 'much' },
  ]
}
/** A sum taken from another needs its parentheses; a product doesn't. */
const whole = (rule: Rule, days: number): readonly Piece[] =>
  rule.kind === 'double'
    ? side(rule, String(days))
    : [plain('('), ...side(rule, String(days)), plain(')')]

export function paperOf(round: Vine, pins: readonly number[]): Paper {
  const [i, j] = inOrder(pins)
  if (round.level === 5) {
    const less = (day: number): readonly Piece[] => [
      ...whole(round.rule, day + 1),
      plain('−'),
      ...whole(round.rule, day),
    ]
    return {
      kind: 'rule',
      rule: [{ text: 'height', ink: 'much' }, plain('='), ...side(round.rule, 'days')],
      label: 'how much it grows that day',
      less: i === undefined ? null : less(i),
      most: less(5),
      end: { sign: '>', goal: String(round.goal), unit: 'cm' },
    }
  }
  if (round.level === 4)
    return {
      kind: 'squares',
      top: 'squares up',
      under: 'squares along',
      from: i === undefined ? null : letterOf(i),
      to: j === undefined ? null : letterOf(j),
      end: { sign: '=', asks: 'how steep?' },
    }
  const spots = spotsOf(round)
  const [a, b] = [i, j].map((k) => (k === undefined ? undefined : spots[k]))
  const text = (v: number | undefined): string | null => (v === undefined ? null : String(v))
  return {
    kind: 'photos',
    top: {
      label: round.ask === 'shrink' ? 'how much it changed' : 'how much it grew',
      later: text(b?.cm),
      earlier: text(a?.cm),
      unit: 'cm',
    },
    under: { label: 'how long it took', later: text(b?.day), earlier: text(a?.day), unit: 'days' },
    end:
      round.level === 3
        ? { sign: '=', goal: String(round.goal), unit: 'cm a day' }
        : { sign: '=', asks: 'how many cm a day?' },
  }
}

/** After the result (VW-10): what stands after the sign, `≈` in place of `=` where it was rounded. */
export type Came =
  | { readonly kind: 'photos'; readonly each: Written; readonly unit: 'cm a day' }
  /** The squares, in place of the letters, and how far it goes up for one along. */
  | {
      readonly kind: 'squares'
      readonly up: string
      readonly along: string
      readonly each: Written
      readonly unit: 'up for 1 along'
    }
  | {
      readonly kind: 'rule'
      /** The two heights, and one less the other. */
      readonly later: string
      readonly earlier: string
      readonly grew: string
      readonly unit: 'cm'
    }
export function cameOf(round: Vine, pins: readonly number[]): Came {
  const [i = 0, j = 1] = inOrder(pins)
  if (round.level === 5)
    return {
      kind: 'rule',
      later: String(heightAt(round.rule, i + 1)),
      earlier: String(heightAt(round.rule, i)),
      grew: String(growth(round.rule, i)),
      unit: 'cm',
    }
  const a = averageOf(round, [i, j])
  if (round.level === 4)
    return {
      kind: 'squares',
      up: signed(a.up),
      along: String(a.over),
      each: written(a),
      unit: 'up for 1 along',
    }
  return { kind: 'photos', each: written(a), unit: 'cm a day' }
}
