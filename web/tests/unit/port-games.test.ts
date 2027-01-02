// specs/games/w04-port-ledger.md, Proofs: the rules of Port Myriad's games, with no screen (specs/town-games.md TG-04, TG-62).
import { describe, expect, it } from 'vitest'
import * as lunch from '../../src/town-games/cat-leftovers/leftovers.ts'
import * as octopus from '../../src/town-games/crate-octopus/octopus.ts'
import * as dock from '../../src/town-games/dock-ropes/ropes.ts'
import * as yard from '../../src/town-games/free-cat/yard.ts'
import * as gulls from '../../src/town-games/fussy-gulls/gulls.ts'
import * as count from '../../src/town-games/lost-count/count.ts'
import * as mail from '../../src/town-games/pen-pals/letters.ts'
import * as buoys from '../../src/town-games/ringing-buoys/buoys.ts'

/** The same numbers every time. */
const chance = (seed = 4321) => {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const must = <T>(v: T | null | undefined): T => {
  if (v === null || v === undefined) throw new Error('missing')
  return v
}

describe('dock ropes', () => {
  it('PG-101: every floor has one answer, of 6 to 10 rectangles that hold 2 to 12', () => {
    const random = chance()
    let floor = dock.NEW.floor
    for (let i = 0; i < 300; i++) {
      const numbers = floor.filter(Boolean)
      expect(numbers.length).toBeGreaterThanOrEqual(6)
      expect(numbers.length).toBeLessThanOrEqual(10)
      expect(Math.min(...numbers)).toBeGreaterThanOrEqual(2)
      expect(Math.max(...numbers)).toBeLessThanOrEqual(12)
      expect(numbers.reduce((a, b) => a + b, 0)).toBe(36)
      const all = dock.answers(floor)
      expect(all).toHaveLength(1)
      // laid one at a time, in whatever order, it is done with the last one and not before
      let now: dock.Ropes = { floor, ropes: [] }
      for (const r of must(all[0])) {
        expect(dock.roped(now)).toBe(false)
        now = dock.lay(now, r)
      }
      expect(dock.roped(now)).toBe(true)
      expect(dock.read(dock.write(now))).toEqual(now)
      const last = floor
      floor = dock.paint(random, last)
      expect(floor.join()).not.toBe(last.join()) // PG-105
    }
  })

  it('PG-102, TG-04: a new rope takes away what it crosses, and from any ropes the floor can be had bare again', () => {
    const random = chance(9)
    let now: dock.Ropes = dock.NEW
    for (let i = 0; i < 400; i++) {
      const [a, b] = [Math.floor(random() * 36), Math.floor(random() * 36)]
      const rope = dock.between(a, b)
      const was = now.ropes
      now = dock.lay(now, rope)
      expect(now.ropes).toContain(rope)
      for (const r of was) expect(now.ropes.includes(r)).toBe(!dock.cross(r, rope))
      expect(dock.at(now, a)).toBe(rope)
      if (i % 3 === 0) now = dock.take(now, rope)
      expect(dock.read(dock.write(now))).toEqual(now)
    }
    expect(dock.clear(now)).toEqual(dock.NEW)
  })

  it('PG-103: a space is right when it holds one number and that many slabs', () => {
    const { floor } = dock.NEW
    const rope = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 })
    expect(dock.right(floor, rope(2, 0, 3, 2))).toBe(true) // the 6
    expect(dock.right(floor, rope(2, 0, 3, 1))).toBe(false) // too few slabs
    expect(dock.right(floor, rope(3, 2, 4, 3))).toBe(false) // no number
    expect(dock.right(floor, rope(0, 1, 1, 2))).toBe(false) // two numbers
  })

  it('TG-31: what it can’t have written is not read', () => {
    const [floor, bare] = [dock.NEW.floor, Array<number>(36).fill(0)]
    for (const was of [
      { v: 2, floor, ropes: [] },
      { v: 1, floor: bare, ropes: [] },
      { v: 1, floor: floor.slice(1), ropes: [] },
      { v: 1, floor, ropes: [[0, 0, 6, 1]] },
      { v: 1, floor, ropes: [[3, 0, 1, 1]] },
      {
        v: 1,
        floor,
        ropes: [
          [0, 0, 2, 2],
          [1, 1, 3, 3],
        ],
      },
    ])
      expect(dock.read(JSON.stringify(was))).toBeNull()
    expect(dock.read('no')).toBeNull()
    expect(dock.read('null')).toBeNull()
  })
})

describe('leftovers for the cat', () => {
  it('PG-201, PG-204: one or two flocks leave what it wants, and two gulls never do', () => {
    expect(lunch.CRATES.length).toBeGreaterThan(40)
    expect(lunch.CRATES).toContainEqual({ fish: 23, want: 3 })
    for (const { fish, want } of lunch.CRATES) {
      const right = lunch.flocks(fish, want)
      expect([1, 2]).toContain(right.length)
      for (let n = 2; n <= 9; n++) {
        const now = { fish, want, gulls: n }
        expect(lunch.fed(now)).toBe(right.includes(n))
        expect(lunch.each(now) * n + lunch.left(now)).toBe(fish)
        expect(lunch.left(now)).toBeLessThan(n)
        expect(lunch.each(now)).toBeGreaterThan(0)
      }
      expect(right).not.toContain(2)
    }
  })

  it('PG-202, PG-205, TG-04: every flock can be reached from any other, and a new crate is another crate', () => {
    const random = chance()
    let now = lunch.NEW
    for (let i = 0; i < 300; i++) {
      for (let k = 0; k < 9; k++) now = lunch.come(now, 1)
      expect(now.gulls).toBe(9)
      expect(lunch.read(lunch.write(now))).toEqual(now)
      for (let k = 0; k < 9; k++) now = lunch.come(now, -1)
      expect(now.gulls).toBe(2)
      const next = lunch.next(random, now)
      expect(next.fish).not.toBe(now.fish)
      now = next
    }
  })

  it('TG-31: what it can’t have written is not read', () => {
    for (const text of ['', '23:3', '23:3:1', '11:3:4', '24:1:4', '23:6:4', 'x', '23:3:10'])
      expect(lunch.read(text), text).toBeNull()
  })
})

describe('free the cat', () => {
  const all = yard.STEPS.flatMap((some, step) => some.map((now) => ({ now, step })))
  /** Every place the crates of a yard can get to, and how many slides it is from there to a free cat. */
  function explore(from: string): Map<string, number> {
    const next = new Map<string, string[]>()
    const line = [from]
    const seen = new Set(line)
    for (const now of line) {
      const to: string[] = []
      for (const c of yard.crates(now)) {
        const [a, b] = yard.room(now, c)
        for (let i = a; i <= b; i++) if (i !== c.from) to.push(yard.slide(now, c, i))
      }
      next.set(now, to)
      for (const n of to)
        if (!seen.has(n)) {
          seen.add(n)
          line.push(n)
        }
    }
    // every slide has its way back
    for (const [now, to] of next) for (const n of to) expect(next.get(n)?.includes(now)).toBe(true)
    const far = new Map(line.filter(yard.isFree).map((n) => [n, 0]))
    const out = [...far.keys()]
    for (const now of out)
      for (const n of next.get(now) ?? [])
        if (!far.has(n)) {
          far.set(n, (far.get(now) ?? 0) + 1)
          out.push(n)
        }
    expect(far.size).toBe(line.length) // TG-04: from every one of them the cat can be freed
    return far
  }
  it.each(yard.STEPS.map((some, step) => ({ some, step })))(
    'PG-304, PG-305, TG-04: the yards of step $step are as long as they should be, and none can get stuck',
    ({ some, step }) => {
      expect(some).toHaveLength(5)
      for (const now of some) {
        expect(yard.isFree(now)).toBe(false)
        expect([3 + 2 * step, 4 + 2 * step], now).toContain(explore(now).get(now))
      }
    },
  )

  it('PG-301: every crate is two or three long and lies straight, in thirty different yards', () => {
    expect(new Set(all.map((y) => y.now)).size).toBe(30)
    for (const { now } of all) {
      expect(now).toHaveLength(36)
      expect([...now].filter((s) => s === 'c')).toHaveLength(1)
      const some = yard.crates(now)
      for (const c of some) {
        expect([2, 3], `${now} ${c.id}`).toContain(c.long)
        const again = yard.slide(now, c, c.from)
        expect(again).toBe(now)
      }
      expect(some.reduce((n, c) => n + c.long, 0)).toBe(
        [...now].filter((s) => /[A-Z]/.test(s)).length,
      )
    }
  })

  it('PG-302: the cat goes from square to square beside each other, and out at the gap', () => {
    const way = must(yard.wayOut('......' + '......' + '.A....' + '.A....' + 'c.....' + '......'))
    expect(way[0]).toEqual([0, 4])
    expect(way.at(-1)).toEqual([5, 2])
    way.slice(1).forEach(([x, y], i) => {
      const [u, v] = must(way[i])
      expect(Math.abs(x - u) + Math.abs(y - v)).toBe(1)
    })
    // not from corner to corner
    expect(yard.wayOut('A.....' + 'A.....' + 'cBB...' + '.D....' + 'ED....' + 'E.....')).toBeNull()
  })

  it('PG-303: a crate goes no further than there is room, and never through another', () => {
    const now = 'AA..B.' + '....B.' + 'c.....' + '......' + '......' + '......'
    const [a, b] = yard.crates(now)
    expect(yard.room(now, must(a))).toEqual([0, 2])
    expect(yard.slide(now, must(a), 5)).toBe('..AAB.' + now.slice(6))
    expect(yard.room(now, must(b))).toEqual([0, 4])
  })

  it('PG-305, PG-306: two freed bring the next step, the last goes on, and no yard comes twice in a row', () => {
    const random = chance()
    let now: yard.Yard = yard.NEW
    const steps: number[] = []
    for (let i = 0; i < 40; i++) {
      steps.push(now.step)
      expect(yard.read(yard.write(now))).toEqual(now)
      const other = yard.another(random, now)
      expect([other.step, other.freed]).toEqual([now.step, now.freed])
      expect(other.which).not.toBe(now.which)
      const next = yard.next(random, now)
      expect(next.now).not.toBe(now.now)
      now = next
    }
    expect(steps.slice(0, 12)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5])
    expect(new Set(steps.slice(12))).toEqual(new Set([5]))
    const moved = {
      ...yard.NEW,
      now: yard.slide(yard.NEW.now, must(yard.crates(yard.NEW.now)[7]), 0),
    }
    expect(yard.read(yard.write(moved))).toEqual(moved)
    expect(yard.again(moved)).toEqual(yard.NEW)
  })

  it('TG-31: what it can’t have written is not read', () => {
    const good = yard.write(yard.NEW)
    const { now } = yard.NEW
    for (const text of [
      'x',
      good.slice(1),
      good.replace('0:0:0', '7:0:0'),
      good.replace('0:0:0', '0:0:3'),
      `0:1:0:${now}`,
      `0:0:0:${now.replace('c', '.').replace('.', 'c')}`,
      `0:0:0:${now.replaceAll('H', '.')}`,
      `0:0:0:${now.replace('H', '.')}`,
      `0:0:0:H.H${now.slice(3)}`,
    ])
      expect(yard.read(text), text).toBeNull()
  })
})

describe('the tiny touches', () => {
  it('PG-402 to PG-404: nine taps come round, and eight crates stand two by two by two', () => {
    let has = 0
    for (let i = 1; i <= 9; i++) {
      has = octopus.tap(has)
      expect(has).toBe(i % 9)
      expect(octopus.read(octopus.write(has))).toBe(has)
    }
    const at = Array.from({ length: 8 }, (_, i) => octopus.place(i).join())
    expect(new Set(at).size).toBe(8)
    expect(octopus.read('9')).toBeNull()
  })

  it('PG-502: one rings every third beat and one every fourth, and both for the first time on the twelfth', () => {
    const both = Array.from({ length: 13 }, (_, i) => i).filter((i) =>
      buoys.rings(i).every(Boolean),
    )
    expect(both).toEqual([buoys.TOGETHER])
  })

  it('PG-702: thirteen gulls never go into rows: twelve do, a new way each time, and one is left', () => {
    const seen = new Set<string>()
    let how: gulls.How = null
    for (let i = 0; i < gulls.ROWS.length; i++) {
      const now = gulls.clap(how)
      const [rows, long] = must(gulls.ROWS[now])
      expect(rows * long + 1).toBe(gulls.GULLS)
      expect(new Set(gulls.spots(now).map(String)).size).toBe(12)
      seen.add(`${String(rows)}x${String(long)}`)
      how = now
      expect(gulls.read(gulls.write(now))).toBe(now)
    }
    expect(seen.size).toBe(4)
    expect(gulls.clap(how)).toBe(0)
  })
})

describe('Lost count', () => {
  /** Zu counts on for so many, loses it, and so on. */
  const after = (c: count.Count, n: number) => {
    for (let i = 0; i < n; i++) c = count.next(c)
    return c
  }
  const starts = Array.from({ length: count.PLACES }, (_, i) =>
    count.begin((i + 0.5) / count.PLACES),
  )
  it('PG-801: starts at each of 641 to 658, and never gets to seven hundred alone', () => {
    expect(starts.map((c) => c.n)).toEqual(starts.map((_, i) => 641 + i))
    expect(count.begin(0).n).toBe(641)
    expect(count.begin(0.9999999).n).toBe(658)
    for (const c of starts) {
      let now = c
      for (let i = 0; i < 300; i++) {
        const then = count.next(now)
        expect(then.n).toBe(now.n === 699 ? 690 : now.n + 1)
        now = then
      }
    }
  })
  it('PG-802 to PG-804, Proof 7: back to the ten, then to the hundred, and then four rings are a thousand, whenever it is', () => {
    for (const c of starts)
      for (const a of [0, 1, 2, 7, 30, 57, 90])
        for (const b of [0, 1, 9, 45, 120, 250])
          for (const d of [0, 3, 99, 100, 180]) {
            const before = after(c, a),
              one = count.lose(before)
            expect(one.n).toBe(Math.floor(before.n / 10) * 10)
            const two = count.lose(after(one, b))
            expect(two).toEqual({ n: 600, lost: 2, who: 'zu' })
            let now = count.lose(after(two, d))
            expect(now).toEqual({ n: 600, lost: 3, who: 'bell' })
            expect(count.lose(now)).toBe(now)
            expect(count.next(now)).toBe(now)
            const seen = [0, 1, 2, 3].map(() => {
              now = count.ring(now)
              return [now.n, count.layers(now), now.who]
            })
            expect(seen).toEqual([
              [700, 7, 'bell'],
              [800, 8, 'bell'],
              [900, 9, 'bell'],
              [1000, 10, 'done'],
            ])
            expect(count.ring(now)).toBe(now)
          }
  })
  it('PG-805: the bell counts nothing before it is asked to', () => {
    for (const c of starts) {
      expect(count.ring(c)).toBe(c)
      expect(count.layers(count.lose(c))).toBe(0)
    }
  })
})

describe('Pen pals', () => {
  it('Proof 8: one letter goes and three come, then three and nine, then nine and twenty-seven', () => {
    let p = mail.NEW
    const seen: number[][] = []
    while (!mail.over(p)) {
      p = mail.answer(p)
      const went = p.out
      p = mail.arrive(p)
      seen.push([went, p.here])
    }
    expect(seen).toEqual([
      [1, 3],
      [3, 9],
      [9, 27],
    ])
    expect(mail.answer(p)).toBe(p)
    expect(mail.arrive(p)).toBe(p)
  })
  it('PG-903: a tap while they are on their way counts once, when they are there, and not for the last lot', () => {
    let p = mail.answer(mail.NEW)
    p = mail.answer(mail.answer(p))
    expect(p).toEqual({ out: 1, here: 0, wanted: true })
    expect(mail.arrive(p)).toEqual({ out: 0, here: 3, wanted: true })
    const last = { out: 9, here: 0, wanted: false }
    expect(mail.answer(last)).toBe(last)
  })
  it('PG-902, PG-903: every letter has a place of its own, the first three on a sill each, the first nine at one house', () => {
    expect(mail.PLACES).toHaveLength(mail.MOST)
    expect(new Set(mail.PLACES.map((q) => `${q.on} ${q.part} ${String(q.n)}`)).size).toBe(27)
    expect(new Set(mail.PLACES.slice(0, 3).map((q) => q.part)).size).toBe(3)
    expect(mail.PLACES.slice(0, 9).every((q) => q.on === 'gold')).toBe(true)
  })
})
