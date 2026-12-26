// The town games' rules with no screen: the proofs in specs/games/w04-hearthbake.md, and specs/town-games.md TG-04, TG-26, TG-30.
import { describe, expect, it } from 'vitest'
import * as cake from '../../src/town-games/cake-tower/cake.ts'
import * as machine from '../../src/town-games/drawing-machine/machine.ts'
import * as pizza from '../../src/town-games/pigeon-pizza/pizza.ts'
import { noteOf, SCALE, STONES, stoneAt } from '../../src/town-games/ringing-stones/stones.ts'

/** The same numbers every time. */
function dice(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const cutAt = (degrees: number, d = 0): pizza.Cut => {
  const a = (degrees * Math.PI) / 180
  const [x, y] = [Math.cos(a), Math.sin(a)]
  return pizza.through({ x: -y * d - x, y: x * d - y }, { x: -y * d + x, y: x * d + y })!
}

describe('proof 1: ringing stones', () => {
  const all = Array.from({ length: STONES }, (_, i) => noteOf(i))
  it('play C D E G A G E D, then the same an octave higher', () => {
    expect(all.map((n) => SCALE[n]).join(' ')).toBe(
      'C4 D4 E4 G4 A4 G4 E4 D4 C5 D5 E5 G5 A5 G5 E5 D5',
    )
  })
  it('the stone straight across rings the same note an octave away', () => {
    for (let i = 0; i < 8; i++) {
      expect(SCALE[noteOf(i)]![0]).toBe(SCALE[noteOf(i + 8)]![0])
      expect(Number(SCALE[noteOf(i + 8)]![1])).toBe(Number(SCALE[noteOf(i)]![1]) + 1)
    }
  })
  it('a lap the other way is a lap of the same notes', () => {
    const letter = (i: number): string => SCALE[noteOf(i % STONES)]![0]!
    for (let i = 0; i < STONES; i++) expect(letter(STONES - i)).toBe(letter(i))
  })
  it('are counted clockwise from north, and only between the fountain and the edge', () => {
    expect([stoneAt(0.1, -2, 1.3, 3.4), stoneAt(2, -0.1, 1.3, 3.4)]).toEqual([0, 3])
    expect([stoneAt(2, 0.1, 1.3, 3.4), stoneAt(-0.1, -2, 1.3, 3.4)]).toEqual([4, 15])
    expect([stoneAt(0, -1, 1.3, 3.4), stoneAt(0, -4, 1.3, 3.4)]).toEqual([null, null])
  })
})

describe('proof 7: pigeon pizza', () => {
  it('the shares of any cuts add up to one whole, in 11 pieces at most', () => {
    const random = dice(7)
    const counts = new Set<number>()
    for (let k = 0; k < 4000; k++) {
      const cuts = Array.from({ length: Math.floor(random() * 5) }, () => ({
        a: random() * Math.PI,
        d: (random() * 2 - 1) * 0.95,
      }))
      const all = pizza.slices(cuts)
      expect(all.reduce((t, s) => t + s.share, 0)).toBeCloseTo(1, 9)
      expect(all.every((s) => s.share > 0 && Math.hypot(s.middle.x, s.middle.y) < 1)).toBe(true)
      expect(all.length).toBeLessThanOrEqual([1, 2, 4, 7, 11][cuts.length]!)
      counts.add(all.length)
    }
    expect(counts.has(11)).toBe(true)
  })
  it('a slice is measured, not guessed: a cut half way out takes off the part a circle says', () => {
    const shares = pizza.slices([{ a: 0, d: 0.5 }]).map((s) => s.share)
    const cap = (Math.acos(0.5) - 0.5 * Math.sqrt(0.75)) / Math.PI
    expect(Math.min(...shares)).toBeCloseTo(cap, 12)
  })
  it('two cuts at a right angle through the middle make four that are the same, and the pigeons dance', () => {
    const shares = pizza.slices([cutAt(20), cutAt(110)]).map((s) => s.share)
    for (const s of shares) expect(s).toBeCloseTo(0.25, 12)
    const meal = pizza.serve(shares, dice(3))
    expect([meal.dance, meal.full.length]).toEqual([true, 4])
  })
  it('HG-705: the one with the most is full, and a tie within a fiftieth of a pizza is a tie', () => {
    expect(pizza.serve([1], dice(1)).eaten.toSorted()).toEqual([0, 0, 0, 1])
    const meal = pizza.serve([0.3, 0.29, 0.21, 0.2], dice(2))
    expect(meal.full.map((i) => meal.eaten[i]).toSorted()).toEqual([0.29, 0.3])
    expect(meal.dance).toBe(false)
  })
  it('HG-704: every slice is eaten once, in turn, the biggest first', () => {
    const shares = [0.05, 0.4, 0.1, 0.15, 0.3]
    const { bites } = pizza.serve(shares, dice(5))
    expect(bites.map((b) => b.slice)).toEqual([1, 4, 3, 2, 0])
    expect(new Set(bites.slice(0, 4).map((b) => b.pigeon)).size).toBe(4)
    expect(bites[4]!.pigeon).toBe(bites[0]!.pigeon)
  })
  it('HG-702: a cut is straightened through the middle, then to the nearest good angle', () => {
    const first = pizza.straighten(cutAt(10, 0.05), [])!
    expect(first.d).toBe(0)
    const second = pizza.straighten(cutAt(97, -0.03), [first])!
    expect([second.a, second.d]).toEqual([expect.closeTo((100 * Math.PI) / 180, 9), 0])
    const third = pizza.straighten(cutAt(58), [first, second])!
    expect(third.a).toBeCloseTo((55 * Math.PI) / 180, 9)
    const free = pizza.straighten(cutAt(35, 0.4), [first])!
    expect([free.a, free.d]).toEqual([
      expect.closeTo((35 * Math.PI) / 180, 9),
      expect.closeTo(0.4, 9),
    ])
    // Two angles as near as each other: the later cut's.
    const pair = [cutAt(0), cutAt(38)]
    expect(pizza.straighten(cutAt(86.5), pair)!.a).toBeCloseTo((83 * Math.PI) / 180, 6)
  })
  it('HG-702: a cut already made, one too short and a fifth one are not made', () => {
    const made = [cutAt(0)]
    expect(pizza.straighten(cutAt(3, 0.02), made)).toBeNull()
    expect(pizza.straighten(cutAt(178, 0.04), made)).toBeNull()
    expect(pizza.straighten(cutAt(1, 0.2), made)).not.toBeNull()
    expect(pizza.straighten(cutAt(30, 0.97), [])).toBeNull()
    expect(pizza.straighten(cutAt(30, 0.96), [])).not.toBeNull()
    expect(
      pizza.straighten(
        cutAt(70),
        [0, 45, 90, 135].map((d) => cutAt(d)),
      ),
    ).toBeNull()
  })
  it('HG-702: every cut a keyboard can make is kept and read back the same', () => {
    let made = 0
    for (let i = 0; i < pizza.MARKS; i++)
      for (let j = 0; j < pizza.MARKS; j++) {
        const raw = pizza.through(pizza.markAt(i), pizza.markAt(j))
        const cut = raw && pizza.straighten(raw, [])
        if (!cut) continue
        made++
        expect(pizza.read(pizza.write([cut])), `${String(i)} to ${String(j)}`).toEqual([cut])
      }
    expect(made).toBeGreaterThan(400)
  })
  it('HG-702: the marks are where a clock says they are', () => {
    expect([0, 6, 12, 18].map(pizza.clock)).toEqual([
      "3 o'clock",
      "6 o'clock",
      "9 o'clock",
      "12 o'clock",
    ])
    expect([pizza.clock(1), pizza.clock(23)]).toEqual(['half past 3', 'half past 2'])
    expect(pizza.markAt(18).y).toBeCloseTo(-1, 9) // y runs down
  })
  it('HG-702: a swipe has to come to the pizza', () => {
    expect(pizza.swiped({ x: 1.1, y: -1.2 }, { x: 0.8, y: -0.95 })).toBeNull()
    expect(pizza.swiped({ x: -0.2, y: -0.4 }, { x: 0.2, y: 0.4 })).not.toBeNull()
  })
  it('keeps its cuts, and says so when it cannot read them', () => {
    const cuts = [cutAt(12, 0.3), cutAt(80)]
    expect(pizza.read(pizza.write(cuts))).toEqual(cuts)
    for (const bad of ['', 'null', '{"v":2,"cuts":[]}', '{"v":1,"cuts":[[9,0]]}', '{"v":1}'])
      expect(pizza.read(bad), bad).toBeNull()
  })
})

describe('proof 8: the drawing machine', () => {
  const pairs = machine.RINGS.flatMap((r) => machine.COGS.map((c) => [r, c] as const))
  const points = (r: number, c: number): [number, number][] => {
    const { laps } = machine.starOf(r, c)
    return Array.from({ length: 721 }, (_, i) => machine.onSlate(r, c, (laps * i) / 720))
  }
  it('every star closes after p laps and not before, with q points', () => {
    for (const [r, c] of pairs) {
      const { points: q, laps: p } = machine.starOf(r, c)
      expect(q / p).toBeCloseTo(r / c, 12)
      const start = machine.onSlate(r, c, 0)
      expect(start).toEqual([expect.closeTo(0, 12), expect.closeTo(-1, 12)])
      const back = (lap: number): number => {
        const [x, y] = machine.onSlate(r, c, lap)
        return Math.hypot(x - start[0], y - start[1])
      }
      expect(back(p)).toBeLessThan(1e-9)
      for (let lap = 1; lap < p; lap++)
        expect(back(lap), `${String(c)}/${String(r)}`).toBeGreaterThan(0.01)
      const tips = Array.from({ length: q }, (_, i) => machine.onSlate(r, c, (p * i) / q))
      expect(
        new Set(tips.map(([x, y]) => Math.round((Math.atan2(y, x) * q) / Math.PI / 2 + q * 2) % q))
          .size,
      ).toBe(q)
      for (const [x, y] of tips) expect(Math.hypot(x, y)).toBeCloseTo(1, 9)
    }
  })
  it('equal fractions draw the very same star, and no others do', () => {
    for (const [r, c] of pairs)
      for (const [s, d] of pairs) {
        const [a, b] = [points(r, c), points(s, d)]
        const apart = Math.max(...a.map(([x, y], i) => Math.hypot(x - b[i]![0], y - b[i]![1])))
        if (c * s === d * r) expect(apart).toBeLessThan(1e-9)
        else expect(apart).toBeGreaterThan(0.05)
      }
    expect(machine.starOf(16, 6)).toEqual(machine.starOf(24, 9))
  })
  it('HG-804: the crank draws, rolls back along the line, and a new cog starts again', () => {
    let m = machine.crank(machine.NEW, 1.5) // half of three laps
    expect([m.turn, m.laid]).toEqual([0.5, 0.5])
    m = machine.crank(m, -0.75)
    expect([m.turn, m.laid]).toEqual([0.25, 0.5])
    expect(machine.crank(m, -9).turn).toBe(0)
    expect(machine.fit(m, { cog: 9 })).toBe(m)
    expect(machine.fit(m, { ring: 16 })).toMatchObject({ ring: 16, cog: 9, turn: 0, laid: 0 })
  })
  it('HG-805: a star drawn again takes the place of the first, and the slate holds six', () => {
    let m = machine.crank(machine.NEW, 3)
    expect(m).toMatchObject({ turn: 0, chalk: 1, stars: [{ points: 8, laps: 3, chalk: 0 }] })
    m = machine.fit(m, { ring: 16, cog: 6 })
    expect(machine.again(m)).toBe(true)
    m = machine.crank(m, 3)
    expect(m.stars).toEqual([{ points: 8, laps: 3, chalk: 1 }])
    for (const [ring, cog] of pairs) m = machine.crank(machine.fit(m, { ring, cog }), 99)
    expect(m.stars).toHaveLength(machine.HOLDS)
    expect(machine.wipe(m).stars).toEqual([])
  })
  it('keeps the cogs, the crank and the stars', () => {
    const m = machine.crank(machine.fit(machine.crank(machine.NEW, 3), { ring: 30 }), 0.4)
    expect(machine.read(machine.write(m))).toEqual(m)
    const bad = [
      '',
      'null',
      '{}',
      machine.write({ ...m, ring: 17 }),
      machine.write({ ...m, turn: 1 }),
      machine.write({ ...m, stars: [{ points: 7, laps: 2, chalk: 0 }] }),
      machine.write({ ...m, chalk: 6 }),
    ]
    for (const text of bad) expect(machine.read(text), text).toBeNull()
  })
})

describe('proof 12: the cake tower', () => {
  /** The fewest moves from every position to a finished cake, by looking at all of them. */
  function moves(layers: number, from: number): Map<string, number> {
    const every: number[][] = [[]]
    for (let i = 0; i < layers; i++)
      every.push(...every.splice(0).flatMap((p) => [0, 1, 2].map((s) => [...p, s])))
    const far = new Map<string, number>()
    let edge = every.filter((on) => cake.finished({ on, from }))
    edge.forEach((on) => far.set(on.join(''), 0))
    for (let n = 1; edge.length; n++) {
      // A move can always be made backwards, so the way out is the way in.
      edge = edge.flatMap((on) =>
        [0, 1, 2].flatMap((a) =>
          [0, 1, 2]
            .filter((b) => cake.fits({ on, from }, a, b))
            .map((b) => [...cake.move({ on, from }, a, b).on]),
        ),
      )
      edge = edge.filter((on) => {
        if (far.has(on.join(''))) return false
        far.set(on.join(''), n)
        return true
      })
    }
    return far
  }
  it('TG-04: every position of three, four and five layers can be finished; 7, 15 and 31 at best from the start', () => {
    for (const [layers, best] of [
      [3, 7],
      [4, 15],
      [5, 31],
    ] as const)
      for (const from of [0, 1, 2]) {
        const far = moves(layers, from)
        expect(far.size).toBe(3 ** layers)
        expect(far.get(String(from).repeat(layers))).toBe(best)
      }
  })
  it('HG-1203: only a top layer lifts, and never onto a smaller one', () => {
    const one = cake.move(cake.NEW, 0, 1)
    expect(one.on).toEqual([1, 0, 0])
    expect([
      cake.fits(one, 0, 1),
      cake.fits(one, 0, 2),
      cake.fits(one, 2, 0),
      cake.fits(one, 1, 1),
    ]).toEqual([false, true, false, false])
    expect(cake.move(one, 0, 1)).toBe(one)
  })
  it('HG-1201, HG-1202: a finished cake grows where it stands, and after five layers it is three again', () => {
    expect(cake.finished(cake.NEW)).toBe(false)
    const done = { on: [2, 2, 2], from: 0 }
    expect(cake.finished(done)).toBe(true)
    expect(cake.next(done)).toEqual({ on: [2, 2, 2, 2], from: 2 })
    expect(cake.next({ on: [1, 1, 1, 1, 1], from: 2 })).toEqual({ on: [1, 1, 1], from: 1 })
  })
  it('keeps its layers', () => {
    const half = { on: [1, 0, 2, 2], from: 0 }
    expect(cake.read(cake.write(half))).toEqual(half)
    for (const bad of [
      '',
      'null',
      '{"v":1,"on":[0,0],"from":0}',
      '{"v":1,"on":[0,0,3],"from":0}',
      '{"v":1,"on":[0,0,0]}',
    ])
      expect(cake.read(bad), bad).toBeNull()
  })
})
