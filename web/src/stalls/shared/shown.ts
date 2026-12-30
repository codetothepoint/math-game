// What a stall drawn in SVG shows just now, for the notepad's panel to keep off (specs/towns-and-stalls.md TS-59): its words, as they
// stand on the screen, and what can be taken hold of. It is read from the page itself, so that it is right for every round, and for
// what the player has made of it.
import type { Rect } from '../shop/kind.ts'
import { COST, type Taken } from '../../tools/room.ts'

const seen = (from: Element, top: Element): boolean => {
  for (let node: Element | null = from; node && node !== top; node = node.parentElement) {
    const its = (name: string): string =>
      (node as SVGElement).style.getPropertyValue(name) || (node?.getAttribute(name) ?? '')
    if (its('display') === 'none' || (its('opacity') && Number(its('opacity')) < 0.2)) return false
  }
  return true
}
/** The words in a drawing, from the corner of the window: a number is read, whatever it says, and costs the most. */
export function wordsIn(
  drawing: Element,
  corner: { readonly x: number; readonly y: number },
  cost: number | null = null,
): Taken[] {
  return [...drawing.querySelectorAll('text')].flatMap((node) => {
    const words = node.textContent
    // A wheel's digits go on past its window, and what can be seen of them is where its key is.
    if (!words.trim() || node.closest('[data-wheel]') || !seen(node, drawing)) return []
    const r = node.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return []
    const at = { x: r.left - corner.x, y: r.top - corner.y, w: r.width, h: r.height }
    return [{ at, cost: cost ?? (/\d/.test(words) ? COST.read : COST.words), whole: true }]
  })
}
/** Where a key is, as the page has it. */
export function keyAt(node: HTMLElement): Rect {
  const px = (v: string): number => parseFloat(v) || 0
  const [x = 0, y = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
  return {
    x: x + px(node.style.left),
    y: y + px(node.style.top),
    w: px(node.style.width),
    h: px(node.style.height),
  }
}
/** What can be taken hold of, and the big buttons, which are never under the panel. */
export const keysIn = (keys: Element | null, big: (node: HTMLButtonElement) => boolean): Taken[] =>
  [...(keys?.querySelectorAll('button') ?? [])]
    .filter((b) => !b.hidden)
    .map((b) => ({
      at: keyAt(b),
      ...(big(b) ? { cost: COST.never, whole: true } : { cost: COST.hold }),
    }))
