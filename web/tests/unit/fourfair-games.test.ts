// The rules of Fourfair's puzzles and surprises with no screen, and the proofs that specs/games/w04-fairgrounds.md asks for.
import { describe, expect, it } from 'vitest'
import * as colors from '../../src/town-games/four-colors/field.ts'
import * as goat from '../../src/town-games/goat-garden/garden.ts'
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

  it('FF-101, FF-103: a tap paints, its own color again takes it off, and one that is locked stays', () => {
    let f = colors.tap(colors.NEW, 2, 1)
    expect(f.paint[2]).toBe(1)
    f = colors.tap(f, 2, 3)
    expect(f.paint[2]).toBe(3)
    expect(colors.tap(f, 2, 3)).toEqual(colors.NEW)
    const two = colors.fresh(1)
    expect(colors.isKept(two, 6)).toBe(true)
    expect(colors.tap(two, 6, 0)).toEqual(two)
    expect(all.map((g) => Object.keys(colors.fieldOf(g).locked).length)).toEqual([0, 1, 2, 3, 3, 3])
  })

  it('FF-105: from any painting at all it can still be done, because every tent that isn’t locked can change', () => {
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
    expect([4, 5, 6, 7].map((n) => pens.RINGS.filter((r) => r.length === n).length)).toEqual([
      12, 12, 12, 12,
    ])
    pens.RINGS.forEach((pigs, ring) => {
      const found = allAlone(ring)
      expect(found.length, `ring ${String(ring)}`).toBeGreaterThan(0)
      if (pigs.length === 7) expect(found, `ring ${String(ring)}`).toHaveLength(1)
      const way = found[0] as pens.Pens
      expect(pens.isDone(way)).toBe(true)
      // a finger that is a little off with every post is good enough
      for (const by of [-1.5, 1.5])
        for (const other of [-1.5, 1.5])
          expect(pens.isDone({ ring, ropes: way.ropes.map(([a, b]) => [a + by, b + other] as const) })).toBe(true) // prettier-ignore
      expect(pens.isDone(pens.fresh(ring))).toBe(false)
    })
  })

  /** How far round the rail it is from one post to another, the short way. */
  const apart = (a: number, b: number): number => {
    const d = Math.abs(a - b) % pens.ROUND
    return Math.min(d, pens.ROUND - d)
  }

  it('FF-301: every ring starts with no rope across a pig, no two posts near each other, and pigs who share', () => {
    expect(pens.STARTS).toHaveLength(pens.RINGS.length)
    pens.RINGS.forEach((pigs, ring) => {
      const start = pens.fresh(ring)
      const what = `ring ${String(ring)}`
      const posts = start.ropes.flat()
      posts.forEach((a, i) => {
        for (const b of posts.slice(i + 1)) expect(apart(a, b), what).toBeGreaterThanOrEqual(20)
      })
      // a pig is some 12 long and 9 high, whichever way the ring lies in the window
      const seen = pens.aside(start)
      for (const [p, q] of start.ropes.map(([a, b]) => [pens.rail(a), pens.rail(b)] as const))
        for (let t = 0; t <= 1; t += 0.01) {
          const [x, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
          for (const [u, v] of seen) {
            const [far, high] = [Math.abs(x - u), Math.abs(y - v)]
            expect((far > 6 || high > 4.6) && (high > 6 || far > 4.6), what).toBe(true)
          }
        }
      expect(pens.statesOf(start)).not.toContain('under')
      expect(pens.alone(start)).toBeLessThan(pigs.length / 2)
      // and the post that shows how puts no pig flat, and stops short of the next one
      const { rope, end } = pens.freest(start)
      const from = start.ropes[rope]?.[end] ?? 0
      const shown = pens.slide(start, rope, end, from + pens.NUDGE)
      expect(pens.statesOf(shown), what).not.toContain('under')
    })
  })

  it('FF-301: a pig in a pen of its own steps aside from its ropes, and stays on its side of them', () => {
    pens.RINGS.forEach((pigs, ring) => {
      const way = allAlone(ring)[0] as pens.Pens
      pens.aside(way).forEach((p, i) => {
        for (const r of way.ropes) {
          const [was, now] = [pens.off(r, pigs[i] ?? [0, 0]), pens.off(r, p)]
          expect(Math.sign(now)).toBe(Math.sign(was))
          expect(Math.abs(now), `ring ${String(ring)}, pig ${String(i)}`).toBeGreaterThan(5.4)
        }
        expect(Math.hypot(p[0] - pens.rail(pens.nearest(p))[0], p[1] - pens.rail(pens.nearest(p))[1])).toBeGreaterThan(6) // prettier-ignore
      })
      // one that lies under a rope stays where it is
      const [x, y] = pigs[0] ?? [0, 0]
      const over = pens.carry(way, 0, [x, y])
      expect(pens.statesOf(over)[0]).toBe('under')
      expect(pens.aside(over)[0]).toEqual([x, y])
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
    for (const bad of ['', '0:1,2;3,4', '48:1,2;3,4;5,6', '0:1,2;3,4;5,999', '0:1,2;3,4;5', 'x'])
      expect(pens.read(bad), bad).toBeNull()
    // a ring that was kept when there were only six is the same one still
    expect(pens.pigsOf(pens.read('1:93,143;172,224;199,5') as pens.Pens)).toEqual([[54, 15.5], [13.5, 16.5], [32.5, 43.5], [69.5, 37], [82, 15]]) // prettier-ignore
    expect(pens.read('47:1,2;3,4;5,6')?.ring).toBe(47)
  })

  it('FF-303: every ring comes before any comes again, each with another number of pigs than the one before', () => {
    for (const from of [0, 5, 30]) {
      const all = [pens.fresh(from)]
      while (all.length < pens.RINGS.length) all.push(pens.next(all.at(-1) as pens.Pens))
      expect(new Set(all.map((p) => p.ring)).size).toBe(pens.RINGS.length)
      expect(pens.next(all.at(-1) as pens.Pens)).toEqual(all[0])
      const many = all.map((p) => pens.pigsOf(p).length)
      many.slice(1).forEach((n, i) => {
        expect(n).toBe(many[i] === 7 ? 4 : (many[i] ?? 0) + 1)
      })
    }
    // no two rings are alike: some pig of each stands well away from every pig of the other
    pens.RINGS.forEach((a, i) => {
      pens.RINGS.forEach((b, j) => {
        if (i === j || a.length !== b.length) return
        const far = a.map(([x, y]) => Math.min(...b.map(([u, v]) => Math.hypot(x - u, y - v))))
        expect(Math.max(...far), `rings ${String(i)} and ${String(j)}`).toBeGreaterThan(8)
      })
    })
  })

  it('FF-305: the ring that waits has the fewest pigs, is picked by lot, and is never the same twice running', () => {
    const fours = pens.RINGS.flatMap((r, i) => (r.length === 4 ? [i] : []))
    const got = Array.from({ length: 11 }, (_, i) => pens.lot(0, () => i / 11))
    expect(new Set([0, ...got])).toEqual(new Set(fours))
    for (let i = 0; i < 20; i++) {
      const was = pens.waiting().ring
      pens.another()
      expect(pens.waiting().ring).not.toBe(was)
      expect(fours).toContain(pens.waiting().ring)
    }
  })
})

describe('goat in the garden (FF-901 to FF-907)', () => {
  type Answer = readonly [post: goat.P2, leash: number]
  const corners = Array.from({ length: 11 }, (_, x) => Array.from({ length: 7 }, (_, y): goat.P2 => [x, y])).flat() // prettier-ignore
  /** Every right answer there is for a lawn, found by trying every corner and every leash. */
  const answers = (lawn: goat.Lawn): Answer[] =>
    corners
      .flatMap((post) => [1, 2, 3, 4, 5, 6].map((leash): Answer => [post, leash]))
      .filter(([post, leash]) => goat.meal(goat.reach(lawn, post, leash)) === 'all')
  const far = (a: goat.P2, b: goat.P2): number => Math.hypot(a[0] - b[0], a[1] - b[1])

  it('proof 5: every lawn can be done, in no more ways than the one before, and the last in one', () => {
    const many = goat.LAWNS.map((l) => answers(l).length)
    expect(many).toEqual([8, 7, 6, 5, 4, 3, 2, 1])
  })

  it('FF-904: for a right answer every plant is well clear of the line where it grows, and none is ever just on it', () => {
    for (const [i, lawn] of goat.LAWNS.entries())
      for (const post of corners)
        for (const leash of [1, 2, 3, 4, 5, 6]) {
          const right = goat.meal(goat.reach(lawn, post, leash)) === 'all'
          for (const p of [...lawn.weeds, ...lawn.roses]) {
            const what = `lawn ${String(i)}, ${p.join()} from ${post.join()} on ${String(leash)}`
            const off = Math.abs(far(p, post) - leash)
            expect(off, what).toBeGreaterThanOrEqual(right ? goat.ROOM : 0.01)
            // where it is drawn it is clear of it wherever the post is, on the side it is on, and still in its own square
            const at = goat.leaning(p, post, leash)
            const clear = far(at, post) - leash
            expect(goat.within(p, post, leash) ? -clear : clear, what).toBeGreaterThan(goat.ROOM - 1e-9) // prettier-ignore
            if (off >= goat.ROOM) expect(far(at, p), what).toBeLessThan(1e-9)
            expect(Math.max(...at.map((v, k) => Math.abs(v - (p[k] ?? 0)))), what).toBeLessThan(0.5)
          }
        }
  })

  it('FF-901: what grows is in the middle of squares, with one between any two, and none is done as it opens', () => {
    expect(goat.LAWNS).toHaveLength(8)
    for (const lawn of goat.LAWNS) {
      const all = [...lawn.weeds, ...lawn.roses]
      for (const [i, p] of all.entries()) {
        for (const q of all.slice(i + 1)) expect(far(p, q)).toBeGreaterThan(1.9)
        expect(p.every((v) => v % 1 === 0.5)).toBe(true)
        expect(p[0] > 1 && p[0] < goat.SIZE.w - 1 && p[1] > 0 && p[1] < goat.SIZE.h).toBe(true)
      }
      expect(goat.isCorner(lawn.post)).toBe(true)
      expect(goat.meal(goat.reach(lawn, lawn.post, lawn.leash))).toBe('left')
    }
  })

  it('TG-04, FF-902, FF-906: from anywhere every right answer is reached with the arrows and the two buttons', () => {
    const ways: goat.P2[] = [[1, 0], [-1, 0], [0, 1], [0, -1]] // prettier-ignore
    goat.LAWNS.forEach((_, i) => {
      const from = goat.fresh(i)
      const seen = new Map([[from.post.join(), from]])
      for (const g of seen.values())
        for (const way of ways) {
          const to = goat.push(g, way)
          expect(goat.isCorner(to.post)).toBe(true)
          if (!seen.has(to.post.join())) seen.set(to.post.join(), to)
        }
      // every corner, and so the right ones too
      expect(seen.size).toBe(corners.length)
    })
    let g = goat.NEW
    for (let n = 0; n < 9; n++) g = goat.lengthen(g, 1)
    expect(g.leash).toBe(6)
    for (let n = 0; n < 9; n++) g = goat.lengthen(g, -1)
    expect(g.leash).toBe(1)
  })

  it('FF-902: the post goes to the nearest corner, and stays on the lawn', () => {
    expect(goat.corner([6.4, 2.7])).toEqual([6, 3])
    expect(goat.corner([-3, 9])).toEqual([0, 6])
    expect(goat.put(goat.NEW, [3.5, 2])).toBe(goat.NEW)
    expect(goat.put(goat.NEW, [3, 7])).toBe(goat.NEW)
    const edge = goat.put(goat.NEW, [10, 2])
    expect(edge.post).toEqual([10, 2])
    expect(goat.push(edge, [1, 0])).toBe(edge)
    expect(goat.push(edge, [-1, 0]).post).toEqual([9, 2])
  })

  it('FF-903: it is fed when it reaches every weed and no rose, and not before', () => {
    goat.LAWNS.forEach((lawn, i) => {
      for (const [post, leash] of answers(lawn)) {
        const g = goat.graze({ lawn: i, post, leash, fed: false })
        expect(g.fed).toBe(true)
        // and then nothing moves, until the next lawn
        expect(goat.push(g, [1, 0])).toBe(g)
        expect(goat.lengthen(g, 1)).toBe(g)
        expect(goat.next(g)).toEqual(goat.fresh((i + 1) % 8))
      }
      expect(goat.graze(goat.fresh(i)).fed).toBe(false)
    })
  })

  it('FF-907: what is kept is read back, and nonsense isn’t', () => {
    goat.LAWNS.forEach((lawn, i) => {
      for (const [post, leash] of answers(lawn))
        for (const fed of [false, true]) {
          const g = { lawn: i, post, leash, fed }
          expect(goat.read(goat.write(g))).toEqual(g)
        }
    })
    for (const bad of ['', '8:1,1:2', '0:11,1:2', '0:1,7:2', '0:1,1:0', '0:1,1:7', '0:1,1:2!', 'x'])
      expect(goat.read(bad), bad).toBeNull()
  })
})
