// Does an errand of the Town Hall by its keys, for the tests (specs/stalls/w04-town-hall-errands.md §2).
import type { Level } from '../src/stalls/shop/climb.ts'
import { ROUNDS, stepsOf, type Errand } from '../src/stalls/town-hall-errands/rounds.ts'
import type { Keep } from '../src/stalls/town-hall-errands/tally.ts'
import { NAME } from '../src/stalls/town-hall-errands/words.ts'
import type { Stand } from './shop-stand.ts'

export const first = (level: Level): Errand => roundOf(level, ROUNDS.fixed[level])
function roundOf(level: Level, id: string): Errand {
  const e = ROUNDS.pool(level).find((r) => r.id === id)
  if (!e) throw new Error(`no round ${id}`)
  return e
}
const SPARE = ['songs', 'flags', 'kites']
/** The cards an errand needs, by their places. */
export const needed = (e: Errand): number[] =>
  e.cards.flatMap((c, i) => (SPARE.includes(c.what) ? [] : [i]))
export function cardKey(e: Errand, i: number | undefined): string {
  const c = e.cards[i ?? -1]
  if (!c) throw new Error('no such card')
  return NAME.card(e, c)
}
export function backKey(e: Errand, i: number): string {
  const c = e.cards[i]
  if (!c) throw new Error('no such card')
  return NAME.back(e, c)
}
export const KEEP: Readonly<Record<Keep, RegExp>> = {
  full: /, only the full ones$/,
  more: /, one more$/,
  rest: /, just what is left over$/,
}
export const keepOf = (e: Errand): Keep =>
  e.ask === 'all' ? 'more' : e.ask === 'full' ? 'full' : 'rest'
/** Takes the errand's own steps, or the first few of them, and picks what is asked for; all by keys. */
export function solve(
  g: Stand,
  e: Errand,
  { steps = 9, keep = keepOf(e) }: { steps?: number; keep?: Keep } = {},
): void {
  const cards = needed(e)
  const all = stepsOf(e).slice(0, steps)
  g.press(cardKey(e, cards[0]))
  let next = 1
  all.forEach((s, i) => {
    // The first step of what comes in groups is on the first card itself.
    if (i > 0 || e.come.way !== 'groups') g.press(cardKey(e, cards[next++]))
    g.press(NAME.key[s.op])
    if (s.to.rest) g.press(KEEP[keep])
  })
}
const now = (g: Stand): Errand => {
  const { level, id } = g.state()['unfinished'] as { level: Level; id: string }
  return roundOf(level, id)
}
export const play = (g: Stand): void => {
  solve(g, now(g))
}
