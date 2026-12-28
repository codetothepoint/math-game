// specs/games/w04-cogsworth.md, Proofs: the rules of Evenwheel's games, with no screen (specs/town-games.md TG-04, TG-62).
import { describe, expect, it } from 'vitest'
import * as worm from '../../src/town-games/cabbage-caterpillar/caterpillar.ts'
import * as bench from '../../src/town-games/cog-bench/cogs.ts'
import * as sheep from '../../src/town-games/counting-sheep/sheep.ts'
import * as cote from '../../src/town-games/dovecote/doors.ts'
import * as mouse from '../../src/town-games/mouse-and-clock/mouse.ts'
import * as cats from '../../src/town-games/musical-cats/cats.ts'
import * as pots from '../../src/town-games/ring-of-pots/pots.ts'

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

describe('proof 2: the ring of pots', () => {
  const orders = (n: number): number[][] => {
    const all: number[][] = []
    const go = (ring: number[]): void => {
      if (ring.length === n) return void all.push(ring)
      for (let k = 1; k <= n; k++) if (!ring.includes(k)) go([...ring, k])
    }
    go([1]) // the same ring turned round is the same ring
    return all
  }
  it.each([
    [6, 2],
    [8, 4],
  ])(
    'with %i there is an order with every sum prime, and in every such one odd and even take turns',
    (n, count) => {
      const whole = orders(n).filter(pots.whole)
      expect(whole).toHaveLength(count)
      for (const ring of whole)
        ring.forEach((k, i) => {
          expect((k + ring[(i + 1) % n]!) % 2).toBe(1)
        })
    },
  )
  it('CG-203: no shuffle starts with fewer than three shut, or as it was, and the sizes take turns', () => {
    const random = dice(4)
    let ring = pots.NEW
    for (let k = 0; k < 400; k++) {
      const next = k % 2 ? pots.next(random, ring) : pots.mixed(random, ring.length, ring)
      expect(next).toHaveLength(k % 2 ? 14 - ring.length : ring.length)
      expect(pots.open(next).filter((o) => !o).length).toBeGreaterThanOrEqual(3)
      expect(next.join()).not.toBe(ring.join())
      expect(next.toSorted((a, b) => a - b)).toEqual(next.map((_, i) => i + 1))
      ring = next
    }
    expect(pots.open(pots.NEW)).toEqual([true, false, false, true, false, false])
  })
  it('CG-204: swaps alone get from any order to any other', () => {
    const random = dice(9)
    for (let k = 0; k < 60; k++) {
      const [from, to] = [pots.mixed(random, 8), pots.mixed(random, 8)]
      const end = to.reduce((ring, n, i) => pots.swap(ring, i, ring.indexOf(n)), from)
      expect(end).toEqual(to)
    }
  })
  it('CG-201, CG-205: primes are primes, and what is kept comes back', () => {
    expect(Array.from({ length: 20 }, (_, n) => n).filter(pots.isPrime)).toEqual([
      2, 3, 5, 7, 11, 13, 17, 19,
    ])
    expect(pots.read(pots.write(pots.NEW))).toEqual(pots.NEW)
    for (const bad of ['', '12345', '112345', '1234567', '123456789', '12345x'])
      expect(pots.read(bad), bad).toBeNull()
  })
})

describe('proof 3: the dovecote', () => {
  const set = (n: number): cote.Set12 => cote.NONE.map((_, i) => ((n >> i) & 1) === 1)
  it('from every one of the 4,096 ways the doors can be, every other can be reached by working up from door 1', () => {
    const random = dice(6)
    const shut = cote.NONE
    for (let n = 0; n < 4096; n++) {
      // from all shut to it, from it to all shut, and to one more: any other is as far, because a perch pressed twice is nothing
      for (const [a, b] of [
        [shut, set(n)],
        [set(n), shut],
        [set(n), set(Math.floor(random() * 4096))],
      ] as const) {
        const end = cote.way(a, b).reduce(cote.press, a)
        expect(cote.same(end, b)).toBe(true)
      }
    }
  })
  it('CG-304: a perch pressed twice is as if it never was, and no two choices of perches give the same doors', () => {
    const seen = new Set<string>()
    for (let n = 0; n < 4096; n++) {
      const list = set(n).flatMap((on, i) => (on ? [i + 1] : []))
      const doors = list.reduce(cote.press, cote.NONE)
      seen.add(doors.map(Number).join(''))
      expect(cote.way(cote.NONE, doors)).toEqual(list)
    }
    expect(seen.size).toBe(4096)
    expect(cote.press(cote.press(cote.NONE, 3), 3)).toEqual(cote.NONE)
  })
  it('CG-301: perch 3 swings doors 3, 6, 9 and 12', () => {
    const doors = cote.press(cote.NONE, 3)
    expect(doors.flatMap((o, i) => (o ? [i + 1] : []))).toEqual([3, 6, 9, 12])
  })
  it('CG-303: rounds take 1, 2, 2, 3, 3, 4 and then 3 to 5 perches, start shut, and never come twice in a row', () => {
    const random = dice(12)
    for (let k = 0; k < 40; k++) {
      let c = cote.NEW
      expect(cote.way(c.open, c.doves)).toEqual([4])
      for (let round = 1; round < 14; round++) {
        const next = cote.next(random, c)
        const takes = cote.way(cote.NONE, next.doves).length
        const should = [1, 2, 2, 3, 3, 4][round]
        if (should) expect(takes).toBe(should)
        else expect([3, 4, 5]).toContain(takes)
        expect(next.open).toEqual(cote.NONE)
        expect(next.done).toBe(round)
        expect(cote.same(next.doves, c.doves)).toBe(false)
        expect(next.doves.filter(Boolean).length).toBeGreaterThan(1)
        c = next
      }
    }
  })
  it('CG-305: comes back as it was, and nothing else is read', () => {
    const c = { doves: set(1234), open: set(77), done: 12 }
    expect(cote.read(cote.write(c))).toEqual(c)
    for (const bad of ['', '000000000000:000000000000:0', '1:1:1', '111111111111:000000000000:x'])
      expect(cote.read(bad), bad).toBeNull()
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
