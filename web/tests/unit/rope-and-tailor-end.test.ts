// specs/stalls/w04-rope-and-tailor.md §3: what comes of the ropes.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/rope-and-tailor/open.ts'
import { placeIn } from '../../src/stalls/rope-and-tailor/pictures.ts'
import { reachOf, ROUNDS, type Work } from '../../src/stalls/rope-and-tailor/rounds.ts'
import {
  open,
  run,
  setUpHollow,
  tidy,
  WINDOWS as FIVE,
  wordBox,
  type Stand,
} from '../shop-stand.ts'

import { art, at, first, markup, NAME, planOf, settle, stand, W, type Size } from '../rope-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('what comes of it (RO §3)', () => {
  const end = (level: Level, w: Work, window: Size = FIVE.wide, id?: string): Stand => {
    const g = open(part, { window, world: 4, kept: at(level, w, id) })
    settle(g)
    return g
  }
  it('flags when it fits, a gap with its length when it is short, and a goose when it is long', () => {
    const [fits, short, long] = [end(1, W(36)), end(1, W(32)), end(1, W(40))]
    const goose = 'M-24 -28Q-40 -34'
    const gap = 'stroke-dasharray="7 8"'
    expect([fits, short, long].map((g) => markup(g).includes(goose))).toEqual([false, false, true])
    expect([fits, short, long].map((g) => markup(g).includes(gap))).toEqual([false, true, false])
    expect(art(short)).toContain('4 inches')
    expect(fits.line()).toBe('Yes. 3 feet is 36 inches.')
    expect(fits.labels()).toContain('Again')
    for (const g of [short, long]) {
      expect(g.labels()).toContain('Change it')
      expect(g.labels()).not.toContain('Again')
    }
    // Four colors, by turns, on twelve flags.
    const colored = (g: Stand): number =>
      markup(g).match(/fill="#(e4573d|fbc231|2f9c93|3f7fcb)" stroke="#2b2230"/g)?.length ?? 0
    expect(colored(fits) - colored(short)).toBe(13) // and the bird's beak
  })
  it('RO-10: the foot rules lie beside the rope, and the mark is green or red', () => {
    const [fits, short] = [end(1, W(36)), end(1, W(32))]
    for (const g of [fits, short]) expect(art(g).split('1 foot').length - 1).toBe(4) // and the slate's
    expect(markup(fits)).toContain('stroke="#1f8f43" stroke-width="4.4"')
    expect(markup(short)).toContain('stroke="#c8322a" stroke-width="4.4"')
    expect(art(end(2, W(60)))).toContain('1 yard')
    expect(art(end(1, W(66), FIVE.wide, '5.5f'))).toContain('5 × 12 + 6 = 66 inches')
    // Where they are short, the brace has their name.
    expect(art(end(2, W(60), FIVE.small))).toContain('1 yard2 feet')
    expect(art(end(4, W(140)))).toContain('1 meter40 centimeters')
  })
  it('RO-01: a rope that fits is as straight as the dashed line was', () => {
    for (const [level, w] of [
      [1, W(36)],
      [4, W(140)],
    ] as const) {
      const p = placeIn(planOf(FIVE.wide, first(level)).pictures[0]!, first(level).orders)
      const n = (v: number): string => String(Math.round(v * 10) / 10)
      const line = `M${n(p.x0)} ${n(p.tie)}H${n(p.x1)}`
      expect(markup(end(level, w))).toContain(`d="${line}"`)
      expect(markup(end(level, { ...w, out: w.out + 3 }))).not.toContain(`d="${line}"`)
    }
  })
  it('hurried or not it ends as the same picture, with reduce motion on too', () => {
    for (const [level, w] of [
      [1, W(36)],
      [1, W(20)],
      [4, W(200)],
      [3, W(0, [18, 40, 22])],
      [5, W(84, [], [84])],
    ] as const) {
      const quick = end(level, w)
      const slow = stand(level, FIVE.wide, w)
      slow.press('Submit')
      run(12)
      const calm = stand(level, FIVE.wide, w, { calm: true })
      calm.press('Submit')
      run(12)
      expect(markup(slow)).toBe(markup(quick))
      expect(markup(calm)).toBe(markup(quick))
      expect(markup(slow)).not.toMatch(/NaN|undefined|Infinity/)
    }
  })
  it('every round plays out, right or short or long by turns, in the narrowest window, with nothing off it', () => {
    const bad = new Set<string>()
    for (const level of LEVELS)
      for (const [i, j] of ROUNDS.pool(level).entries())
        for (const by of [[0, -3, 5][i % 3] ?? 0]) {
          const w =
            j.kind === 'roll'
              ? W(0, [
                  j.orders[0]!.long + by,
                  ...j.orders.slice(1).map((o) => o.long - Math.max(0, by)),
                ])
              : j.kind === 'long'
                ? W(
                    (j.orders[0]!.long + by) % 72 || 72,
                    [],
                    Array<number>(Math.ceil((j.orders[0]!.long + by) / 72) - 1).fill(72),
                  )
                : W(Math.min(reachOf(j), j.orders[0]!.long + by))
          const g = end(level, w, FIVE.small, j.id)
          for (const t of g.root.querySelectorAll('#art text')) {
            const r = wordBox(t, FIVE.small)
            if (r.left < 0 || r.right > 360) bad.add(`${j.id} ${String(by)}: ${t.textContent}`)
          }
          expect(markup(g)).not.toMatch(/NaN|undefined|Infinity/)
          g.game.stop()
        }
    expect([...bad]).toEqual([])
  }, 40_000)
  it('says it all to a screen reader', () => {
    const g = stand(3, FIVE.wide)
    expect(g.said()).toBe(
      'Snip a rope for each order. They share one roll. The orders are 1 foot 6 inches, 1 yard and 2 feet 2 inches. Rope left on the roll: 80 inches.',
    )
    expect(NAME.job(first(4))).toBe(
      'The order is 1 meter 40 centimeters of ribbon. 1 meter = 100 centimeters.',
    )
    expect(NAME.end(first(1), W(32))).toBe('The order is 3 feet. The rope is 32 inches.')
    const s = end(1, W(32))
    expect(s.said()).toBe(
      'The order is 3 feet. The rope is 32 inches. Not yet. It’s 4 inches short.',
    )
  })
})
