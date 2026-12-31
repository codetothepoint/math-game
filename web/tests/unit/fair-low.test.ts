// Fourfair's four shops on the smallest phones (specs/stalls/w04-fair-shops.md FR-07): at every level everything to touch is in the
// window, big enough for a finger and clear of everything else, and so is all that is read.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setUpHollow, tidy } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { NONE } from '../culture-stand.ts'
import { LOW, settle, SHOPS, stand, type Size } from '../fair-low.ts'
import { clash, faults, type Spot } from '../hollow-rules.ts'
import type { Stand } from '../shop-stand.ts'

beforeEach(setUpHollow)
afterEach(tidy)

/** For the keyboard alone: a finger takes the fence or the ticket itself. */
const ALONE = /^(One yard|Middle fence|Move to)/
/** On the plot a letter is as broad as an eighth is, and a finger takes the nearest (SN-19). */
const NARROW = /^Take the letter/
/** The plants of a result lean a little, and where the letters of their pots are isn't read off a drawing that is turned. */
const leans = (a: string, b: string | null): boolean => b !== null && /^[A-F]$/.test(a)
/** What is there and can't be seen. */
function unseen(g: Stand): void {
  for (const el of g.root.querySelectorAll<SVGElement>('#art *, #board *, #ui *'))
    if (el.style.display === 'none' || el.style.visibility === 'hidden') el.remove()
}
/** All that is read, about 10 dp and more, but for the number on a ribbon and the ledger's name in the goat's mouth. A sleeping goat's z is no word. */
const read = (g: Stand, window: Size, may?: typeof leans): string[] =>
  faults(g, window, NONE, may).filter((f) => {
    const [, words = '', size] = /^"(.*)" is only ([\d.]+)$/.exec(f) ?? []
    return !size || (Number(size) < 9.8 && !/^([12z]|Ledger)$/.test(words))
  })
function wrong(g: Stand, [W, H]: Size): string[] {
  const out: string[] = []
  const keys = g
    .all(/./)
    .filter(({ node }) => !ALONE.test(node.getAttribute('aria-label') ?? ''))
    .map((k) => ({
      name: k.node.getAttribute('aria-label') ?? '',
      spot: [k.x, k.y, k.w, k.h] as Spot,
    }))
  const bubble = g.root.querySelector('#line rect')
  const over: [string, Spot][] = [
    ['the way out', [4, 4, 52, 50]],
    ['the sound', [W - 56, 4, 52, 50]],
  ]
  if (bubble && g.root.getElementById('line')?.style.opacity !== '0')
    over.push([
      'the bubble',
      ['x', 'y', 'width', 'height'].map((a) => Number(bubble.getAttribute(a))) as unknown as Spot,
    ])
  keys.forEach(({ name, spot }, i) => {
    const [x, y, w, h] = spot
    if (Math.min(w, h) < 44) out.push(`${name} is ${w.toFixed(0)} by ${h.toFixed(0)}`)
    if (x < -0.5 || y < -0.5 || x + w > W + 0.5 || y + h > H + 0.5)
      out.push(`${name} is off the window`)
    for (const [what, r] of over) if (clash(spot, r)) out.push(`${name} is under ${what}`)
    // Each is 48 and more, so that with so little of it under the next there are 44 in the clear.
    for (const b of keys.slice(i + 1))
      if (clash(spot, b.spot, 4.5) && !(NARROW.test(name) && NARROW.test(b.name)))
        out.push(`${name} on ${b.name}`)
  })
  return out
}

describe.each(Object.keys(SHOPS))('%s on the smallest phones', (shop) => {
  it.each(LOW)('can be played and read in %i by %i', (...window) => {
    const bad = new Map<string, string>()
    for (const level of LEVELS) {
      const { ids, fixed } = SHOPS[shop]!
      const pool = ids(level)
      const some = [
        fixed[level],
        ...[0.2, 0.55, 0.9].map((p) => pool[Math.floor(pool.length * p)]!),
      ]
      some.forEach((id, nth) => {
        for (const how of ['first', 'half', 'right', 'miss'] as const) {
          const g = stand(shop, level, window, how, { id })
          const look = (when: string): void => {
            const where = `level ${String(level)}, ${id}, ${when}`
            unseen(g)
            for (const f of [...wrong(g, window), ...read(g, window)])
              if (!bad.has(f)) bad.set(f, where)
          }
          if (how !== 'miss') look(how)
          if (nth === 0 && (how === 'right' || how === 'miss')) {
            const h = how === 'right' ? stand(shop, level, window, how, { id }) : g
            settle(h, window)
            unseen(h)
            const end = `level ${String(level)}, ${id}, ${how} and judged`
            for (const f of [...wrong(h, window), ...read(h, window, leans)])
              if (!bad.has(f)) bad.set(f, end)
          }
          g.game.stop()
        }
      })
    }
    expect([...bad].map(([f, where]) => `${where}: ${f}`)).toEqual([])
  })
})
