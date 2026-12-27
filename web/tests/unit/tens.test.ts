// specs/stalls/w04-port-shops.md PT-05, PT-06.
import { describe, expect, it } from 'vitest'
import { comma, load, SIZES, span, WORTH } from '../../src/stalls/shop/tens.ts'

describe('the loads of Port Myriad', () => {
  it('PT-05: are each worth ten of the one before, and are drawn in the room they say', () => {
    for (const s of SIZES) {
      if (s) expect(WORTH[s]).toBe((WORTH[s - 1] ?? 0) * 10)
      const svg = load(s, 0, 0, 10)
      const { w, h } = span(s, 10)
      const points = [...svg.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)]
      expect(Math.max(...points.map((p) => Number(p[1])))).toBeCloseTo(w, 1)
      expect(Math.min(...points.map((p) => Number(p[2])))).toBeCloseTo(-h, 1)
      expect(svg).not.toMatch(/NaN|undefined|style=/)
    }
  })

  it('PT-06: numbers of four digits or more have their comma', () => {
    expect([7, 243, 3420, 47362, 305118, 1000000].map(comma)).toEqual([
      ...['7', '243', '3,420', '47,362', '305,118', '1,000,000'],
    ])
  })
})
