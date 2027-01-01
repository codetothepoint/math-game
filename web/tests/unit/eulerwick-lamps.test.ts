// Lamplighter up close (specs/games/w04-compass-point.md CO-101 to CO-107): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as lanes from '../../src/town-games/lamplighter/lanes.ts'
import type { Shape } from '../../src/town-games/fair.ts'
import { lieOf, nearest, type Room } from '../../src/town-games/lamplighter/lay.ts'
import { type Map, MAPS } from '../../src/town-games/lamplighter/maps.ts'
import * as lamps from '../../src/town-games/lamplighter/open.ts'
import { BAY, WIDE } from '../../src/town-games/lamplighter/pieces.ts'
import { walkedFrom } from './eulerwick-solve.ts'
import { type At, EACH, type Game, middle, POINTERS, pull, SHAPES, turn } from './fourfair-hand.ts'
import { holdUpClose, open, run, screen } from './up-close.ts'

const corner = (g: Game, i: number) => g.key(new RegExp(`^Circle ${String(i + 1)}(,|$)`))
const last = (g: Game) => lanes.read(g.wrote.at(-1) ?? '')
/** How many lamps are drawn lit, and what the card counts. */
const drawn = (g: Game) => ({
  lit: g.art.querySelectorAll('[data-lamp="lit"]').length,
  all: g.art.querySelectorAll('[data-lamp]').length,
  card: /Lamps lit:\s*(\d+) of (\d+)/.exec(g.art.textContent)?.slice(1).map(Number),
})
const way = (map: number) => {
  const found = walkedFrom(map).find((w) => w.way)
  if (!found?.way) throw new Error(`no way over map ${String(map)}`)
  return { start: found.start, way: found.way }
}
/** The corners of a way, one after another. */
function corners(map: number): number[] {
  const { start, way: all } = way(map)
  let w = lanes.setOut(lanes.fresh(map), start)
  for (const l of all) w = lanes.go(w, l)
  return lanes.corners(w)
}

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

describe('lamplighter, up close', () => {
  it.each(EACH)(
    'CO-101: in a window of %s taps on corners walk, light lamps, and finish',
    (size) => {
      screen.size = [...size]
      const g = open(lamps)
      expect(g.line()).toBe(true)
      expect(g.art.textContent).toContain('Each lane only once')
      expect(drawn(g)).toEqual({ lit: 0, all: 6, card: [0, 6] })
      const all = corners(0)
      all.slice(1).forEach((c, i) => {
        // one tap right after another: each counts, though he is still on his way
        g.tap(...middle(corner(g, c)))
        expect(last(g)?.way).toHaveLength(i + 1)
        if (i === 2) {
          run(2)
          expect(drawn(g)).toEqual({ lit: 3, all: 6, card: [3, 6] })
        }
      })
      expect(g.line()).toBe(false)
      expect(g.said()).toMatch(/^Every lamp is lit/)
      run(4)
      expect(g.played).toContain('star')
      expect(drawn(g)).toEqual({ lit: 6, all: 6, card: [6, 6] })
      g.tap(...middle(g.key('More lanes')))
      expect(g.wrote.at(-1)).toBe(lanes.write(lanes.fresh(1)))
      expect(drawn(g)).toEqual({ lit: 0, all: 12, card: [0, 12] })
    },
  )

  it.each(EACH)(
    'CO-102: in a window of %s a drag leads him along a lane, and on along the next',
    (size) => {
      screen.size = [...size]
      for (const type of POINTERS) {
        const g = open(lamps)
        const at = (i: number): At => middle(corner(g, i))
        const [a, b, c] = [at(0), at(2), at(3)]
        g.send('down', ...a, { pointerType: type })
        for (const [p, q] of [[a, b], [b, c]] as const) // prettier-ignore
        for (let i = 1; i <= 12; i++) g.send('move', p[0] + ((q[0] - p[0]) * i) / 12, p[1] + ((q[1] - p[1]) * i) / 12, { pointerType: type }) // prettier-ignore
        g.send('up', ...c, { pointerType: type })
        expect(last(g)?.way).toEqual([2, 3])
        // taken from his hat, and let go before half way, he goes back
        const wrote = g.wrote.length
        run(2)
        const [x, y] = at(3)
        const to = at(4)
        pull(g, [x, y - 30], [x + (to[0] - x) * 0.2, y + (to[1] - y) * 0.2], { type })
        run(2)
        expect(g.wrote).toHaveLength(wrote)
        // past half way he goes on to the end by himself
        pull(g, at(3), [x + (to[0] - x) * 0.72, y + (to[1] - y) * 0.72], { type })
        expect(last(g)?.way).toEqual([2, 3, 4])
        // cancelled, nothing has changed
        const back = g.wrote.length
        pull(g, at(4), [(at(4)[0] + b[0]) / 2, (at(4)[1] + b[1]) / 2], { type, end: 'cancel' })
        expect(g.wrote).toHaveLength(back)
        // back along the lane he came, its lamp goes out
        pull(g, at(4), at(3), { type })
        run(1)
        expect(last(g)?.way).toEqual([2, 3])
        expect(drawn(g).lit).toBe(2)
      }
    },
  )

  it.each(EACH)(
    'CO-102: in a window of %s a flick is a walk, and the lane is the one under the finger',
    (size) => {
      screen.size = [...size]
      // two lanes go from the island to the bank: a tap on the lamp of one takes that one
      for (const lane of [0, 1]) {
        const g = open(lamps, { kept: '5:0:' })
        const lamp = [...g.art.querySelectorAll('[data-lamp]')]
        expect(lamp).toHaveLength(8)
        const [left = 0, top = 0, wide = 1] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number) // prettier-ignore
        const dp = wide / size[0]
        // lamps are drawn from the top down: this lane's is the one beside the middle of its line
        const spots = lamp.map((l) => (/translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(l.getAttribute('transform') ?? '') ?? []).slice(1).map(Number)) // prettier-ignore
        const hits = spots.map(([x = 0, y = 0]): At => [(x - left) / dp, (y - top) / dp - 24])
        const took = hits.map((p) => {
          const h = open(lamps, { kept: '5:0:' })
          h.tap(...p)
          return last(h)?.way[0]
        })
        expect(took).toContain(lane)
      }
      const g = open(lamps)
      pull(g, middle(corner(g, 0)), middle(corner(g, 1)), { flick: 0 })
      expect(last(g)?.way).toEqual([0])
    },
  )

  it('CO-103: stuck is said softly, and Back a lane is there from the first lane on', () => {
    const g = open(lamps, { kept: '3:2:' })
    expect(g.key('Back a lane').node.hidden).toBe(true)
    for (const c of [3, 4, 5, 3]) corner(g, c).node.click()
    expect(g.said()).toContain('There is no new lane here. Go back a lane.')
    run(2)
    expect(g.art.textContent).toContain('Go back a lane')
    expect(g.art.textContent).toContain('Each lane only once')
    for (let i = 4; i > 0; i--) {
      expect(last(g)?.way).toHaveLength(i)
      g.tap(...middle(g.key('Back a lane')))
    }
    expect(g.wrote.at(-1)).toBe('3:2:')
    expect(g.art.textContent).not.toContain('Go back a lane')
    expect(g.key('Back a lane').node.hidden).toBe(true)
  })

  it('CO-104: where no start is given the player picks one, and can pick another', () => {
    const g = open(lamps, { kept: '2::' })
    expect(g.art.textContent).toContain('Tap a circle')
    g.tap(...middle(corner(g, 4)))
    expect(g.wrote.at(-1)).toBe('2:4:')
    g.tap(...middle(g.key('Pick another start')))
    expect(g.wrote.at(-1)).toBe('2::')
    expect(g.art.textContent).toContain('Tap a circle')
  })

  it('TG-04: a tap on a corner with no new lane to it only answers', () => {
    const g = open(lamps)
    g.tap(...middle(corner(g, 3)))
    expect(g.wrote).toEqual([])
    expect(g.played).toEqual(['tick'])
    expect(g.said()).toBe('No new lane goes from here to Circle 4.')
    expect(g.line()).toBe(true)
  })

  it('CO-104, TG-24: every map can be done with keys alone, and after the last the first comes round', () => {
    const g = open(lamps)
    MAPS.forEach((m, map) => {
      const names = ['The Lighthouse', 'Stained Glass', 'Road Crew', 'The Kite Shop', 'The Surveyor’s Tent', 'The Skate Ramp'] // prettier-ignore
      corners(map).slice(m.home === null ? 0 : 1).forEach((c) => (m.shops ? g.key(new RegExp(`^${names[c] ?? ''}`)) : corner(g, c)).node.click()) // prettier-ignore
      expect(g.said(), String(map)).toMatch(/^Every lamp is lit/)
      expect(g.key('More lanes').node.hidden).toBe(true)
      run(4)
      expect(drawn(g).lit).toBe(m.lanes.length)
      g.key('More lanes').node.click()
    })
    expect(g.wrote.at(-1)).toBe(lanes.write(lanes.NEW))
  })

  it.each(SHAPES)(
    'TG-24: in a window of %s by %s circles have a finger’s breadth to themselves',
    (...size) => {
      for (const [map, m] of MAPS.entries()) {
        screen.size = [...size]
        const g = open(lamps, { kept: lanes.write(lanes.fresh(map)) })
        const all = [...g.root.querySelectorAll('button')].filter((b) => !b.hidden).slice(0, m.corners.length) // prettier-ignore
        const at = all.map((b) => [...b.style.transform.matchAll(/-?[\d.]+/g)].map(Number))
        at.forEach(([x = 0, y = 0], i) => {
          for (const [u = 0, v = 0] of at.slice(i + 1)) expect(Math.hypot(u - x, v - y), String(map)).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
        g.game.stop()
      }
    },
  )

  it('TG-22, TG-26, TG-50: leaving on the way, or turning the window, keeps what counts; calm, he is there at once', () => {
    const g = open(lamps, { calm: true })
    corner(g, 2).node.click()
    run(0.1)
    expect(drawn(g).lit).toBe(1)
    const h = open(lamps)
    corner(h, 2).node.click()
    h.game.rest()
    expect(drawn(h).lit).toBe(1)
    const [a, b] = [middle(corner(h, 2)), middle(corner(h, 3))]
    h.send('down', ...a)
    h.send('move', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    turn(860, 400)
    h.send('up', ...b)
    expect(h.wrote).toEqual(['0:0:2'])
  })
})

holdUpClose([['Lamplighter', lamps]])
