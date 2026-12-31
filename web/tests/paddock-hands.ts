// Plays Paddock Builder by keys alone (specs/stalls/w04-paddock-builder.md, specs/stalls/w04-octus-shops.md SH-33).
import {
  rightHalves,
  rightShapes,
  ROUNDS,
  START,
  type Pen,
  type Work,
} from '../src/stalls/paddock-builder/rounds.ts'
import { NAME } from '../src/stalls/paddock-builder/words.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import * as part from '../src/stalls/paddock-builder/open.ts'
import { place, plan, type Plan } from '../src/stalls/paddock-builder/plan.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import { kept, open, run, WINDOWS, type Stand } from './shop-stand.ts'

export function penOf(level: Level, id: string = ROUNDS.fixed[level]): Pen {
  const p = ROUNDS.pool(level).find((r) => r.id === id)
  if (!p) throw new Error(`no round ${id}`)
  return p
}
/** Something that is right in a round. */
export function answer(p: Pen): Work {
  if (p.job === 'sized') return { ...START, far: p.other, pick: p.rolls.indexOf(p.roll) }
  if (p.job === 'two') {
    const [w, h, mid] = rightHalves(p)[0] ?? [0, 0, 0]
    return { ...START, w, h, mid }
  }
  const [w, h] = rightShapes(p)[0] ?? [0, 0]
  return { ...START, w, h }
}
export const made = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing is kept')
  return w
}
/** Presses until the work is what is wanted. In a tall window the field may be turned (PB-15), and then so are the keys. */
export function bring(g: Stand, to: Work, turned = false): void {
  const [along, down] = turned ? (['h', 'w'] as const) : (['w', 'h'] as const)
  const go = (k: 'w' | 'h' | 'mid' | 'far', less: string, more: string): void => {
    for (let i = 0; i < 24 && made(g)[k] !== to[k]; i++) g.press(made(g)[k] < to[k] ? more : less)
  }
  if (to.pick !== null) {
    go('far', NAME.less, NAME.more)
    g.all(/^The roll of/)[to.pick]?.node.click()
    return
  }
  // The shorter way first, so that the fence is never in the way.
  for (const k of to[along] < made(g)[along] ? [along, down] : [down, along])
    if (k === along) go(along, NAME.narrower, NAME.wider)
    else go(down, NAME.shallower, NAME.deeper)
  go('mid', NAME.midLeft, NAME.midRight)
}
/** Whether the field stands up in this window (PB-15). */
export const stands = (p: Pen, [w, h]: readonly [number, number]): boolean =>
  p.job === 'plain' && h > w * 1.25
export function play(g: Stand): void {
  const { level, id } = (g.state() as { unfinished: { level: Level; id: string } }).unfinished
  const p = penOf(level, id)
  bring(g, answer(p), stands(p, [globalThis.innerWidth, globalThis.innerHeight]))
}

export type Size = readonly [number, number]
/** FR-03: the five of every shop, and the unfolded phone both ways. */
export const ALL: Readonly<Record<string, Size>> = {
  ...WINDOWS,
  open: [1000, 900],
  upright: [900, 1000],
}
/** Where everything is, as the stall works it out. */
export function planOf(p: Pen, [W, H]: Size): Plan {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const view = { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none }
  const shape = shapeOf(W, H)
  const at = place(view, shape)
  return plan({ shape, view, play: at.play, corner: at.corner }, p)
}
export const stand = (
  level: Level,
  window: Size,
  work: Partial<Work> | null = null,
  id?: string,
): Stand => {
  const g = open(part, {
    window,
    kept: kept(level, id ?? ROUNDS.fixed[level], work ? { work: { ...START, ...work } } : {}),
  })
  run(0.3)
  return g
}
