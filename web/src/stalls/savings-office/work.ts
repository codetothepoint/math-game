// What the player has made of a round, as it is kept (specs/stalls/w04-octus-shops.md SH-50): the notch the knob is on, or
// the three dials and the ribbon. What is kept may be anything at all, so everything is checked.
import { judge, judgeOffers } from './compound.ts'
import {
  rateAt,
  TIMES,
  type OffersRound,
  type RateRound,
  type SavingsRound,
  type Three,
  type Times,
} from './rounds.ts'

export interface RateWork {
  readonly kind: 'rate'
  /** The round it was made in: another one's work fits none of it. */
  readonly of: string
  /** The notch, from 0. */
  readonly at: number
  /** SO-04: the player has touched the slider. */
  readonly moved: boolean
}
export interface OffersWork {
  readonly kind: 'offers'
  readonly of: string
  /** Null until the player sets it. */
  readonly dials: Three<Times | null>
  /** The card with the ribbon on. */
  readonly ribbon: number | null
}
export type Work = RateWork | OffersWork

/** SO-20: a slider starts at its low end, and no dial is set. */
export function fresh(r: RateRound): RateWork
export function fresh(r: OffersRound): OffersWork
export function fresh(r: SavingsRound): Work
export function fresh(r: SavingsRound): Work {
  return r.kind === 'rate'
    ? { kind: 'rate', of: r.id, at: 0, moved: false }
    : { kind: 'offers', of: r.id, dials: [null, null, null], ribbon: null }
}

// ── moves ──
/** The knob to a notch, or to the nearest there is. A tap on the one it is on already is a move too: it picks that one. */
export const slide = (r: RateRound, work: RateWork, at: number): RateWork => ({
  ...work,
  at: Math.min(r.slider.notches - 1, Math.max(0, Math.round(at))),
  moved: true,
})
/** The dial of a card to so many times a year. */
export function turn(work: OffersWork, card: number, times: Times): OffersWork {
  const [a, b, c] = work.dials.map((t, i) => (i === card ? times : t))
  return { ...work, dials: [a ?? null, b ?? null, c ?? null] }
}
/** A dial by keys (SO-41): on to the next, or from nothing to the first or the last. It stops at either end. */
export function turnBy(work: OffersWork, card: number, by: -1 | 1): OffersWork {
  const now = work.dials[card] ?? null
  const to =
    now === null
      ? by === 1
        ? 0
        : TIMES.length - 1
      : Math.min(TIMES.length - 1, Math.max(0, TIMES.indexOf(now) + by))
  return turn(work, card, TIMES[to] ?? 1)
}
/** The ribbon onto a card, or off again. */
export const award = (work: OffersWork, card: 0 | 1 | 2 | null): OffersWork => ({
  ...work,
  ribbon: card,
})

/** The rate the knob is on. */
export const percentOf = (r: RateRound, work: RateWork): number => rateAt(r.slider, work.at)

/** SO-04, SO-23. */
export const ready = (_: SavingsRound, work: Work): boolean =>
  work.kind === 'rate' ? work.moved : work.ribbon !== null && !work.dials.includes(null)
export function isRight(r: SavingsRound, work: Work): boolean {
  if (r.kind === 'rate') return work.kind === 'rate' && judge(r, percentOf(r, work)) === 'right'
  return work.kind === 'offers' && judgeOffers(r, work.dials, work.ribbon).verdict === 'right'
}
/** HS-12: what Again starts with: the round as it was left, or from the start where it was right. */
export const again = (r: SavingsRound, work: Work): Work | null => (isRight(r, work) ? null : work)

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : null
const whole = (x: unknown, most: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= most ? x : null

export function restore(r: RateRound, x: unknown): RateWork
export function restore(r: OffersRound, x: unknown): OffersWork
export function restore(r: SavingsRound, x: unknown): Work
export function restore(r: SavingsRound, x: unknown): Work {
  const o = obj(x)
  if (o?.['kind'] !== r.kind || o['of'] !== r.id) return fresh(r)
  if (r.kind === 'rate') {
    const at = whole(o['at'], r.slider.notches - 1)
    return at === null ? fresh(r) : { ...fresh(r), at, moved: at > 0 || o['moved'] === true }
  }
  const kept: readonly unknown[] = Array.isArray(o['dials']) ? o['dials'] : []
  const dial = (i: number): Times | null => TIMES.find((t) => t === kept[i]) ?? null
  return { ...fresh(r), dials: [dial(0), dial(1), dial(2)], ribbon: whole(o['ribbon'], 2) }
}
