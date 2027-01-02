// specs/games/w09-growth.md, Proofs: the rules of Halflife Hollow's games, with no screen (specs/town-games.md TG-04, TG-62).
import { describe, expect, it } from 'vitest'
import * as frog from '../../src/town-games/almost-frog/frog.ts'
import * as dish from '../../src/town-games/amoeba-dish/dish.ts'
import * as pond from '../../src/town-games/doubling-pond/pond.ts'
import * as echo from '../../src/town-games/echo-mouse/echo.ts'
import * as paper from '../../src/town-games/folding-paper/paper.ts'
import * as glow from '../../src/town-games/glowing-mushrooms/glow.ts'
import * as bell from '../../src/town-games/ring-the-bell/bell.ts'
import { ALL, HILLS } from '../../src/town-games/share-water/hills.ts'
import * as water from '../../src/town-games/share-water/water.ts'

const chance = (seed = 4321) => {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

describe('the amoeba dish', () => {
  it('Proof 1, GG-103: from any count every number can be made, and from one in 4 to 11 moves at best, but for 8', () => {
    /** The fewest moves from here to everywhere, by trying every one. */
    const from = (start: number): number[] => {
      const far: number[] = []
      far[start] = 0
      const line = [start]
      for (const n of line)
        for (const how of ['split', 'lift'] as const) {
          const to = dish.move({ want: 11, past: [n] }, how)
          const m = to ? dish.count(to) : n
          if (far[m] !== undefined) continue
          far[m] = (far[n] ?? 0) + 1
          line.push(m)
        }
      return far
    }
    for (let n = 1; n <= dish.ROOM; n++) {
      const far = from(n)
      for (let to = 1; to <= dish.WANTED[1]; to++) expect(far[to], `${n} to ${to}`).toBeDefined()
    }
    const best = from(1)
    expect(dish.BEST.slice(1)).toEqual(best.slice(1))
    const wanted = Array.from({ length: 40 }, (_, i) => 5 + i)
    expect(dish.CARDS).toEqual(wanted.filter((n) => n !== 8))
    const moves = dish.CARDS.map((n) => best[n] ?? 0)
    expect([Math.min(...moves), Math.max(...moves)]).toEqual([4, 11])
  })

  it('GG-102, GG-104: no room over 48, never none, and only the shortest way is the shortest', () => {
    const at = (n: number, want = 11): dish.Dish => ({ want, past: [n] })
    expect(dish.move(at(25), 'split')).toBeNull()
    expect(dish.count(dish.move(at(24), 'split') ?? at(0))).toBe(48)
    expect(dish.move(at(1), 'lift')).toBeNull()
    const go = (want: number, moves: string): dish.Dish => {
      let d: dish.Dish = { want, past: [1] }
      for (const m of moves) d = dish.move(d, m === 's' ? 'split' : 'lift') ?? d
      return d
    }
    // 1 2 4 3 6 12 11
    expect(dish.shortest(go(11, 'sslssl'))).toBe(true)
    // over it and down again
    const long = go(11, 'ssssllllll'.slice(0, 9))
    expect([dish.count(long), dish.made(long), dish.shortest(long)]).toEqual([11, true, false])
    expect(dish.made(go(11, 'sss'))).toBe(false)
  })

  it('GG-107: what is kept comes back, moves and all, and undoing goes all the way to one', () => {
    let d = dish.NEW
    const random = chance()
    for (let i = 0; i < 300; i++) d = dish.move(d, random() < 0.4 ? 'split' : 'lift') ?? d
    expect(dish.read(dish.write(d))).toEqual(d)
    let back = dish.read(dish.write(d)) ?? d
    while (back.past.length > 1) back = dish.undo(back)
    expect(dish.count(back)).toBe(1)
    expect(dish.again(d)).toEqual({ want: 11, past: [1] })
    for (const bad of [
      '',
      '8:1:',
      '45:1:s',
      '11:0:s',
      '11:49:',
      '11:1:l',
      '11:25:s',
      '11:1:x',
      '11:1',
    ])
      expect(dish.read(bad), bad).toBeNull()
    // even after more moves than are kept
    for (let i = 0; i < 1000; i++) d = dish.move(d, random() < 0.4 ? 'split' : 'lift') ?? d
    expect(dish.count(dish.read(dish.write(d)) ?? d)).toBe(dish.count(d))
    expect(dish.write(d).length).toBeLessThan(420)
  })

  it('GG-103: the next number is another one, and they all come', () => {
    const random = chance()
    const seen = new Set<number>()
    let d = dish.NEW
    for (let i = 0; i < 1500; i++) {
      const to = dish.next(random, d.want)
      expect(to.want).not.toBe(d.want)
      expect(to.past).toEqual([1])
      seen.add(to.want)
      d = to
    }
    expect(seen.size).toBe(dish.CARDS.length)
  })
})

describe('ring the bell', () => {
  it('Proof 2, GG-202: every bell has just one height that rings it, from 64 to 200', () => {
    for (const b of bell.BELLS) {
      const right: number[] = []
      for (let from: number = bell.DROP[0]; from <= bell.DROP[1]; from += bell.STEP) {
        expect(bell.hold({ ...b, from: 60 }, from).from).toBe(from)
        if (bell.rings({ ...b, from })) right.push(from)
      }
      expect(right, JSON.stringify(b)).toEqual([bell.answer(b)])
      expect(right[0]).toBeGreaterThanOrEqual(64)
      expect(right[0]).toBeLessThanOrEqual(200)
      expect(b.bell).toBeGreaterThanOrEqual(8)
      expect(b.bell).toBeLessThanOrEqual(48)
      expect(right[0]).not.toBe(bell.START)
    }
    expect(new Set(bell.BELLS.map((b) => b.bounce))).toEqual(new Set([2, 3, 4]))
  })

  it('GG-205: however a near miss is drawn, each bounce is lower than the last, and none is under the floor', () => {
    for (const b of bell.BELLS)
      for (let from: number = bell.DROP[0]; from <= bell.DROP[1]; from += bell.STEP)
        for (const least of [13 / 2.42, 13 / 2.8]) {
          const drop = { ...b, from }
          const all = [1, 2, 3, 4].map((n) => bell.seen(drop, n, least))
          for (const [i, h] of all.entries()) {
            expect(h, JSON.stringify(drop)).toBeGreaterThan(0)
            expect(h, JSON.stringify(drop)).toBeLessThan(all[i - 1] ?? from)
          }
          const off = Math.abs((all[b.bounce - 1] ?? 0) - b.bell)
          if (bell.rings(drop)) expect(off).toBe(0)
          else expect(off).toBeGreaterThanOrEqual(least - 1e-9)
        }
  })

  it('GG-203: the ball keeps to its steps and its post, and each bounce is half of the last', () => {
    expect(bell.hold(bell.NEW, 61.9).from).toBe(60)
    expect(bell.hold(bell.NEW, 62.1).from).toBe(64)
    expect([bell.hold(bell.NEW, -5).from, bell.hold(bell.NEW, 900).from]).toEqual([8, 200])
    for (let n = 1; n < 6; n++) expect(bell.height(160, n)).toBe(bell.height(160, n - 1) / 2)
  })

  it('GG-206, GG-207: another bell each time, and what is kept comes back', () => {
    const random = chance()
    let b = bell.NEW
    for (let i = 0; i < 400; i++) {
      const to = bell.next(random, b)
      expect([to.bounce, to.bell]).not.toEqual([b.bounce, b.bell])
      expect(to.from).toBe(60)
      expect(bell.read(bell.write(to))).toEqual(to)
      b = to
    }
    for (const bad of ['', '3:20', '1:40:60', '5:3:60', '3:20:61', '3:20:204', '3:20:4', '4:20:60'])
      expect(bell.read(bad), bad).toBeNull()
  })
})

describe('the pond', () => {
  const area = (p: readonly (readonly [number, number])[]): number =>
    Math.abs(
      p.reduce((s, [x, y], i) => {
        const [u, v] = p[(i + 1) % p.length] ?? [0, 0]
        return s + (x * v - u * y) / 2
      }, 0),
    )
  it('Proof 3, AD-12: 32 patches of the same area fill it, the first 16 its west half, exactly', () => {
    const all = Array.from({ length: pond.FULL }, (_, i) => area(pond.patch(i)))
    const whole = Math.PI * pond.SHAPE.a * pond.SHAPE.b
    // its curved edge is drawn as short straight ones
    for (const a of all) expect(Math.abs(a / (whole / 32) - 1)).toBeLessThan(0.03)
    expect(all.reduce((a, b) => a + b, 0) / whole).toBeGreaterThan(0.98)
    expect([...pond.ORDER].sort((a, b) => a - b)).toEqual(all.map((_, i) => i))
    const west = pond.ORDER.slice(0, pond.NEW)
    for (const i of west) for (const [x] of pond.patch(i)) expect(x).toBeLessThan(1e-9)
    const half = west.reduce((s, i) => s + (all[i] ?? 0), 0)
    expect(half / all.reduce((a, b) => a + b, 0)).toBeCloseTo(0.5, 6)
  })

  it('GG-303: six taps go round', () => {
    const days = [pond.NEW]
    for (let i = 0; i < 7; i++) days.push(pond.tomorrow(days.at(-1) ?? 0))
    expect(days).toEqual([16, 32, 1, 2, 4, 8, 16, 32])
    for (const n of days) expect(pond.read(pond.write(n))).toBe(n)
    for (const bad of ['', '0', '3', '64', '1.0', 'x']) expect(pond.read(bad), bad).toBeNull()
  })
})

it('Proof 4: the echo, the frog and the mushrooms go by halves', () => {
  for (let n = 1; n <= echo.ECHOES; n++) expect(echo.loud(n)).toBe(echo.loud(n - 1) / 2)
  for (let n = 1; n <= frog.HOPS; n++) expect(frog.left(n)).toBe(frog.left(n - 1) / 2)
  const random = chance()
  const last = new Set<number>()
  for (let i = 0; i < 200; i++) {
    const w = glow.waves(random)
    expect(w.map((l) => l.length)).toEqual([16, 8, 4, 2, 1])
    for (let n = 1; n < w.length; n++) expect(w[n]?.every((m) => w[n - 1]?.includes(m))).toBe(true)
    last.add(w[4]?.[0] ?? -1)
  }
  expect(last.size).toBe(16) // any of them may be the last
})

it('Proof 5: each fold is twice as thick, nine of them, and then it is flat', () => {
  let n = 0
  for (let i = 1; i <= paper.FOLDS; i++) {
    n = paper.fold(n)
    expect(paper.thick(n)).toBe(paper.thick(i - 1) * 2)
    expect(paper.read(paper.write(n))).toBe(i)
  }
  expect(paper.fold(n)).toBe(0)
  for (const bad of ['', '10', '-1', 'x']) expect(paper.read(bad), bad).toBeNull()
})

describe('share the water', () => {
  /** Every way the gates of a hillside can stand. */
  const every = (hill: number): water.Water[] => {
    const all = [...water.hillOf(water.fresh(hill)).forks].reduce<water.Water['gates'][]>(
      (some) => some.flatMap((gates) => water.WAYS.map((w) => [...gates, w])),
      [[]],
    )
    return all.map((gates) => ({ hill, gates }))
  }
  const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0)

  it('Proof 8, GG-904, GG-905: all the water always gets there, each hillside can be done and isn’t at first, and needs a gate that shares', () => {
    expect(HILLS).toHaveLength(8)
    expect(HILLS.map((h) => h.forks.length)).toEqual([1, 2, 3, 3, 4, 5, 6, 6])
    HILLS.forEach((h, i) => {
      const done = every(i).filter((w) => {
        const have = water.has(w)
        expect(sum(have)).toBe(ALL)
        for (const n of have) expect(Number.isInteger(n)).toBe(true) // so the marks on a tank are enough
        return water.isDone(w)
      })
      expect(sum(h.needs), `hillside ${String(i)}`).toBe(ALL)
      expect(Math.min(...h.needs), `hillside ${String(i)}`).toBeGreaterThan(0)
      expect(done.length, `hillside ${String(i)}`).toBeGreaterThan(0)
      for (const { gates } of done) expect(gates).toContain('s')
      expect(water.isDone(water.fresh(i)), `hillside ${String(i)}`).toBe(false)
    })
  })

  it('GG-901: a runnel always goes further down, and every fork and every garden gets one', () => {
    for (const h of HILLS) {
      const ends = h.forks.flatMap((f) => f.to)
      for (const f of h.forks)
        for (const t of f.to) if (typeof t === 'number') expect(h.forks[t]?.row).toBeGreaterThan(f.row) // prettier-ignore
      for (let i = 1; i < h.forks.length; i++) expect(ends).toContain(i)
      expect([...new Set(ends.filter((t) => typeof t === 'string'))].sort()).toEqual([...'ABCD'].slice(0, h.needs.length)) // prettier-ignore
    }
  })

  it('GG-902, GG-905: a gate goes round its three ways, and from any way they stand every other can be reached', () => {
    let w = water.NEW
    expect(w.gates).toEqual(['l'])
    w = water.turn(w, 0)
    expect([w.gates, water.has(w), water.isDone(w)]).toEqual([['s'], [4, 4], true])
    // once each has its share they stay as they are
    expect(water.turn(w, 0)).toBe(w)
    expect(water.set(w, 0, 'r')).toBe(w)
    const on = water.fresh(6)
    expect([1, 2, 3].reduce((q) => water.turn(q, 3), on)).toEqual(on)
    expect(water.set(on, 9, 's')).toBe(on)
    for (const to of water.WAYS) expect(water.set(on, 3, to).gates[3]).toBe(to)
  })

  it('GG-904: after the last hillside the first comes round again', () => {
    let w = water.NEW
    for (let i = 1; i <= HILLS.length; i++) {
      w = water.next(w)
      expect(w).toEqual(water.fresh(i % HILLS.length))
    }
  })

  it('GG-903: shares are written in the fewest parts', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(water.share)).toEqual(['none', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', 'all']) // prettier-ignore
  })

  it('GG-907: what is kept comes back', () => {
    for (const [i] of HILLS.entries())
      for (const w of every(i).slice(0, 90)) expect(water.read(water.write(w))).toEqual(w)
    for (const bad of ['', '0', '0:', '0:ll', '0:x', '8:l', '1:l', '-1:l', '6:lllll', '0:l ']) expect(water.read(bad), bad).toBeNull() // prettier-ignore
  })
})
