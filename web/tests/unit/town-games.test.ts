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
import * as quilt from '../../src/town-games/quilt-animals/quilt.ts'
import { noteOf, SCALE, STONES, stoneAt } from '../../src/town-games/ringing-stones/stones.ts'
import * as seesaw from '../../src/town-games/silly-seesaw/seesaw.ts'
import { PICTURES as DRAWN } from '../../src/town-games/sliding-picture/pictures.ts'
import * as slide from '../../src/town-games/sliding-picture/slide.ts'
import * as pots from '../../src/town-games/thirsty-pots/pots.ts'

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

describe('proof 13: the quilt', () => {
  const { PATTERNS, SCRAPS, areaOf, finished, NEW, put, shapeOf, shapesOf, shared } = quilt
  const laid = (pattern: number, lies = PATTERNS[pattern]!.lies): quilt.Quilt => ({
    ...NEW,
    pattern,
    lies,
  })
  it('HG-1301: two quarters, an eighth, two sixteenths, an eighth and an eighth: one whole', () => {
    const areas = SCRAPS.map((k) => areaOf(shapeOf(k, { x: 0, y: 0, turn: 0, flip: false })) / 16)
    expect(areas.map((a) => 1 / a).map(Math.round)).toEqual([4, 4, 8, 16, 16, 8, 8])
    expect(areas.reduce((a, b) => a + b)).toBeCloseTo(1, 9)
  })
  it('each pattern is laid out by all seven, with no overlap and no gap', () => {
    expect(PATTERNS.map((p) => p.id)).toEqual(['square', 'cat', 'duck', 'boat', 'house', 'fish'])
    PATTERNS.forEach((p, i) => {
      const shapes = shapesOf(p.lies)
      shapes.forEach((a, j) => {
        for (const [x, y] of a) expect(Math.min(x, y, 14 - x, 14 - y), p.id).toBeGreaterThan(0)
        for (const b of shapes.slice(j + 1)) expect(shared(a, b), p.id).toBeLessThan(1e-9)
      })
      // no gap inside: its outline is one loop, round as much as the seven cover
      const sides = quilt.outline(p)
      const spin = sides.reduce((sum, [[x, y], [u, v]]) => sum + x * v - u * y, 0) / 2
      expect(Math.abs(spin), p.id).toBeCloseTo(16, 6)
      const near = (a: quilt.Dot, b: quilt.Dot): boolean =>
        Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3
      for (const [, to] of sides)
        expect(
          sides.some(([from]) => near(from, to)),
          p.id,
        ).toBe(true)
      expect(finished(laid(i)), p.id).toBe(true)
    })
  })
  it('HG-1304: any way that fills the outline counts, and nearly does not', () => {
    const { lies } = PATTERNS[0]!
    const swap = (a: number, b: number): quilt.Lie[] =>
      lies.map((l, i) => (i === a ? lies[b]! : i === b ? lies[a]! : l))
    expect(finished(laid(0, swap(0, 1)))).toBe(true)
    // the square lies the same four ways round
    expect(
      finished(
        laid(
          0,
          lies.map((l, i) => (i === 5 ? { ...l, turn: (l.turn + 2) % 8 } : l)),
        ),
      ),
    ).toBe(true)
    expect(
      finished(
        laid(
          0,
          lies.map((l, i) => (i === 3 ? { ...l, turn: (l.turn + 1) % 8 } : l)),
        ),
      ),
    ).toBe(false)
    expect(
      finished(
        laid(
          0,
          lies.map((l, i) => (i === 3 ? { ...l, x: l.x + 0.3 } : l)),
        ),
      ),
    ).toBe(false)
    expect(finished({ ...laid(0), pattern: PATTERNS.length })).toBe(false) // the empty cloth asks for nothing
    expect(finished(NEW)).toBe(false)
  })
  it('HG-1302: corners put down near each other meet, so a rough hand can finish every pattern', () => {
    PATTERNS.forEach((p, i) => {
      const random = dice(i + 3)
      let q: quilt.Quilt = { ...NEW, pattern: i }
      p.lies.forEach((l, k) => {
        const rough = (v: number): number => v + (random() - 0.5) * 0.4
        q = put(q, k, { ...l, x: rough(l.x), y: rough(l.y) })
      })
      // where one met the wrong corner, putting it down again puts it right
      p.lies.forEach((l, k) => {
        q = put(q, k, l)
      })
      expect(finished(q), p.id).toBe(true)
    })
  })
  it('HG-1304: one that covers another doesn’t count, however little of the outline is bare', () => {
    // both big triangles in one place, and the smaller ones over the rest: all inside, one over another
    const { lies } = PATTERNS[0]!
    expect(
      finished(
        laid(
          0,
          lies.map((l, i) => (i === 1 ? lies[0]! : l)),
        ),
      ),
    ).toBe(false)
    expect(
      finished(
        laid(
          0,
          lies.map((l, i) => (i === 6 ? { ...l, x: l.x - 1 } : l)),
        ),
      ),
    ).toBe(false)
  })
  it('HG-1306: whatever is done to it, what is kept can be read again', () => {
    const random = dice(13)
    for (let run = 0; run < 400; run++) {
      let q: quilt.Quilt = { ...NEW, pattern: run % 7 }
      for (let k = 0; k < 10; k++) {
        const i = Math.floor(random() * 7)
        const from = q.lies[i]!
        const next = put(q, i, {
          x: random() * 18 - 2,
          y: random() * 18 - 2,
          turn: Math.floor(random() * 8),
          flip: random() < 0.5,
        })
        const [a, b] = next.buttons
        q = { ...next, buttons: [quilt.ride(a, from, next.lies[i]!), b] }
        expect(quilt.read(quilt.write(q)), quilt.write(q)).not.toBeNull()
      }
    }
  })
  it('HG-1305: a button goes where its scrap goes, turned and flipped with it', () => {
    const from = { x: 5, y: 5, turn: 1, flip: false }
    const on = shapeOf('slanted', from)
    const button: quilt.Dot = [from.x * 0.6 + on[0]![0] * 0.4, from.y * 0.6 + on[0]![1] * 0.4]
    for (const flip of [false, true])
      for (let turn = 0; turn < 8; turn++) {
        const to = { x: 7, y: 6, turn, flip }
        const [x, y] = quilt.ride(button, from, to)
        expect(quilt.holds(shapeOf('slanted', to), [x, y])).toBe(true)
        // as far from the middle as it was, towards the same corner
        expect(Math.hypot(x - 7, y - 6)).toBeCloseTo(Math.hypot(button[0] - 5, button[1] - 5), 6)
        const back = quilt.ride([x, y], to, from)
        expect(Math.hypot(back[0] - button[0], back[1] - button[1])).toBeLessThan(1e-9)
      }
  })
  it('stays on the cloth, and keeps its scraps and buttons', () => {
    for (const [x, y] of [
      [-9, -9],
      [30, 30],
      [-3, 7],
    ] as const) {
      const q = put(NEW, 0, { x, y, turn: 3, flip: false })
      for (const [u, v] of shapesOf(q.lies)[0]!)
        expect(Math.min(u, v, 14 - u, 14 - v)).toBeGreaterThan(-1e-5)
      expect(quilt.read(quilt.write(q))).not.toBeNull()
    }
    const mine = laid(5)
    expect(finished(quilt.read(quilt.write(mine))!)).toBe(true)
    expect(quilt.read(quilt.write(NEW))).toEqual(NEW)
    const kept = JSON.parse(quilt.write(NEW)) as Record<string, unknown>
    for (const bad of [
      { v: 2 },
      { pattern: 7 },
      { lies: [] },
      { lies: (kept['lies'] as number[][]).map((l) => [...l.slice(0, 2), 8, 0]) },
      { buttons: [[1, 1]] },
      {
        buttons: [
          [1, 99],
          [1, 1],
        ],
      },
    ])
      expect(quilt.read(JSON.stringify({ ...kept, ...bad })), JSON.stringify(bad)).toBeNull()
    expect(quilt.read('null')).toBeNull()
  })
})

describe('proof 14: thirsty pots', () => {
  const { ALL, fewest, FIRST, MOST, move, NEW, pour } = pots
  it('HG-1404: 31 pots, each at best seven moves away or fewer', () => {
    expect(ALL).toHaveLength(31)
    expect(new Set(ALL.map((p) => p.jugs.join())).size).toBe(4)
    for (const p of ALL) {
      expect(fewest(p)).toBeLessThanOrEqual(MOST)
      expect(p.line).toBeLessThanOrEqual(p.jugs[0] + p.jugs[1])
      expect(p.line).toBeGreaterThan(0)
    }
    expect(FIRST.map((p) => [p.jugs, p.line])).toEqual([
      [[3, 5], 3],
      [[3, 5], 2],
      [[3, 5], 4],
    ])
    expect(FIRST.map((p) => fewest(p))).toEqual([2, 3, 7])
  })
  it('HG-1405: from every position of every pot the line can be reached', () => {
    for (const p of ALL) {
      const seen = new Map<string, [pots.Two, number]>([['0,0,0', [[0, 0], 0]]])
      for (const [water, pot] of seen.values()) {
        expect(fewest(p, water, pot)).not.toBeNull()
        for (const jug of [0, 1] as const)
          for (const to of ['barrel', 'drain', 'jug', 'pot'] as const) {
            const [w, n] = pour(p, water, pot, jug, to)
            if (n !== p.line) seen.set([...w, n].join(), [w, n])
          }
      }
      expect(seen.size).toBeGreaterThan(p.jugs[0] * 2)
    }
  })
  it('HG-1402, HG-1403: water is never lost but down the drain, and too much is sneezed out', () => {
    const p = { ...NEW, line: 4 }
    let at = move(p, 1, 'barrel').pots
    expect(at.water).toEqual([0, 5])
    at = move(at, 1, 'jug').pots
    expect(at.water).toEqual([3, 2])
    expect(move(at, 0, 'jug').pots.water).toEqual([0, 5])
    const some = move(at, 1, 'pot')
    expect([some.came, some.pots.pot, some.pots.water]).toEqual(['poured', 2, [3, 0]])
    const over = move(some.pots, 0, 'pot')
    expect([over.came, over.pots.pot, over.pots.water]).toEqual(['sneeze', 0, [0, 0]])
    expect(move(NEW, 0, 'pot').came).toBe('nothing')
    expect(move(move(NEW, 0, 'barrel').pots, 0, 'pot').came).toBe('bloom')
  })
  it('HG-1404, HG-1406: pots never run out, none twice running, and no two on the shelf alike', () => {
    const random = dice(14)
    let p = NEW
    const lines: number[] = []
    for (let k = 0; k < 400; k++) {
      const next = pots.after(p, random)
      expect([next.jugs, next.line]).not.toEqual([p.jugs, p.line])
      expect(next.shelf.at(-1)).toBe(p.plant)
      expect(next.shelf).toHaveLength(Math.min(5, k + 1))
      expect(new Set([...next.shelf, next.plant]).size).toBe(next.shelf.length + 1)
      expect(pots.read(pots.write(next))).toEqual(next)
      lines.push(next.line)
      p = next
    }
    expect(lines.slice(0, 2)).toEqual([2, 4])
    expect(new Set(lines).size).toBeGreaterThan(8)
  })
  it('says so when it cannot read what is kept', () => {
    const kept = JSON.parse(pots.write(NEW)) as Record<string, unknown>
    for (const bad of [
      { v: 2 },
      { line: 20 },
      { jugs: [3, 3] },
      { water: [4, 0] },
      { pot: 3 }, // full: it would have bloomed
      { shelf: [0] }, // on the shelf and in the pot
      { shelf: [1, 1] },
      { first: 4 },
    ])
      expect(pots.read(JSON.stringify({ ...kept, ...bad })), JSON.stringify(bad)).toBeNull()
  })
})

describe('proof 15: the silly seesaw', () => {
  const all = Array.from({ length: 16 }, (_, n) => [0, 1, 2, 3].map((i) => (n >> i) % 2 === 1))
  const at = (load: number, on = [false, false, false, false]): seesaw.Seesaw => ({
    load,
    look: 0,
    on,
    first: 0,
  })
  it('HG-1505: every load from 1 to 15 has exactly one answer', () => {
    for (let load = 1; load <= 15; load++)
      expect(all.filter((on) => seesaw.over(at(load, on)) === 0)).toHaveLength(1)
  })
  it('HG-1503, HG-1504: 4 or more over flings the load, level is balanced, and getting off never flings', () => {
    expect(seesaw.step(at(4), 3).came).toBe('fling')
    expect(seesaw.step(at(5), 3).came).toBe('tilt')
    expect(seesaw.step(at(8), 3).came).toBe('balance')
    const off = seesaw.step(at(2, [true, false, false, true]), 0)
    expect([off.came, seesaw.over(off.seesaw)]).toEqual(['tilt', 6])
  })
  it('HG-1504: loads never weigh the same twice running, and the first three weigh little', () => {
    const random = dice(15)
    for (let k = 0; k < 200; k++) {
      let s = seesaw.fresh(random)
      expect(s.load).toBeLessThanOrEqual(3)
      for (let j = 0; j < 5; j++) {
        const next = seesaw.after(s, random)
        expect(next.load).not.toBe(s.load)
        expect(next.look).not.toBe(s.look)
        expect(next.on).not.toContain(true)
        expect(next.load).toBeLessThanOrEqual(j === 0 ? 7 : 15)
        expect(next.load).toBeGreaterThan(0)
        s = next
      }
    }
  })
  it('keeps the load and who is on', () => {
    const s = at(9, [true, false, true, false])
    expect(seesaw.read(seesaw.write(s))).toEqual(s)
    for (const bad of [
      { v: 0 },
      { load: 16 },
      { load: 5 },
      { look: 4 },
      { on: [true] },
      { on: [1, 0, 0, 0] },
    ])
      expect(seesaw.read(JSON.stringify({ v: 1, ...s, ...bad })), JSON.stringify(bad)).toBeNull()
  })
})

describe('proof 16: the sliding picture', () => {
  it('HG-1602, HG-1603: every mix can be put right, none starts whole, and they grow', () => {
    const random = dice(16)
    expect(Array.from({ length: 6 }, (_, k) => [slide.sideOf(k), slide.slidesFor(k)])).toEqual([
      [3, 6],
      [3, 10],
      [3, 14],
      [3, 18],
      [4, 12],
      [4, 18],
    ])
    expect(slide.slidesFor(99)).toBe(60)
    for (let mended = 0; mended < 16; mended++)
      for (let k = 0; k < 60; k++) {
        const s = slide.mix(mended, random)
        expect(slide.isWhole(s.tiles)).toBe(false)
        expect(slide.canBeMended(s.tiles)).toBe(true)
        expect(slide.read(slide.write(s))).toEqual(s)
      }
    // with no slide taken straight back, it takes all six to put the first one right
    let now: (readonly number[])[] = [[0, 1, 2, 3, 4, 5, 6, 7, 8]]
    const soon = new Set(now.map(String))
    for (let slides = 1; slides < 6; slides++) {
      now = now.flatMap((t) =>
        [1, -1, 3, -3].flatMap((by) => {
          const to = slide.push(t, slide.gapOf(t) + by)
          return to ? [to] : []
        }),
      )
      for (const t of now) soon.add(String(t))
    }
    for (let k = 0; k < 300; k++) expect(soon.has(String(slide.mix(0, random).tiles))).toBe(false)
  })
  it('half of all ways to lay the tiles can never be put right, and those are not read', () => {
    // all the ways that sliding reaches, for the eight tiles
    const start = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    const seen = new Set([start.join('')])
    let now: (readonly number[])[] = [start]
    while (now.length) {
      const next: (readonly number[])[] = []
      for (const tiles of now)
        for (let p = 0; p < 9; p++) {
          const to = slide.push(tiles, p)
          if (!to || seen.has(to.join(''))) continue
          seen.add(to.join(''))
          next.push(to)
        }
      now = next
    }
    expect(seen.size).toBe(362_880 / 2)
    const random = dice(8)
    for (let k = 0; k < 2000; k++) {
      const any = start
        .map((t) => [random(), t] as const)
        .sort((a, b) => a[0] - b[0])
        .map(([, t]) => t)
      expect(slide.canBeMended(any)).toBe(seen.has(any.join('')))
    }
    expect(slide.read('{"v":1,"tiles":[1,0,2,3,4,5,6,7,8],"mended":0}')).toBeNull()
  })
  it('HG-1601: a tile in line with the gap slides, with all between', () => {
    const whole = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    expect(slide.push(whole, 7)).toEqual([0, 1, 2, 3, 4, 5, 6, 8, 7])
    expect(slide.push(whole, 6)).toEqual([0, 1, 2, 3, 4, 5, 8, 6, 7])
    expect(slide.push(whole, 2)).toEqual([0, 1, 8, 3, 4, 2, 6, 7, 5])
    expect(slide.push(whole, 4)).toBeNull()
    expect(slide.push(whole, 8)).toBeNull()
  })
  it('HG-1604, HG-1605: four pictures in turn; a mended one shows until the next is mixed', () => {
    expect(DRAWN).toHaveLength(slide.PICTURES)
    const whole = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    expect(slide.pictureOf({ tiles: whole, mended: 1 })).toBe(0)
    expect(slide.pictureOf(slide.mix(1, dice(1)))).toBe(1)
    expect(slide.pictureOf(slide.mix(4, dice(1)))).toBe(0)
    // the fourth is of eight tiles still, though the next will have fifteen
    expect(slide.read(slide.write({ tiles: whole, mended: 4 }))).toEqual({
      tiles: whole,
      mended: 4,
    })
    for (const bad of [
      '{"v":1,"tiles":[0,1,2,3,4,5,6,7,8],"mended":0}',
      '{"v":1,"tiles":[0,1,2,3,4,5,6,8,7],"mended":4}',
      '{"v":1,"tiles":[0,1,2,3,4,5,6,8,8],"mended":1}',
      '{"v":1,"tiles":"012345687","mended":1}',
    ])
      expect(slide.read(bad), bad).toBeNull()
  })
})
