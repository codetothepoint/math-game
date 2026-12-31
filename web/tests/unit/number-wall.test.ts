// specs/games/w04-cogsworth.md CG-1001 to CG-1010 up close: the wall of a hundred numbers under a finger and by key.
import { describe, expect, it, vi } from 'vitest'
import { TOWN_CLIPS } from '../../src/sound/town-clips.ts'
import * as part from '../../src/town-games/number-wall/open.ts'
import { cellOf, multiples, tone, tune, WITHIN } from '../../src/town-games/number-wall/wall.ts'
import { drawnToTheEdges, forget, moving, open, run, screen } from './up-close.ts'

const WINDOWS = [
  [927, 400],
  [830, 830],
  [400, 860],
  [360, 780],
  [1180, 820],
  [780, 360],
] as const
type Game = ReturnType<typeof open>
const ALL = Array.from({ length: 100 }, (_, i) => i + 1)
const groups = (g: Game) => [...g.art.children]
/** Everything that lies on the wall: the groups after the picture of it. */
const light = (g: Game): string =>
  groups(g)
    .slice(2)
    .map((e) => e.innerHTML)
    .join('')
/** The numbers that show a light, in order. */
const lit = (g: Game): number[] =>
  [...g.art.querySelectorAll('g[opacity][transform]')]
    .filter((e) => Number(e.getAttribute('opacity')) > 0 && e.querySelector('text'))
    .map((e) => Number(e.querySelector('text')?.textContent))
    .toSorted((a, b) => a - b)
const press = (g: Game, n: number): void => {
  g.key(String(n)).node.click()
}
const at = (g: Game, n: number): [number, number] => {
  const { x, y } = g.key(String(n))
  return [x, y]
}
/** Long enough for all of a number's lights to be on and none to be going. */
const ON = WITHIN + 1

describe('the number wall, up close', () => {
  it('CG-1002, CG-1003: every number lights its multiples and no other tile, and leaves the wall as it was', () => {
    screen.size = [927, 400]
    const g = open(part)
    const wall = groups(g)[0]?.innerHTML ?? ''
    for (const n of ALL) expect(wall).toContain(`>${String(n)}</text>`)
    for (const color of new Set(ALL.map(tone))) expect(wall).toContain(`fill="${color}"`)
    for (const n of ALL) {
      press(g, n)
      run(ON)
      expect(lit(g), String(n)).toEqual(multiples(n))
      // the tile's own color is in its light
      for (const e of g.art.querySelectorAll('g[opacity][transform]')) {
        const m = Number(e.querySelector('text')?.textContent)
        if (m) expect(e.innerHTML, String(m)).toContain(`fill="${tone(m)}"`)
      }
    }
    run(6)
    expect(light(g)).toBe('')
    expect(groups(g)[1]?.getAttribute('opacity')).toBe('0')
    expect(groups(g)[0]?.innerHTML).toBe(wall)
    expect(moving()).toBe(false)
  })

  it('CG-1002: they come one after another, from the number itself on', () => {
    const g = open(part)
    press(g, 7)
    const seen: number[] = []
    for (let i = 0; i < 150; i++) {
      run(0.02)
      const now = lit(g)
      expect(now).toEqual(multiples(7).slice(0, now.length))
      if (now.length !== seen.at(-1)) seen.push(now.length)
    }
    expect(seen).toEqual(multiples(7).map((_, i) => i + 1))
  })

  it('CG-1004: each sounds its note as it comes', () => {
    const g = open(part)
    press(g, 7)
    run(ON)
    const notes = g.steps.filter((_, i) => g.played[i] === 'stone')
    expect(notes).toEqual(tune(7).map((t) => t.note))
    for (const s of g.played) expect(Object.keys(TOWN_CLIPS)).toContain(s)
  })

  it('CG-1007: another number starts over from there, in the middle too; the same one lights the rest at once, and then does it again', () => {
    const g = open(part)
    g.tap(...at(g, 7))
    run(1)
    expect(lit(g).length).toBeLessThan(10)
    g.tap(...at(g, 9))
    run(0.1)
    expect(lit(g)).toEqual([9])
    run(0.3)
    g.tap(...at(g, 9))
    run(0.4)
    expect(lit(g)).toEqual(multiples(9))
    g.tap(...at(g, 9))
    run(0.1)
    expect(lit(g)).toEqual([9])
    run(8)
    expect(lit(g)).toEqual([])
    expect(g.wrote).toEqual(['7', '9'])
  })

  it('CG-1005: one over 50 rings like a bell and rings of light go out, a prime has sparks, and 1 a sun', () => {
    const g = open(part)
    const count = (what: string): number => light(g).split(what).length - 1
    press(g, 52)
    run(0.5)
    expect(g.played).toContain('bell')
    expect(count('<ellipse')).toBeGreaterThan(1)
    const plain = count('<path')
    press(g, 53)
    run(0.5)
    expect(count('<path')).toBeGreaterThan(plain + 4)
    press(g, 14)
    run(0.5)
    expect(count('<ellipse')).toBe(0)
    // after 1 has gone, the rings are round the tile that rings, and can be seen
    press(g, 1)
    run(8)
    press(g, 52)
    run(0.5)
    const rings = g.art.querySelector('ellipse[stroke="#fff0a0"]')
    expect(rings?.getAttribute('cx')).toBe('150')
    expect(rings?.closest('[transform], [opacity="0.00"]')).toBeNull()
    press(g, 1)
    run(ON)
    // its own tile is drawn last, before its sun
    const all = [...g.art.querySelectorAll('text')]
    expect(all.at(-1)?.textContent).toBe('1')
    press(g, 2)
    run(ON)
    expect(lit(g)).toEqual(multiples(2))
  })

  it.each(WINDOWS.map((w) => [w]))(
    'CG-1001, CG-1006: in a window of %s all of it shows, and a finger gets the tile nearest to it',
    (size) => {
      screen.size = [...size]
      const [w, h] = size
      const g = open(part)
      const [[x1, y1], [x2, y2]] = [at(g, 1), at(g, 100)]
      const tile = (x2 - x1) / 9
      expect((y2 - y1) / 9).toBeCloseTo(tile, 0)
      // as big as the window lets it be, whole, and clear of the two buttons in the corners
      expect(tile * 10).toBeGreaterThan(Math.min(w, h) - 80)
      for (const [x, y] of [
        [x1, y1],
        [x2, y2],
      ] as const) {
        // prettier-ignore
        expect(Math.min(x, w - x)).toBeGreaterThan(tile / 2 + 5)
        expect(Math.min(y, h - y)).toBeGreaterThan(tile / 2 + 5)
      }
      expect(x1 - tile / 2 > 58 || y1 - tile / 2 > 58).toBe(true)
      expect(tile * 0.4).toBeGreaterThan(13) // its number
      for (const [dx, dy] of [
        [0, 0],
        [0.45, 0.45],
        [-0.45, 0.4],
        [0.4, -0.45],
      ] as const)
        // prettier-ignore
        for (const n of [1, 10, 34, 47, 78, 91, 100]) {
          const [column, row] = cellOf(n)
          g.tap(x1 + (column + dx) * tile, y1 + (row + dy) * tile)
          expect(g.wrote.at(-1), `${String(n)}, ${String(dx)}`).toBe(String(n))
        }
    },
  )

  it.each(WINDOWS.map((w) => [w]))(
    'CG-1006: in a window of %s the tile under a finger is raised, larger, clear of it and whole on the window',
    (size) => {
      screen.size = [...size]
      const g = open(part)
      const hand = groups(g).at(-1)
      const box = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
      const [left = 0, top = 0, wide = 1] = box
      const scale = size[0] / wide
      for (const n of ALL) {
        const [x, y] = at(g, n)
        g.send('down', x, y)
        const up = hand?.querySelector('g')
        expect(up?.querySelector('text')?.textContent).toBe(String(n))
        const [a = 0, b = 0, k = 0] = (up?.getAttribute('transform') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [] // prettier-ignore
        const [px, py, half] = [(a - left) * scale, (b - top) * scale, k * 50 * scale]
        expect(half * 2, String(n)).toBeGreaterThan(65)
        expect(Math.hypot(px - x, py - y) - half, String(n)).toBeGreaterThan(18)
        expect(Math.min(px, size[0] - px, py, size[1] - py) - half, String(n)).toBeGreaterThan(0)
        g.send('cancel', x, y)
        expect(hand?.innerHTML).toBe('')
      }
      expect(g.wrote).toEqual([])
    },
  )

  it('CG-1006: sliding goes from tile to tile, letting go lights the last, and sliding off the wall lights none', () => {
    screen.size = [927, 400]
    const g = open(part)
    g.drag(at(g, 12), at(g, 34))
    expect(g.wrote).toEqual(['34'])
    expect(g.said()).toBe('34 and 68')
    g.drag(at(g, 12), [20, 200])
    expect(g.wrote).toEqual(['34'])
    g.tap(40, 200)
    expect(g.wrote).toEqual(['34'])
    // the window turned in the middle lets it down
    g.send('down', ...at(g, 5))
    screen.size = [400, 860]
    dispatchEvent(new Event('resize'))
    g.send('up', ...at(g, 5))
    expect(g.wrote).toEqual(['34'])
    expect(groups(g).at(-1)?.innerHTML).toBe('')
  })

  it('CG-1006: a finger that hardly moves lights the tile that is up, though it is over the next one by now', () => {
    screen.size = [360, 780]
    const g = open(part)
    const [x, y] = at(g, 45)
    g.send('down', x + 15, y)
    g.send('move', x + 21, y)
    expect(groups(g).at(-1)?.querySelector('g text')?.textContent).toBe('45')
    g.send('up', x + 21, y)
    expect(g.wrote).toEqual(['45'])
  })

  it.each([
    [
      [927, 400],
      [0, 40, 24, 40],
    ],
    [
      [830, 830],
      [48, 0, 24, 0],
    ],
    [
      [400, 860],
      [48, 0, 24, 0],
    ],
    [
      [360, 780],
      [40, 0, 24, 0],
    ],
    [
      [1180, 820],
      [30, 0, 20, 0],
    ],
    [
      [568, 320],
      [0, 40, 20, 40],
    ],
  ] as const)(
    'CG-1006, GF-31: in a window of %s with cutouts of %s the wall is clear of them, and so is a raised tile, and of the two buttons',
    ([w, h], [top, right, bottom, left]) => {
      screen.size = [w, h]
      const real = getComputedStyle
      vi.stubGlobal(
        'getComputedStyle',
        (e: Element) =>
        e.id === 'safe' ? { top: `${String(top)}px`, right: `${String(right)}px`, bottom: `${String(bottom)}px`, left: `${String(left)}px` } : real(e), // prettier-ignore
      )
      const g = open(part)
      const [x0 = 0, y0 = 0, wide = 1] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number) // prettier-ignore
      const s = w / wide
      expect(-x0 * s - left).toBeGreaterThan(5)
      expect(-y0 * s - top).toBeGreaterThan(5)
      expect(w - right - (1000 - x0) * s).toBeGreaterThan(5)
      expect(h - bottom - (1000 - y0) * s).toBeGreaterThan(5)
      for (const n of ALL) {
        const [column, row] = cellOf(n)
        const [fx, fy] = [((column + 0.5) * 100 - x0) * s, ((row + 0.5) * 100 - y0) * s]
        g.send('down', fx, fy)
        const [a = 0, b = 0, k = 0] = (groups(g).at(-1)?.querySelector('g')?.getAttribute('transform') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [] // prettier-ignore
        const [px, py, half] = [(a - x0) * s, (b - y0) * s, k * 53 * s]
        expect(py - half, String(n)).toBeGreaterThanOrEqual(top)
        expect(px - half, String(n)).toBeGreaterThanOrEqual(left)
        expect(px + half, String(n)).toBeLessThanOrEqual(w - right)
        expect(Math.hypot(px - fx, py - fy) - half, String(n)).toBeGreaterThan(14)
        if (py - half < top + 56) {
          expect(px - half, String(n)).toBeGreaterThan(left + 56)
          expect(px + half, String(n)).toBeLessThan(w - right - 56)
        }
        g.send('cancel', fx, fy)
      }
    },
  )

  it('CG-1008: Enter held down lights it once, and a shortcut with an arrow is left to the browser', () => {
    const g = open(part)
    const { node } = g.key('53')
    const send = (init: KeyboardEventInit): boolean =>
      node.dispatchEvent(new KeyboardEvent('keydown', { cancelable: true, bubbles: true, ...init }))
    expect(send({ key: 'Enter' })).toBe(true)
    expect(send({ key: 'Enter', repeat: true })).toBe(false)
    expect(send({ key: 'ArrowLeft', altKey: true })).toBe(true)
    expect(send({ key: 'ArrowLeft' })).toBe(false)
  })

  it('CG-1008, TG-24: a hundred keys by their numbers, the arrows go along the wall, and what lit is said', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(part)
      const keys = [...g.root.querySelectorAll('button')]
      expect(keys.map((k) => k.getAttribute('aria-label'))).toEqual(ALL.map(String))
      for (const n of ALL) {
        const k = g.key(String(n))
        expect(Math.min(k.w, k.h)).toBeGreaterThanOrEqual(48)
        expect(k.x - k.w / 2 >= 0 && k.y - k.h / 2 >= 0).toBe(true)
        expect(k.x + k.w / 2 <= size[0] && k.y + k.h / 2 <= size[1]).toBe(true)
      }
    }
    const g = open(part)
    const go = (key: string): string | null => {
      g.root.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      return g.root.activeElement?.getAttribute('aria-label') ?? null
    }
    g.key('7').node.focus()
    expect(['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowRight'].map(go)).toEqual(['17', '16', '6', '6', '7']) // prettier-ignore
    press(g, 7)
    expect(g.said()).toBe('7, 14, 21 and on to 98')
    press(g, 53)
    expect(g.said()).toBe('53, and no other')
  })

  it('CG-1009, TG-50: under reduce motion all of them come on at once, go at once, and nothing moves meanwhile', () => {
    const g = open(part, { calm: true })
    run(1)
    expect(moving()).toBe(false)
    for (const n of [7, 1, 53, 2]) {
      press(g, n)
      run(0.02)
      expect(lit(g), String(n)).toEqual(multiples(n))
      const still = light(g)
      run(2)
      expect(light(g)).toBe(still)
      run(3)
      expect(light(g)).toBe('')
    }
    expect(moving()).toBe(false)
  })

  it('CG-1001: until the first touch a tile hops now and then, and after it none does', () => {
    const g = open(part)
    const seen = new Set<string>()
    for (let i = 0; i < 300; i++) {
      run(0.02)
      seen.add(light(g).length ? (g.art.querySelectorAll('text')[100]?.textContent ?? '') : '')
    }
    expect(seen.size).toBeGreaterThan(3)
    g.send('down', 3, 400)
    g.send('up', 3, 400)
    press(g, 60)
    run(8)
    expect(light(g)).toBe('')
    expect(moving()).toBe(false)
  })

  it('CG-1010, TG-31: it keeps the number, once; what can’t be read is set aside', () => {
    const g = open(part, { kept: '7' })
    expect(g.aside).toEqual([])
    press(g, 7)
    run(8)
    press(g, 7)
    expect(g.wrote).toEqual([])
    press(g, 8)
    expect(g.wrote).toEqual(['8'])
    const h = open(part, { kept: '101' })
    expect(h.aside).toEqual(['101'])
    press(h, 3)
    expect(h.wrote).toEqual(['3'])
  })

  it('TG-22: behind the menu nothing waits half lit', () => {
    const g = open(part)
    press(g, 7)
    run(0.2)
    const before = g.played.length
    g.game.rest?.()
    run(0.4)
    expect(g.played).toHaveLength(before) // behind the menu it is quiet
    expect(lit(g)).toEqual(multiples(7))
  })

  it('TG-28, GF-30: it is drawn right to the edges in every window shape', () => {
    drawnToTheEdges(part)
    forget()
  })
})
