// Skate Ramp on a pretend window, for its tests (specs/stalls/w04-skate-ramp.md).
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Rect, Shape } from '../src/stalls/shop/kind.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import * as part from '../src/stalls/skate-ramp/open.ts'
import { plan, type Plan } from '../src/stalls/skate-ramp/plan.ts'
import {
  fits,
  nothing,
  offBy,
  put,
  ROUNDS,
  type Job,
  type Work,
} from '../src/stalls/skate-ramp/rounds.ts'
import type { View } from '../src/town-games/stage.ts'
import { kept, open, run, WINDOWS as FIVE, type Stand } from './shop-stand.ts'

export type Size = readonly [w: number, h: number]
/** FR-03: every window it names. */
export const WINDOWS: readonly Size[] = [...Object.values(FIVE), [1000, 900], [900, 1000]]
/** FR-07: the smallest phones. */
export const LOWS: readonly Size[] = [
  [320, 568],
  [568, 320],
  [360, 640],
  [640, 360],
]
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
export const job = (level: Level, id: string = ROUNDS.fixed[level]): Job => {
  const found = ROUNDS.pool(level).find((j) => j.id === id)
  if (!found) throw new Error(`no round ${id}`)
  return found
}
/** Every way to stack some of the wedges that goes no further than straight up, each once. */
export function ways(j: Job): Work[] {
  let all: Work[] = [nothing(j)]
  j.rack.forEach((_, i) => {
    all = all.flatMap((w) => [
      w,
      ...j.needs.flatMap((_, k) => (fits(j, w, i, k) ? [put(w, i, k)] : [])),
    ])
  })
  return all
}
export const right = (j: Job, w: Work): boolean => offBy(j, w).every((v) => v === 0)
export const answers = (j: Job): Work[] => ways(j).filter((w) => right(j, w))
export const W = (...piles: readonly (readonly number[])[]): Work => ({ piles })
export const at = (
  level: Level,
  work: Work | null = null,
  id: string = ROUNDS.fixed[level],
  seed = 7,
): string => kept(level, id, { work, begun: work !== null, seed })
/** A stall with the game's tools over it, as it is in a town of World 4. */
export const stand = (
  level: Level,
  window: Size,
  work: Work | null = null,
  more: object = {},
  id?: string,
): Stand => open(part, { window, world: 4, kept: at(level, work, id), ...more })
export const viewOf = ([w, h]: Size): View => ({
  ...{ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w },
  safe: { top: 0, right: 0, bottom: 0, left: 0 },
})
/** Where everything is, as the stall itself works it out. */
export function planOf(window: Size, j: Job): Plan {
  const shape: Shape = shapeOf(...window)
  return plan({ shape, view: viewOf(window) }, j)
}
export const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
export const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
export function work(g: Stand): Work {
  const made = g.work<Work>()
  if (!made) throw new Error('nothing is made')
  return made
}
export const boxOf = (r: DOMRect): Rect => ({ x: r.x, y: r.y, w: r.width, h: r.height })
export const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)
export const GO = 'Try the jump'
export const settle = (g: Stand): void => {
  g.press(GO)
  run(9)
}
/** Puts the wedges where `w` has them, by keys alone. */
export function build(g: Stand, j: Job, w: Work): void {
  const takes = (): readonly unknown[] => g.all(/^Take the/)
  while (takes().length) g.press(/^Take the/)
  w.piles.forEach((pile, k) => {
    for (const i of pile) {
      const name = j.mystery?.i === i ? 'wedge with no number' : `${String(j.rack[i])} degree wedge`
      if (j.needs.length < 2) g.press(`Put the ${name} on the ramp`)
      else {
        g.press(`Pick the ${name}`)
        g.press(`Put the ${name} on the ${k ? 'right' : 'left'} ramp`)
      }
    }
  })
}
