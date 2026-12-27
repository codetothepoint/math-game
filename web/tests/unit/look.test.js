// specs/towns-and-stalls.md TS-52, TS-54: what two fingers on a town mean, and how far its view may go.
import { describe, expect, it } from 'vitest'
import { makeLimits, twoFingers } from '../../src/places/town/look.js'

const at = (x, y) => ({ x, y })
/** Two fingers from one pair of places to another, in so many steps. Gives all that they did. */
const go = (from, to, steps = 20) => {
  const two = twoFingers(...from),
    move = (a, b, t) => (two.news(a, b), two.look(a, b, t)),
    all = { dx: 0, dy: 0, turn: 0, zoom: 1 }
  for (let i = 1; i <= steps; i++) {
    const [a, b] = from.map((p, k) => {
      const t = i / steps
      return typeof to === 'function'
        ? to(t)[k]
        : at(p.x + (to[k].x - p.x) * t, p.y + (to[k].y - p.y) * t)
    })
    // one finger at a time, as a screen reports them
    for (const did of [move(a, i > 1 ? go.b : from[1], i * 32), move(a, b, i * 32 + 16)]) {
      all.dx += did.dx
      all.dy += did.dy
      all.turn += did.turn
      all.zoom *= did.zoom
    }
    go.b = b
  }
  return all
}

describe('TS-54: two fingers', () => {
  it('going the same way, move the view and nothing else, though never quite level', () => {
    const did = go([at(100, 300), at(200, 310)], [at(220, 380), at(326, 384)])
    expect(did.dx).toBeGreaterThan(105)
    expect(did.dx).toBeLessThan(123)
    expect(did.dy).toBeGreaterThan(60)
    expect(did).toMatchObject({ turn: 0, zoom: 1 })
  })
  it('going the same way in a few long steps, one told of before the other, move the view and nothing else', () => {
    for (const steps of [3, 5, 8]) {
      const did = go([at(180, 463), at(260, 473)], [at(40, 231), at(120, 241)], steps)
      expect(Math.hypot(did.dx, did.dy)).toBeGreaterThan(150)
      expect(did).toMatchObject({ turn: 0, zoom: 1 })
    }
  })
  it('one always a step behind the other, or behind for two pictures, move the view and nothing else', () => {
    const step = (k) => at(180 - 17.5 * k, 463 - 29 * k),
      beside = (k) => at(260 - 17.5 * k, 473 - 29 * k)
    for (const pictures of [1, 2]) {
      const two = twoFingers(step(0), beside(0))
      let t = 0
      for (let k = 1; k <= 8; k++) {
        two.news(step(k - 1), beside(k - 1))
        two.news(step(k), beside(k - 1))
        for (let i = 0; i < pictures; i++)
          expect(two.look(step(k), beside(k - 1), (t += 16))).toMatchObject({ turn: 0, zoom: 1 })
      }
      two.news(step(8), beside(8))
      expect(two.look(step(8), beside(8), t + 16)).toMatchObject({
        turn: 0,
        zoom: 1,
        unsure: false,
      })
    }
  })
  it('one going a little less far, and seen only after the other, move the view and nothing else', () => {
    // side by side, so that it looks like a twist, and one behind the other, so that it looks like a pinch
    for (const [bx, by] of [
      [80, 0],
      [0, 80],
    ]) {
      const a = (k) => at(200, 600 - 34 * k),
        b = (k) => at(200 + bx, 600 + by - 34 * k + (k && 10))
      const two = twoFingers(a(0), b(0))
      for (let k = 1; k <= 8; k++) {
        two.news(a(k), b(k - 1))
        expect(two.look(a(k), b(k - 1), k * 16)).toMatchObject({ turn: 0, zoom: 1 })
        two.news(a(k), b(k))
      }
      expect(two.look(a(8), b(8), Infinity)).toMatchObject({ turn: 0, zoom: 1 })
    }
  })
  it('twisted and then held still, with no more news, turn it a moment later, and once', () => {
    const two = twoFingers(at(100, 300), at(200, 300)),
      to = [at(100, 300), at(100, 400)]
    two.news(...to)
    expect(two.look(...to, 16)).toMatchObject({ turn: 0, unsure: true })
    expect(two.look(...to, 32)).toMatchObject({ turn: 0, unsure: true })
    expect(two.look(...to, 132)).toMatchObject({ turn: Math.PI / 2 - 0.1, unsure: false })
    expect(two.look(...to, 148)).toMatchObject({ turn: 0, unsure: false })
  })
  it('pinching, zoom, and never move it, also with the thumb held still', () => {
    for (const to of [
      [at(60, 300), at(340, 300)],
      [at(100, 300), at(380, 300)],
    ]) {
      const did = go([at(100, 300), at(240, 300)], to)
      expect(did.zoom).toBeGreaterThan(1.8)
      expect(did.zoom).toBeLessThan(2)
      expect(did).toMatchObject({ dx: 0, dy: 0, turn: 0 })
    }
  })
  it('twisting, turn it by as much, past every half turn', () => {
    const round = (t) => {
      const a = t * 4
      return [
        at(200 + 90 * Math.cos(a), 300 + 90 * Math.sin(a)),
        at(200 - 90 * Math.cos(a), 300 - 90 * Math.sin(a)),
      ]
    }
    const did = go(round(0), round, 60)
    expect(did.turn).toBeCloseTo(4 - 0.1, 3)
    expect(did).toMatchObject({ dx: 0, dy: 0 })
    expect(did.zoom).toBeCloseTo(1, 1)
  })
  it('resting, do nothing', () => {
    expect(go([at(100, 300), at(200, 300)], [at(104, 297), at(197, 304)])).toEqual({
      ...{ dx: 0, dy: 0, turn: 0, zoom: 1 },
    })
  })
})

describe('TS-46, TS-54: how far the view goes', () => {
  // free ground in the shape of an L
  const grid = { x0: -5, z0: -5, nx: 41, nz: 41, s: 0.25 },
    shut = new Uint8Array(41 * 41).map((_, k) => {
      const [i, j] = [k % 41, (k / 41) | 0]
      return i === 0 || j === 0 || i === 40 || j === 40 || (i > 12 && j > 12) ? 1 : 0
    }),
    within = makeLimits(grid, shut, 0.5)
  it('anywhere between the places AST-3R can stand', () => {
    for (const p of [
      [0, 0],
      [-4.7, -4.7],
      [-4.7, 4.7],
      [4.7, -4.7],
      [-1, 1],
    ])
      expect(within(...p)).toEqual(p)
  })
  it('and no further, but along the edge', () => {
    expect(within(-9, 1)).toEqual([-5.25, 1])
    expect(within(0, -40)).toEqual([0, -5.25])
    expect(within(0, -5.1)).toEqual([0, -5.1])
    for (const v of within(-20, -20)) expect(v).toBeCloseTo(-4.75 - 0.5 * Math.SQRT1_2, 6)
    const [x, z] = within(5, 5)
    expect(x + z).toBeLessThan(4)
    expect(x + z).toBeGreaterThan(-2.5)
  })
})
