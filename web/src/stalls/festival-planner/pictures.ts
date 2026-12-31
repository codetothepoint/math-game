// The picture that goes with each name (names.ts), whatever it is a ticket for.
import { goodOf } from './goods.ts'
import { racerOf } from './runners.ts'
import { actOf, type Turn } from './troupe.ts'

/** About this wide and this high, its foot in the middle at 0, 0. */
export const SIZE = { w: 116, h: 116 } as const
export const STILL: Turn = { t: 0, go: 0 }
export const picture = (who: string, turn: Turn = STILL): string =>
  (actOf(who) ?? racerOf(who))?.(turn) ?? goodOf(who)
