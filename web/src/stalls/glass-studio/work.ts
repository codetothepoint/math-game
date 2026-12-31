// What the player has made of a round, as it is kept (specs/stalls/w09-glass-studio.md GL-05; specs/stalls/w04-octus-shops.md SH-50):
// where each dot of the plan stands. What is kept may be anything at all, so everything is checked.
import { isRight, moved, openingOf, type Plan, type Round, type Spot } from './rules.ts'

export interface Work {
  /** The round it belongs to, so that no other round's plan is ever taken for its own. */
  readonly round: string
  readonly plan: Plan
}
export const fresh = (round: Round): Work => ({ round: round.id, plan: openingOf(round) })
/** HS-12: what Again starts with: a miss as it was left, and the opening plan where it was right. */
export const again = (round: Round, work: Work): Work | null =>
  isRight(round, work.plan) ? null : work

export function restore(round: Round, x: unknown): Work {
  const start = fresh(round)
  if (typeof x !== 'object' || x === null) return start
  const kept = x as Readonly<Record<string, unknown>>
  if (kept['round'] !== round.id || !Array.isArray(kept['plan'])) return start
  const plan: Spot[] = []
  for (const s of kept['plan'] as readonly unknown[]) {
    if (typeof s !== 'object' || s === null) return start
    const { h, t } = s as Readonly<Record<string, unknown>>
    if (typeof h !== 'number' || typeof t !== 'number' || !Number.isFinite(h + t)) return start
    plan.push({ h, t })
  }
  // Every dot is where a player could have put it.
  const stands = plan.every((s, i) => moved(round, plan, i, s) === plan)
  return plan.length === start.plan.length && stands ? { round: round.id, plan } : start
}
