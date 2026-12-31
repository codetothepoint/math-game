// What stands on a shop's screen by name (specs/towns-and-stalls.md TS-61): that it is there, can be read, and is on nothing else.
import { expect } from 'vitest'
import type { Layout } from '../src/stalls/shop/kind.ts'
import type { Stand } from './shop-stand.ts'

export interface Label {
  readonly words: string
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  /** Its letters, in dp. */
  readonly size: number
}
/** Every word and number in a shop's drawing, in the window: from the foot of its letters to the top of a big one. */
export function labels(g: Stand, { view }: Layout): Label[] {
  return [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.closest('[opacity="0"], [opacity="0.00"]'))
    .map((t) => {
      const r = t.getBoundingClientRect()
      return {
        words: t.textContent,
        x: r.x,
        y: r.y + r.height * 0.2,
        w: r.width,
        h: r.height * 0.59,
        size: Number(t.getAttribute('font-size')) / view.dp,
      }
    })
}
export const touch = (a: Label, b: Label): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** `words` is there `count` times, at least 13 dp high (SH-31), in the window, and on no other word, number or button. */
export function clear(g: Stand, at: Layout, words: string, count = 1): Label[] {
  const all = labels(g, at)
  const found = all.filter((l) => l.words === words)
  expect(
    found.map((l) => l.words),
    words,
  ).toHaveLength(count)
  const buttons = g.all(/^(Submit|Again|Next|Learn how)$/)
  for (const one of found) {
    expect(one.size, words).toBeGreaterThanOrEqual(13)
    expect(Math.min(one.x, one.y), words).toBeGreaterThanOrEqual(0)
    expect(
      all.filter((l) => l !== one && touch(l, one)).map((l) => l.words),
      words,
    ).toEqual([])
    expect(
      buttons
        .filter((b) => touch(one, { ...one, x: b.x, y: b.y, w: b.w, h: b.h }))
        .map((b) => b.node.getAttribute('aria-label')),
      words,
    ).toEqual([])
  }
  return found
}
