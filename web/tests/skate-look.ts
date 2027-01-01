// What is written and drawn at Skate Ramp, and where, for the tests of its screens (specs/stalls/w04-skate-ramp.md FR-03, FR-07).
import type { Rect } from '../src/stalls/shop/kind.ts'
import { run, wordBox, type Stand } from './shop-stand.ts'
import { apart, boxOf, GO, LOWS, WINDOWS, type Size } from './skate-stand.ts'

export const ALL: readonly Size[] = [...WINDOWS, ...LOWS]
export const low = (w: Size): boolean => LOWS.some((q) => q.join() === w.join())
/** The wood of each wedge, by its place in the rack. */
export const FILLS = ['#f5ae4b', '#56bdb4', '#f2806a', '#a98be0', '#8fca5b', '#6fa8ea']

export interface Word {
  readonly t: string
  readonly r: Rect
  readonly size: number
}
/** What is written and can be seen, a word's box being as high as its big letters. */
export const words = (g: Stand, window: Size): Word[] =>
  ['art', 'ui'].flatMap((id) =>
    [...g.root.querySelectorAll(`#${id} text`)].flatMap((t) => {
      for (let up: Element | null = t; up; up = up.parentElement)
        if (Number(up.getAttribute('opacity') ?? 1) < 0.3) return []
      const r = boxOf(wordBox(t, window))
      const size = Number(t.getAttribute('font-size'))
      return [{ t: t.textContent, size, r: { ...r, y: r.y + r.h * 0.18, h: r.h * 0.66 } }]
    }),
  )
/** What is wrong with a screen: words off the window, too small or on others, and keys that are too small for a finger. */
export function faults(g: Stand, window: Size): string[] {
  const bad: string[] = []
  const all = words(g, window)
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
/** The jump, with a tap that hurries it to its end. */
export function hurried(g: Stand, [w, h]: Size): void {
  g.press(GO)
  run(0.7)
  g.tap([w / 2, h / 2])
  run(0.1)
}
