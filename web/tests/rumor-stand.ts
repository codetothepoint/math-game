// What the Rumor Mill's two test files share (specs/stalls/w09-rumor-mill.md): its rounds, what is right in one, worked out here and
// not as the game does it, and a way to make any of it by the keys.
import { openShop } from '../src/stalls/shop/shop.ts'
import type { Kind } from '../src/stalls/shop/kind.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Round } from '../src/stalls/shop/state.ts'
import type { StallModule } from '../src/stalls/types.ts'
import { ROUNDS, type Job } from '../src/stalls/rumor-mill/rounds.ts'
import { RUMOR } from '../src/stalls/rumor-mill/view.ts'
import type { Card } from '../src/stalls/rumor-mill/work.ts'
import type { Stand } from './shop-stand.ts'

export const part: StallModule = {
  open: (box, host) => openShop(box, host, RUMOR as unknown as Kind<Round>),
}
export function first(level: Level): Job {
  const job = ROUNDS.pool(level).find((j) => j.id === ROUNDS.fixed[level])
  if (!job) throw new Error('no first round')
  return job
}
/** The people by a way on a day, a day at a time. */
export function people(job: Job, card: Card, day: number): number {
  const { kind, start, by, on } = job.ways[card]
  let v = start
  for (let d: number = on; d < day; d++) v = kind === 'adds' ? v + by : v * by
  return v
}
export const best = (job: Job, day: number): Card =>
  people(job, 1, day) > people(job, 0, day) ? 1 : 0
/** The first day from which on what multiplies is ahead. */
export function ahead(job: Job): number {
  const steep: Card = job.ways[0].kind === 'multiplies' ? 0 : 1
  let day = 20
  while (best(job, day - 1) === steep) day--
  return day
}

export const TICKET = /, in \d+ days: /
export const DAY = 'Save the date: the day'
/** Sends each event to a card, by its key. */
export function sendAll(g: Stand, job: Job, to: (event: number, day: number) => Card): void {
  if (job.kind !== 'send') return
  job.events.forEach((e, i) => {
    for (let k = 0; k <= to(i, e.day); k++) ticket(g, i).node.click()
  })
}
export function ticket(g: Stand, event: number): ReturnType<Stand['key']> {
  const it = g.all(TICKET)[event]
  if (!it) throw new Error(`no ticket ${String(event)}`)
  return it
}
export function toDay(g: Stand, day: number): void {
  const { node } = g.key(DAY)
  const key = (k: string): void => {
    node.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))
  }
  key('End')
  key('Home')
  for (let d = 1; d < day; d++) key('ArrowRight')
}
export function answer(g: Stand, job: Job): void {
  if (job.kind === 'day') toDay(g, ahead(job))
  else sendAll(g, job, (_, day) => best(job, day))
}
/** A late one by the slower way, an early one, or both; and at level 5 a day too soon, one too late, or the very first. */
export function miss(g: Stand, job: Job, which: number): void {
  if (job.kind === 'day') {
    toDay(g, which === 0 ? ahead(job) - 1 : which === 1 ? ahead(job) + 1 : 1)
    return
  }
  const steep: Card = job.ways[0].kind === 'multiplies' ? 0 : 1
  const slow: Card = steep ? 0 : 1
  sendAll(g, job, (_, day) => (which === 0 ? slow : which === 1 ? steep : best(job, day) ? 0 : 1))
}
