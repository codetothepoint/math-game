// Signs that a line of words can't have by itself: an exponent in a lesson's words (specs/stalls/w09-hollow-shops.md HS-04), and
// ≈, which the game's letters don't have.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { plain } from '../../src/stalls/bakery/logic/copy.ts'
import { richText } from '../../src/stalls/bakery/view/writing.js'
import { text, wide } from '../../src/stalls/shop/pen.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
afterAll(() => {
  vi.restoreAllMocks()
})

const drawn = (words: string, w = 600) => {
  const box = document.createElement('div')
  const { svg, h } = richText(words, 0, 0, w, 20)
  box.innerHTML = `<svg>${svg}</svg>`
  return {
    h,
    all: [...box.querySelectorAll('text')].map((t) => ({
      words: t.textContent,
      x: Number(t.getAttribute('x')),
      y: Number(t.getAttribute('y')),
      size: Number(t.getAttribute('font-size')),
    })),
  }
}

describe('an exponent in a lesson’s words', () => {
  it('is raised and smaller, to the end of its number, and what comes after stands on the line', () => {
    const { all } = drawn('So 1.02^12, then more')
    expect(all.map((t) => t.words)).toEqual(['So', '1.02', '12', ',', 'then', 'more'])
    const [, base, up, comma] = all
    expect(up!.y).toBeLessThan(base!.y - 6)
    expect(up!.size).toBeLessThan(base!.size)
    expect(comma!.y).toBe(base!.y)
    expect(comma!.x).toBeGreaterThan(up!.x + 10)
    // Nothing touches what is next to it.
    for (let i = 1; i < all.length; i++)
      expect(all[i]!.x).toBeGreaterThanOrEqual(
        all[i - 1]!.x + 0.8 * wide(all[i - 1]!.words, all[i - 1]!.size),
      )
  })
  it('has its parentheses with it, and leaves other words alone', () => {
    expect(drawn('1.21^(1/2) is 1.1.').all.map((t) => t.words)).toEqual([
      '1.21',
      '(1/2)',
      'is',
      '1.1.',
    ])
    expect(drawn('Two times.').all.map((t) => t.words)).toEqual(['Two', 'times.'])
  })
  it('is read out as a power', () => {
    expect(plain({ head: 'Go', text: '1.02^12 and 1.21^(1/2) is *another* *form*.' })).toBe(
      'Go. 1.02 to the power of 12 and 1.21 to the power of 1/2 is another form.',
    )
  })
})

describe('≈ among a shop’s words', () => {
  it('is drawn where it stands, and stays in the words', () => {
    const box = document.createElement('div')
    box.innerHTML = `<svg>${text(100, 50, 20, 'adds ≈ $37')}</svg>`
    const [t] = box.querySelectorAll('text')
    expect(t?.textContent).toBe('adds ≈ $37')
    expect(t?.querySelector('tspan')?.getAttribute('fill')).toBe('none')
    const x = Number(/^M([\d.]+)/.exec(box.querySelector('path')?.getAttribute('d') ?? '')?.[1])
    const from = 100 - wide('adds ≈ $37', 20) / 2 + wide('adds ', 20)
    expect(x).toBeGreaterThan(from)
    expect(x).toBeLessThan(from + wide('≈', 20) / 2)
    box.innerHTML = `<svg>${text(100, 50, 20, 'adds $37')}</svg>`
    expect(box.querySelector('path, tspan')).toBeNull()
  })
})
