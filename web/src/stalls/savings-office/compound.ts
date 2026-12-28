// What a rate or a dial comes to, and whether it is right (specs/stalls/w09-savings-office.md §3, §4). Amounts are whole
// numbers over a power of 100, so they are exact (SO-11, HS-16); only what is written is ever rounded, and then it says so.
import { comma } from '../shop/tens.ts'
import {
  bestOf,
  evenShare,
  power,
  shrinks,
  yearly,
  type Offer,
  type OffersRound,
  type RateRound,
  type Three,
  type Times,
} from './rounds.ts'

/** A number as it is written, with ≈ before it where that isn't all of it. */
export interface Written {
  readonly text: string
  readonly exact: boolean
}
/** top / under, to so many places after the point. */
function decimals(top: number, under: number, places: number, trim: boolean): Written {
  const [n, d] = [BigInt(top) * 10n ** BigInt(places), BigInt(under)]
  const digits = String((2n * n + d) / (2n * d)).padStart(places + 1, '0')
  const [whole, rest] = [digits.slice(0, digits.length - places), digits.slice(-places)]
  const kept = trim ? rest.replace(/0+$/, '') : /^0*$/.test(rest) ? '' : rest
  const exact = n % d === 0n
  return { text: `${exact ? '' : '≈ '}${comma(Number(whole))}${kept ? `.${kept}` : ''}`, exact }
}
/** Dollars and cents, or at level 3 percents: "$144", "$148.84", "≈ $1,367.63", "148.84%". */
function amount(r: RateRound, top: number, under: number): Written {
  if (r.level === 3) {
    const { text, exact } = decimals(top * 100, under, 2, true)
    return { text: `${text}%`, exact }
  }
  const { text, exact } = decimals(top, under, 2, false)
  return { text: exact ? `$${text}` : text.replace('≈ ', '≈ $'), exact }
}

export type Verdict = 'right' | 'high' | 'low'
/** Where the last stack stops: on the line, over it or under it. At level 5 too, where over it means too little was lost. */
export function judge(r: RateRound, percent: number): Verdict {
  const [had, need] = [percent, r.percent].map((p) => power(p, r.times, shrinks(r)))
  if (had === undefined || need === undefined) throw new Error(r.id)
  return had === need ? 'right' : had > need ? 'high' : 'low'
}

export interface Stack {
  /** How high, where the start is 1: for drawing only. */
  readonly tall: number
  readonly text: string
  /** What came on top of the one before, or off it. Null for the first. */
  readonly change: Written | null
}
/** SO-10: the player shared the gain out evenly, or as near to that as the slider goes. */
export interface Even {
  /** The new money of the first time, which the last stack has as many times as there are times: "$22". */
  readonly each: string
  /** What growing the growth added on top of those (at level 5, what losing less each time left): "$4.84". */
  readonly rest: Written
  /** True where that is exactly what lies over the line. */
  readonly all: boolean
}
export interface Outcome {
  readonly verdict: Verdict
  /** The start and what it is after each time. */
  readonly stacks: readonly Stack[]
  /** What the last stack comes to, and the goal, as they stand in the scene. */
  readonly end: Written
  readonly goal: string
  readonly goalTall: number
  /** What it goes past the line by, or stops short of it. Null when it is right. */
  readonly off: Written | null
  readonly even: Even | null
}
/** SO-10: whether a rate is the even share, or one of the two notches it lies between. */
export function isEven(r: RateRound, percent: number): boolean {
  const { over, under } = evenShare(r)
  return Math.abs(percent * under - over) < r.slider.gap * under
}
/** What the paper and the scene come to with a rate, all the way to the end (§3). */
export function outcome(r: RateRound, percent: number): Outcome {
  const down = shrinks(r)
  const under = 100 ** r.times
  const at = (p: number, k: number): number => r.start * power(p, k, down) * 100 ** (r.times - k)
  const had = Array.from({ length: r.times + 1 }, (_, k) => at(percent, k))
  const [start = 0, first = 0] = had
  const end = had[r.times] ?? 0
  const need = at(r.percent, r.times)
  const each = Math.abs(first - start)
  const rest = Math.abs(end - start - (down ? -1 : 1) * r.times * each)
  return {
    verdict: judge(r, percent),
    stacks: had.map((v, k) => ({
      tall: v / start,
      text: amount(r, v, under).text,
      change: k === 0 ? null : amount(r, Math.abs(v - (had[k - 1] ?? 0)), under),
    })),
    end: amount(r, end, under),
    goal: amount(r, need, under).text,
    goalTall: need / start,
    off: end === need ? null : amount(r, Math.abs(end - need), under),
    even: isEven(r, percent)
      ? {
          each: amount(r, each, under).text,
          rest: amount(r, rest, under),
          all: rest === Math.abs(end - need),
        }
      : null,
  }
}
/** SO-02: what the first stack after now has while the knob moves: the new money, or what is lost, and what it is in all. */
export function firstStack(
  r: RateRound,
  percent: number,
): { readonly tall: number; readonly text: string; readonly change: string } {
  const each = r.start * percent
  const all = r.start * power(percent, 1, shrinks(r))
  return {
    tall: all / (100 * r.start),
    text: amount(r, all, 100).text,
    change: amount(r, each, 100).text,
  }
}

/** SO-03: what the paper writes. */
export interface Paper {
  /** "100". Null at level 3, where there are only the rates. */
  readonly start: string | null
  /** "1.22", at level 3 "1 + 0.22", which stands in parentheses. */
  readonly base: string
  readonly exponent: string
  readonly goal: string
}
const hundredths = (v: number): string => (v / 100).toFixed(2)
export const paperOf = (r: RateRound, percent: number): Paper => ({
  start: r.level === 3 ? null : comma(r.start),
  base:
    r.level === 3
      ? `1 + ${hundredths(percent)}`
      : hundredths(100 + (shrinks(r) ? -percent : percent)),
  exponent: String(r.times),
  goal: onPaper(r, r.percent).text,
})
/** What the paper comes to: a plain number, "148.84" or "1.4884". Where it isn't exact the equals sign is ≈ (SO-11). */
export function onPaper(r: RateRound, percent: number): Written {
  const top = r.start * power(percent, r.times, shrinks(r))
  const { text, exact } = decimals(top, 100 ** r.times, r.level === 3 ? 4 : 2, r.level === 3)
  return { text: text.replace('≈ ', ''), exact }
}

// ── level 4 ──
/** "1%", "12.5%". */
export const rateText = (tenths: number): string => `${String(tenths / 10)}%`
/** SO-23: what a dial writes on its card, at whatever it is set to. */
export interface Dialed {
  /** "1.01", "1.005", "1.125". */
  readonly base: string
  readonly exponent: string
  /** "≈ 12.7%", or "12.5%" where that is all of it. */
  readonly year: Written
}
export function dialed(o: Offer, times: Times): Dialed {
  const { tenths, exact } = yearly(o, times)
  const text = `${exact ? '' : '≈ '}${(tenths / 10).toFixed(1).replace('.0', '')}%`
  return { base: String((1000 + o.tenths) / 1000), exponent: String(times), year: { text, exact } }
}
export type OffersVerdict = 'right' | 'dial' | 'ribbon'
export interface OffersOutcome {
  readonly verdict: OffersVerdict
  /** Which dials say how often their card pays: the others show their calendar. */
  readonly dials: Three<boolean>
  /** The best card. Never shown while a round has something to put right (HS-11). */
  readonly best: number
}
export function judgeOffers(
  r: OffersRound,
  dials: Three<Times | null>,
  ribbon: number | null,
): OffersOutcome {
  const right = [0, 1, 2].map((i) => dials[i] === r.offers[i]?.times)
  const best = bestOf(r.offers)
  return {
    verdict: right.includes(false) ? 'dial' : ribbon === best ? 'right' : 'ribbon',
    dials: [right[0] === true, right[1] === true, right[2] === true],
    best,
  }
}
