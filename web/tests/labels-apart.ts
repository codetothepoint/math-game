// What a name on the screen keeps to (specs/stalls/w04-octus-shops.md SH-31): it is there, it can be read, and it touches no other
// word or number and no button.
import { expect } from 'vitest'
import type { Stand } from './shop-stand.ts'

type Box = readonly [x: number, y: number, right: number, foot: number]
const seen = (el: Element): boolean => {
  for (let up: Element | null = el; up; up = up.parentElement) {
    const style = up instanceof SVGElement || up instanceof HTMLElement ? up.style.opacity : ''
    if (Number(up.getAttribute('opacity') ?? 1) <= 0.5 || style === '0') return false
    if (up.getAttribute('aria-hidden') === 'true' && up.tagName.toLowerCase() === 'g') return false
  }
  return true
}
/** The letters of a word, from their top to their foot, and what hangs under the line. */
function letters(t: Element): { box: Box; size: number } {
  const r = t.getBoundingClientRect()
  const size = r.height / 1.2
  const hangs = /[gjpqy,]/.test(t.textContent) ? 0.2 : 0
  return {
    box: [r.x, r.y + size * 0.24, r.x + r.width, r.y + size * (0.95 + hangs)],
    size,
  }
}
const meets = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/** Every place in the drawing where these words are written now: what the keeper says is not in it. */
export const written = (g: Stand, words: string): Element[] =>
  [...g.root.querySelectorAll('#art text')].filter((t) => t.textContent === words && seen(t))

/** `least` is in dp. A window lower or narrower than a phone may have smaller letters. */
export function standsApart(
  g: Stand,
  words: string,
  [w, h]: readonly [number, number],
  { times = 1, least = 13 }: { readonly times?: number; readonly least?: number } = {},
): void {
  const at = `${words} at ${String(w)} by ${String(h)}`
  const found = written(g, words)
  expect(found.length, at).toBe(times)
  const others = [...g.root.querySelectorAll('svg text')].filter((t) => t.textContent && seen(t))
  for (const label of found) {
    const { box, size } = letters(label)
    expect(size, `the letters of ${at}`).toBeGreaterThanOrEqual(least - 0.05)
    expect(Math.min(box[0], box[1]), at).toBeGreaterThanOrEqual(0)
    expect(box[2], at).toBeLessThanOrEqual(w)
    expect(box[3], at).toBeLessThanOrEqual(h)
    expect(
      others.filter((o) => o !== label && meets(box, letters(o).box)).map((o) => o.textContent),
      `on ${at}`,
    ).toEqual([])
    // A button that is there to be pressed and seen: the shop's own keys lie over what they take hold of.
    for (const name of ['Submit', 'Next', 'Again', 'Learn how'])
      for (const b of g.all(name))
        expect(meets(box, [b.x, b.y, b.x + b.w, b.y + b.h]), `${at} and ${name}`).toBe(false)
  }
}
