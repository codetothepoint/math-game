// specs/counter-wheels.md CW-08: how the wheels share the room there is.
import { describe, expect, it } from 'vitest'
import { counterAt, counterSize } from '../../src/stalls/shared/wheels.js'

describe('the counter in a narrow window', () => {
  it('CW-08: wheels stay 56 by 96 dp and 6 dp apart, however little room there is', () => {
    for (const n of [2, 3, 4, 5])
      for (const k of [0.9, 1, 1.35])
        for (let room = 200; room < 700; room += 7) {
          const { x, w, wheels } = counterAt(10, 0, n, k, room)
          expect(w).toBeCloseTo(counterSize(n, k, room).w)
          wheels.forEach((b, i) => {
            expect(b.w).toBeGreaterThanOrEqual(56)
            expect(b.h).toBeGreaterThanOrEqual(96)
            const before = wheels[i - 1]
            if (before) expect(b.x - before.x - before.w).toBeGreaterThanOrEqual(6 - 1e-9)
          })
          expect(wheels[0]!.x - x).toBeGreaterThanOrEqual(6)
          expect(x + w - wheels[n - 1]!.x - wheels[n - 1]!.w).toBeGreaterThanOrEqual(6 - 1e-9)
          // Only where the least there can be is too wide does it take more than its room.
          expect(w).toBeLessThanOrEqual(Math.max(room, n * 56 + (n - 1) * 6 + 12) + 0.01)
        }
  })
  it('CW-08: five go on a phone 320 dp wide, and they are full size where there is room', () => {
    expect(counterSize(5, 1, 320).w).toBeLessThanOrEqual(320)
    expect(counterSize(5, 1, 600)).toEqual(counterSize(5, 1))
  })
})
