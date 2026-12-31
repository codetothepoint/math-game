// The rules of Fourfair's puzzles and surprises with no screen, and the proofs that specs/games/w04-fairgrounds.md asks for.
import { describe, expect, it } from 'vitest'
import * as colors from '../../src/town-games/four-colors/field.ts'
import * as pens from '../../src/town-games/pig-pens/pens.ts'
import * as sticks from '../../src/town-games/three-sticks/sticks.ts'
import { allAlone, painted, tentsApart, ways } from './fourfair-solve.ts'

describe('four colors (FF-101 to FF-106)', () => {
  const all = colors.FIELDS.map((_, i) => colors.fresh(i))

  it('proof 1: every field can be done from what is painted already, and all but the first need all four colors', () => {
    expect(all.map((f) => f.paint.length)).toEqual([6, 7, 8, 9, 10, 12])
    for (const f of all) {
      const way = painted(f, colors.COLORS)
      expect(way && colors.isDone(way), `field ${String(f.field)}`).toBe(true)
      const bare = { ...f, paint: f.paint.map(() => null) }
      expect(!!painted(bare, 3, true), `field ${String(f.field)} with three`).toBe(f.field === 0)
    }
  })

  it('FF-102: what touches is worked out from the roofs’ own edges, each a good length, and a corner is no touching', () => {
    for (const f of all) {
      const roofs = colors.roofs(colors.fieldOf(f).poles)
      const area = (r: readonly colors.P2[]): number =>
        Math.abs(
          r.reduce((sum, [x, y], i) => {
            const [u, v] = r[(i + 1) % r.length] ?? [0, 0]
            return sum + x * v - u * y
          }, 0) / 2,
        )
      // the roofs cover the field, and none lies over another
      expect(roofs.reduce((s, r) => s + area(r), 0)).toBeCloseTo(6000, 3)
      const seams = colors.seamsOf(f)
      for (const { a, b } of seams) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(5)
      expect(new Set(seams.map((s) => `${String(s.i)},${String(s.j)}`)).size).toBe(seams.length)
      // whatever isn't side by side is a good way apart or meets at a corner
      expect(tentsApart(roofs, seams)).toBe(true)
    }
    // four squares meet at one point: across it nobody touches
    const four = colors.roofs([[25, 15], [75, 15], [25, 45], [75, 45]]) // prettier-ignore
    expect(colors.seams(four).map((s) => [s.i, s.j])).toEqual(expect.arrayContaining([[0, 1], [0, 2], [1, 3], [2, 3]])) // prettier-ignore
    expect(colors.seams(four)).toHaveLength(4)
  })

  it('FF-101, FF-103: a tap paints, its own color again takes it off, and one with a flag stays', () => {
    let f = colors.tap(colors.NEW, 2, 1)
    expect(f.paint[2]).toBe(1)
    f = colors.tap(f, 2, 3)
    expect(f.paint[2]).toBe(3)
    expect(colors.tap(f, 2, 3)).toEqual(colors.NEW)
    const two = colors.fresh(1)
    expect(colors.isKept(two, 6)).toBe(true)
    expect(colors.tap(two, 6, 0)).toEqual(two)
    expect(all.map((g) => Object.keys(colors.fieldOf(g).flags).length)).toEqual([0, 1, 2, 3, 3, 3])
  })

  it('FF-105: from any painting at all it can still be done, because every tent without a flag can change', () => {
    for (const f of all) {
      const way = painted(f, 4)
      const mess = { ...f, paint: f.paint.map((c, i) => (colors.isKept(f, i) ? c : 0)) }
      let now: colors.Fair = mess
      way?.paint.forEach((c, i) => (now = colors.brush(now, i, c)))
      expect(colors.isDone(now)).toBe(true)
    }
  })

  it('FF-106: what is kept is read back, and nonsense isn’t', () => {
    for (const f of all) {
      const way = painted(f, 4) ?? f
      expect(colors.read(colors.write(f))).toEqual(f)
      expect(colors.read(colors.write(way))).toEqual(way)
    }
    for (const bad of ['', '0:', '0:-----', '0:-----4', '6:------', '1:-------', '1:------1', 'x'])
      expect(colors.read(bad), bad).toBeNull()
    expect(colors.next(colors.fresh(5))).toEqual(colors.NEW)
  })
})

describe('three sticks (FF-201 to FF-206)', () => {
  it('proof 2: every length from 1 to 13 feet is reached without passing the start, and from anywhere there is a way back to none', () => {
    const all = ways()
    expect(new Set(sticks.LENGTHS)).toEqual(new Set(Array.from({ length: 13 }, (_, i) => i + 1)))
    expect(sticks.LENGTHS.slice(0, 5)).toEqual([4, 2, 8, 7, 5])
    for (const long of sticks.LENGTHS)
      expect(
        all.some((l) => sticks.endOf(l) === long),
        String(long),
      ).toBe(true)
    for (const laid of all) {
      expect(sticks.isGood(laid)).toBe(true)
      let r: sticks.Row = { veg: 0, laid }
      while (r.laid.length) {
        r = sticks.lift(r, r.laid[0]?.stick ?? 0)
        expect(sticks.isGood(r.laid)).toBe(true)
      }
      // and with taps alone: the first one, tapped, turns round or goes, until there is none
      let t: sticks.Row = { veg: 0, laid }
      for (let i = 0; i < 12 && t.laid.length; i++) t = sticks.tap(t, t.laid[0]?.stick ?? 0)
      expect(t.laid).toEqual([])
    }
  })

  it('TG-24: every length can be reached with taps alone, from an empty ground', () => {
    const seen = new Set<string>()
    const found = new Set<number>()
    const go = (r: sticks.Row): void => {
      const key = sticks.write(r)
      if (seen.has(key)) return
      seen.add(key)
      found.add(sticks.endOf(r.laid))
      for (const i of [0, 1, 2]) go(sticks.tap(r, i))
    }
    go(sticks.NEW)
    for (const long of sticks.LENGTHS) expect(found.has(long), String(long)).toBe(true)
  })

  it('FF-203: those after a lifted one close up, and one that would pass the start turns round', () => {
    const r = sticks.read('0:+9-3+1')
    if (!r) throw new Error('unread')
    expect(sticks.write(sticks.lift(r, 0))).toBe('0:+3+1')
    expect(sticks.write(sticks.lift(r, 1))).toBe('0:+9+1')
    expect(sticks.write(sticks.tap(r, 2))).toBe('0:+9-3-1')
    expect(sticks.write(sticks.tap(r, 0))).toBe('0:+3+1') // turned back it would pass the start: off to the rack
    expect(sticks.write(sticks.lay(r, 1, -1))).toBe('0:+9+1-3')
    expect(sticks.ways({ veg: 0, laid: [] }, 2)).toEqual([1])
    expect(sticks.write(sticks.lay(sticks.NEW, 1, -1))).toBe('0:+3')
  })

  it('FF-204: the sum is written as it was laid, and one stick by itself is only named', () => {
    const sum = (t: string) => sticks.sum(sticks.read(t) ?? sticks.NEW)
    expect(sum('3:+9-3+1')).toBe('9 − 3 + 1 = 7 feet')
    expect(sum('0:+3+1')).toBe('3 + 1 = 4 feet')
    expect(sum('0:+1')).toBe('1 foot')
    expect(sum('0:+9')).toBe('9 feet')
  })

  it('FF-206: what is kept is read back, and nonsense isn’t', () => {
    for (const laid of ways()) {
      const r = { veg: 12, laid }
      expect(sticks.read(sticks.write(r))).toEqual(r)
    }
    for (const bad of ['', '0', '13:', '0:-3', '0:+3+3', '0:+2', '0:+1-3', '0:9'])
      expect(sticks.read(bad), bad).toBeNull()
    expect(sticks.next({ veg: 12, laid: [] })).toEqual(sticks.NEW)
  })
})

describe('pig pens (FF-301 to FF-305)', () => {
  it('proof 3: every ring can be done with room for a finger, and with seven pigs in one way only', () => {
    expect(pens.RINGS.map((r) => r.length)).toEqual([4, 5, 5, 6, 6, 7])
    pens.RINGS.forEach((_, ring) => {
      const found = allAlone(ring)
      expect(found.length, `ring ${String(ring)}`).toBeGreaterThan(0)
      if (ring === 5) expect(found).toHaveLength(1)
      const way = found[0] as pens.Pens
      expect(pens.isDone(way)).toBe(true)
      // a finger that is a little off with every post is good enough
      for (const by of [-1.5, 1.5])
        for (const other of [-1.5, 1.5])
          expect(pens.isDone({ ring, ropes: way.ropes.map(([a, b]) => [a + by, b + other] as const) })).toBe(true) // prettier-ignore
      expect(pens.isDone(pens.fresh(ring))).toBe(false)
    })
  })

  it('proof 3: three straight ropes make seven pens at most', () => {
    // points all over the ring, told apart by the side of each rope they are on
    const dots: pens.P2[] = []
    for (let x = 1; x < 100; x += 1.5)
      for (let y = 1; y < 56; y += 1.5) {
        const mid = Math.max(28, Math.min(72, x))
        if (Math.hypot(x - mid, y - 28) < 27.5) dots.push([x, y])
      }
    const count = (ropes: readonly pens.Rope[]): number =>
      new Set(dots.map((p) => ropes.map((r) => (pens.off(r, p) > 0 ? 1 : 0)).join(''))).size
    let [s, most] = [11, 0]
    const roll = (): number => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 400; i++)
      most = Math.max(most, count([0, 1, 2].map(() => [roll() * pens.ROUND, roll() * pens.ROUND])))
    expect(most).toBe(7)
  })

  it('FF-301: the rail goes once round, and any point has its nearest place on it', () => {
    for (let d = 0; d < pens.ROUND; d += 3.7) {
      const [x, y] = pens.rail(d)
      expect(pens.nearest([x, y])).toBeCloseTo(d, 6)
      const mid = Math.max(28, Math.min(72, x))
      const out: pens.P2 = [mid + (x - mid) * 1.3, 28 + (y - 28) * 1.3]
      expect(pens.nearest(out)).toBeCloseTo(d, 6)
    }
  })

  it('FF-301: a rope carried along keeps the way it lies, goes through the finger and never leaves the ring', () => {
    const p = pens.fresh(0)
    const way = ([a, b]: pens.Rope): number => {
      const [u, v] = [pens.rail(a), pens.rail(b)]
      return Math.atan2(v[1] - u[1], v[0] - u[0])
    }
    for (const at of [
      [40, 20],
      [50, 28],
      [70, 40],
    ] as const) {
      const q = pens.carry(p, 0, at)
      const rope = q.ropes[0] as pens.Rope
      expect(Math.abs(pens.off(rope, at))).toBeLessThan(0.3)
      expect(way(rope)).toBeCloseTo(way(p.ropes[0] as pens.Rope), 1)
      expect(q.ropes.slice(1)).toEqual(p.ropes.slice(1))
    }
    for (const at of [
      [-90, 20],
      [300, 28],
      [50, 400],
    ] as const) {
      const [a, b] = pens.carry(p, 0, at).ropes[0] as pens.Rope
      const [u, v] = [pens.rail(a), pens.rail(b)]
      expect(Math.hypot(u[0] - v[0], u[1] - v[1])).toBeGreaterThan(10)
    }
  })

  it('FF-305: what is kept is read back, and nonsense isn’t', () => {
    const p = pens.slide(pens.fresh(3), 1, 1, 12.345)
    expect(pens.read(pens.write(p))).toEqual(p)
    for (const bad of ['', '0:1,2;3,4', '6:1,2;3,4;5,6', '0:1,2;3,4;5,999', '0:1,2;3,4;5', 'x'])
      expect(pens.read(bad), bad).toBeNull()
    expect(pens.next(pens.fresh(5))).toEqual(pens.NEW)
  })
})
