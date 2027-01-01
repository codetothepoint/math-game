// Plays Surveyor's Tent (specs/stalls/w04-surveyors-tent.md): by keys alone, or with something made already.
import * as part from '../src/stalls/surveyors-tent/open.ts'
import { place, plan, type Plan } from '../src/stalls/surveyors-tent/plan.ts'
import {
  fresh,
  pulls,
  ROUNDS,
  STEP,
  turned,
  writes,
  written,
  type Find,
  type Work,
} from '../src/stalls/surveyors-tent/rounds.ts'
import { NAME } from '../src/stalls/surveyors-tent/words.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import { kept, open, run, WINDOWS, type Stand } from './shop-stand.ts'

export type Size = readonly [number, number]
/** FR-03: the five of every shop, and the unfolded phone both ways. */
export const ALL: Readonly<Record<string, Size>> = {
  ...WINDOWS,
  open: [1000, 900],
  upright: [900, 1000],
}
/** FR-07. */
export const LOW: readonly Size[] = [
  [320, 568],
  [568, 320],
  [360, 640],
  [640, 360],
]
export function findOf(level: Level, id: string = ROUNDS.fixed[level]): Find {
  const f = ROUNDS.pool(level).find((r) => r.id === id)
  if (!f) throw new Error(`no round ${id}`)
  return f
}
/** What is right: there is one way in every round. */
export function answer(f: Find): Work {
  const w = fresh(f)
  return {
    wrote: w.wrote.map((_, i) => (writes(f, i) ? written(f, i) : null)),
    at: w.at.map((_, i) => {
      if (!pulls(f, i)) return null
      const to = f.marks[i]?.to ?? []
      if (f.job !== 'both') return to[0] ?? null
      // The one with two numbers does what the barn keeps the other from.
      const two = to[0] !== null && to[1] !== null && to[0] !== to[1]
      return (two ? to[f.blocked?.[1] ?? 0] : to.find((d) => d !== null)) ?? null
    }),
  }
}
/** The same with one direction changed. */
export const slip = (f: Find, i: number, how: (deg: number) => number): Work => {
  const { at, wrote } = answer(f)
  const not = (all: readonly (number | null)[]): (number | null)[] =>
    all.map((d, j) => (j === i && d !== null ? turned(how(d)) : d))
  return { at: not(at), wrote: not(wrote) }
}
export const made = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing is kept')
  return w
}
/** Presses until it is what is wanted, the short way round. */
export function bring(g: Stand, f: Find, to: Work): void {
  const by = STEP[f.level]
  f.marks.forEach(({ kind }, i) => {
    for (const k of ['at', 'wrote'] as const) {
      const want = to[k][i]
      if (typeof want !== 'number') continue
      const [on, back] = k === 'at' ? [NAME.on, NAME.back] : [NAME.more, NAME.less]
      const now = (): number => made(g)[k][i] ?? 0
      for (let n = 0; n < 80 && (made(g)[k][i] ?? null) !== want; n++)
        g.press(turned(want - now()) <= 180 ? on(kind, by) : back(kind, by))
    }
  })
}
export function play(g: Stand): void {
  const { level, id } = (g.state() as { unfinished: { level: Level; id: string } }).unfinished
  const f = findOf(level, id)
  bring(g, f, answer(f))
}
/** Where everything is, as the stall works it out. */
export function planOf(f: Find, [W, H]: Size): Plan {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const view = { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none }
  return plan({ view, shape: shapeOf(W, H) }, f)
}
export function placeOf([W, H]: Size): ReturnType<typeof place> {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  return place(
    { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none },
    shapeOf(W, H),
  )
}
export const stand = (
  level: Level,
  window: Size,
  work: Work | null = null,
  id?: string,
  calm = false,
): Stand => {
  const g = open(part, {
    window,
    calm,
    world: 4,
    kept: kept(level, id ?? ROUNDS.fixed[level], work ? { work } : {}),
  })
  run(0.5)
  return g
}
