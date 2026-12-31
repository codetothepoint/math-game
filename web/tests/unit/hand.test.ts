// SH-01a: the hand that shows a first move.
import { describe, expect, it } from 'vitest'
import { wayOf } from '../../src/stalls/shop/hand.ts'

const WINDOW = { x: 0, y: 0, w: 400, h: 860 }
const [from, to] = [
  { x: 200, y: 600 },
  { x: 200, y: 300 },
]

describe('the hand (SH-01a)', () => {
  it('points from below where nothing is there', () => {
    expect(wayOf(from, to, [], WINDOW)).toEqual({ from, to, turn: 0 })
  })
  it('stops under a number that it points at, and not on it', () => {
    const { from: a, to: b, turn } = wayOf(from, to, [{ x: 180, y: 590, w: 40, h: 20 }], WINDOW)
    expect(turn).toBe(0)
    expect(a.x).toBe(200)
    expect(a.y).toBeGreaterThan(610)
    expect(a.y).toBeLessThan(620)
    expect(b).toEqual(to)
  })
  it('comes from the side where there are words below', () => {
    const { turn } = wayOf(from, to, [{ x: 150, y: 615, w: 100, h: 30 }], WINDOW)
    expect(Math.abs(turn)).toBeGreaterThan(30)
  })
  it('stays in the window', () => {
    const edge = { x: 385, y: 600 }
    const words = [{ x: 330, y: 615, w: 70, h: 30 }]
    // From the left of it, since at its right there is no room.
    expect(wayOf(edge, edge, words, WINDOW).turn).toBeGreaterThan(0)
  })
})
