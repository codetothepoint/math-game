// What the player has made of a round, as it is kept (specs/stalls/w09-seed-bank.md §2, SB-25, specs/stalls/w04-octus-shops.md
// SH-50): what is planted and which card is picked, or at level 5 the numbers on the label. What is kept may be anything at
// all, so everything is checked, and what doesn't fit the round is left out.
import { FULL, playFix, playGrow, repeats, type Outcome } from './grow.ts'
import type { Fix, Grow, Seed } from './rounds.ts'

export interface GrowWork {
  readonly kind: 'grow'
  readonly start: number
  /** Which of the round's four, from 0. */
  readonly card: number | null
}
export type Which = 'start' | 'by'
export interface FixWork {
  readonly kind: 'fix'
  readonly start: number
  readonly by: number
  /** The number the arrows change. */
  readonly picked: Which | null
}
export type Work = GrowWork | FixWork

/** SB-02, SB-24: how many beans the bed can take. */
export const HOLES = 8
export const room = (round: Grow): number => (round.bed === 'holes' ? HOLES : FULL)
/** SB-25: how far the arrows go, for either number. */
export const LEAST = 1
export const MOST = 9

export function fresh(round: Grow): GrowWork
export function fresh(round: Fix): FixWork
export function fresh(round: Seed): Work
export function fresh(round: Seed): Work {
  return round.kind === 'grow'
    ? { kind: 'grow', start: 0, card: null }
    : { kind: 'fix', start: round.label.start, by: repeats(round.label), picked: null }
}

const within = (v: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, Math.round(v)))
/** So many beans in the bed, as a slider sets it (SB-41). */
export const plant = (round: Grow, work: GrowWork, start: number): GrowWork => ({
  ...work,
  start: within(start, 0, room(round)),
})
/** SB-02: a tap on hole 1 to 8 plants up to it, and on the last planted one takes that out. */
export const tapHole = (round: Grow, work: GrowWork, hole: number): GrowWork =>
  plant(round, work, hole === work.start ? hole - 1 : hole)
/** SB-24: ten beans or one, in or out. What there is no room for, or what isn't there to take, changes nothing. */
export type Beans = 10 | 1 | -10 | -1
export const canBag = (round: Grow, work: GrowWork, beans: Beans): boolean =>
  work.start + beans >= 0 && work.start + beans <= room(round)
export const bag = (round: Grow, work: GrowWork, beans: Beans): GrowWork =>
  canBag(round, work, beans) ? { ...work, start: work.start + beans } : work
/** SB-03. */
export const pickCard = (round: Grow, work: GrowWork, card: number): GrowWork =>
  round.cards[card] ? { ...work, card } : work

/** SB-25. */
export const pickNumber = (work: FixWork, picked: Which): FixWork => ({ ...work, picked })
export const canTurn = (work: FixWork, by: 1 | -1): boolean =>
  work.picked !== null && work[work.picked] + by >= LEAST && work[work.picked] + by <= MOST
export const turn = (work: FixWork, by: 1 | -1): FixWork =>
  work.picked !== null && canTurn(work, by)
    ? { ...work, [work.picked]: work[work.picked] + by }
    : work
/** Whether a number on the label isn't the one that was printed there. */
export const isChanged = (round: Fix, work: FixWork, which: Which): boolean =>
  work[which] !== fresh(round)[which]

/** SB-04: something planted and a card picked, or something changed on the label. */
export function ready(round: Seed, work: Work): boolean {
  if (round.kind === 'grow') return work.kind === 'grow' && work.start > 0 && work.card !== null
  return work.kind === 'fix' && (isChanged(round, work, 'start') || isChanged(round, work, 'by'))
}
/** What comes of it: null while it isn't ready. */
export function outcomeOf(round: Seed, work: Work): Outcome | null {
  if (!ready(round, work)) return null
  if (round.kind === 'fix') return work.kind === 'fix' ? playFix(round, work.start, work.by) : null
  const card = work.kind === 'grow' && work.card !== null ? round.cards[work.card] : undefined
  return card ? playGrow(round, work.start, card) : null
}
export const isRight = (round: Seed, work: Work): boolean => outcomeOf(round, work)?.right ?? false

/** HS-12: what Again starts with: a miss as it was left, and from the start where it was right. */
export const again = (round: Seed, work: Work): Work | null => (isRight(round, work) ? null : work)

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : null
const whole = (x: unknown, low: number, high: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= low && x <= high ? x : null

export function restore(round: Grow, x: unknown): GrowWork
export function restore(round: Fix, x: unknown): FixWork
export function restore(round: Seed, x: unknown): Work
export function restore(round: Seed, x: unknown): Work {
  const o = obj(x)
  if (o?.['kind'] !== round.kind) return fresh(round)
  if (round.kind === 'grow') {
    const start = whole(o['start'], 0, room(round))
    if (start === null) return fresh(round)
    return { kind: 'grow', start, card: whole(o['card'], 0, round.cards.length - 1) }
  }
  const [start, by] = [whole(o['start'], LEAST, MOST), whole(o['by'], LEAST, MOST)]
  if (start === null || by === null) return fresh(round)
  const picked = o['picked'] === 'start' || o['picked'] === 'by' ? o['picked'] : null
  return { kind: 'fix', start, by, picked }
}
