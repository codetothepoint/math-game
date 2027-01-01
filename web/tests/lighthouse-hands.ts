// Plays Lighthouse by keys alone, and by a finger (specs/stalls/w04-lighthouse.md, specs/stalls/w04-octus-shops.md SH-33).
import * as part from '../src/stalls/lighthouse/open.ts'
import { out, place, plan, type Plan } from '../src/stalls/lighthouse/plan.ts'
import { ROUNDS, START, type Job, type Work } from '../src/stalls/lighthouse/rounds.ts'
import { FLASH, NAME } from '../src/stalls/lighthouse/words.ts'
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
export const LEAST: Readonly<Record<string, Size>> = {
  '320 by 568': [320, 568],
  '568 by 320': [568, 320],
  '360 by 640': [360, 640],
  '640 by 360': [640, 360],
}
export function jobOf(level: Level, id: string = ROUNDS.fixed[level]): Job {
  const job = ROUNDS.pool(level).find((r) => r.id === id)
  if (!job) throw new Error(`no round ${id}`)
  return job
}
export const made = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing is kept')
  return w
}
/** What a boat asks for: less than 0 against the clock. */
export const wanted = (job: Job, i: number): number => {
  const c = job.calls[i]
  if (!c) throw new Error('no such boat')
  return c.back ? -c.turn : c.turn
}
/** Presses until the lamp is turned so far. */
export function turnBy(g: Stand, to: number): void {
  for (let i = 0; i < 90 && made(g).turned !== to; i++) {
    const by = to - made(g).turned
    const step = Math.abs(by) >= 30 ? 30 : 5
    g.press(by > 0 ? NAME.on(step) : NAME.back(step))
  }
}
export const roundOn = (g: Stand): Job => {
  const { level, id } = (g.state() as { unfinished: { level: Level; id: string } }).unfinished
  return jobOf(level, id)
}
/** Finds the first two, and turns the lamp to the third. */
export function play(g: Stand): void {
  const job = roundOn(g)
  while (made(g).found < 2) {
    turnBy(g, wanted(job, made(g).found))
    g.press(FLASH)
  }
  turnBy(g, wanted(job, 2))
}
/** Where everything is, as the stall works it out. */
export function planOf(job: Job, [W, H]: Size): Plan {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const view = { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none }
  const shape = shapeOf(W, H)
  const at = place(view, shape)
  return plan({ shape, view, play: at.play, corner: at.corner }, job.from)
}
/** Where on the ring the knob is for a place on the dial. */
export const spot = (q: Plan, deg: number, r = q.ring): Size => {
  const p = out(q, r, deg)
  return [p.x, p.y]
}
/** A finger along the ring from one place to another, in small steps. */
export function swing(
  g: Stand,
  q: Plan,
  from: number,
  to: number,
  r = q.ring,
  touch = false,
): void {
  const more = touch ? { pointerType: 'touch' } : {}
  g.send('down', spot(q, from, r), 'art', more)
  const n = Math.max(4, Math.ceil(Math.abs(to - from) / 9))
  for (let i = 1; i <= n; i++) {
    g.send('move', spot(q, from + ((to - from) * i) / n, r), 'art', more)
    run(0.02)
  }
  g.send('up', spot(q, to, r), 'art', more)
  run(0.04)
}
export function stand(
  level: Level,
  window: Size = WINDOWS.wide,
  work: Partial<Work> | null = null,
  { id, calm = false, state = {} }: { id?: string; calm?: boolean; state?: object } = {},
): Stand {
  const g = open(part, {
    window,
    calm,
    kept: kept(
      level,
      id ?? ROUNDS.fixed[level],
      work ? { work: { ...START, ...work } } : {},
      state,
    ),
  })
  run(0.3)
  return g
}
/** The last boat is found: everybody goes home, and a tap hurries them (SH-04). */
export function home(g: Stand): void {
  g.press(FLASH)
  run(0.7)
  g.tap([globalThis.innerWidth / 2, globalThis.innerHeight / 2])
  run(0.1)
}
