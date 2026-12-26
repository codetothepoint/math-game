// The town games' rules with no screen: the proofs in specs/games/w04-hearthbake.md, and specs/town-games.md TG-04, TG-26, TG-30.
import { describe, expect, it } from 'vitest'
import * as bottles from '../../src/town-games/bottle-band/bottles.ts'
import * as cake from '../../src/town-games/cake-tower/cake.ts'
import * as cart from '../../src/town-games/cart-1729/cart.ts'
import * as flowers from '../../src/town-games/counting-flowers/flowers.ts'
import * as machine from '../../src/town-games/drawing-machine/machine.ts'
import * as ducks from '../../src/town-games/duck-shuffle/ducks.ts'
import * as belt from '../../src/town-games/one-sided-belt/belt.ts'
import * as oranges from '../../src/town-games/orange-pyramid/oranges.ts'
import * as peas from '../../src/town-games/pea-drop/peas.ts'
import * as frog from '../../src/town-games/penny-frog/frog.ts'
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

describe('proof 2: duck shuffle', () => {
  it('all six orders are seen after at most five taps, from any start', () => {
    const random = dice(2)
    expect(new Set(ducks.ORDERS.map(String)).size).toBe(6)
    for (let start = 0; start < 6; start++)
      for (let k = 0; k < 200; k++) {
        let d: ducks.Ducks = { order: start, seen: [start] }
        for (let tap = 0; tap < 5; tap++) {
          expect(ducks.hat(d)).toBe(false)
          const next = ducks.shuffle(d, random)
          expect(next.order).not.toBe(d.order)
          expect(next.seen).toHaveLength(d.seen.length + 1)
          d = next
        }
        expect(ducks.hat(d)).toBe(true)
      }
  })
  it('the hat stays on for good, and no order comes twice in a row', () => {
    const random = dice(3)
    let d: ducks.Ducks = { order: 4, seen: [0, 1, 2, 3, 4, 5] }
    const after = new Set<number>()
    for (let k = 0; k < 300; k++) {
      const next = ducks.shuffle(d, random)
      expect(next.order).not.toBe(d.order)
      expect(ducks.hat(next)).toBe(true)
      after.add(next.order)
      d = next
    }
    expect(after.size).toBe(6)
  })
})

describe('proof 3: orange pyramid', () => {
  const { R, STACK, SIDES } = oranges
  const apart = (a: oranges.Spot, b: oranges.Spot): number =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
  it('9 + 4 + 1 = 14, and none overlaps another', () => {
    expect(SIDES.map((n) => n * n)).toEqual([9, 4, 1])
    expect(STACK).toHaveLength(14)
    STACK.forEach((a, i) => {
      for (const b of STACK.slice(i + 1)) expect(apart(a, b)).toBeGreaterThanOrEqual(2 * R - 1e-9)
    })
  })
  it('every orange above the first layer rests on the four below it', () => {
    for (const a of STACK)
      if (a.layer === 0) expect(a.y).toBeCloseTo(R, 9)
      else {
        const under = STACK.filter((b) => b.layer === a.layer - 1 && apart(a, b) < 2 * R + 1e-9)
        expect(under).toHaveLength(4)
      }
  })
  it('they roll clear of the crate and of each other, each its own way', () => {
    const random = dice(5)
    for (let k = 0; k < 50; k++) {
      const rest = oranges.tumble(() => true, random)
      expect(rest.every(Boolean)).toBe(true)
      rest.forEach((a, i) => {
        expect(Math.max(Math.abs(a![0]), Math.abs(a![1]))).toBeGreaterThan(oranges.CRATE.half + R)
        for (const b of rest.slice(i + 1))
          expect(Math.hypot(a![0] - b![0], a![1] - b![1])).toBeGreaterThan(2 * R)
      })
    }
    // and where it isn't free, none ever goes
    const left = oranges.tumble((x) => x < 0.6, random)
    expect(left.filter(Boolean).length).toBeGreaterThan(9)
    for (const a of left) if (a) expect(a[0]).toBeLessThan(0.6)
    expect(oranges.tumble(() => false, random).every((a) => a === null)).toBe(true)
  })
  it('falls from where it was to the ground, and never under it', () => {
    for (const from of [0.47, 0.68, 0.9]) {
      expect(oranges.fall(from, 0)).toEqual({ along: 0, y: from })
      expect(oranges.fall(from, 1)).toEqual({ along: 1, y: R })
      for (let t = 0; t <= 1; t += 0.01)
        expect(oranges.fall(from, t).y).toBeGreaterThanOrEqual(R - 1e-9)
    }
  })
  it('HG-302: none goes into the crate on its way', () => {
    const random = dice(11)
    const { half, high } = oranges.CRATE
    for (let k = 0; k < 60; k++)
      oranges
        .tumble(() => true, random)
        .forEach((to, i) => {
          const from = STACK[i]!
          const edge = oranges.past(from, to!)
          for (let t = 0; t <= 1; t += 0.01) {
            const { along, y } = oranges.fall(high + from.y, t, edge)
            const [x, z] = [from.x + (to![0] - from.x) * along, from.z + (to![1] - from.z) * along]
            const off = (v: number): number => Math.max(0, Math.abs(v) - half)
            const gap = Math.hypot(off(x), Math.max(0, y - high), off(z))
            expect(gap, `orange ${String(i)} at ${t.toFixed(2)}`).toBeGreaterThan(R - 0.012)
          }
        })
  })
})

describe('proof 4: one-sided belt', () => {
  const { place } = belt
  const dot = (a: readonly number[], b: readonly number[]): number =>
    a.reduce((sum, v, i) => sum + v * b[i]!, 0)
  const times = (k: number, a: readonly number[]): number[] => a.map((v) => v * k)
  const same = (a: readonly number[], b: readonly number[]): void => {
    a.forEach((v, i) => {
      expect(v).toBeCloseTo(b[i]!, 6)
    })
  }
  it('one lap changes the side, two bring it back', () => {
    for (let u = 0; u < 1; u += 0.013) {
      const [first, second, third] = [place(u), place(u + 1), place(u + 2)]
      same(second.at, first.at)
      same(second.out, times(-1, first.out))
      same(second.side, times(-1, first.side))
      same(second.on, first.on)
      same(third.out, first.out)
      same(third.side, first.side)
    }
  })
  it('the walk never jumps, turns over or comes to an edge, over the join too', () => {
    for (let u = 0; u < 2; u += 0.001) {
      const [a, b] = [place(u), place(u + 0.001)]
      expect(Math.hypot(...a.at.map((v, i) => v - b.at[i]!))).toBeLessThan(0.004)
      expect(dot(a.out, b.out)).toBeGreaterThan(0.99)
      for (const v of [a.on, a.out, a.side]) expect(Math.hypot(...v)).toBeCloseTo(1, 9)
      expect(Math.abs(dot(a.on, a.out)) + Math.abs(dot(a.out, a.side))).toBeLessThan(1e-9)
    }
  })
  it('HG-402: four laps draw the chalk line on both sides and wipe it again', () => {
    const { DOTS, chalk } = belt
    const count = (lap: number, t: number): number => chalk(lap, t)[1] - chalk(lap, t)[0]
    expect([0, 1, 2, 3].map((lap) => count(lap, 0))).toEqual([0, DOTS, 2 * DOTS, DOTS])
    // each lap ends with what the next one starts with
    for (let lap = 0; lap < 3; lap++) expect(chalk(lap, 1)).toEqual(chalk(lap + 1, 0))
    expect(count(3, 1)).toBe(0)
  })
})

describe('proof 5: counting flowers', () => {
  it('3, 5, 8, 13, 21: each from the third on the sum of the two before', () => {
    const n = flowers.FLOWERS.map((f) => f.petals)
    expect(n).toEqual([3, 5, 8, 13, 21])
    for (let i = 2; i < n.length; i++) expect(n[i]).toBe(n[i - 1]! + n[i - 2]!)
  })
  it('open one at a time, and one more tap closes them all', () => {
    let open = 0
    const seen = Array.from({ length: 7 }, () => (open = flowers.tap(open)))
    expect(seen).toEqual([1, 2, 3, 4, 5, 0, 1])
  })
})

describe('proof 6: cart 1729', () => {
  it('12 cubed and 1 cubed are 10 cubed and 9 cubed', () => {
    expect(cart.PACKED.map(cart.blocks)).toEqual([1729, 1729])
    expect(cart.PACKED).toEqual([
      [12, 1],
      [10, 9],
    ])
    expect(cart.repack(cart.repack(0))).toBe(0)
  })
})

describe('TG-30: what the tiny touches keep', () => {
  it('comes back as it was, and anything else is a fresh start', () => {
    const d = { order: 3, seen: [0, 2, 3] }
    expect(ducks.read(ducks.write(d))).toEqual(d)
    for (const bad of ['', '3:01', '6:6', '0:00', '0:10', '0:012345x'])
      expect(ducks.read(bad), bad).toBeNull()
    for (const n of [0, 1, 5]) expect(flowers.read(flowers.write(n))).toBe(n)
    for (const n of [0, 1]) expect(cart.read(cart.write(n))).toBe(n)
    for (const n of [0, 1, 2, 3]) expect(belt.read(belt.write(n))).toBe(n)
    for (const bad of ['', '6', '-1', '1.5', 'x']) {
      expect(flowers.read(bad), bad).toBeNull()
      expect(cart.read(bad), bad).toBeNull()
      expect(belt.read(bad), bad).toBeNull()
    }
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

describe('proof 9: penny frog', () => {
  it('100 pennies make a dollar, and every penny is somewhere on the way', () => {
    let coins = frog.NEW
    const came: string[] = []
    for (let n = 1; n <= 200; n++) {
      const { coins: next, up } = frog.toss(coins)
      coins = next
      if (up) came.push(`${up} ${String(n)}`)
      expect(coins.pennies + 10 * coins.dimes + (n >= 100 ? 100 * Math.floor(n / 100) : 0)).toBe(n)
      expect(coins.dollar).toBe(n >= 100)
      expect(frog.read(frog.write(coins))).toEqual(coins)
    }
    expect(came.filter((c) => c.startsWith('dollar'))).toEqual(['dollar 100', 'dollar 200'])
    expect(came).toHaveLength(20)
  })

  it('says so when it cannot read what is kept', () => {
    for (const bad of ['', '1', '123', '9$', '$$$', '12$$', 'x1']) expect(frog.read(bad)).toBeNull()
  })
})

describe('proof 10: bottle band', () => {
  it('eight marks, eight rising notes, and the fuller always the lower', () => {
    const notes = Array.from({ length: bottles.MARKS }, (_, i) => bottles.noteOf(i + 1))
    expect(notes).toEqual([7, 6, 5, 4, 3, 2, 1, 0])
    // HG-1004: they start as a rising row, fullest at the left
    expect(bottles.NEW.map(bottles.noteOf)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('HG-1001: the juice stops at a mark, from one eighth to full', () => {
    expect(bottles.fill(bottles.NEW, 2, 3.4)[2]).toBe(3)
    expect(bottles.fill(bottles.NEW, 2, -5)[2]).toBe(1)
    expect(bottles.fill(bottles.NEW, 2, 99)[2]).toBe(8)
    expect(bottles.fill(bottles.NEW, 2, 1)).toEqual([8, 7, 1, 5, 4, 3, 2, 1])
    expect(bottles.read(bottles.write(bottles.NEW))).toEqual(bottles.NEW)
    for (const bad of ['', '8765432', '876543210', '87654320', '8765432x'])
      expect(bottles.read(bad)).toBeNull()
  })
})

describe('proof 11: pea drop', () => {
  const PARTS = [1, 8, 28, 56, 70, 56, 28, 8, 1]
  it('over 10,000 drops the jars fill as 1, 8, 28, 56, 70, 56, 28, 8 and 1 parts in 256', () => {
    const random = dice(20261226)
    const jars = PARTS.map(() => 0)
    for (let n = 0; n < 10_000; n++) jars[peas.jarOf(peas.way(random))]!++
    // chi squared with eight degrees of freedom: 26.1 would come up once in a thousand times by chance
    const off = PARTS.reduce((sum, part, j) => {
      const due = (part / 256) * 10_000
      return sum + (jars[j]! - due) ** 2 / due
    }, 0)
    expect(off).toBeLessThan(26.1)
  })

  it('HG-1101: every way down is as likely as any other, and ends where its turns say', () => {
    const ends = PARTS.map(() => 0)
    for (let n = 0; n < 256; n++) {
      let k = 0
      const turns = peas.way(() => ((n >> k++) & 1 ? 0.2 : 0.8))
      expect(turns).toHaveLength(peas.ROWS)
      ends[peas.jarOf(turns)]!++
    }
    expect(ends).toEqual(PARTS)
  })

  it('HG-1103: the 36th pea in a jar ends the pile, whose line stays behind the next one', () => {
    let now = peas.NEW
    for (let n = 1; n < peas.FULL; n++) {
      const { peas: next, pile } = peas.add(now, 4)
      expect(pile).toBeNull()
      now = next
    }
    now = peas.add(now, 0).peas
    const { peas: after, pile } = peas.add(now, 4)
    expect(pile).toEqual([1, 0, 0, 0, 36, 0, 0, 0, 0])
    expect(after.line).toEqual(pile)
    expect(after.jars.every((n) => n === 0)).toBe(true)
    expect(peas.add(after, 3).peas.line).toEqual(pile)
    expect(peas.read(peas.write(after))).toEqual(after)
    for (const bad of [
      'x',
      'null',
      '{"v":1,"jars":[0],"line":null}',
      '{"v":1,"jars":[36,0,0,0,0,0,0,0,0],"line":null}',
      '{"v":1,"jars":[0,0,0,0,0,0,0,0,0]}',
    ])
      expect(peas.read(bad)).toBeNull()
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
