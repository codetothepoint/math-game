// specs/counter-wheels.md §2.
import { describe, expect, it } from 'vitest'
import { Counter, digitsOf, numberOf } from '../../src/stalls/shared/counter.ts'

const settle = (c: Counter): void => {
  for (let i = 0; i < 100 && c.step(16); i++);
}

describe('the counter wheels', () => {
  it('CW-01, CW-07: one wheel to a place, the largest first, zeros at the front included', () => {
    expect(digitsOf(30, 3)).toEqual([0, 3, 0])
    expect(numberOf([0, 3, 0])).toBe(30)
    expect(new Counter(3).digits).toEqual([0, 0, 0])
  })

  it('CW-04: each wheel turns by itself; past 9 comes 0 and the one beside it stays', () => {
    const c = new Counter(3, 199)
    c.turn(2, 1)
    expect(c.digits).toEqual([1, 9, 0])
    c.turn(1, 1)
    expect(c.digits).toEqual([1, 0, 0])
    c.turn(0, -1)
    c.turn(0, -1)
    expect(c.number).toBe(900)
    settle(c)
    expect(c.at.map((v) => ((v % 10) + 10) % 10)).toEqual([9, 0, 0])
  })

  it('CW-03: follows a finger, changes the number on the way, and settles on what it shows', () => {
    const c = new Counter(2)
    c.grab(0)
    expect(c.drag(0.4)).toBe(false)
    expect(c.at[0]).toBeCloseTo(0.4)
    expect(c.drag(0.6)).toBe(true)
    expect(c.number).toBe(10)
    c.drag(3.2)
    expect(c.number).toBe(30)
    c.drag(-1.1)
    expect(c.number).toBe(90)
    c.release()
    settle(c)
    expect(c.at[0]).toBe(-1)
    expect(c.number).toBe(90)
  })

  it('CW-03: a digit key sets a wheel and no other', () => {
    const c = new Counter(3, 512)
    c.set(1, 7)
    expect(c.number).toBe(572)
  })

  it('CW-24: turns to another number the short way round', () => {
    const c = new Counter(2, 91)
    c.show(12)
    expect(c.number).toBe(12)
    settle(c)
    expect(c.at).toEqual([11, 2])
  })

  it('CW-10: under reduce motion a digit changes at once', () => {
    const c = new Counter(2, 0, true)
    c.turn(0, 1)
    expect(c.at).toEqual([1, 0])
    expect(c.step(16)).toBe(false)
    c.grab(1)
    c.drag(2.4)
    expect(c.at[1]).toBe(2)
  })
})
