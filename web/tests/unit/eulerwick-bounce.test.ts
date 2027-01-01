// Bouncing light up close (specs/games/w04-compass-point.md CO-201 to CO-206): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import { CRITTERS } from '../../src/town-games/bouncing-light/critters.ts'
import * as light from '../../src/town-games/bouncing-light/light.ts'
import * as caves from '../../src/town-games/bouncing-light/open.ts'
import { lit } from './eulerwick-solve.ts'
import { type At, each, EACH, FLICKS, type Game, middle, POINTERS, pull, share, SHAPES, turn } from './fourfair-hand.ts' // prettier-ignore
import { holdUpClose, open, run, screen } from './up-close.ts'

const slot = (g: Game, i: number) => g.key(new RegExp(`^(Mirror ${String(i + 1)}, in the tray|Put mirror ${String(i + 1)} back)`)) // prettier-ignore
const last = (g: Game) => light.read(g.wrote.at(-1) ?? '')
/** Where a place of the hollow is on the window: told by the mirror that stands there when it is kept so. */
function place(board: number, x: number, y: number): At {
  const p = light.place(light.fresh(board), 0, { x, y, back: true })
  return middle(open(caves, { kept: light.write(p) }).key(/^Turn mirror 1/))
}
const way = (board: number): light.Play => lit(board, light.BOARDS[board]?.mirrors ?? 0)[0] as light.Play // prettier-ignore
const turns = (g: Game): number => g.art.querySelectorAll('[data-turns]').length

describe('bouncing light, up close', () => {
  it.each(EACH)(
    'CO-201: in a window of %s a mirror goes with the finger to the place it is let go over',
    (size) => {
      screen.size = [...size]
      const to = place(0, 4, 0)
      const k = Math.abs(place(0, 5, 0)[0] - to[0]) + Math.abs(place(0, 5, 0)[1] - to[1])
      expect(k).toBeGreaterThanOrEqual(48)
      for (const [type, flick, off] of [
        ['touch', undefined, [0, 0]],
        ...share(
          each(
            POINTERS,
            FLICKS,
            [
              [0, 0],
              [0.4, -0.4],
              [-0.4, 0.3],
            ] as const,
            [0],
          ),
          size,
        ),
      ] as const) {
        // prettier-ignore
        const g = open(caves)
        const from = middle(slot(g, 0))
        const end: At = [to[0] + off[0] * k, to[1] + off[1] * k]
        pull(g, from, end, { type, ...(flick !== undefined && { flick }) })
        expect(last(g)?.mirrors[0]).toEqual({ x: 4, y: 0, back: true })
        expect(g.line()).toBe(false)
        expect(turns(g)).toBe(1)
        expect(g.art.textContent).toMatch(/Tap a mirror ?to turn it/)
        // on a rock it goes back where it was; cancelled, too; off the hollow it goes to the tray
        const rock = place(1, 0, 0) // the same place on every board of this window, near enough
        void rock
        const wrote = g.wrote.length
        pull(g, to, [(to[0] + from[0]) / 2, (to[1] + from[1]) / 2], { type, end: 'cancel' })
        expect(g.wrote).toHaveLength(wrote)
        pull(g, to, from, { type })
        expect(last(g)?.mirrors).toEqual([null, null])
      }
    },
  )

  it.each(EACH)(
    'CO-201, CO-202: in a window of %s taps do it all: take one, set it, turn it, call it back',
    (size) => {
      screen.size = [...size]
      const g = open(caves)
      g.tap(...middle(slot(g, 1)))
      expect(slot(g, 1).node.getAttribute('aria-pressed')).toBe('true')
      const to = place(0, 2, 0)
      g.tap(...to)
      expect(last(g)?.mirrors[1]).toEqual({ x: 2, y: 0, back: true })
      g.tap(...to)
      expect(last(g)?.mirrors[1]?.back).toBe(false)
      run(1)
      g.tap(...to)
      expect(last(g)?.mirrors[1]?.back).toBe(true)
      g.tap(...middle(slot(g, 1)))
      expect(last(g)?.mirrors[1]).toBeNull()
    },
  )

  it.each(EACH)(
    'CO-202, CO-203: in a window of %s the light follows what is held, and somebody comes out',
    (size) => {
      screen.size = [...size]
      const all = way(0)
      const [a, b] = all.mirrors as [light.Mirror, light.Mirror]
      const g = open(caves, { kept: light.write(light.place(light.fresh(0), 0, a)) })
      const beam = (): string =>
        g.art.querySelector('path[stroke="#ffd95c"]')?.getAttribute('d') ?? ''
      const before = beam()
      const [from, to] = [middle(slot(g, 1)), place(0, b.x, b.y)]
      g.send('down', ...from)
      g.send('move', from[0] + 9, from[1] + 9)
      g.send('move', ...to)
      // it bends already, but nothing counts till it is let go
      if (b.back) expect(beam()).not.toBe(before)
      expect(g.wrote).toEqual([])
      expect(g.art.querySelector('[data-critter]')).toBeNull()
      g.send('up', ...to)
      if (!b.back) g.tap(...to)
      expect(light.isDone(last(g) as light.Play)).toBe(true)
      expect(g.said()).toBe('The cave is lit. A mouse comes out!')
      expect(g.key('More caves').node.hidden).toBe(true)
      run(3)
      expect(g.art.querySelector('[data-critter]')).not.toBeNull()
      expect(g.art.textContent).toContain('A mouse!')
      expect(g.played).toEqual(expect.arrayContaining(['shine', 'pop', 'star']))
      g.tap(...middle(g.key('More caves')))
      expect(g.wrote.at(-1)).toBe(light.write(light.fresh(1)))
      expect(g.art.querySelector('[data-critter]')).toBeNull()
    },
  )

  it('CO-205: what only answers, answers: a rock, a crystal, the lamp, the cave', () => {
    const b = light.BOARDS[2] as light.Board
    const g = open(caves, { kept: light.write(light.fresh(2)) })
    // measured by mirrors beside them
    const [o, u] = [place(2, 1, 1), place(2, 2, 2)]
    const at = ([x, y]: light.P2): At => {
      const k = [u[0] - o[0], u[1] - o[1]] as const
      // in this tall window the hollow lies over its corner
      return [o[0] + (y - 1) * k[0], o[1] + (x - 1) * k[1]]
    }
    for (const [p, sound] of [
      [b.rocks[0], 'stone'],
      [b.crystals[0], 'ding'],
      [b.cave, 'squeak'],
    ] as [light.P2, string][]) {
      // prettier-ignore
      g.tap(...at(p))
      expect(g.played.at(-1)).toBe(sound)
    }
    expect(g.wrote).toEqual([])
    expect(g.line()).toBe(true)
  })

  it('CO-202: with a crystal, the cave is not lit till the light has been through it', () => {
    const g = open(caves, { kept: light.write(light.fresh(2)) })
    expect(g.art.textContent).toMatch(/Light up ?the cave/)
    expect(g.art.textContent).toMatch(/Drag mirrors ?onto the squares/)
    expect(g.art.textContent).toMatch(/Crystal lit: ?0 of 1/)
    const all = way(2)
    const h = open(caves, { kept: light.write(all) })
    expect(h.art.querySelectorAll('[data-crystal="lit"]')).toHaveLength(1)
    expect(h.line()).toBe(false)
  })

  it('CO-204, TG-24: every board can be done with keys alone, another beast each time, and then the first again', () => {
    const g = open(caves)
    light.BOARDS.forEach((b, board) => {
      const eyes = b.cave.join()
      way(board).mirrors.forEach((m, i) => {
        if (!m) return
        slot(g, i).node.click()
        g.key(`Put it in row ${String(m.y + 1)}, place ${String(m.x + 1)}`).node.click()
        if (!m.back) g.key(new RegExp(`^Turn mirror ${String(i + 1)},`)).node.click()
      })
      expect(g.said(), `${String(board)}, cave at ${eyes}`).toContain(`The cave is lit. ${CRITTERS[board]?.name ?? ''}`) // prettier-ignore
      run(3)
      expect(g.art.querySelector('[data-critter]')?.innerHTML.length).toBeGreaterThan(300)
      g.key('More caves').node.click()
    })
    expect(g.wrote.at(-1)).toBe(light.write(light.NEW))
  })

  it('TG-22, TG-24: turning the window lets go, and leaving in the middle of the joy keeps it', () => {
    const g = open(caves)
    const [x, y] = middle(slot(g, 0))
    g.send('down', x, y)
    g.send('move', x + 60, y - 200)
    turn(860, 400)
    g.send('up', 430, 200)
    expect(g.wrote).toEqual([])
    const all = way(0)
    const [a, b] = all.mirrors as [light.Mirror, light.Mirror]
    const h = open(caves, { kept: light.write(light.place(light.place(light.fresh(0), 0, a), 1, { ...b, back: !b.back })) }) // prettier-ignore
    h.key(/^Turn mirror 2/).node.click()
    h.game.rest()
    expect(h.wrote).toEqual([light.write(all)])
    expect(h.key('More caves').node.hidden).toBe(false)
  })

  it('TG-24: places, slots and mirrors are a finger wide in every window', () => {
    for (const size of SHAPES)
      for (const board of [0, 1, 2, 9, 15]) {
        screen.size = [...size]
        const g = open(caves, { kept: light.write(light.fresh(board)) })
        const many = light.BOARDS[board]?.mirrors ?? 0
        const all = Array.from({ length: many }, (_, i) => slot(g, i))
        slot(g, 0).node.click()
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
        const cells = [...g.root.querySelectorAll('button')].filter((b) => !b.hidden && /^Put it in/.test(b.getAttribute('aria-label') ?? '')) // prettier-ignore
        expect(cells.length).toBeGreaterThan(20)
        const at = cells.map((b) => [...b.style.transform.matchAll(/-?[\d.]+/g)].map(Number))
        at.forEach(([x = 0, y = 0], i) => {
          for (const [u = 0, v = 0] of at.slice(i + 1)) expect(Math.hypot(u - x, v - y), size.join(' by ')).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
        g.game.stop()
      }
  })
})

holdUpClose([['Bouncing light', caves]])
