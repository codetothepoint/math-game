// Who and what is who in an errand (specs/stalls/w04-town-hall-errands.md TE-09): the same faces on the cards, on the lawn and
// at the festival, by their number in the story.
import { villager, type Mood, type Pose } from './folk.ts'
import { apple, pumpkin } from './goods.ts'
import { cameOf, unitOf, type Card, type Errand } from './rounds.ts'

/** Whether one of them is of the second sort: a child, a white pumpkin, a green apple. */
export const second = (e: Errand, i: number): boolean => e.come.way === 'two' && i >= e.come.a
export const kid = (e: Errand, i: number): boolean =>
  e.come.way === 'two' ? second(e, i) : i % 4 === 2
/** One of them, with their feet on 0, 0. */
export function one(e: Errand, i: number, pose: Pose = 'stand', mood: Mood = 'calm'): string {
  const unit = unitOf(e.kind)
  if (unit === 'pumpkins') return pumpkin(second(e, i))
  if (unit === 'apples') return apple(second(e, i))
  return villager(i, { pose, mood, kid: kid(e, i) })
}
/** The number of the first one on a card. Those who go home are the last of those who came. */
export function firstOf(e: Errand, { n, what }: Card): number {
  if (what === 'second') return e.come.way === 'two' ? e.come.a : 0
  if (what === 'more') return cameOf(e)
  if (what === 'fewer') return cameOf(e) - n
  return 0
}
