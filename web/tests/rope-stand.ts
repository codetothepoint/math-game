// Rope and Tailor on a pretend window, for its three tests (specs/stalls/w04-rope-and-tailor.md).
import { type Level } from '../src/stalls/shop/climb.ts'
import type { Rect, Shape } from '../src/stalls/shop/kind.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import * as part from '../src/stalls/rope-and-tailor/open.ts'
import { plan, type Plan } from '../src/stalls/rope-and-tailor/plan.ts'
import { ROUNDS, type Job, type Work } from '../src/stalls/rope-and-tailor/rounds.ts'
import * as words from '../src/stalls/rope-and-tailor/words.ts'
import { kept, open, run, WINDOWS as FIVE, type Stand } from './shop-stand.ts'

export type Size = readonly [w: number, h: number]
/** FR-03: every window it names. */
export const WINDOWS: readonly Size[] = [...Object.values(FIVE), [1000, 900], [900, 1000]]
/** The lowest phones, on their side and upright. */
export const LOWS: readonly Size[] = [
  [640, 360],
  [800, 360],
  [740, 360],
  [667, 375],
  [568, 320],
  [320, 568],
]
export const { lineOf, NAME, says, sumOf } = words
export const first = (level: Level): Job => job(level, ROUNDS.fixed[level])
export function job(level: Level, id: string): Job {
  const found = ROUNDS.pool(level).find((j) => j.id === id)
  if (!found) throw new Error(`no round ${id}`)
  return found
}
export const W = (out: number, cuts: (number | null)[] = [], held: number[] = []): Work => ({
  out,
  cuts,
  held,
})
export const at = (
  level: Level,
  work: Work | null = null,
  id: string = ROUNDS.fixed[level],
): string => kept(level, id, { work, begun: work !== null })
/** A stall with the game's tools over it, as it is in a town of World 4. */
export const stand = (
  level: Level,
  window: Size,
  work: Work | null = null,
  more: object = {},
): Stand => open(part, { window, world: 4, kept: at(level, work), ...more })
/** Where everything is, as the stall itself works it out. */
export function planOf([w, h]: Size, j: Job): Plan {
  const view = {
    ...{ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w },
    safe: { top: 0, right: 0, bottom: 0, left: 0 },
  }
  const shape: Shape = shapeOf(w, h)
  return plan({ shape, view }, j)
}
export const lane = (p: Plan): number => p.counter.lane.y + p.counter.lane.h / 2
export const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
export const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
export function work(g: Stand): Work {
  const made = g.work<Work>()
  if (!made) throw new Error('nothing is made')
  return made
}
/** A box as the game has them. */
export const boxOf = (r: DOMRect): Rect => ({ x: r.x, y: r.y, w: r.width, h: r.height })
export const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([460, 200])
  run(0.1)
}
export const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)
