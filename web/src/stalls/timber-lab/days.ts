// The days that go by (specs/stalls/w09-timber-lab.md §3): the steps they are played out in, and the counts that come up under the
// boards and are held up to each other.
import { ease, type Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { comma } from '../shop/tens.ts'
import * as D from './draw.ts'
import { mostOf, spotsOn, whyOf, type Outcome } from './mold.ts'
import type { Plan } from './plan.ts'
import type { Round } from './rounds.ts'
import { SIGN } from './words.ts'

/** How far a result has come. */
export interface Show {
  readonly out: Outcome
  /** The shelf has grown for the counts. */
  open: number
  day: number
  /** The reasons are there. */
  known: number
  /** How many counts have been held up to the one before. */
  met: number
  end: number
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const f = (v: number): string => String(Math.round(v * 100) / 100)
/** Whether the count in place k is less than the one before it. */
const falls = (round: Round, { places }: Outcome, k: number): boolean => {
  const [a, b] = [places[k - 1], places[k]]
  return !!a && !!b && spotsOn(round, b.board, round.day) < spotsOn(round, a.board, round.day)
}

type TypeOf = (why: string) => D.CardType
export const typeOfCards = (p: Plan, round: Round): TypeOf =>
  D.cardType(
    p.cards[0] ?? p.shelf,
    round.boards.map(whyOf),
    SIGN.spots(round.day),
    round.boards.map((_, i) => comma(mostOf(round, i))),
  )
export const NOTHING = { cards: '', signs: '' } as const
/** The four cards, and the signs between them. */
export function countsOf(
  p: Plan,
  round: Round,
  s: Show,
  type: TypeOf,
): { readonly cards: string; readonly signs: string } {
  const { places, verdict } = s.out
  const upright = p.mode === 'column'
  const most = Math.max(...round.boards.map((_, i) => mostOf(round, i)))
  const right = verdict === 'right'
  let cards = ''
  let signs = ''
  places.forEach((it, k) => {
    const r = p.cards[k]
    const slot = p.places[k]
    if (!r || !slot) return
    const count = spotsOn(round, it.board, s.day)
    const one =
      (upright ? '' : D.string(r.x + r.w / 2, slot.y + slot.h, r.y + 2)) +
      D.countCard({ ...r, y: r.y + (1 - s.open) * 16 }, type(it.why), {
        count,
        when: SIGN.spots(Math.floor(s.day + 1e-6)),
        why: it.why,
        known: s.known,
        good: right ? clamp(s.end * 2.2 - k * 0.4, 0, 1) : 0,
        bad: it.marked ? s.end : 0,
        part: count / most,
      })
    cards += s.open < 1 ? `<g opacity="${f(s.open)}">${one}</g>` : one
    const last = p.cards[k - 1]
    if (!last) return
    const [x, y] = upright
      ? [r.x + r.w - 21, (last.y + last.h + r.y) / 2]
      : [(last.x + last.w + r.x) / 2, r.y + Math.min(26, r.h * 0.3)]
    const trade = verdict === 'swap' && it.marked && (places[k - 1]?.marked ?? false)
    const sign: D.Sign = trade && s.end > 0.4 ? 'trade' : falls(round, s.out, k) ? 'more' : 'less'
    const size = p.w < 130 ? 11 : 13.5
    signs += D.between(x, y, size, sign, upright, clamp(s.met - k, 0, 1), right ? s.end : 0)
  })
  return { cards, signs }
}

/** The steps of a result. `changed` runs whenever `s` has. */
export function daysOf(round: Round, s: Show, shop: Shop, changed: () => void): Step[] {
  const { day } = round
  const right = s.out.verdict === 'right'
  const steps: Step[] = []
  const add = (at: number, lasts: number, set: (k: number) => void, sound?: () => void): void => {
    steps.push({
      at,
      for: lasts,
      show: (k) => {
        set(k)
        changed()
      },
      ...(sound ? { sound } : {}),
    })
  }
  add(
    0,
    0.4,
    (k) => (s.open = Math.max(s.open, ease(k))),
    () => {
      shop.play('slide')
    },
  )
  let t = 0.65
  // A few days are taken one by one, and many run on.
  const few = day < 6
  const each = clamp(2.5 / day, 0.09, 0.75)
  const grows = round.boards.some((b) => b.by > 100)
  for (let d = 0; d < day; d++) {
    add(
      t,
      each,
      (k) => (s.day = Math.max(s.day, d + (few ? ease(Math.min(1, k * 1.35)) : k))),
      () => {
        shop.play('tick')
        if (grows && (few || d % 3 === 0)) shop.play('pop')
      },
    )
    t += each
  }
  t += 0.3
  // Each count is held up to the one before it, from the left.
  s.out.places.forEach((_, k) => {
    add(
      t,
      0.28,
      (q) => (s.met = Math.max(s.met, k + q)),
      () => {
        if (falls(round, s.out, k)) shop.play('thump')
        else shop.play('stone', 2 + k * 2)
      },
    )
    t += 0.24
  })
  t += 0.12
  add(
    t,
    0.6,
    (k) => (s.end = Math.max(1e-3, k)),
    () => {
      shop.play(right ? 'bell' : 'write')
    },
  )
  add(t + 0.15, 0.5, (k) => (s.known = Math.max(s.known, k)))
  if (right)
    add(
      t + 0.45,
      0.35,
      () => undefined,
      () => {
        shop.play('shine')
      },
    )
  return steps
}
