// The calculator's panel, in both of its shops (specs/stalls/w09-hollow-shops.md HS-20 to HS-22).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REFUSES } from '../../src/stalls/calculator/calculator.ts'
import { ROUNDS as RUMORS } from '../../src/stalls/rumor-mill/rounds.ts'
import { RUMOR } from '../../src/stalls/rumor-mill/view.ts'
import type { Kind } from '../../src/stalls/shop/kind.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import type { Round } from '../../src/stalls/shop/state.ts'
import { ROUNDS as TIMBERS } from '../../src/stalls/timber-lab/rounds.ts'
import { TIMBER_LAB } from '../../src/stalls/timber-lab/view.ts'
import { kept, open, run, setUp, tidy, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

const NAME = 'Calculator'
const CLOSE = 'Close the calculator'
const BAR = 'can’t go there'
const SHOPS = [
  ['Timber Lab', TIMBER_LAB, TIMBERS.fixed[1]],
  ['Rumor Mill', RUMOR, RUMORS.fixed[1]],
] as const
const opened = (
  [, kind, id]: (typeof SHOPS)[number],
  window: readonly [number, number],
  calm = false,
): Stand => {
  const g = open(
    { open: (box, host) => openShop(box, host, kind as unknown as Kind<Round>) },
    { window, calm, kept: kept(1, id) },
  )
  g.press(NAME)
  run(1)
  return g
}
const at = (g: Stand): readonly [number, number] => {
  const { x, y } = g.key('7')
  return [Math.round(x), Math.round(y)]
}
/** By its top edge, down and to the left. */
const drag = (g: Stand): void => {
  const { x, y } = g.key(CLOSE)
  g.drag([x - 60, y + 4], [x - 110, y + 24])
}
const written = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''

for (const shop of SHOPS)
  describe(`the calculator in the ${shop[0]}`, () => {
    for (const window of [
      [1180, 820],
      [830, 830],
      [400, 860],
    ] as const) {
      it(`HS-20: opens where the shop makes way for it, wherever it was dragged, in ${window.join(' by ')}`, () => {
        const g = opened(shop, window)
        const first = at(g)
        drag(g)
        expect(at(g)).not.toEqual(first)
        // It stays there while it is used,
        g.press('5')
        expect(at(g)).not.toEqual(first)
        // and not when it has been put away.
        g.press(CLOSE)
        g.press(NAME)
        expect(at(g)).toEqual(first)
        drag(g)
        g.tap(g.key(NAME).middle)
        g.tap(g.key(NAME).middle)
        expect(at(g)).toEqual(first)
      })
    }
    it('HS-20: a turned phone has it where that makes way for it', () => {
      const other = opened(shop, [830, 600])
      const want = at(other)
      other.game.stop()
      const g = opened(shop, [830, 830])
      drag(g)
      const turned = (): DOMRect => new DOMRect(0, 0, 830, 600)
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(turned)
      vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(turned)
      window.dispatchEvent(new Event('resize'))
      run(1)
      expect(at(g)).toEqual(want)
    })
    for (const calm of [false, true])
      it(`HS-21: shows for a moment that a key can’t go there${calm ? ', under reduce motion too' : ''}`, () => {
        const g = opened(shop, [930, 394], calm)
        const type = (...keys: string[]): void => {
          for (const k of keys) g.press(k)
        }
        type('2', 'to the power of', '3')
        const typed = written(g)
        expect(typed).not.toContain(BAR)
        type('to the power of')
        expect(written(g)).toContain(BAR)
        expect(g.said()).toBe('That can’t go there.')
        run(REFUSES - 0.4)
        expect(written(g)).toContain(BAR)
        run(0.6)
        expect(written(g)).toBe(typed)
        // The number that was meant for it is refused as well, and shown so.
        type('2')
        expect(written(g)).toContain(BAR)
        // A key that can go there takes that away at once.
        type('equals')
        expect(written(g)).not.toContain(BAR)
        expect(written(g)).toContain('= 8')
        // Beside an answer it has the answer's place, which comes back.
        type('close parenthesis')
        expect(written(g)).toContain(BAR)
        expect(written(g)).not.toContain('= 8')
        run(REFUSES + 0.2)
        expect(written(g)).toContain('= 8')
        // And none of it is there when it is opened again.
        type('close parenthesis')
        type(CLOSE, NAME)
        expect(written(g)).not.toContain(BAR)
      })
  })
