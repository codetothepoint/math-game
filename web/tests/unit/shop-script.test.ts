// A line of math in the shops of Halflife Hollow (specs/stalls/w09-hollow-shops.md HS-03, HS-04).
import { describe, expect, it, vi } from 'vitest'
const { back } = vi.hoisted(() => ({ back: { it: (): void => undefined } }))
vi.mock('../shop-stand.ts', async (real) => real())
const { letters, inkOf } = await import('../shop-stand.ts')
back.it = letters()
const { script, scriptSize, fitScript, RAISED } = await import('../../src/stalls/shop/script.ts')
const { chipOf } = await import('../../src/stalls/shop/hollow.ts')
const { chip, lifted, rowsOf, rowAt } = await import('../../src/stalls/shop/board.ts')
type Script = import('../../src/stalls/shop/script.ts').Script

const LINES: Record<string, Script> = {
  rule: [chipOf('500', 'much'), ' × ', chipOf('1.03', 'every'), { up: [chipOf('4', 'times')] }],
  fraction: [
    '(2) ',
    { up: [{ over: [chipOf('90', 'times')], under: [chipOf('30', 'times')] }], round: true },
    ' = ',
  ],
  roots: ['2 + ', { gone: [{ root: '2' }] }, ' + ', { over: ['3'], under: ['4'] }, { root: '2' }],
}
const draw = (svg: string): SVGElement => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  node.innerHTML = svg
  return node
}

describe('a line of math', () => {
  it('is as wide and as high as it says, at any size', () => {
    for (const [name, line] of Object.entries(LINES))
      for (const size of [14, 22, 40]) {
        const it = scriptSize(line, size)
        const inks = inkOf(draw(script(line, 100, 200, size)))
        expect(inks.length, name).toBeGreaterThan(2)
        for (const { spot } of inks) {
          const [x, y, w, h] = spot
          expect(x, name).toBeGreaterThanOrEqual(99.5)
          expect(x + w, name).toBeLessThanOrEqual(100 + it.w + 0.5)
          expect(y, name).toBeGreaterThanOrEqual(200 - it.up - 0.5)
          expect(y + h, name).toBeLessThanOrEqual(200 + it.down + 0.5)
        }
        // And nothing in it touches what is next to it.
        inks.forEach((a, i) => {
          for (const b of inks.slice(i + 1)) {
            const apart =
              a.spot[0] + a.spot[2] <= b.spot[0] + 0.5 ||
              b.spot[0] + b.spot[2] <= a.spot[0] + 0.5 ||
              a.spot[1] + a.spot[3] <= b.spot[1] ||
              b.spot[1] + b.spot[3] <= a.spot[1]
            expect(apart, `${name}: ${a.words} and ${b.words}`).toBe(true)
          }
        })
      }
  })
  it('HS-04: has an exponent smaller, with its foot over the middle of its base', () => {
    const inks = inkOf(draw(script(LINES['rule']!, 0, 100, 30)))
    const up = inks.find((i) => i.words === '4')!
    expect(up.size).toBeCloseTo(30 * RAISED, 1)
    expect((up.on?.spot[1] ?? 0) + (up.on?.spot[3] ?? 0)).toBeLessThan(100)
  })
  it('gets smaller to fit, and never too small to read', () => {
    const line = LINES['rule']!
    const size = fitScript([line], { w: 120 }, 40)
    expect(size).toBeLessThan(40)
    expect(scriptSize(line, size).w).toBeLessThanOrEqual(120)
    expect(fitScript([line], { w: 10 }, 40)).toBe(13)
  })
  it('HS-01: an exponent on the goal’s card is raised too, and its row is higher for it', () => {
    const bits = ['by this rule: ', chipOf('3', 'much'), ' × 2', chipOf('seasons', 'times', true)]
    const [row] = rowsOf(bits, 900, 20)
    expect(lifted(row!)).toBe(true)
    const inks = inkOf(draw(rowAt(row!, 0, 50, 20, { ink: '#000', edge: '#000' })))
    const [base, up] = [
      inks.find((i) => i.words === '3')!,
      inks.find((i) => i.words === 'seasons')!,
    ]
    expect(up.size).toBeLessThan(base.size)
    expect(up.spot[1] + up.spot[3]).toBeLessThan(base.spot[1] + base.spot[3] - 5)
    expect(chip(0, 0, 20, chipOf('3', 'much'), '#000')).toContain('font-size="20"')
  })
})
