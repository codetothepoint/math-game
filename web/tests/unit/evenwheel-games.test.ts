// specs/games/w04-cogsworth.md, Proofs: the rules of Evenwheel's games, with no screen (specs/town-games.md TG-04, TG-62).
import { describe, expect, it } from 'vitest'
import * as beds from '../../src/town-games/busy-bee/gardens.ts'
import * as worm from '../../src/town-games/cabbage-caterpillar/caterpillar.ts'
import * as bench from '../../src/town-games/cog-bench/cogs.ts'
import * as sheep from '../../src/town-games/counting-sheep/sheep.ts'
import * as rows from '../../src/town-games/dove-rows/rows.ts'
import * as mouse from '../../src/town-games/mouse-and-clock/mouse.ts'
import * as cats from '../../src/town-games/musical-cats/cats.ts'
import * as wall from '../../src/town-games/number-wall/wall.ts'
import * as party from '../../src/town-games/party-tables/tables.ts'
import * as pump from '../../src/town-games/pump/pump.ts'

import { allIn, homeAgain, seated } from './evenwheel-solve.ts'

/** The same numbers every time. */
function dice(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

describe('proof 1: the cog bench', () => {
  type Now = bench.Now
  /** Every way the four cogs can lie on a bench, reached by moves alone. */
  function ways(n: number): Now[] {
    const seen = new Map<string, Now>()
    const next = [bench.fresh(n)]
    for (let now = next.pop(); now; now = next.pop()) {
      const key = bench.write(now)
      if (seen.has(key)) continue
      seen.set(key, now)
      for (let i = 0; i < bench.LOOSE.length; i++)
        for (let p = 0; p < now.on.length; p++) next.push(bench.move(now, i, p))
    }
    return [...seen.values()]
  }
  const all = bench.BENCHES.map((_, n) => ways(n))
  const used = (now: Now): number => now.on.filter((c) => c !== null).length
  /** Which way the dancer turns by walking from cog to cog, or that the walk contradicts itself. */
  function walked(now: Now): bench.Outcome {
    const cogs = bench.cogs(bench.benchOf(now.bench), now.on)
    const way = new Map<bench.Cog, number>()
    let stuck = false
    const go = (c: bench.Cog, w: number): void => {
      const was = way.get(c)
      if (was !== undefined) {
        stuck ||= was !== w
        return
      }
      way.set(c, w)
      for (const d of cogs) if (d !== c && bench.mesh(c, d)) go(d, -w)
    }
    go(cogs[0]!, 1)
    if (stuck) return 'stuck'
    const her = way.get(cogs[1]!)
    return !her ? 'still' : her === bench.benchOf(now.bench).way ? 'dances' : 'hides'
  }

  it('CG-101: six benches, a crank and a dancer that don’t touch, and four loose cogs of two sizes', () => {
    expect(bench.BENCHES).toHaveLength(6)
    expect(bench.LOOSE).toEqual([8, 8, 14, 14])
    for (const b of bench.BENCHES) {
      const [crank, dancer] = bench.cogs(b, [])
      expect(bench.between(crank!, dancer!)).toBeGreaterThan(5)
      expect(b.pegs.length).toBeGreaterThan(2)
      expect(b.pegs.length).toBeLessThan(7)
    }
  })

  it('CG-103, CG-104: a ring that jams can be made on every bench but the fourth, and one that turns only on the last two', () => {
    const [jams, turns] = [
      all.map((list) => list.some((now) => bench.outcome(now) === 'stuck')),
      all.map((list) =>
        list.some((now) => {
          if (bench.outcome(now) === 'stuck') return false
          const { speed } = bench.works(now)
          const on = bench.cogs(bench.benchOf(now.bench), now.on).filter((c) => speed.has(c.id))
          const pairs = on.flatMap((a, i) => on.slice(i + 1).filter((b) => bench.mesh(a, b)))
          return pairs.length >= on.length // more than a tree of them has
        }),
      ),
    ]
    expect(jams).toEqual([true, true, true, false, true, true])
    expect(turns).toEqual([false, false, false, false, true, true])
  })

  it('CG-101: any two cogs that could lie there are tooth in tooth, plainly clear of each other, or plainly in each other’s way', () => {
    for (const [n, b] of bench.BENCHES.entries()) {
      const could = [
        ...bench.cogs(b, []).map((c) => [c]),
        ...b.pegs.map((at, id) => [8, 14].map((teeth) => ({ id, teeth, at }))),
      ]
      could.forEach((as, i) => {
        for (const bs of could.slice(i + 1))
          for (const a of as)
            for (const c of bs) {
              const d = bench.between(a, c)
              // clear: the tips of their teeth, 1.2 long each, don't come near to touching
              const plain = Math.abs(d) < 0.005 || d > 3.3 || d < -2.3
              expect(plain, `bench ${n + 1}: ${a.id} and ${c.id}, ${d.toFixed(2)}`).toBe(true)
            }
      })
      // and every peg has a use: some cog on it touches another
      for (const [p] of b.pegs.entries())
        expect(
          all[n]!.some((now) => {
            const on = bench.cogs(b, now.on)
            const mine = on.find((c) => c.id === p)
            return !!mine && on.some((c) => c !== mine && bench.mesh(c, mine))
          }),
        ).toBe(true)
    }
  })

  it('CG-102, CG-103: for every bench and every way of placing its cogs, the outcome agrees with walking the joined cogs', () => {
    const seen = new Set<string>()
    for (const list of all)
      for (const now of list) {
        const how = bench.outcome(now)
        expect(how, bench.write(now)).toBe(walked(now))
        seen.add(how)
        // and each turns as fast as its teeth make it: tooth for tooth
        const { speed, stuck } = bench.works(now)
        if (stuck) continue
        const cogs = bench.cogs(bench.benchOf(now.bench), now.on)
        for (const a of cogs)
          for (const c of cogs)
            if (a !== c && speed.has(a.id) && bench.mesh(a, c))
              expect(speed.get(a.id)! * a.teeth + speed.get(c.id)! * c.teeth).toBeCloseTo(0, 9)
      }
    expect([...seen].sort()).toEqual(['dances', 'hides', 'still', 'stuck'])
  })

  it('CG-104: every bench has a way that is right, and the fewest cogs it takes are 1, 2, 3, 4, 3 and 4', () => {
    const fewest = all.map((list) =>
      Math.min(...list.filter((now) => bench.outcome(now) === 'dances').map(used)),
    )
    expect(fewest).toEqual([1, 2, 3, 4, 3, 4])
    // and in each there are ways that are wrong
    for (const list of all)
      expect(list.filter((now) => bench.outcome(now) === 'hides').length).toBeGreaterThan(1)
  })

  it('CG-104: the last two have rings in them: some of an odd number, that jam, and some of an even number, that turn', () => {
    const ring = (now: Now): boolean => {
      const { speed } = bench.works(now)
      const on = bench.cogs(bench.benchOf(now.bench), now.on).filter((c) => speed.has(c.id))
      const pairs = on.flatMap((a, i) => on.slice(i + 1).filter((c) => bench.mesh(a, c)))
      return pairs.length >= on.length
    }
    for (const n of [4, 5]) {
      const rings = all[n]!.filter(ring)
      expect(rings.some((now) => bench.outcome(now) === 'stuck')).toBe(true)
      expect(rings.some((now) => bench.outcome(now) !== 'stuck')).toBe(true)
    }
    for (const list of all)
      for (const now of list) if (bench.outcome(now) === 'stuck') expect(ring(now)).toBe(true)
  })

  it('CG-102: every tooth lies in a gap wherever two cogs meet, all the way round a ring that turns', () => {
    for (const list of all)
      for (const now of list) {
        const { turn, stuck } = bench.works(now)
        const on = bench.cogs(bench.benchOf(now.bench), now.on)
        on.forEach((a, i) => {
          for (const c of on.slice(i + 1))
            // in a ring that jams there may be nowhere for the last tooth to go: that is what jams it
            if (bench.mesh(a, c))
              expect(bench.amiss(a, c, turn), bench.write(now)).toBeLessThan(stuck ? 0.2 : 0.08)
        })
      }
  })

  it('CG-104, TG-04: any cog can always be taken off, so from anywhere a bench can be solved', () => {
    for (const list of all)
      for (const now of list) {
        const bare = bench.LOOSE.reduce((s, _, i) => bench.move(s, i, null), now)
        expect(bare).toEqual(bench.fresh(now.bench))
      }
  })

  it('CG-101: a cog that would lie over another doesn’t go on, and one that was on the peg goes to the tray', () => {
    const now = bench.move(bench.fresh(0), 2, 0)
    expect(bench.write(now)).toBe('0:2--')
    expect(bench.write(bench.move(now, 0, 0))).toBe('0:0--')
    // a large one on the second peg would lie over it
    expect(bench.inTheWay(now, 3, 1)).not.toBeNull()
    expect(bench.move(now, 3, 1)).toBe(now)
    expect(bench.write(bench.move(now, 2, 2))).toBe('0:--2') // but it can go on to one where it fits
  })

  it('CG-105: comes back as it was, and nothing else is read', () => {
    for (const list of all)
      for (const now of list) expect(bench.read(bench.write(now))).toEqual(now)
    for (const bad of ['', '6:---', '0:--', '0:----', '0:22-', '0:23-', '0:4--', 'x'])
      expect(bench.read(bad), bad).toBeNull()
    expect(bench.nextBench(bench.fresh(5))).toEqual(bench.NEW)
  })
})

describe('proof 2: the busy bee', () => {
  const all = beds.GARDENS.map((_, i) => beds.fresh(i))
  it('CG-203, CG-204: six gardens, of 5, 7, 11, 11, 9 and 19 flowers, and each has a round through all its corners', () => {
    expect(beds.GARDENS.map((g) => g.n - 1)).toEqual([5, 7, 11, 11, 9, 19])
    for (const r of all) {
      const done = homeAgain(r)
      expect(done && beds.isHome(done), String(r.garden)).toBe(true)
      expect(new Set(done?.way).size).toBe(beds.gardenOf(r).n)
    }
    expect(beds.fresh(6)).toEqual(beds.NEW)
  })
  it('CG-203: no two of its lanes cross, in either window, and none runs over a flower that it doesn’t go to', () => {
    type P = readonly [number, number]
    const side = (a: P, b: P, c: P): number =>
      Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
    const off = (p: P, a: P, b: P): number => {
      const [u, v] = [b[0] - a[0], b[1] - a[1]]
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v)))
      return Math.hypot(p[0] - a[0] - t * u, p[1] - a[1] - t * v)
    }
    for (const g of beds.GARDENS)
      for (const at of [g.wide, g.tall]) {
        expect(at).toHaveLength(g.n)
        const p = (i: number): P => at[i] ?? [NaN, NaN]
        g.lanes.forEach(([a, b], i) => {
          for (const [c, d] of g.lanes.slice(i + 1)) {
            if (new Set([a, b, c, d]).size < 4) continue
            const cross = side(p(a), p(b), p(c)) !== side(p(a), p(b), p(d)) && side(p(c), p(d), p(a)) !== side(p(c), p(d), p(b)) // prettier-ignore
            expect(cross, `${a}-${b} and ${c}-${d}`).toBe(false)
          }
          for (let k = 0; k < g.n; k++)
            if (k !== a && k !== b) expect(off(p(k), p(a), p(b)), `${k} by ${a}-${b}`).toBeGreaterThan(50) // prettier-ignore
        })
      }
  })
  it('CG-202, CG-204: from any way so far, going back gets to the start of a round that comes out', () => {
    const random = dice(5)
    for (const start of all)
      for (let k = 0; k < 60; k++) {
        let r = start
        for (let on = beds.onward(r); on.length && !beds.isHome(r); on = beds.onward(r)) {
          r = beds.tap(r, on[Math.floor(random() * on.length)] ?? 0)
          if (random() < 0.1) break
        }
        if (beds.isHome(r)) continue
        // one at a time, by tapping where the bee is
        for (let long = r.way.length; long > 1; long--) {
          expect(r.way).toHaveLength(long)
          r = beds.tap(r, beds.bee(r))
        }
        expect(r).toEqual(start)
      }
  })
  it('CG-201, CG-202: on along a lane, back to one on the way, and nowhere else', () => {
    let r = beds.tap(beds.tap(beds.NEW, 1), 2)
    expect(r.way).toEqual([0, 1, 2])
    expect(beds.tap(r, 5)).toBe(r) // no lane
    expect(beds.canGo(r, 0)).toBe(false)
    r = beds.tap(beds.tap(r, 3), 4)
    expect(beds.tap(r, 1).way).toEqual([0, 1])
    expect(beds.tap(r, 0).way).toEqual([0]) // the hive is the start
    r = beds.tap(beds.tap(r, 5), 0)
    expect([beds.isHome(r), r.way]).toEqual([true, [0, 1, 2, 3, 4, 5, 0]])
    expect(beds.tap(r, 1)).toBe(r)
  })
  it('CG-205: comes back as it was, and nothing else is read', () => {
    for (const r of [...all, homeAgain(beds.fresh(5)) ?? beds.NEW])
      expect(beds.read(beds.write(r))).toEqual(r)
    for (const bad of [
      '',
      '6:0',
      '0:',
      '0:1',
      '0:0,2',
      '0:0,1,1',
      '0:0,1,0',
      '1:0,1,2,x',
      '145623',
    ])
      // prettier-ignore
      expect(beds.read(bad), bad).toBeNull()
  })
})

describe('proof 3: the dove rows', () => {
  const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0)
  it('CG-304: the first three evenings are as they are said to be, and come out', () => {
    const like = rows.SET.map((h) => [h.rows, h.cols, h.owls.length, h.flocks.length])
    expect(like).toEqual([
      [2, 8, 0, 4],
      [3, 9, 0, 7],
      [3, 10, 1, 8],
    ])
    for (const [i, h] of rows.SET.entries()) {
      expect(sum(h.flocks)).toBe(rows.holes(h))
      expect(allIn(rows.start(i, h)), String(i)).not.toBeNull()
    }
    expect(rows.SET.map(rows.comesOutBiggestFirst)).toEqual([true, true, false])
  })
  it('CG-303, CG-304, CG-305: a thousand made ones have as many doves as holes, come out, and not with the biggest first', () => {
    const random = dice(17)
    for (let k = 0; k < 1000; k++) {
      const h = rows.make(random)
      const what = JSON.stringify(h)
      expect([h.rows, h.cols, new Set(h.owls).size], what).toEqual([4, 10, 3])
      expect(sum(h.flocks), what).toBe(rows.holes(h))
      expect(h.flocks.length >= 8 && h.flocks.length <= 10, what).toBe(true)
      expect(
        h.flocks.every((n) => n >= 2 && n <= 6),
        what,
      ).toBe(true)
      expect(rows.comesOutBiggestFirst(h), what).toBe(false)
      const done = allIn(rows.start(3, h))
      expect(done && rows.isFull(done), what).toBe(true)
      if (done && k < 50) expect(rows.read(rows.write(done))).toEqual(done)
    }
  })
  it('CG-301: a flock goes only where all of it has room in one row, over no owl and no other flock', () => {
    const third = rows.start(2, rows.SET[2]!)
    expect(rows.fits(third, 0, 4)).toBe(true) // 6 of 10
    expect(rows.fits(third, 0, 5)).toBe(false) // over the end of the row
    expect(rows.fits(third, 1, 10)).toBe(true) // 4, up to the owl
    expect(rows.fits(third, 1, 11)).toBe(false)
    const e = rows.put(third, 0, 0)
    expect(e.at[0]).toBe(0)
    expect(rows.put(e, 2, 5)).toBe(e)
    expect(rows.put(e, 2, 6).at[2]).toBe(6)
    // it may move over where it lies itself, and come out
    expect(rows.put(e, 0, 1).at[0]).toBe(1)
    expect(rows.put(e, 0, null)).toEqual(third)
    expect([rows.sleeper(e, 5), rows.sleeper(e, 6)]).toEqual([0, -1])
    expect(rows.gaps(e)).toEqual([
      { from: 6, many: 4 },
      { from: 10, many: 4 },
      { from: 15, many: 5 },
      { from: 20, many: 10 },
    ])
  })
  it('CG-304, CG-306: the evenings follow on, and each comes back as it was, and nothing else is read', () => {
    const random = dice(23)
    let e = rows.NEW
    for (let k = 0; k < 8; k++) {
      expect([e.evening, e.at.every((a) => a === null)]).toEqual([k, true])
      expect(rows.read(rows.write(e))).toEqual(e)
      e = rows.next(random, e)
    }
    for (const bad of [
      ...['', 'no', '0:2x8::5443:-.-.-', '0:2x8::5434:-.-.-.-', '0:2x8::5443:0.4.-.-', '0:2x8::5443:4.-.-.-'], // prettier-ignore
      ...['1:2x8::5443:-.-.-.-', '4:4x10:1.2.3:66666:-.-.-.-.-', '010101010101:000000000000:2'],
    ])
      expect(rows.read(bad), bad).toBeNull()
  })
  it('CG-305, CG-306: a later evening is only read if one could have been made like it, and it comes out', () => {
    const kept = (owls: string, flocks: string): string =>
      `4:4x10:${owls}:${flocks}:${[...flocks].map(() => '-').join('.')}`
    // rows of 10, 10, 10 and 7
    expect(rows.read(kept('37.38.39', '644464432'))).not.toBeNull()
    for (const [why, owls, flocks] of [
      ['an owl twice', '37.37.39', '644464432'],
      ['an owl twice, and doves for it', '38.38.39', '644464433'],
      ['owls out of order', '38.37.39', '644464432'],
      ['an owl outside', '37.38.40', '644464432'],
      ['a stretch of one hole', '1.38.39', '644464432'],
      ['too few flocks', '37.38.39', '6666643'],
      ['too many flocks', '37.38.39', '44433333343'],
      ['too many doves', '37.38.39', '644464433'],
      // 10 is 6 and 4, or 5 and 5: of 6, 6, 6, 6, 6, 3, 2 and 2 no four rows can be filled
      ['no way in', '37.38.39', '66666322'],
      ['a number in other words', '07.38.39', '644464432'],
    ] as const)
      expect(rows.read(kept(owls, flocks)), why).toBeNull()
    // it agrees with trying every place, and is quick about it
    const random = dice(77)
    const quick = performance.now()
    let [out, not] = [0, 0]
    for (let k = 0; k < 400; k++) {
      const { owls } = rows.make(random)
      const sizes: number[] = []
      for (let left = 37; left > 0;) {
        const size = Math.min(left, 2 + Math.floor(random() * 5))
        sizes.push(size)
        left -= size
      }
      if (sizes.includes(1) || sizes.length < 8 || sizes.length > 10) continue
      const e = rows.start(4, { rows: 4, cols: 10, owls, flocks: sizes })
      const comes = allIn(e) !== null
      expect(rows.read(rows.write(e)) !== null, rows.write(e)).toBe(comes)
      if (comes) out++
      else not++
    }
    expect(Math.min(out, not)).toBeGreaterThan(10)
    expect(performance.now() - quick).toBeLessThan(5000)
  })
})

describe('proof 4: the party tables', () => {
  const lawns = ['wide', 'tall'] as const
  it('CG-803, CG-804: every party has a group of its tables with a chair for everybody and none empty, on both lawns', () => {
    expect(party.PARTIES).toHaveLength(10)
    party.PARTIES.forEach((_, i) => {
      for (const lawn of lawns) {
        const start = party.fresh(i, lawn)
        expect(party.isSeated(start), `${i}, ${lawn}`).toBe(false)
        const done = seated(start)
        expect(done, `${i}, ${lawn}`).not.toBeNull()
        if (!done) continue
        expect(party.isSeated(done)).toBe(true)
        // and pushing its tables one by one gets there, by way of squares that are free
        let now = start
        const left = done.tables.filter((t) => party.at(start.tables, ...t) < 0)
        const loose = start.tables.flatMap((t, k) => (party.at(done.tables, ...t) < 0 ? [k] : []))
        for (const [k, t] of loose.entries()) now = party.push(now, t, left[k]!)
        expect(party.isSeated(now)).toBe(true)
      }
    })
  })
  it('CG-803: nine tables for twelve can only be a square', () => {
    const all = seated(party.fresh(7, 'wide'), true)
    const [xs, ys] = [0, 1].map((k) => all?.tables.map((t) => t[k] ?? 0)) as [number[], number[]]
    expect(Math.max(...xs) - Math.min(...xs)).toBe(2)
    expect(Math.max(...ys) - Math.min(...ys)).toBe(2)
  })
  it('CG-801: chairs counted one by one agree with the way round the group', () => {
    const random = dice(31)
    for (let k = 0; k < 300; k++) {
      const { cols, rows: deep } = party.LAWNS.wide
      const cells = Array.from({ length: cols * deep }, (_, i): party.Cell => [i % cols, Math.floor(i / cols)]) // prettier-ignore
      const some = cells.filter(() => random() < 0.3)
      if (!some.length) continue
      // every edge of a table that has nothing beside it, counted from the lawn's lines between two squares
      let round = 0
      const on = (x: number, y: number): number =>
        some.some(([a, b]) => a === x && b === y) ? 1 : 0
      for (let y = 0; y < deep; y++) for (let x = 0; x <= cols; x++) round += Math.abs(on(x, y) - on(x - 1, y)) // prettier-ignore
      for (let x = 0; x < cols; x++) for (let y = 0; y <= deep; y++) round += Math.abs(on(x, y) - on(x, y - 1)) // prettier-ignore
      expect(party.chairs(some)).toHaveLength(round)
    }
    expect(party.together([[0, 0], [1, 1]])).toBe(false) // prettier-ignore
    expect(party.together([[0, 0], [1, 1], [1, 0]])).toBe(true) // prettier-ignore
  })
  it('CG-801, CG-805: a table can’t stand on another or off the lawn; and what is kept comes back', () => {
    const p = party.fresh(1, 'wide')
    expect(party.push(p, 0, p.tables[1]!)).toBe(p)
    expect(party.push(p, 0, [8, 0])).toBe(p)
    expect(party.push(p, 0, [0, -1])).toBe(p)
    expect(party.read(party.write(party.push(p, 0, [0, 3])))?.tables[0]).toEqual([0, 3])
    for (const bad of [
      '',
      '0:wide:11',
      '0:wide:11.11',
      '0:wide:11.94',
      '0:tall:55.11',
      '9:wide:11.12',
      '0:round:11.12',
    ])
      // prettier-ignore
      expect(party.read(bad), bad).toBeNull()
  })
  it('CG-805: on the lawn’s other shape the tables start again, but a party that sits goes on sitting', () => {
    const p = party.push(party.fresh(3, 'wide'), 0, [0, 3])
    expect(party.onOther(p)).toEqual(party.fresh(3, 'tall'))
    party.PARTIES.forEach((_, i) => {
      for (const lawn of lawns) {
        const done = seated(party.fresh(i, lawn))
        const there = done && party.onOther(done)
        expect(there && party.isSeated(there) && there.lawn !== lawn, `${i}, ${lawn}`).toBe(true)
        expect(there && party.read(party.write(there))).toEqual(there)
      }
    })
  })
})

describe('proof 5: the pump', () => {
  it('CG-901: after so many taps they are 1, 4, 9 and 16, and then none', () => {
    let side = 0
    const many = Array.from({ length: 6 }, () => Number(pump.write((side = pump.tap(side)))))
    expect(many).toEqual([1, 4, 9, 16, 0, 1])
    for (const n of many) expect(pump.write(pump.read(String(n)) ?? -1)).toBe(String(n))
    for (const bad of ['', '2', '25', 'x', '-1', '4.0']) expect(pump.read(bad), bad).toBeNull()
  })
  it('CG-901: each lot goes along two sides of those there, no two in one place, in a square in the very middle', () => {
    for (let side = 1; side <= pump.SIDE; side++) {
      const n = side * side
      const at = Array.from({ length: n }, (_, i) => pump.place(i, side))
      expect(new Set(at.map(String)).size).toBe(n)
      const edge = (side - 1) / 2
      for (const [x, y] of at) expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(edge)
      for (const k of [0, 1]) expect(at.reduce((s, p) => s + p[k as 0], 0)).toBeCloseTo(0, 9)
      // nobody who is there changes places with another
      for (let i = 0; i < (side - 1) ** 2; i++) expect(Math.max(...pump.cell(i))).toBeLessThan(side - 1) // prettier-ignore
      for (let i = (side - 1) ** 2; i < n; i++) expect(Math.max(...pump.cell(i))).toBe(side - 1)
    }
  })
})

describe('the surprises', () => {
  it('CG-402: the clock strikes one more each time, and after twelve begins at one', () => {
    let last = 0
    const struck = Array.from({ length: 14 }, () => (last = mouse.strike(last)))
    expect(struck).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2])
    for (const n of struck) expect(mouse.read(mouse.write(n))).toBe(n)
    for (const bad of ['', '0', '13', 'x']) expect(mouse.read(bad)).toBeNull()
  })
  it('CG-501, CG-503: white, white, black, three times over; and they are here or there', () => {
    const line = Array.from({ length: sheep.SHEEP }, (_, i) => (sheep.isBlack(i) ? 'B' : 'w'))
    expect(line.join('')).toBe('wwBwwBwwB')
    expect(sheep.tap(sheep.tap('home'))).toBe('home')
    for (const s of ['home', 'over'] as const) expect(sheep.read(sheep.write(s))).toBe(s)
    expect(sheep.read('2')).toBeNull()
  })
  it('CG-601, CG-602: it is 1, 3, 6 and 10 rings long, then a cocoon, then new; and a wing has 15 spots', () => {
    let now = 0
    const long = Array.from({ length: 6 }, () => worm.rings((now = worm.tap(now))))
    expect(long).toEqual([1, 3, 6, 10, 10, 0])
    expect(worm.MEALS.reduce<number>((a, b) => a + b, 0)).toBe(worm.MOST)
    expect(worm.SPOTS).toHaveLength(15)
    for (let row = 0; row < 5; row++)
      expect(worm.SPOTS.filter((s) => s[1] === row)).toHaveLength(row + 1)
    for (let n = 0; n < 6; n++) expect(worm.read(worm.write(n))).toBe(n)
    expect(worm.read('6')).toBeNull()
  })
  it('CG-701, CG-702: five of the six get a chair each, the biggest always, and nobody is left over twice in a row', () => {
    const random = dice(3)
    let out: number | null = null
    const been = new Set<number>()
    for (let k = 0; k < 200; k++) {
      const next = cats.leftOver(random, out)
      expect(next).not.toBe(out)
      expect(next).not.toBe(cats.BIGGEST)
      been.add(next)
      out = next
      const seats = cats.seats(next, k * 0.7)
      expect(seats[next]).toBeNull()
      const taken = seats.filter((s) => s !== null)
      expect(taken.toSorted((a, b) => a - b)).toEqual([0, 1, 2, 3, 4])
    }
    expect(been.size).toBe(5)
  })
})

describe('proof 6: the number wall', () => {
  const ALL = Array.from({ length: 100 }, (_, i) => i + 1)
  it('CG-1002: for every number from 1 to 100 what lights is just what it goes into, in order, all within 2.5 seconds', () => {
    for (const n of ALL) {
      const lit = wall.multiples(n)
      expect(lit).toEqual(ALL.filter((m) => m % n === 0))
      const times = wall.when(n)
      expect(times).toHaveLength(lit.length)
      expect(times[0]).toBe(0)
      expect(Math.max(...times), String(n)).toBeLessThan(wall.WITHIN)
      const gaps = times.slice(1).map((t, i) => t - (times[i] ?? 0))
      if (n === 1) continue
      for (const g of gaps) {
        expect(g, String(n)).toBeGreaterThan(0)
        expect(g, String(n)).toBeLessThan(0.171)
      }
      // where they speed up, they never slow down again
      gaps.slice(1).forEach((g, i) => {
        expect(g, String(n)).toBeLessThan((gaps[i] ?? 0) + 1e-9)
      })
    }
  })
  it('CG-1005: 1 lights everything in a wave from its corner to the other', () => {
    const times = wall.when(1)
    const at = (column: number, row: number): number => times[row * 10 + column] ?? -1
    for (let row = 0; row < 10; row++)
      for (let column = 1; column < 10; column++) {
        expect(at(column, row)).toBeGreaterThan(at(column - 1, row))
        expect(at(column, row)).toBeCloseTo(at(row, column), 9)
      }
  })
  it('CG-1004: every tile has a note of ten, and no tune has one twice in a row or two at once', () => {
    expect(new Set(ALL.map((n) => wall.noteOf(n)))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]))
    for (const n of ALL) {
      const notes = wall.tune(n)
      expect(notes[0]).toEqual({ at: 0, note: wall.noteOf(n) })
      notes.slice(1).forEach((b, i) => {
        const a = notes[i]
        expect(b.note, String(n)).not.toBe(a?.note)
        expect(b.note >= 0 && b.note <= 9).toBe(true)
        expect(b.at - (a?.at ?? 0), String(n)).toBeGreaterThan(0.069)
      })
      // where there is time for all of them, all of them sound
      if (n > 4) expect(notes, String(n)).toHaveLength(wall.multiples(n).length)
    }
  })
  it('CG-1006: for any place on the wall the tile that answers is the nearest, and off it none does', () => {
    for (let x = -0.85; x < 10.9; x += 0.13)
      for (let y = -0.85; y < 10.9; y += 0.13) {
        const far = (n: number): number => {
          const [column, row] = wall.cellOf(n)
          return Math.max(Math.abs(column + 0.5 - x), Math.abs(row + 0.5 - y))
        }
        const n = wall.nearest(x, y)
        expect(n).not.toBeNull()
        expect(far(n ?? 0), `${String(x)}, ${String(y)}`).toBeCloseTo(Math.min(...ALL.map(far)), 9)
      }
    for (const [x, y] of [[-1, 5], [5, -1], [11, 5], [5, 11]] as const) expect(wall.nearest(x, y)).toBeNull() // prettier-ignore
  })
  it('CG-1008: what lit is said in a few words', () => {
    expect([1, 7, 20, 25, 33, 50, 53].map((n) => wall.said(n))).toEqual([
      '1, 2, 3 and on to 100',
      '7, 14, 21 and on to 98',
      '20, 40, 60 and on to 100',
      '25, 50, 75 and 100',
      '33, 66 and 99',
      '50 and 100',
      '53, and no other',
    ])
  })
  it('CG-1005: a prime is a prime, one over 50 is alone, and AD-12: no earlier number’s light but 1’s ever falls on a prime', () => {
    const fell = new Set<number>()
    for (const n of ALL) {
      expect(wall.isAlone(n)).toBe(n > 50)
      if (n > 1) {
        expect(wall.isPrime(n), String(n)).toBe(!fell.has(n))
        for (const m of wall.multiples(n)) fell.add(m)
      }
    }
    expect(ALL.filter((n) => wall.isPrime(n))).toHaveLength(25)
  })
  it('CG-1010: what is kept is a number on the wall', () => {
    for (const n of ALL) expect(wall.read(wall.write(n))).toBe(n)
    for (const bad of ['', '0', '101', '07', '7.5', 'x', '-1']) expect(wall.read(bad)).toBeNull()
  })
})
