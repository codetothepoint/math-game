// Plays Slide Repair by keys, and says where its things are (specs/stalls/w04-slide-repair.md, specs/stalls/w04-octus-shops.md SH-33).
import * as part from '../src/stalls/slide-repair/open.ts'
import { go, solve } from '../src/stalls/slide-repair/ground.ts'
import { place, plan, type Plan } from '../src/stalls/slide-repair/plan.ts'
import {
  fresh,
  ROUNDS,
  takes,
  type Slide,
  type Tool,
  type Work,
} from '../src/stalls/slide-repair/rounds.ts'
import { knobAt } from '../src/stalls/slide-repair/tool.ts'
import { NAME } from '../src/stalls/slide-repair/words.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import type { Point } from '../src/town-games/stage.ts'
import { kept, open, run, WINDOWS, type Stand } from './shop-stand.ts'

export function slideOf(level: Level, id: string = ROUNDS.fixed[level]): Slide {
  const s = ROUNDS.pool(level).find((r) => r.id === id)
  if (!s) throw new Error(`no round ${id}`)
  return s
}
/** What is right in a round. */
export function answer(s: Slide): Work {
  const w = fresh(s)
  if (s.job === 'build') return { ...w, steep: s.plan }
  const picks = s.corners.slice(0, takes(s)).map((c) => s.rack.indexOf(c.deg))
  return { ...w, picks, bend: s.job === 'bend' ? (s.corners[1]?.deg ?? 0) : w.bend }
}
export const made = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing is kept')
  return w
}
/** By keys alone, from a round in which nothing has been done yet, or where the same is done already. */
export function bring(g: Stand, s: Slide, to: Work): void {
  if (s.job === 'build') {
    for (let i = 0; i < 30 && made(g).steep !== to.steep; i++)
      g.press(made(g).steep < to.steep ? NAME.steeper : NAME.flatter)
    return
  }
  if (s.job === 'bend') {
    g.press(NAME.tabs[1] ?? '')
    for (let i = 0; i < 170 && made(g).bend !== to.bend; i++)
      g.press(made(g).bend < to.bend ? NAME.more : NAME.less)
    g.press(NAME.tabs[0] ?? '')
  }
  to.picks.forEach((p, i) => {
    if (p === null || made(g).picks[i] === p) return
    g.press(NAME.piece(s.rack[p] ?? 0))
  })
}
export function play(g: Stand): void {
  const { level, id } = (g.state() as { unfinished: { level: Level; id: string } }).unfinished
  const s = slideOf(level, id)
  bring(g, s, answer(s))
}

export type Size = readonly [number, number]
/** FR-03: the five of every shop, and the unfolded phone both ways. */
export const ALL: Readonly<Record<string, Size>> = {
  ...WINDOWS,
  open: [1000, 900],
  upright: [900, 1000],
}
/** FR-07. */
export const SMALLEST: Readonly<Record<string, Size>> = {
  a: [320, 568],
  b: [568, 320],
  c: [360, 640],
  d: [640, 360],
}
/** Where everything is, as the stall works it out. */
export function planOf(s: Slide, [W, H]: Size, steep = s.start): Plan {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const view = { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none }
  const shape = shapeOf(W, H)
  const at = place(view, shape)
  const p = plan({ shape, view, play: at.play, corner: at.corner }, s)
  return s.job === 'build' ? { ...p, ground: solve(p.scene, p.shore, s, steep) } : p
}
export const laid = (on: number | null, turn: number, x = 0.5, y = 0.5): Tool => ({
  on,
  x,
  y,
  turn,
})
export const stand = (
  level: Level,
  window: Size,
  work: Partial<Work> | null = null,
  id?: string,
): Stand => {
  const s = slideOf(level, id)
  const g = open(part, {
    window,
    kept: kept(level, s.id, work ? { work: { ...fresh(s), ...work }, begun: true } : {}),
  })
  run(0.3)
  return g
}
export const SEND = /^(Put it in|Put them in|Try the slide)$/

// ── where the protractor is, and a finger on it ──
export const xy = (p: Point): readonly [number, number] => [p.x, p.y]
export const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
/** Where the protractor is, by what is kept of it. */
export function toolOf(g: Stand, s: Slide, size: Size) {
  const t = made(g).tool
  if (!t) throw new Error('not touched yet')
  const { ground, scene } = planOf(s, size, made(g).steep)
  const at =
    t.on === null
      ? { x: scene.x + t.x * scene.w, y: scene.y + t.y * scene.h }
      : (ground.way[t.on + 1] ?? { x: 0, y: 0 })
  return { ...at, turn: t.turn, r: ground.r }
}
/** The protractor as it lies in a round that nobody has touched: its keys say where it is. */
export function homeOf(g: Stand): Point {
  const [a, b] = [g.key(NAME.on), g.key(NAME.back)]
  return { x: (a.middle[0] + b.middle[0]) / 2, y: (a.middle[1] + b.middle[1]) / 2 }
}
export const lay = (g: Stand, s: Slide, size: Size, i: number): void => {
  const v = planOf(s, size, made(g).steep).ground.way[i + 1] ?? { x: 0, y: 0 }
  const from = made(g).tool ? toolOf(g, s, size) : homeOf(g)
  // Taken somewhere on it, so the red dot goes as far as the finger does.
  const t = made(g).tool
    ? go(toolOf(g, s, size), toolOf(g, s, size).turn + 90, 30)
    : { x: from.x, y: from.y }
  const dot = made(g).tool ? toolOf(g, s, size) : dotOf(g, s, size)
  g.drag(xy(t), [v.x + t.x - dot.x + 4, v.y + t.y - dot.y + 20])
}
/** The red dot, from the two keys on its body: each is 0.6 of its radius away, 60 and 120 degrees on from START. */
export function dotOf(g: Stand, s: Slide, size: Size): Point {
  const { r } = planOf(s, size).ground
  const mid = homeOf(g)
  return go(mid, 20 + 270, r * 0.6 * Math.sin(Math.PI / 3))
}
export const turnBy = (g: Stand, s: Slide, size: Size, to: number): void => {
  const t = toolOf(g, s, size)
  const a = knobAt(t, t.r)
  const b = knobAt({ ...t, turn: to }, t.r)
  // Round the red dot, not across it.
  const mid = knobAt(
    { ...t, turn: t.turn + (((((to - t.turn) % 360) + 540) % 360) - 180) / 2 },
    t.r,
  )
  g.send('down', xy(a))
  g.send('move', xy(mid))
  g.send('move', xy(b))
  g.send('up', xy(b))
  run(0.04)
}
