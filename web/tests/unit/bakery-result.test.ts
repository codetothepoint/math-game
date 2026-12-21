// specs/stalls/w04-bakery.md §5: results (BK-40 to BK-44), with exact fractions at every band edge.
import { describe, expect, it } from 'vitest'
import {
  bake,
  band,
  frac,
  POOL,
  seededRandom,
  type PoolRound,
} from '../../src/stalls/bakery/logic/index.ts'

function pool(level: 1 | 2 | 3 | 4 | 5, i: number): PoolRound {
  const p = POOL[level][i]
  if (!p) throw new Error('no such round')
  return p
}

describe('bands (BK-40)', () => {
  it('at every edge and either side, exactly', () => {
    expect(band(frac(1))).toBe('proper')
    expect(band(frac(8, 8))).toBe('proper')
    expect(band(frac(31, 32))).toBe('flat') // just under 1
    expect(band(frac(3, 4))).toBe('flat') // 3/4 is a bit flat
    expect(band(frac(6, 8))).toBe('flat')
    expect(band(frac(23, 32))).toBe('pancake') // just under 3/4
    expect(band(frac(749, 1000))).toBe('pancake')
    expect(band(frac(0, 1))).toBe('pancake')
    expect(band(frac(33, 32))).toBe('tight') // just over 1
    expect(band(frac(5, 4))).toBe('tight') // 5/4 is a bit tight
    expect(band(frac(10, 8))).toBe('tight')
    expect(band(frac(41, 32))).toBe('brick') // just over 5/4
    expect(band(frac(1251, 1000))).toBe('brick')
  })

  it("D §7's example: 3/4 cup with the 1/8", () => {
    const r = pool(2, 1)
    expect(bake(r, 'eighth', 6)).toMatchObject({
      band: 'proper',
      sprite: 'loaf-proper',
      r: frac(1),
    })
    expect(bake(r, 'eighth', 5)).toMatchObject({ band: 'flat', sprite: 'loaf-flat', r: frac(5, 6) })
    expect(bake(r, 'eighth', 4)).toMatchObject({ band: 'pancake', sprite: 'loaf-pancake' })
    expect(bake(r, 'eighth', 7)).toMatchObject({ band: 'tight', sprite: 'loaf-tight' })
    expect(bake(r, 'eighth', 8)).toMatchObject({ band: 'brick', sprite: 'loaf-brick' })
  })

  it('edges reached in play: 1 cup with the 1/8', () => {
    const r = pool(2, 2)
    expect(bake(r, 'eighth', 6)).toMatchObject({ r: frac(3, 4), band: 'flat' })
    expect(bake(r, 'eighth', 5)).toMatchObject({ r: frac(5, 8), band: 'pancake' })
    expect(bake(r, 'eighth', 7)).toMatchObject({ r: frac(7, 8), band: 'flat' })
    expect(bake(r, 'eighth', 8)).toMatchObject({ r: frac(1), band: 'proper' })
    expect(bake(r, 'eighth', 9)).toMatchObject({ r: frac(9, 8), band: 'tight' })
    expect(bake(r, 'eighth', 10)).toMatchObject({ r: frac(5, 4), band: 'tight' })
    expect(bake(r, 'eighth', 11)).toMatchObject({ r: frac(11, 8), band: 'brick' })
  })

  it('D §7: 1 cup with the 1/2, one scoop is a pancake', () => {
    expect(bake(pool(1, 0), 'half', 1)).toMatchObject({ r: frac(1, 2), band: 'pancake' })
  })

  it('level 4 counts against the amount as written (6/8 with the 1/4)', () => {
    const r = pool(4, 0)
    expect(bake(r, 'quarter', 3)).toMatchObject({ band: 'proper', putIn: frac(3, 4) })
    expect(bake(r, 'quarter', 2).band).toBe('pancake') // 2/3
    expect(bake(r, 'quarter', 4).band).toBe('brick') // 4/3
  })
})

describe('lines and sprites (BK-41 to BK-44)', () => {
  it('BK-41/BK-43: flour lines from D §7', () => {
    const r = pool(2, 1)
    expect(bake(r, 'eighth', 6).line).toBe("That's a proper loaf.")
    expect(bake(r, 'eighth', 5).line).toBe('Not yet. A touch wet. Look at the glass jug.')
    expect(bake(r, 'eighth', 4).line).toBe("Not yet. That's a pancake. It wanted more flour.")
    expect(bake(r, 'eighth', 7).line).toBe('Not yet. A touch dry. Look at the glass jug.')
    expect(bake(r, 'eighth', 8).line).toBe(
      'Not yet. You could build a wall with that one. Fewer scoops.',
    )
    expect(bake(r, 'eighth', 6).motion).toBeNull()
  })

  it("BK-43: a proper result uses one of D §7's two lines, picked by the random source", () => {
    const random = seededRandom(4)
    const lines = new Set<string>()
    for (let i = 0; i < 50; i++) lines.add(bake(pool(2, 1), 'eighth', 6, random).line)
    expect([...lines].sort()).toEqual([
      "Listen to it crackle. That's bread done right.",
      "That's a proper loaf.",
    ])
  })

  it('BK-43: a proper cake says one of the two cake lines, picked at random', () => {
    const random = seededRandom(4)
    const lines = new Set<string>()
    for (let i = 0; i < 50; i++) lines.add(bake(pool(3, 1), 'egg', 6, random).line)
    expect([...lines].sort()).toEqual(['That cake rose just right.', "That's a proper cake."])
    expect(bake(pool(3, 1), 'egg', 6).line).toBe("That's a proper cake.")
  })

  it('BK-42/BK-43: eggs bake a cake; slight misses show the proper cake in motion', () => {
    const r = pool(3, 1) // 1/2 dozen: 6 eggs
    expect(bake(r, 'egg', 6)).toMatchObject({ band: 'proper', sprite: 'cake-proper', motion: null })
    expect(bake(r, 'egg', 5)).toMatchObject({
      band: 'flat',
      sprite: 'cake-proper',
      motion: 'rise-less-crack',
      line: 'Not yet. A touch dry. Look at the tray.',
    })
    expect(bake(r, 'egg', 4)).toMatchObject({
      band: 'pancake',
      sprite: 'cake-crumbly',
      motion: null,
      line: 'Not yet. It wanted more eggs. Look at the tray.',
    })
    expect(bake(r, 'egg', 7)).toMatchObject({
      band: 'tight',
      sprite: 'cake-proper',
      motion: 'settle',
      line: 'Not yet. A touch damp. Look at the tray.',
    })
    expect(bake(r, 'egg', 8)).toMatchObject({
      band: 'brick',
      sprite: 'cake-sunken',
      line: 'Not yet. Too many eggs. Look at the tray.',
    })
  })

  it("BK-44: level 5, a measure that can't make the amount: bands as usual, the can't-be-done line", () => {
    const half = pool(5, 3) // 1/2 cup with third, quarter
    expect(bake(half, 'third', 1)).toMatchObject({
      band: 'pancake',
      cantBeDone: true,
      proper: false,
      line: "That cup won't land on half a cup. Look at the other measures on the tray.",
    })
    expect(bake(half, 'third', 2)).toMatchObject({ band: 'brick', cantBeDone: true })
    expect(bake(half, 'quarter', 2)).toMatchObject({ band: 'proper', cantBeDone: false })
    expect(bake(half, 'quarter', 1)).toMatchObject({ band: 'pancake', cantBeDone: false })
    const twoThirds = pool(5, 10) // 2/3 cup with third, eighth
    expect(bake(twoThirds, 'eighth', 5)).toMatchObject({
      r: frac(15, 16),
      band: 'flat',
      cantBeDone: true,
      line: "That scoop won't land on two thirds of a cup. Look at the other measures on the tray.",
    })
    expect(bake(pool(5, 9), 'quarter', 3)).toMatchObject({
      r: frac(9, 8),
      band: 'tight',
      cantBeDone: true,
    })
  })

  it("can't be done exists only at level 5", () => {
    for (const level of [1, 2, 3, 4] as const) {
      for (const p of POOL[level]) {
        for (const m of p.measures) expect(bake(p, m, 1).cantBeDone).toBe(false)
      }
    }
  })

  it('refuses an empty bowl and a measure that is not on the tray', () => {
    expect(() => bake(pool(1, 0), 'half', 0)).toThrow()
    expect(() => bake(pool(1, 0), 'eighth', 2)).toThrow()
  })
})
