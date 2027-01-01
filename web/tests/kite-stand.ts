// The Kite Shop on a pretend window, and what is wrong with a screen of it, for its tests (specs/stalls/w04-kite-shop.md).
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Rect, Shape } from '../src/stalls/shop/kind.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import * as part from '../src/stalls/kite-shop/open.ts'
import { plan, type Plan } from '../src/stalls/kite-shop/plan.ts'
import { ROUNDS, type Job, type Work } from '../src/stalls/kite-shop/rounds.ts'
import { kept, open, run, WINDOWS as FIVE, wordBox, type Stand } from './shop-stand.ts'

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
export const ALL: readonly Size[] = [...WINDOWS, ...LOWS]
export const low = (w: Size): boolean => LOWS.some((q) => q.join() === w.join())
export const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
export const GO = 'Hand it over'

export function job(level: Level, id: string = ROUNDS.fixed[level]): Job {
  const found = ROUNDS.pool(level).find((j) => j.id === id)
  if (!found) throw new Error(`no round ${id}`)
  return found
}
/** All turned over but one, after so many of the questions. */
export const only = (j: Job, i: number, asked = j.most): Work => ({
  asked: j.asks.slice(0, asked),
  over: j.kites.flatMap((_, q) => (q === i ? [] : [q])),
})
export const stand = (
  level: Level,
  window: Size,
  work: Work | null = null,
  more: object = {},
  id: string = ROUNDS.fixed[level],
  seed = 7,
): Stand =>
  open(part, {
    ...{ window, world: 4, kept: kept(level, id, { work, begun: work !== null, seed }) },
    ...more,
  })
/** Where everything is, as the stall itself works it out. */
export function planOf([w, h]: Size, j: Job): Plan {
  const view = {
    ...{ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w },
    safe: { top: 0, right: 0, bottom: 0, left: 0 },
  }
  const shape: Shape = shapeOf(w, h)
  return plan({ shape, view }, j)
}
export const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
export const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
export const middle = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
export const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)
export const settle = (g: Stand): void => {
  g.press(GO)
  run(9)
}
/** The result, with a tap that hurries it to its end. */
export function hurried(g: Stand, [w, h]: Size): void {
  g.press(GO)
  run(0.7)
  g.tap([w / 2, h / 2])
  run(0.1)
}
/** By keys alone: leaves only that one facing the player, whatever was turned over before. */
export function leave(g: Stand, j: Job, i: number): void {
  j.kites.forEach((_, q) => {
    const over = g.all(new RegExp(`^Turn back kite ${String(q + 1)}:`)).length > 0
    if (over === (q === i))
      g.press(new RegExp(`^Turn ${over ? 'back' : 'over'} kite ${String(q + 1)}:`))
  })
}

export interface Word {
  readonly t: string
  readonly r: Rect
  readonly size: number
}
/** What is written and can be seen, a word's box being as high as its big letters. */
export const words = (g: Stand, window: Size): Word[] =>
  ['art', 'ui'].flatMap((id) =>
    [...g.root.querySelectorAll(`#${id} text`)].flatMap((t) => {
      let k = 1
      for (let up: Element | null = t; up; up = up.parentElement) {
        if (Number(up.getAttribute('opacity') ?? 1) < 0.3) return []
        k *= Number(/scale\(([\d.]+)/.exec(up.getAttribute('transform') ?? '')?.[1] ?? 1)
      }
      const b = wordBox(t, window)
      const size = Number(t.getAttribute('font-size')) * k
      const r = { x: b.x, y: b.y + b.height * 0.18, w: b.width, h: b.height * 0.66 }
      return [{ t: t.textContent, size, r }]
    }),
  )
/** What is wrong with a screen: words off the window, too small or on others, and keys that are too small for a finger. */
export function faults(g: Stand, window: Size, under: Rect | null = null): string[] {
  const bad: string[] = []
  const inside = (r: Rect, q: Rect): boolean =>
    r.x >= q.x - 2 && r.y >= q.y - 2 && r.x + r.w <= q.x + q.w + 2 && r.y + r.h <= q.y + q.h + 2
  // What the big card covers is there under it.
  let all = words(g, window)
  if (under) {
    const why = g.root.querySelector('#art > g:nth-of-type(6)')
    const own = new Set([...(why?.querySelectorAll('text') ?? [])].map((t) => t.textContent))
    all = all.filter((w) => !inside(w.r, under) || own.has(w.t))
  }
  for (const [i, a] of all.entries()) {
    const { x, y, w, h } = a.r
    if (x < 1 || y < 1 || x + w > window[0] - 1 || y + h > window[1] - 1)
      bad.push(`"${a.t}" is off the window`)
    if (a.size < (low(window) ? 8.9 : 13)) bad.push(`"${a.t}" is ${a.size.toFixed(1)}`)
    for (const b of all.slice(i + 1)) if (apart(a.r, b.r) < 0) bad.push(`"${a.t}" on "${b.t}"`)
  }
  for (const b of g.all(/./)) {
    const name = b.node.getAttribute('aria-label') ?? ''
    if (Math.min(b.w, b.h) < (low(window) ? 44 : 47.9)) bad.push(`${name} is small`)
    if (b.x < 0 || b.y < 0 || b.x + b.w > window[0] + 0.1 || b.y + b.h > window[1] + 0.1)
      bad.push(`${name} is off the window`)
  }
  return bad
}
