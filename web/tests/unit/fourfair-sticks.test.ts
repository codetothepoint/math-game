// Three sticks up close (specs/games/w04-fairgrounds.md FF-201 to FF-206): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as three from '../../src/town-games/three-sticks/open.ts'
import * as sticks from '../../src/town-games/three-sticks/sticks.ts'
import {
  type At,
  each,
  EACH,
  FLICKS,
  type Game,
  middle,
  POINTERS,
  pull,
  share,
  turn,
} from './fourfair-hand.ts'
import { holdUpClose, open, run, screen } from './up-close.ts'

describe('three sticks, up close', () => {
  const stick = (g: Game, i: number) => g.key(new RegExp(`^Stick of ${['9', '3', '1'][i] ?? ''} `))
  const last = (g: Game) => sticks.read(g.wrote.at(-1) ?? '')
  /** Where a stick's middle would be, laid one way after what is on the ground already. */
  function placeOf(kept: string, i: number, way: 1 | -1): [number, number] {
    const r = sticks.lay(sticks.read(kept) ?? sticks.NEW, i, way)
    return middle(stick(open(three, { kept: sticks.write({ ...r, veg: 12 }) }), i))
  }

  it.each(EACH)(
    'FF-202: in a window of %s a stick goes with the finger from its first movement, from anywhere on it or near it',
    (size) => {
      screen.size = [...size]
      for (const [type, i] of [
        ['touch', 0],

        ['mouse', 2],
      ] as const) {
        // prettier-ignore
        const g = open(three)
        const k = stick(g, i)
        // by a corner, or a little outside it
        const from: At =
          i === 2 ? [k.x + k.w / 2 + 14, k.y + 3] : [k.x - k.w / 2 + 6, k.y - k.h / 2 - 12]
        const find = (): [number, number] => {
          const [, x = '0', y = '0'] = /translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(g.art.querySelector(`g[data-stick="${['9', '3', '1'][i] ?? ''}"]`)?.getAttribute('transform') ?? '') ?? [] // prettier-ignore
          return [Number(x), Number(y)]
        }
        const [vb = 1] = [Number(g.art.getAttribute('viewBox')?.split(' ')[2]) / size[0]]
        const before = find()
        g.send('down', ...from, { pointerType: type })
        g.send('move', from[0] + 3, from[1] - 4, { pointerType: type })
        expect(g.art.querySelectorAll('[stroke-dasharray="13 9"]').length).toBeGreaterThan(0)
        const after = find()
        expect(after[0] - before[0]).toBeCloseTo(3 * vb, 0)
        expect(after[1] - before[1]).toBeCloseTo(-4 * vb, 0)
        g.send('cancel', ...from)
      }
    },
  )

  it.each(EACH)(
    'FF-202, FF-203: in a window of %s it slides into the place it is nearest to, though let go 30 dp off, by a slow drag or a flick',
    (size) => {
      screen.size = [...size]
      const cases = [
        ['12:', 0, 1],
        ['12:', 2, 1],
        ['12:+9', 1, 1],
        ['12:+9', 1, -1],
        ['12:+9-3', 2, 1],
        ['12:+9-3', 2, -1],
      ] as const
      const places = new Map<string, [number, number]>()
      // how far off its place it is let go, on from it and down
      const offs = [[0, 0], [30, 0], [0, 30], [0, -30], [21, -21]] as const // prettier-ignore
      for (const [[kept, i, way], , [dx, dy], flick] of share(
        each(cases, POINTERS, offs, FLICKS),
        size,
      )) {
        // prettier-ignore
        const to = places.get(`${kept}${String(i)}${String(way)}`) ?? placeOf(kept, i, way)
        places.set(`${kept}${String(i)}${String(way)}`, to)
        const type = POINTERS[(i + (flick ?? 2)) % 2] ?? 'touch'
        const g = open(three, { kept })
        const how = { type, ...(flick !== undefined && { flick }) }
        pull(g, middle(stick(g, i)), [to[0] + way * dx, to[1] + dy], how)
        expect(last(g)?.laid.at(-1), `${kept} ${String([i, way, dx, dy, flick])} ${type}`).toEqual({ stick: i, way }) // prettier-ignore
        expect(g.played).toContain('blocks')
      }
    },
  )

  it.each(EACH)(
    'FF-202, FF-203: in a window of %s a stick goes back to the rack, and a cancelled touch leaves all as it was',
    (size) => {
      screen.size = [...size]
      const g = open(three, { kept: '12:+9-3' })
      const rack = middle(stick(open(three), 1))
      pull(g, middle(stick(g, 1)), rack)
      expect(g.wrote).toEqual(['12:+9'])
      pull(g, middle(stick(g, 0)), [size[0] / 2, size[1] / 2], { end: 'cancel' })
      expect(g.wrote).toEqual(['12:+9'])
      run(1)
      expect(stick(g, 0).node.getAttribute('aria-label')).toMatch(/on the ground, going on/)
      // from the rack to the rack
      pull(g, rack, [rack[0] + 20, rack[1] + 4])
      expect(g.wrote).toEqual(['12:+9'])
      // the window turned in the middle of a drag lets go of it as well
      g.send('down', ...middle(stick(g, 0)))
      g.send('move', size[0] / 2, size[1] / 2)
      turn(size[1], size[0])
      g.send('move', 10, 10)
      g.send('up', 10, 10)
      expect(g.wrote).toEqual(['12:+9'])
    },
  )

  it('FF-203: one in the middle goes to the end, or lies down again where it was', () => {
    screen.size = [927, 400]
    const g = open(three, { kept: '12:+9-3+1' })
    const from = middle(stick(g, 1))
    pull(g, from, [from[0] + 14, from[1] - 8])
    expect(g.wrote).toEqual([])
    pull(g, from, placeOf('12:+9+1', 1, -1))
    expect(g.wrote).toEqual(['12:+9+1-3'])
    // the first one off to the rack: what is left turns round where it would pass the start
    pull(g, middle(stick(g, 0)), middle(stick(open(three), 0)))
    expect(g.wrote.at(-1)).toBe('12:+1+3')
  })

  it.each([[[927, 400]], [[830, 830]], [[360, 780]]] as const)(
    'FF-202, FF-203: in a window of %s one that lay among the others keeps its place while it is held, and lies there again as it did',
    (size) => {
      screen.size = [...size]
      for (const [kept, i] of [
        ['12:+9-3', 0],
        ['12:+9-3+1', 1],
        ['12:+3+9-1', 1],
      ] as const) {
        const outlines = (g: Game) => [...g.art.querySelectorAll('[stroke-dasharray="13 9"]')].map((o) => o.parentElement?.getAttribute('transform')) // prettier-ignore
        const home = (g: Game) => g.art.querySelector(`g[data-stick="${['9', '3', '1'][i] ?? ''}"]`)?.getAttribute('transform') // prettier-ignore
        for (const [dx, dy] of [
          [0, 60],
          [0, -60],
          [60, 0],
          [-42, 42],
        ] as const) {
          const g = open(three, { kept })
          const [was, [x, y]] = [home(g), middle(stick(g, i))]
          g.send('down', x, y)
          for (let k = 1; k <= 6; k++) {
            g.send('move', x + (dx * k) / 6, y + (dy * k) / 6)
            run(0.05)
            expect(outlines(g), `${kept} ${String([dx, dy, k])}`).toContain(was)
          }
          for (let k = 5; k >= 0; k--) g.send('move', x + (dx * k) / 6 + 3, y + (dy * k) / 6 - 4)
          expect(outlines(g), kept).toEqual([was])
          g.send('up', x + 3, y - 4)
          expect(g.wrote, `${kept} ${String([dx, dy])}`).toEqual([])
          run(1)
          expect(home(g)).toBe(was)
        }
      }
    },
  )

  it.each(EACH)(
    'FF-203, FF-204: in a window of %s taps alone do it, up to the next one',
    (size) => {
      screen.size = [...size]
      const g = open(three)
      expect(g.line()).toBe(true)
      g.tap(...middle(stick(g, 1)))
      expect(g.wrote).toEqual(['0:+3'])
      expect(g.line()).toBe(false)
      expect(g.said()).toBe('The sticks reach 3 feet, short of the tip.')
      run(1)
      g.tap(...middle(stick(g, 2)))
      expect(g.said()).toBe('Right at the tip: 3 + 1 = 4 feet. The vegetable gets a ribbon.')
      run(3)
      expect(g.art.textContent).toContain('3 + 1 = 4 feet')
      expect(g.key('Next one').node.hidden).toBe(false)
      g.tap(...middle(g.key('Next one')))
      expect(g.wrote.at(-1)).toBe('1:')
      expect(g.said()).toBe('Another one. A giant cucumber. No stick is on the ground.')
    },
  )

  it.each(EACH)(
    'FF-204: in a window of %s the ribbon never hides a short vegetable: it is on the end of its tag',
    (size) => {
      screen.size = [...size]
      for (const kept of ['12:+1', '1:+3-1', '0:+3+1']) {
        const g = open(three, { kept })
        run(1)
        const ribbon = [...g.art.querySelectorAll('g[transform*="scale"]')].find((n) => n.querySelector(':scope > path[fill="#2a62a6"]')) // prettier-ignore
        const [, x = 0, y = 0, k = 0] = (/translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/.exec(ribbon?.getAttribute('transform') ?? '') ?? []).map(Number) // prettier-ignore
        const veg = g.art.querySelector('g[data-vegetable]')
        const [, from = 0] = (/translate\((-?[\d.]+)/.exec(veg?.getAttribute('transform') ?? '') ?? []).map(Number) // prettier-ignore
        const long = Number(veg?.getAttribute('data-vegetable'))
        // either off it, or no wider than half of it
        const wide = 42 * k
        expect(x - wide / 2 > from + long || wide < long / 2, `${kept} ${String([x, from, long, wide])}`).toBe(true) // prettier-ignore
        // and in the window, clear of the menu button
        const [left = 0, top = 0, w = 0] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number) // prettier-ignore
        expect(x + wide / 2).toBeLessThan(left + w)
        expect(y - wide / 2).toBeGreaterThan(top)
      }
    },
  )

  it('TG-24: every length can be done with keys alone', () => {
    const g = open(three)
    for (const [veg, long] of sticks.LENGTHS.entries()) {
      // tap by tap, the shortest way to the tip
      const seen = new Map<string, number[]>([[sticks.write({ veg, laid: [] }), []]])
      let way: number[] | null = null
      for (const [key, taps] of seen) {
        const r = sticks.read(key)
        if (!r) throw new Error(key)
        if (sticks.isDone(r)) {
          way = taps
          break
        }
        for (const i of [0, 1, 2]) {
          const to = sticks.write(sticks.tap(r, i))
          if (!seen.has(to)) seen.set(to, [...taps, i])
        }
      }
      for (const i of way ?? []) stick(g, i).node.click()
      expect(g.said(), String(long)).toMatch(/^Right at the tip/)
      run(2)
      g.key('Next one').node.click()
    }
    expect(g.wrote.at(-1)).toBe('0:')
  })

  it.each(EACH)(
    'FF-201, TG-29: in a window of %s everything has its name, and the sticks are high enough',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      share(
        sticks.LENGTHS.map((_, i) => i),
        size,
      ).forEach((veg) => {
        const g = open(three, { kept: `${String(veg)}:` })
        const words = [...g.art.querySelectorAll('text')].map((t) => t.textContent)
        expect(words).toEqual(expect.arrayContaining(['start', 'tip', '9 feet', '3 feet', `Giant ${['carrot', 'cucumber', 'leek'][veg % 3] ?? ''}`])) // prettier-ignore
        expect(words.join(' ')).toMatch(/1 ?foot/)
        for (const i of [0, 1, 2]) expect(stick(g, i).h).toBeGreaterThanOrEqual(52)
        // each as long as it says
        const foot = stick(g, 0).w / 9
        expect(stick(g, 1).w).toBeCloseTo(3 * foot, 0)
        const all = [0, 1, 2].map((i) => stick(g, i))
        for (const k of all) expect(k.x - k.w / 2 >= 0 && k.x + k.w / 2 <= size[0] && k.y + k.h / 2 <= size[1]).toBe(true) // prettier-ignore
      })
    },
  )

  it.each(EACH)(
    'FF-201: in a window of %s "start" is over its line, and the empty sand says what it is for until a stick lies there',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const word = (g: Game, text: string) => [...g.art.querySelectorAll('text')].filter((t) => t.textContent === text) // prettier-ignore
      const sand = (g: Game) => [...g.art.querySelectorAll('text')].filter((t) => /^(Lay the( sticks here)?|sticks here)$/.test(t.textContent)) // prettier-ignore
      share(
        sticks.LENGTHS.map((_, i) => i),
        size,
      ).forEach((veg) => {
        const g = open(three, { kept: `${String(veg)}:` })
        const all = sand(g)
        expect(all.length).toBeGreaterThan(0)
        // clear of the tip's line, and of the window's edge; a letter is less than half as wide as it is high
        const [left = 0, , wide = 0] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
        const tip = Number(word(g, 'tip')[0]?.getAttribute('x'))
        for (const t of all) {
          const x = Number(t.getAttribute('x'))
          const end = x + t.textContent.length * Number(t.getAttribute('font-size')) * 0.49
          if (veg !== sticks.LENGTHS.indexOf(1)) expect(end < tip - 8 || x > tip + 8, String(veg)).toBe(true) // prettier-ignore
          expect(end).toBeLessThan(left + wide)
        }
      })
      const g = open(three)
      const line = [...g.art.querySelectorAll('path')].map((p) => /^M([\d.]+) [\d.]+V[\d.]+$/.exec(p.getAttribute('d') ?? '')?.[1]).find(Boolean) // prettier-ignore
      expect(word(g, 'start')[0]?.getAttribute('x')).toBe(String(Number(line)))
      g.tap(...middle(stick(g, 0)))
      expect(sand(g)).toHaveLength(0)
      run(1)
      g.tap(...middle(stick(g, 0)))
      expect(sand(g).length).toBeGreaterThan(0)
    },
  )

  it.each(EACH)(
    'FF-202: in a window of %s each outline says which way it goes, over the stick in hand and side by side',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      for (const [kept, i, both] of [
        ['3:', 1, false],
        ['3:+9', 1, true],
        ['3:+9', 2, true],
        ['12:+9+3', 2, true],
        ['3:+1', 1, false],
      ] as const) {
        const g = open(three, { kept })
        const k = stick(g, i)
        g.send('down', k.x, k.y)
        g.send('move', k.x + 4, k.y - 6)
        const find = (w: string) => [...g.art.querySelectorAll('text')].filter((t) => t.textContent === w) // prettier-ignore
        const [on, back] = [find('forward'), find('back')]
        expect(on, kept).toHaveLength(1)
        expect(back, kept).toHaveLength(both ? 1 : 0)
        const held = g.art.querySelector(`g[data-stick="${['9', '3', '1'][i] ?? ''}"]`) as Element
        const [left = 0, , wide = 0] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
        for (const t of [...on, ...back]) {
          expect(held.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
          // the tag round it is inside the window
          const tag = t.previousElementSibling as Element
          const x = Number(tag.getAttribute('x'))
          expect(x).toBeGreaterThan(left)
          expect(x + Number(tag.getAttribute('width'))).toBeLessThan(left + wide)
        }
        const [a, b] = [on[0], back[0]].map((t) => t?.previousElementSibling)
        if (a && b) expect(Number(b.getAttribute('x')) + Number(b.getAttribute('width'))).toBeLessThan(Number(a.getAttribute('x'))) // prettier-ignore
        g.send('cancel', k.x, k.y)
        expect(find('forward')).toHaveLength(0)
      }
    },
  )

  it('TG-22, TG-26: leaving in the middle of its joy keeps it done', () => {
    const g = open(three, { kept: '0:+3' })
    stick(g, 2).node.click()
    g.game.rest()
    expect(g.wrote).toEqual(['0:+3+1'])
    expect(g.key('Next one').node.hidden).toBe(false)
  })
})

holdUpClose([['Three sticks', three]])
