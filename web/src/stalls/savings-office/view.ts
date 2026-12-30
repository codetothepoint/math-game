// The Savings Office up close (specs/stalls/w09-savings-office.md): stacks of money that one rate makes grow, or shrink, more than
// once, and at level 4 three offers to put on the same clock.
import { lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { art } from './lessons.ts'
import { makeOffers } from './offers.ts'
import { planOf } from './plan.ts'
import { makeRates } from './rates.ts'
import { PICTURES } from './real.ts'
import { ROUNDS, type SavingsRound } from './rounds.ts'
import { cameTo, goalOf, LESSONS, lineFor, OPENING, REAL, secondOf, told } from './words.ts'
import { again, isRight, ready, restore, type Work } from './work.ts'

function make(shop: Shop): ShopGame<SavingsRound> {
  let round: SavingsRound | null = null
  let work: Work | null = null
  const change = (next: Work): void => {
    work = next
    shop.changed()
  }
  const rates = makeRates(shop, change)
  const offers = makeOffers(shop, change)
  /** The one that is played now. */
  const now = () => (round?.kind === 'offers' ? offers : rates)
  const both = (): readonly [SavingsRound, Work] => {
    if (!round || !work) throw new Error('no round')
    return [round, work]
  }
  return {
    begin(next, kept) {
      round = next
      if (next.kind === 'rate') {
        const its = restore(next, kept)
        work = its
        offers.end()
        rates.begin(next, its)
      } else {
        const its = restore(next, kept)
        work = its
        rates.end()
        offers.begin(next, its)
      }
    },
    work: () => work,
    ready: () => ready(...both()),
    opening: () => secondOf(both()[0]),
    goal: () => goalOf(both()[0]),
    told: () => told(both()[0]),
    submit(): Judged {
      const [r, set] = both()
      return {
        right: isRight(r, set),
        line: lineFor(r, set),
        steps: now().steps(),
        told: cameTo(r, set),
      }
    },
    again: () => (round && work ? again(round, work) : null),
    finger: {
      down(q) {
        now().finger.down(q)
      },
      move(q, start) {
        now().finger.move?.(q, start)
      },
      up(q, far) {
        now().finger.up(q, far)
      },
      cancel() {
        now().finger.cancel?.()
      },
    },
    facts: () => (round ? (now().facts?.() ?? null) : null),
    layout() {
      if (round) now().layout()
    },
    frame: (dt) => (round ? now().frame(dt) : false),
    hint: () => (round ? now().hint() : null),
    rest() {
      now().finger.cancel?.()
    },
  }
}

export const SAVINGS: Kind<SavingsRound> = {
  ...TOWN,
  name: 'Savings Office',
  keeper: ['sameera', 'Sameera'],
  place: planOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pictures.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room: (at) => wall(at, '#e2e8ea', '#c9d3d8'),
  make,
}
