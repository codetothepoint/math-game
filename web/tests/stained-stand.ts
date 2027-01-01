// Stained Glass on a pretend window, for its tests (specs/stalls/w04-stained-glass.md).
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Rect } from '../src/stalls/shop/kind.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import * as part from '../src/stalls/stained-glass/open.ts'
import {
  colorOf,
  cornerOf,
  EMPTY,
  type Fold,
  type Pane,
} from '../src/stalls/stained-glass/panes.ts'
import { cellAt, plan, type Plan } from '../src/stalls/stained-glass/plan.ts'
import {
  halves,
  jobOf,
  nothing,
  ROUNDS,
  type Job,
  type Work,
} from '../src/stalls/stained-glass/rounds.ts'
import { kept, open, run, wordBox, WINDOWS as FIVE, type Stand } from './shop-stand.ts'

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
export const EVERY: readonly (readonly [Level, Job])[] = LEVELS.flatMap((l) =>
  ROUNDS.pool(l).map((j) => [l, j] as const),
)
export const job = (level: Level, id: string = ROUNDS.fixed[level]): Job => {
  const found = ROUNDS.pool(level).find((j) => j.id === id)
  if (!found) throw new Error(`no round ${id}`)
  return found
}
/** The longest names, the most glass, and each way that the line lies. */
export const HARD: readonly (readonly [Level, string])[] = [
  ...LEVELS.map((l) => [l, ROUNDS.fixed[l]] as const),
  ...LEVELS.map((l) => [l, ROUNDS.pool(l).at(-1)?.id ?? ''] as const),
  [2, 'sun:2.4.13.30'],
  [3, 'castle@0:2.13.17.20.25'],
  [3, 'kite@0:9.14.17.22'],
  [3, 'tulip@0:2.10.15.18.33'],
]

/** The places that are to be filled. */
export const gaps = (j: Job): number[] =>
  j.full.flatMap((p, k) => (p !== EMPTY && j.win[k] === EMPTY ? [k] : []))
/** Every piece where it belongs, by the picture itself. */
export function answer(j: Job): Work {
  const left = gaps(j)
  const at: number[] = []
  const turns: number[] = []
  for (const p of j.hand) {
    const i = left.findIndex((k) => colorOf(j.full[k] ?? EMPTY) === colorOf(p))
    const [k = -1] = left.splice(i, 1)
    at.push(k)
    turns.push(cornerOf(j.full[k] ?? EMPTY) ?? 0)
  }
  return { fold: j.start === null ? null : (j.folds[0] as Fold), at, turns }
}
/** The same with its first piece somewhere else, or in place of its last where there is no other place. */
export function miss(j: Job): Work {
  const a = answer(j)
  const k = j.win.findIndex((p, c) => p === EMPTY && !a.at.includes(c))
  const last = a.at.length - 1
  if (k < 0)
    return { ...a, at: a.at.map((was, i) => a.at[i === 0 ? last : i === last ? 0 : i] ?? was) }
  return { ...a, at: a.at.map((was, i) => (i ? was : k)) }
}
/** Only the first `n` pieces. */
export const some = (j: Job, n: number): Work => {
  const a = answer(j)
  return { ...a, at: a.at.map((k, i) => (i < n ? k : null)) }
}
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
  id?: string,
): Stand => open(part, { window, world: 4, kept: at(level, work, id), ...more })
/** Where everything is, as the stall itself works it out. */
export function planOf([w, h]: Size, j: Job): Plan {
  const view = {
    ...{ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w },
    safe: { top: 0, right: 0, bottom: 0, left: 0 },
  }
  return plan({ shape: shapeOf(w, h), view }, j)
}
export const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
export const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
export function work(g: Stand): Work {
  const made = g.work<Work>()
  if (!made) throw new Error('nothing is made')
  return made
}
export type At = readonly [number, number]
export const middle = (r: Rect): At => [r.x + r.w / 2, r.y + r.h / 2]
export const slotAt = (window: Size, j: Job, i: number): At => {
  const r = planOf(window, j).slots[i]
  if (!r) throw new Error('no slot')
  return middle(r)
}
export const placeAt = (window: Size, j: Job, k: number): At =>
  middle(cellAt(planOf(window, j).pane, k))
/** Where a finger is that drops a piece into the middle of a place: a piece is held a little over it (SW-08). */
export const dropOn = (window: Size, j: Job, k: number): At => {
  const [x, y] = placeAt(window, j, k)
  return [x, y + planOf(window, j).pane.k * 0.42]
}
/** A drag in some steps, as a finger does it. */
export function drag(g: Stand, from: At, to: At, more: PointerEventInit = {}): void {
  g.send('down', from, 'art', more)
  for (let i = 1; i <= 6; i++) {
    const t = i / 6
    g.send('move', [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], 'art', more)
    run(0.04)
  }
  g.send('up', to, 'art', more)
  run(0.7)
}
export const GO = 'Let the sun in'
export const settle = (g: Stand): void => {
  g.press(GO)
  run(14)
}
/** The result, with a tap that hurries it to its end. */
export function hurried(g: Stand, [w, h]: Size): void {
  g.press(GO)
  run(0.7)
  g.tap([w / 2, h / 2])
  run(0.1)
}
const spot = (k: number): string =>
  `row ${String(Math.floor(k / 6) + 1)}, column ${String((k % 6) + 1)}`
/** Puts the glass where `w` has it, by keys alone. */
export function build(g: Stand, j: Job, w: Work = answer(j)): void {
  const turnable = halves(j)
  // What is there from the last try goes back first.
  if (!turnable) while (g.all(/^Take the /).length) g.press(/^Take the /)
  else
    while (g.all(/^Turn the \w+ half pane in /).length) {
      g.press(/^Turn the \w+ half pane in /)
      g.press(/back on the tray$/)
    }
  const way = { 0: 'upright', 45: 'bottom left to', 90: 'level', 135: 'top left to' }
  if (w.fold !== null)
    for (let n = 0; n < 4 && !g.all(new RegExp(`^Turn the fold line.*${way[w.fold]}`)).length; n++)
      g.press(/^Turn the fold line/)
  const colors = {
    r: 'red',
    o: 'orange',
    y: 'yellow',
    g: 'green',
    b: 'blue',
    v: 'violet',
    p: 'pink',
  }
  const corners = ['top left', 'top right', 'bottom right', 'bottom left']
  j.hand.forEach((p: Pane, i) => {
    const k = w.at[i]
    if (k === null || k === undefined) return
    const c = colors[colorOf(p)]
    if (!turnable) g.press(new RegExp(`^Pick an? ${c} piece$`))
    else {
      // The first press turns it once, so it goes round until it fills the right corner.
      const to = corners[w.turns[i] ?? 0] ?? ''
      const slots = g.all(new RegExp(`^Turn an? ${c} half pane`))
      const key = slots[0]?.node
      if (!key) throw new Error(`no ${c} half pane on the tray`)
      do {
        key.click()
        run(0.04)
      } while (!(key.getAttribute('aria-label') ?? '').includes(to))
    }
    g.press(`Put it in ${spot(k)}`)
  })
  run(0.6)
}

// ── what is on the screen ──
export const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)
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
        k *= Number(/scale\(([\d.]+)\)/.exec(up.getAttribute('transform') ?? '')?.[1] ?? 1)
      }
      const { x, y, width: w, height: h } = wordBox(t, window)
      const size = Number(t.getAttribute('font-size')) * k
      return [{ t: t.textContent, size, r: { x, y: y + h * 0.18, w, h: h * 0.66 } }]
    }),
  )
/** What is wrong with a screen: words off the window, too small or on others, and keys too small for a finger or off it. */
export function faults(g: Stand, window: Size): string[] {
  const bad: string[] = []
  const all = words(g, window)
  for (const [i, a] of all.entries()) {
    const { x, y, w, h } = a.r
    if (x < 1 || y < 1 || x + w > window[0] - 1 || y + h > window[1] - 1)
      bad.push(`"${a.t}" is off the window`)
    if (!/^[A-Z]$/.test(a.t) && a.size < (low(window) ? 8.9 : 12.9))
      bad.push(`"${a.t}" is ${a.size.toFixed(1)}`)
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
export { jobOf, nothing }
