// specs/stalls/w09-luthier.md LU-30: a root in a lesson's words has its sign drawn, which the game's own letters don't have.
import { describe, expect, it } from 'vitest'
import { richText } from '../../src/stalls/bakery/view/writing.js'

describe('a line of words with a root in it', () => {
  it('has the sign drawn over its number, and keeps the comma after it', () => {
    const { svg } = richText('Straight across is √2, which no fraction can be.', 0, 0, 400, 20)
    expect(svg).not.toContain('√')
    expect(svg).toContain('>2,</text>')
    expect(svg.match(/<path/g)).toHaveLength(1)
  })
  it('leaves every other word as it is', () => {
    const { svg } = richText('One {1/3} and a *word*, and 2.', 0, 0, 400, 20)
    expect(svg).toContain('>2.</text>')
    expect(svg).toContain('word')
    expect(svg.match(/<path/g)).toHaveLength(1) // the fraction's own bar
  })
})
