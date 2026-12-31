// Plans a festival at the Town Hall by its keys, for the tests (specs/stalls/w04-town-hall-errands.md §2).
import type { Level } from '../src/stalls/shop/climb.ts'
import { ROUNDS, winsOf, type Festival, type Plan } from '../src/stalls/town-hall-errands/rounds.ts'
import { NAME } from '../src/stalls/town-hall-errands/words.ts'
import type { Stand } from './shop-stand.ts'

export function roundOf(level: Level, id: string): Festival {
  const f = ROUNDS.pool(level).find((r) => r.id === id)
  if (!f) throw new Error(`no round ${id}`)
  return f
}
export const first = (level: Level): Festival => roundOf(level, ROUNDS.fixed[level])
export const now = (g: Stand): Festival => {
  const { level, id } = g.state()['unfinished'] as { level: Level; id: string }
  return roundOf(level, id)
}
/** Buys and invites all of a plan, one key at a time. */
export function plan(g: Stand, f: Festival, { buy, ask }: Plan): void {
  f.wares.forEach((w, i) => {
    for (let n = 0; n < (buy[i] ?? 0); n++) g.press(NAME.buy(w))
  })
  f.loads.forEach((l, i) => {
    for (let n = 0; n < (ask[i] ?? 0); n++) g.press(NAME.invite(l))
  })
}
export function winOf(f: Festival): Plan {
  const [win] = winsOf(f)
  if (!win) throw new Error(`nothing wins ${f.id}`)
  return win
}
export const play = (g: Stand): void => {
  const f = now(g)
  plan(g, f, winOf(f))
}
