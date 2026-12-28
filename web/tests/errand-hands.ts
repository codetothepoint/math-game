// Does an errand of the Town Hall by its keys, for the tests (specs/stalls/w04-town-hall-errands.md §2).
import type { Level } from '../src/stalls/shop/climb.ts'
import { ROUNDS, stepsOf, type Errand, type Op } from '../src/stalls/town-hall-errands/rounds.ts'
import { NAME } from '../src/stalls/town-hall-errands/words.ts'
import type { Stand } from './shop-stand.ts'

export const first = (level: Level): Errand => roundOf(level, ROUNDS.fixed[level])
function roundOf(level: Level, id: string): Errand {
  const e = ROUNDS.pool(level).find((r) => r.id === id)
  if (!e) throw new Error(`no round ${id}`)
  return e
}
const PRESS: Readonly<Record<Op, string>> = NAME.key
const SPARE = ['songs', 'flags', 'kites']
/** The tags an errand needs, by their places. */
export const needed = (e: Errand): number[] =>
  e.tags.flatMap((t, i) => (SPARE.includes(t.what) ? [] : [i]))
export const tagKey = (e: Errand, i: number | undefined): string => {
  const t = e.tags[i ?? -1]
  if (!t) throw new Error('no such tag')
  return NAME.tag(e, t)
}
/** Takes the errand's own steps, or the first few of them, and puts the answer on the order; all by keys. */
export function solve(
  g: Stand,
  e: Errand,
  { steps = 9, pick = '' }: { steps?: number; pick?: string } = {},
) {
  const tags = needed(e)
  const all = stepsOf(e).slice(0, steps)
  all.forEach((s, i) => {
    if (i === 0) g.press(tagKey(e, tags[0]))
    g.press(tagKey(e, tags[i + 1]))
    g.press(PRESS[s.op])
  })
  const last = all.at(-1)?.to
  if (!last) throw new Error('no steps')
  g.press(NAME.hang(last))
  if (last.rest) {
    const how =
      pick || (e.ask === 'all' ? 'one more' : e.ask === 'full' ? 'only the full' : 'just what')
    g.press(new RegExp(`, ${how}`))
  }
}
const now = (g: Stand): Errand => {
  const { level, id } = g.state()['unfinished'] as { level: Level; id: string }
  return roundOf(level, id)
}
export const play = (g: Stand): void => {
  solve(g, now(g))
}
