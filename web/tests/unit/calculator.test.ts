// The calculator's sums (specs/stalls/w09-hollow-shops.md HS-21).
import { describe, expect, it } from 'vitest'
import {
  answerText,
  CLEAR,
  pieces,
  press,
  spoken,
  type Calc,
  type CalcKey,
} from '../../src/stalls/calculator/sums.ts'

const type = (keys: string, from: Calc = CLEAR): Calc =>
  [...keys].reduce((c, k) => press(c, k as CalcKey), from)
const answer = (keys: string): string => {
  const { out } = type(keys)
  return out === null ? 'nothing' : answerText(out)
}

describe('the calculator', () => {
  it('works in the usual order: powers, then times and divided by, then the rest', () => {
    expect(answer('320×0.5^3=')).toBe('40')
    expect(answer('120×1.2^3=')).toBe('207.36')
    expect(answer('500+200×8=')).toBe('2,100')
    expect(answer('10×2^14=')).toBe('163,840')
    expect(answer('2^3^2=')).toBe('512')
    expect(answer('100−40−20=')).toBe('40')
    expect(answer('100÷4÷5=')).toBe('5')
    expect(answer('0.1+0.2=')).toBe('0.3')
  })
  it('says ≈ only where it rounds', () => {
    expect(answer('1.01^12=')).toBe('≈ 1.126825')
    expect(answer('1÷3=')).toBe('≈ 0.33333333')
    expect(answer('200×0.9^3=')).toBe('145.8')
    expect(answer('1.2^2=')).toBe('1.44')
    expect(answer('0.9^8=')).toBe('0.43046721')
    expect(answer('0.9^9=')).toBe('≈ 0.38742049')
  })
  it('never breaks on what can’t be worked out', () => {
    expect(answer('5÷0=')).toBe('can’t do that')
    expect(answer('9999999^9=')).toBe('can’t do that')
    expect(answer('=')).toBe('nothing')
    expect(answer('+=')).toBe('nothing')
    expect(answer('5×=')).toBe('5')
    expect(type('5÷0=+3').typed).toEqual(['5', '÷', '0', '+', '3'])
  })
  it('goes on from an answer with a sign, and afresh with a digit', () => {
    expect(answer('2^5=×10=')).toBe('320')
    expect(type('2^5=7').typed).toEqual(['7'])
    expect(type('2^5=.5').typed).toEqual(['0.5'])
  })
  it('steps back one key at a time, and first from the answer', () => {
    expect(type('12×3⌫').typed).toEqual(['12', '×'])
    expect(type('12×3⌫⌫⌫').typed).toEqual(['1'])
    expect(type('12×3=⌫')).toEqual({ typed: ['12', '×', '3'], out: null })
    expect(type('⌫⌫')).toEqual(CLEAR)
    expect(type('12×C')).toEqual(CLEAR)
  })
  it('takes no second point, no second sign, and no number that wouldn’t fit', () => {
    expect(type('1.2.5').typed).toEqual(['1.25'])
    expect(type('5+×3').typed).toEqual(['5', '×', '3'])
    expect(type('007').typed).toEqual(['7'])
    expect(type('123456789').typed).toEqual(['1234567'])
    expect(type('1+'.repeat(20)).typed.length).toBeLessThanOrEqual(15)
  })
  it('writes the exponent raised, and an empty place for one that is still to come', () => {
    expect(pieces(type('10×2^').typed)).toEqual([
      { text: '10', up: false },
      { text: '×', up: false },
      { text: '2', up: false },
      { text: '□', up: true },
    ])
    expect(pieces(type('10×2^8').typed).at(-1)).toEqual({ text: '8', up: true })
    expect(spoken(type('10×2^8').typed)).toBe('10 times 2 to the power of 8')
  })
})
