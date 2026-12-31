// Science Fair after a miss (specs/stalls/w04-science-fair.md SN-10, SN-11, SN-16): what is shown, and how it is put right.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { foot, rect, right } from '../../src/stalls/science-fair/plan.ts'
import { NAME, SAYS } from '../../src/stalls/science-fair/words.ts'
import { at, art, SEVEN, solve, work } from '../fair-judge.ts'
import { inkOf, run, setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** Hurried to its end by a tap. */
const judged = (g: ReturnType<typeof at>['g']): void => {
  g.press('Submit')
  run(0.8)
  g.tap([400, 200])
  run(0.5)
}

describe('after a miss', () => {
  it('SN-11, SN-16: a height that is off is put right in one go, at level 3 and 4', () => {
    for (const [level, i, h] of [
      [3, 3, 14],
      [4, 3, 13],
    ] as const) {
      const { g } = at(level, SEVEN.wide)
      solve(g, { line: [i, 1], plot: [i, 1] })
      expect(work(g).tab).toBe('plot')
      g.press('Submit')
      run(14)
      expect(g.line()).toBe(SAYS.height(i))
      g.press('Change it')
      run(1)
      expect(work(g)).toMatchObject({ at: i, tab: 'stand' })
      expect(g.all(/being written/)).toHaveLength(1)
      expect(g.key('Submit').node.disabled).toBe(false)
      expect(art(g)).not.toContain('#fff0b0')
      g.press(NAME.part(h % 8))
      expect(work(g).plot[i]).toBeNull()
      expect(g.key('Submit').node.disabled).toBe(true)
      expect(art(g)).toContain('#fff0b0')
      g.press('Line plot')
      g.press(NAME.letter(i))
      g.press(NAME.mark(i, h))
      expect(work(g).pins).toEqual([4])
      g.press('Submit')
      run(14)
      expect(g.line()).toMatch(/^Yes\. /)
      g.game.stop()
    }
  })

  it('SN-11: after a letter or an amount it is the plot that opens, from wherever it was judged', () => {
    for (const [level, off] of [
      [3, { plot: [3, -1] }],
      [4, { sum: [0, -1] }],
    ] as const) {
      const { g } = at(level, SEVEN.wide)
      solve(g, off)
      g.press('Measure')
      g.press('Submit')
      run(14)
      g.press('Change it')
      expect(work(g).tab).toBe('plot')
      g.game.stop()
    }
  })

  it('SN-10: “You wrote” is clear of what is counted, in every window', () => {
    const boxes = (g: ReturnType<typeof at>['g'], tag: string, fill: string): Element[] =>
      [...g.root.querySelectorAll(`#art > g:last-of-type ${tag}`)].filter(
        (e) => e.getAttribute('fill') === fill,
      )
    const num = (e: Element, a: string): number => Number(e.getAttribute(a))
    for (const [name, window] of Object.entries(SEVEN))
      for (const by of [-1, 1, 3]) {
        const { g } = at(2, window)
        solve(g, { line: [3, by] })
        judged(g)
        const [card] = boxes(g, 'rect', '#e3f0fc')
        const beads = boxes(g, 'ellipse', '#2f9e8f')
        expect(beads, name).toHaveLength(7)
        for (const b of beads)
          expect(num(b, 'cx') + num(b, 'rx') + 4, name).toBeLessThan(num(card!, 'x'))
        g.game.stop()
      }
  })

  it('SN-16: with many letters over the mark, neither the flag nor the letters meet the line of the ledger', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const mark of [9, 11, 15, 17, 22]) {
        const f = { at: 5, lines: [null, null, null, 14, 20, 11] }
        const { g } = at(3, window, {
          at: f.at,
          lines: f.lines.map((h) => (h === null ? null : { w: Math.floor(h / 8), p: h % 8 })),
          plot: Array.from({ length: 6 }, () => mark),
          order: [0, 1, 2, 3, 4, 5],
          pins: [4],
          sums: [],
          sum: null,
          tab: 'plot',
        })
        judged(g)
        const all = [...g.root.querySelectorAll('#art > g:last-of-type rect')]
        const spot = (e: Element): Rect => {
          const n = (a: string): number => Number(e.getAttribute(a))
          return rect(n('x'), n('y'), n('width'), n('height'))
        }
        const line = spot(all.find((e) => e.getAttribute('fill') === '#fffaea')!)
        const flag = spot(all.find((e) => e.getAttribute('fill') === '#fff6d4')!)
        const paper = spot(all.find((e) => e.getAttribute('fill') === '#fffdf6')!)
        const over = (a: Rect, b: Rect): boolean =>
          a.x < right(b) && b.x < right(a) && a.y < foot(b) && b.y < foot(a)
        expect(over(line, flag), `${name} ${String(mark)}`).toBe(false)
        expect(flag.y, name).toBeGreaterThan(paper.y)
        const letters = inkOf(g.root.querySelector('#art > g:last-of-type')!).filter((t) =>
          /^[A-F]$/.test(t.words),
        )
        expect(letters).toHaveLength(6)
        for (const t of letters)
          expect(over(rect(...t.spot), line), `${name} ${String(mark)} ${t.words}`).toBe(false)
        g.game.stop()
      }
  }, 30_000)
})
