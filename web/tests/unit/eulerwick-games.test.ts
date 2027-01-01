// The rules of Eulerwick's puzzles with no screen: the proofs of specs/games/w04-compass-point.md.
import { describe, expect, it } from 'vitest'
import { LANES, SIX } from '../../src/places/compass-point/land.js'
import { CRITTERS } from '../../src/town-games/bouncing-light/critters.ts'
import * as light from '../../src/town-games/bouncing-light/light.ts'
import * as paper from '../../src/town-games/fold-and-snip/paper.ts'
import { PICTURES } from '../../src/town-games/fold-and-snip/pictures.ts'
import type { Shape } from '../../src/town-games/fair.ts'
import { DRAWN } from '../../src/town-games/fold-and-snip/pieces.ts'
import * as lanes from '../../src/town-games/lamplighter/lanes.ts'
import { lieOf, nearest, type Room } from '../../src/town-games/lamplighter/lay.ts'
import { type Map, MAPS } from '../../src/town-games/lamplighter/maps.ts'
import { BAY, WIDE } from '../../src/town-games/lamplighter/pieces.ts'
import { lit, made, snipped, walked, walkedFrom } from './eulerwick-solve.ts'

describe('lamplighter', () => {
  const ends = (m: number): number[] => MAPS[m]?.corners.map((_, c) => MAPS[m]?.lanes.filter((l) => l.from === c || l.to === c).length ?? 0) ?? [] // prettier-ignore

  it('CO-104: there are twelve maps, each of another size than the one before it', () => {
    expect(MAPS).toHaveLength(12)
    MAPS.forEach((m, i) => {
      expect(m.lanes.length, String(i)).not.toBe(MAPS[(i + 11) % 12]?.lanes.length)
      expect(m.lanes.every((l) => l.from !== l.to)).toBe(true)
    })
    expect(MAPS.filter((m) => m.home === null)).toHaveLength(4)
  })

  it.each(MAPS.map((_, i) => [i]))(
    'proof 1: map %s can be walked, from every corner he may start at that has an odd number of lanes where any has',
    (map) => {
      const odd = ends(map).filter((n) => n % 2).length
      expect([0, 2]).toContain(odd)
      for (const { start, way } of walkedFrom(map)) {
        const can = odd === 0 || (ends(map)[start] ?? 0) % 2 === 1
        expect(way !== null, `from ${String(start)}`).toBe(can)
        if (way) expect(new Set(way).size).toBe(MAPS[map]?.lanes.length)
      }
      expect(walkedFrom(map).some(({ way }) => way)).toBe(true)
    },
  )

  it('proof 1: from any dead end, going back a lane at a time gets to where it can be done', () => {
    for (const [map] of MAPS.entries())
      for (let seed = 1; seed <= 6; seed++) {
        let [w, n] = [lanes.fresh(map), seed * 977]
        const roll = (most: number): number => (n = (n * 16807) % 2147483647) % most
        if (w.start === null) w = lanes.setOut(w, roll(MAPS[map]?.corners.length ?? 1))
        while (lanes.open(w).length) w = lanes.go(w, lanes.open(w)[roll(lanes.open(w).length)] ?? 0)
        let back = 0
        while (!lanes.isDone(w) && w.start !== null && !(w.way.length <= 2 && walked(w))) {
          expect(lanes.canBack(w)).toBe(true)
          w = lanes.back(w)
          back++
        }
        expect(back).toBeLessThanOrEqual((MAPS[map]?.lanes.length ?? 0) + 1)
        if (w.start === null) expect(MAPS[map]?.home).toBeNull()
      }
  })

  it('CO-104: the second map is the town: its six doors, its twelve lanes, and four at every door', () => {
    const m = MAPS[1]
    expect(m?.shops).toEqual(SIX)
    expect(m?.lanes.map((l) => [SIX[l.from], SIX[l.to]])).toEqual(LANES.map((l) => [l.from, l.to]))
    expect(ends(1)).toEqual([4, 4, 4, 4, 4, 4])
  })

  it('CO-104: no two lanes cross, and corners keep apart', () => {
    for (const [i, m] of MAPS.entries()) {
      m.corners.forEach(([x, y], a) => {
        expect(x > 3 && x < 97 && y > 7 && y < 58, `${String(i)}, corner ${String(a)}`).toBe(true)
        for (const [u, v] of m.corners.slice(a + 1)) expect(Math.hypot(u - x, v - y), String(i)).toBeGreaterThan(12) // prettier-ignore
      })
      m.lanes.forEach((l, a) => {
        for (const k of m.lanes.slice(a + 1))
          for (const [x, y] of l.line) {
            // near a corner that both go to, they meet
            const shared = [l.from, l.to].filter((c) => c === k.from || c === k.to)
            if (shared.some((c) => Math.hypot(x - (m.corners[c]?.[0] ?? 0), y - (m.corners[c]?.[1] ?? 0)) < 13)) continue // prettier-ignore
            const near = Math.min(...k.line.map(([u, v]) => Math.hypot(u - x, v - y)))
            expect(near, `${String(i)}: lanes ${String(a)} and ${String(m.lanes.indexOf(k))}`).toBeGreaterThan(3.5) // prettier-ignore
          }
      })
    }
  })

  it('CO-102, CO-103, CO-107: a lane is walked once, goes back, and is kept', () => {
    let w = lanes.NEW
    expect(lanes.open(w)).toEqual([0, 2])
    w = lanes.go(w, 2)
    expect(lanes.where(w)).toBe(2)
    expect(lanes.go(w, 2)).toBe(w)
    expect(lanes.go(w, 4)).toBe(w)
    expect(lanes.write(w)).toBe('0:0:2')
    expect(lanes.read('0:0:2')).toEqual(w)
    expect(lanes.write(lanes.back(w))).toBe('0:0:')
    expect(lanes.back(lanes.NEW)).toBe(lanes.NEW)
    for (const bad of ['', 'x', '0:1:', '0:0:2.2', '0:0:4', '40:0:', '2:9:', '2::3', '0:0:.']) expect(lanes.read(bad), bad).toBeNull() // prettier-ignore
    // where the start is the player's, he can be lifted off it again
    const own = lanes.setOut(lanes.fresh(2), 1)
    expect(lanes.write(own)).toBe('2:1:')
    expect(lanes.read('2:1:')).toEqual(own)
    expect(lanes.back(own).start).toBeNull()
    expect(lanes.next(lanes.fresh(11))).toEqual(lanes.NEW)
  })
})

/** Where things lie on a map in each shape of window, as `open.ts` lays them. */
const ROOMS = {
  wide: [{ x: 104, y: 60, w: 678, h: 408 }, []],
  roomy: [{ x: 6, y: 4, w: 788, h: 620 }, []],
  tall: [{ x: 4, y: 4, w: 632, h: 960 }, []],
} as Record<Shape, [Room, Room[]]>

describe('what lies on the green', () => {
  it.each(MAPS.map((_, i) => [i]))(
    'CO-101: on map %s every lamp stands on the edge of its own lane, near its middle',
    (i) => {
      for (const shape of ['wide', 'roomy', 'tall'] as const) {
        const lie = lieOf(MAPS[i] as Map, shape, ...ROOMS[shape])
        lie.lamps.forEach(([x, y], l) => {
          const far = lie.lines.map((line) => nearest(line, x, y))
          const own = far[l] as { d: number; t: number }
          expect(own.d, `${shape}, lamp ${String(l)}`).toBeLessThan(WIDE + BAY + 1)
          expect(Math.abs(own.t - 0.5)).toBeLessThan(0.14)
          far.forEach(({ d }, j) => { if (j !== l) expect(d, `${shape}, lamp ${String(l)} by lane ${String(j)}`).toBeGreaterThan(own.d + 5) }) // prettier-ignore
        })
      }
    },
  )

  it('CO-104: each shop of the town is beside its own circle, and hides neither another nor Lewis', () => {
    const meet = (a: Room, b: Room): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h // prettier-ignore
    for (const shape of ['wide', 'roomy', 'tall'] as const) {
      const lie = lieOf(MAPS[1] as Map, shape, ...ROOMS[shape])
      expect(lie.shops).toHaveLength(6)
      lie.shops.forEach(({ at, box, k }, i) => {
        const off = lie.corners.map(([x, y]) => Math.hypot(Math.max(box.x - x, 0, x - box.x - box.w), Math.max(box.y - y, 0, y - box.y - box.h))) // prettier-ignore
        // the nearest circle is its own, or one with a lane between
        expect(off[i], `${shape}, ${String(i)}`).toBeLessThan(Math.min(...off) + 45)
        expect(off[i]).toBeLessThan(125)
        for (const other of lie.shops.slice(i + 1)) expect(meet(box, other.box)).toBe(false)
        // his body and his head, wherever he stands, but for the kite, which flies over him
        const walls = MAPS[1]?.shops?.[i] === 'kites' ? { ...box, x: at[0] - 24 * k, w: 48 * k } : box // prettier-ignore
        for (const [x, y] of lie.corners) expect(meet(walls, { x: x - 16 * lie.man, y: y - 84 * lie.man, w: 32 * lie.man, h: 84 * lie.man }), `${shape}, ${String(i)}`).toBe(false) // prettier-ignore
      })
    }
  })
})

describe('bouncing light', () => {
  it('CO-204: twenty-four boards, no two alike, and the cave and the lamp elsewhere each time', () => {
    expect(light.BOARDS).toHaveLength(24)
    expect(new Set(light.BOARDS.map((b) => JSON.stringify(b))).size).toBe(24)
    light.BOARDS.forEach((b, i) => {
      const was = light.BOARDS[(i + 23) % 24] as light.Board
      expect(b.cave, String(i)).not.toEqual(was.cave)
      expect([b.side, b.at], String(i)).not.toEqual([was.side, was.at])
      expect(b.rocks.length).toBeGreaterThanOrEqual(8)
      // easy first
      expect(b.mirrors, String(i)).toBeLessThanOrEqual(i < 9 ? 3 : i < 18 ? 4 : 5)
    })
  })

  it.each(light.BOARDS.map((b, i) => [i, b.mirrors]))(
    'proof 2: board %s is lit with its %s mirrors, and with no fewer',
    (i, mirrors) => {
      expect(light.isDone(light.fresh(i))).toBe(false)
      expect(lit(i, mirrors - 1)).toEqual([])
      const ways = lit(i, mirrors)
      expect(ways.length).toBeGreaterThan(0)
      for (const w of ways) {
        expect(light.isDone(w)).toBe(true)
        expect(light.read(light.write(w))).toEqual(w)
      }
    },
  )

  it('CO-203: somebody else is in every cave', () => {
    expect(CRITTERS).toHaveLength(24)
    expect(new Set(CRITTERS.map((c) => c.name)).size).toBe(24)
    expect(new Set(CRITTERS.map((c) => c.art)).size).toBe(24)
  })

  it('CO-201, CO-202: the light turns a square corner at a mirror, and stops at a rock', () => {
    const b = light.BOARDS[0] as light.Board
    expect(light.beam(light.NEW)).toMatchObject({ stops: 'rock', lit: [] })
    const one = light.place(light.NEW, 0, { x: 5, y: 1, back: true })
    expect(light.beam(one).path.slice(0, 2)).toEqual([[-1, 1], [5, 1]]) // prettier-ignore
    expect(light.beam(one).path[2]?.[0]).toBe(5)
    expect(light.beam(light.turn(one, 0)).path[2]?.[1]).toBeLessThan(0)
    // on a rock, in the cave, off the board or on another mirror it can't stand
    for (const [x, y] of [b.rocks[0], b.cave, [9, 0], [-1, 2]] as [number, number][]) expect(light.place(one, 1, { x, y, back: true })).toBe(one) // prettier-ignore
    expect(light.place(one, 1, { x: 5, y: 1, back: true })).toBe(one)
    expect(light.takeBack(one, 0)).toEqual(light.NEW)
    for (const bad of ['', '0:', '0:-', '0:51b', '0:51c.-', '0:51b.51b', '0:02b.-', '99:-.-']) expect(light.read(bad), bad).toBeNull() // prettier-ignore
  })
})

describe('fold and snip', () => {
  it('CO-304: twenty-five pictures, no two alike, each with other snips than the one before', () => {
    expect(PICTURES).toHaveLength(25)
    expect(new Set(PICTURES.map((p) => p.rows)).size).toBe(25)
    expect(new Set(PICTURES.map((p) => p.name)).size).toBe(25)
    PICTURES.forEach((p, i) => {
      expect(p.rows, p.name).toMatch(/^([#.]{8} ){7}[#.]{8}$/)
      expect(p.snips, p.name).not.toBe(PICTURES[(i + 24) % 25]?.snips)
      expect(DRAWN[p.name], p.name).toBeTruthy()
    })
    // every fold is the right one somewhere
    expect(new Set(PICTURES.map((_, i) => made(i).fold))).toEqual(new Set(paper.FOLDS))
  })

  it.each(PICTURES.map((p, i) => [p.name, i]))(
    'proof 3: the %s comes of one of its folds with just its snips, and of none with fewer',
    (_, i) => {
      const p = paper.picture(i)
      const ways = p.folds.map((f) => snipped(i, f)?.cut.length ?? Infinity)
      expect(Math.min(...ways)).toBe(p.snips)
      const way = made(i)
      expect(paper.isDone(way)).toBe(true)
      expect(paper.read(paper.write(way))).toEqual(way)
      // and snip by snip
      let now = way.fold && p.folds.length > 1 ? paper.choose(paper.fresh(i), way.fold) : paper.fresh(i) // prettier-ignore
      for (const c of way.cut) now = paper.snip(now, c)
      expect(paper.left(now)).toBe(0)
      expect(paper.isDone(paper.unfold(now))).toBe(true)
    },
  )

  it('CO-301: a snip goes through every layer', () => {
    const many = (f: paper.Fold, c: string): number => paper.opened(f, [c]).size
    expect([many('book', '11'), many('up', '11'), many('corner', '21'), many('twice', '11'), many('thrice', '21')]).toEqual([2, 2, 2, 4, 8]) // prettier-ignore
    // on the slant it is one square, half to each side
    expect(many('corner', '33')).toBe(1)
    for (const f of paper.FOLDS) {
      const all = new Set(paper.folded(f).map(paper.key))
      expect(paper.ALL.every((p) => all.has(paper.key(paper.under(f, p))))).toBe(true)
      expect(paper.partly(f, ['11'], paper.CREASES[f].length)).toEqual(paper.opened(f, ['11']))
    }
  })

  it('CO-302, CO-305, CO-306: snips can be put back, run out, stay in when it is folded back, and are kept', () => {
    let p = paper.NEW
    for (const c of ['00', '11', '22']) p = paper.snip(p, c)
    expect(paper.snip(p, '33')).toBe(p)
    expect(paper.snip(p, '11').cut).toEqual(['00', '22'])
    expect(paper.snip(p, '70')).toBe(p)
    const open = paper.unfold(p)
    expect(paper.wrong(open).length).toBeGreaterThan(0)
    expect(paper.snip(open, '11')).toBe(open)
    expect(paper.refold(open)).toEqual(p)
    expect(paper.write(open)).toBe('0:book:00.11.22!')
    expect(paper.read('0:book:00.11.22!')).toEqual(open)
    expect(paper.choose(paper.choose(paper.fresh(1), 'book'), 'up').cut).toEqual([])
    for (const bad of ['', '0::', '0:up:', '1:twice:', '0:book:70', '0:book:00.00', '0:book:!', '77:book:']) expect(paper.read(bad), bad).toBeNull() // prettier-ignore
  })
})
