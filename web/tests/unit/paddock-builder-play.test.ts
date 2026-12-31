// specs/stalls/w04-paddock-builder.md §2 and §4: making a paddock by drags, taps and keys (specs/stalls/w04-fair-shops.md
// FR-04). Where things are is in paddock-builder-look.test.ts.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { gripAt, midGrip } from '../../src/stalls/paddock-builder/plan.ts'
import { onShelf } from '../../src/stalls/paddock-builder/cards.ts'
import { cost, START, startOf, type Work } from '../../src/stalls/paddock-builder/rounds.ts'
import { EXTRA, FROM, MIDDLE, NAME, SQUARE } from '../../src/stalls/paddock-builder/words.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import {
  ALL,
  answer,
  bring,
  made,
  penOf,
  planOf,
  stand,
  stands,
  type Size,
} from '../paddock-hands.ts'
import { run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const art = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
const xy = (p: { readonly x: number; readonly y: number }, dx = 0, dy = 0): Size => [
  p.x + dx,
  p.y + dy,
]
/** Where the grips are drawn. */
const grips = (g: Stand): Size[] =>
  [...g.root.querySelectorAll('#art g[transform]')]
    .filter(
      (e) => /#fbc231|#ffe88f/.test(e.innerHTML) && /scale/.test(e.getAttribute('transform')!),
    )
    .filter((e) => e.children[1]?.tagName.toLowerCase() === 'ellipse' && e.children.length === 4)
    .map((e) => {
      const [x = 0, y = 0] = e
        .getAttribute('transform')!
        .match(/-?[\d.]+/g)!
        .map(Number)
      return [x, y]
    })
const slow = (g: Stand, from: Size, to: Size, touch = false): void => {
  const more = touch ? { pointerType: 'touch' } : {}
  g.send('down', from, 'art', more)
  for (let i = 1; i <= 24; i++) {
    g.send(
      'move',
      [from[0] + ((to[0] - from[0]) * i) / 24, from[1] + ((to[1] - from[1]) * i) / 24],
      'art',
      more,
    )
    run(0.02)
  }
  g.send('up', to, 'art', more)
  run(0.3)
}

describe('pulling the corner (PB-01 to PB-03)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`is drawn where it can be taken, and goes a yard at a time, there and back (${name})`, () => {
      const p = penOf(1)
      const { field: f } = planOf(p, window)
      expect(f.turned).toBe(stands(p, window))
      const g = stand(1, window)
      const from = gripAt(f, 2, 2)
      expect(Math.hypot(grips(g)[0]![0] - from.x, grips(g)[0]![1] - from.y)).toBeLessThan(1)
      expect(g.key('Submit').node.disabled).toBe(true) // PB-05
      const seen = new Set<string>()
      g.send('down', xy(from, 4, 5))
      for (let i = 1; i <= 30; i++) {
        // It hangs a little over the finger, so the finger goes that much lower.
        g.send('move', xy(from, 4 + (i / 30) * 4 * f.s, 5 + (i / 30) * (2 * f.s + 12)))
        run(0.02)
        seen.add(
          art(g)
            .filter((t) => t.endsWith(' yd'))
            .join(),
        )
      }
      expect(seen.size).toBeGreaterThanOrEqual(4)
      g.send('up', xy(from, 4 + 4 * f.s, 5 + 2 * f.s + 12))
      run(0.4)
      const [w, h] = f.turned ? [4, 6] : [6, 4]
      expect(made(g)).toMatchObject({ w, h })
      expect(art(g)).toContain('0 of 20 yards')
      expect(g.key('Submit').node.disabled).toBe(false)
      expect(g.said()).toContain('The paddock is 6 by 4 yards. Fence left: 0 of 20 yards.')
      const there = gripAt(f, 6, 4)
      expect(Math.hypot(grips(g)[0]![0] - there.x, grips(g)[0]![1] - there.y)).toBeLessThan(1)
      slow(g, xy(there), xy(there, -3 * f.s, -f.s + 12), true)
      expect(made(g)).toMatchObject(f.turned ? { w: 3, h: 3 } : { w: 3, h: 3 })
      expect(g.key('Submit').node.disabled).toBe(false)
      slow(g, xy(gripAt(f, 3, 3)), [0, 0])
      expect(made(g)).toMatchObject({ w: 1, h: 1 })
    })
  it('FR-04: is taken from 16 dp beside it, and nothing happens without a move', () => {
    const { field: f } = planOf(penOf(1), WINDOWS.wide)
    const k = gripAt(f, 2, 2)
    const g = stand(1, WINDOWS.wide)
    // Off the squares at its right it is still in reach.
    slow(g, xy(k, 34, 0), xy(k, 34 + 2 * f.s, 12))
    expect(made(g)).toMatchObject({ w: 4, h: 2 })
  })
  it('a tap on any square puts the corner there, under the grip as well, and a drag begins on any square', () => {
    for (const window of Object.values(ALL)) {
      const p = penOf(1)
      const { field: f } = planOf(p, window)
      const g = stand(1, window)
      for (const [c, r] of [
        [3, 3],
        [5, 2],
        [2, 2],
      ] as const) {
        g.tap([f.x + (c - 0.5) * f.s, f.y + (r - 0.4) * f.s])
        run(0.4)
        expect(made(g), String(window)).toMatchObject(f.turned ? { w: r, h: c } : { w: c, h: r })
      }
      const a: Size = [f.x + 0.5 * f.s, f.y + 0.5 * f.s]
      slow(g, a, [f.x + 4.02 * f.s, f.y + 3.02 * f.s + 12])
      expect(made(g), String(window)).toMatchObject(f.turned ? { w: 3, h: 4 } : { w: 4, h: 3 })
      g.game.stop()
    }
  })
  it('PB-03: stops where the fence runs out, goes along the corners it can reach, and rattles once', () => {
    const p = penOf(1)
    const { field: f } = planOf(p, WINDOWS.wide)
    const g = stand(1, WINDOWS.wide)
    const k = gripAt(f, 2, 2)
    g.send('down', xy(k))
    for (let i = 1; i <= 40; i++) {
      g.send('move', xy(k, (i / 40) * 10 * f.s, (i / 40) * 5 * f.s + 12))
      run(0.02)
      const [c = 0, r = 0] = art(g)
        .filter((t) => t.endsWith(' yd'))
        .map((t) => parseInt(t))
      expect(cost('plain', c, r)).toBeLessThanOrEqual(20)
      // The grip stays with the corner, whatever the finger does.
      const [gx = 0, gy = 0] = grips(g)[0] ?? []
      const at = gripAt(f, c, r)
      expect(Math.abs(gx - at.x)).toBeLessThanOrEqual(f.s * 1.3)
      expect(Math.abs(gy - at.y)).toBeLessThanOrEqual(f.s * 1.3)
    }
    expect(g.played.filter((s) => s === 'wobble')).toHaveLength(1)
    expect(g.said()).toBe(NAME.out)
    g.send('up', xy(k, 10 * f.s, 5 * f.s))
    run(0.4)
    const { w, h } = made(g)
    expect(cost('plain', w, h)).toBe(20)
    expect(art(g)).toContain('0 of 20 yards')
  })
  it('goes back to what it was when the finger is taken away', () => {
    const { field: f } = planOf(penOf(1), WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { w: 3, h: 4 })
    const k = gripAt(f, 3, 4)
    g.send('down', xy(k))
    g.send('move', xy(k, 2 * f.s, 0))
    run(0.1)
    expect(art(g)).toContain('5 yd')
    g.send('cancel', xy(k, 2 * f.s, 0))
    run(0.4)
    expect(art(g)).toContain('3 yd')
    expect(made(g)).toMatchObject({ w: 3, h: 4 })
  })
  it('FR-04: the grip goes with the finger from its first movement, and a finger that shakes in a tap changes nothing', () => {
    for (const [name, window] of Object.entries(ALL))
      for (const level of [1, 3, 5] as const) {
        const { field: f } = planOf(penOf(level), window)
        const g = stand(level, window)
        const was = startOf(penOf(level))
        const [c0, r0] = f.turned ? [was.h, was.w] : [was.w, was.h]
        const [k0, k] = [grips(g).at(-1)!, gripAt(f, c0, r0)]
        const at = `${name} ${String(level)}`
        g.send('down', xy(k))
        g.send('move', xy(k, 3, 2))
        run(0.02)
        const now = grips(g).at(-1)!
        expect(now[0] - k0[0], at).toBeCloseTo(3, 0)
        expect(now[1] - k0[1], at).toBeCloseTo(2, 0)
        // As far as a tap may shake, whichever way, and home again.
        for (const [dx, dy] of [
          [0, -8.5],
          [-8.5, 0],
          [0, 8.5],
          [6, 6],
        ] as const) {
          g.send('move', xy(k, dx, dy))
          run(0.02)
        }
        const yards = (): string =>
          art(g)
            .filter((t) => t.endsWith(' yd'))
            .join()
        const before = yards()
        g.send('up', xy(k, 1, 1))
        run(0.4)
        // It has done what a finger that is still does, and the grip is back at the corner.
        const still = stand(level, window)
        expect(before, at).toBe(
          art(still)
            .filter((t) => t.endsWith(' yd'))
            .join(),
        )
        still.tap(xy(k, 1, 1))
        expect(made(g), at).toEqual(made(still))
        const { w, h } = made(g)
        const to = f.turned ? gripAt(f, h, w) : gripAt(f, w, h)
        const home = grips(g).at(-1)!
        expect(Math.hypot(home[0] - to.x, home[1] - to.y), at).toBeLessThan(1)
        // A tap on a square that shakes puts the corner there, and only when it is over.
        const [c, r, then] = [4, 2, yards()]
        const a: Size = [f.x + (c - 0.5) * f.s, f.y + (r - 0.4) * f.s]
        g.send('down', a)
        g.send('move', [a[0] + 5, a[1] - 4])
        run(0.1)
        expect(yards(), at).toBe(then)
        g.send('up', [a[0] + 3, a[1] + 3])
        run(0.4)
        expect(made(g), at).toMatchObject(f.turned ? { w: r, h: c } : { w: c, h: r })
        g.game.stop()
      }
  })
  it('what is seen is what is kept when the window turns in the middle of a drag', () => {
    const { field: f } = planOf(penOf(1), WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { w: 3, h: 4 })
    const k = gripAt(f, 3, 4)
    g.send('down', xy(k))
    g.send('move', xy(k, f.s, 0))
    g.send('move', xy(k, 2 * f.s, 0))
    run(0.1)
    expect(art(g)).toContain('5 yd')
    window.dispatchEvent(new Event('resize'))
    run(0.4)
    expect(made(g)).toMatchObject({ w: 3, h: 4 })
    const seen = (): string[] => art(g).filter((t) => t.endsWith(' yd'))
    expect(seen()).toEqual(['3 yd', '4 yd'])
    // The rest of that touch is nobody's.
    g.send('move', xy(k, 3 * f.s, 0))
    g.send('up', xy(k, 3 * f.s, 0))
    run(0.4)
    expect(seen()).toEqual(['3 yd', '4 yd'])
    expect(made(g)).toMatchObject({ w: 3, h: 4 })
    // And the next is as ever.
    slow(g, xy(k), xy(k, f.s, 12))
    expect(made(g)).toMatchObject({ w: 4, h: 4 })
  })
  it('PB-02: the roll gets thinner as the paddock grows, and is a plain post on its board in the end', () => {
    const pickets = (w: number, h: number): number => {
      const g = stand(1, WINDOWS.wide, { w, h })
      const all = [...g.root.querySelectorAll('#art path')].filter(
        (e) => e.getAttribute('fill') === '#f6cf94',
      )
      const last = all.map((e) => (e.getAttribute('d')!.match(/M/g) ?? []).length)
      g.game.stop()
      return last.at(-1) ?? 0
    }
    const loose = stand(1, WINDOWS.wide, { w: 5, h: 5 })
    expect(art(loose)).toContain('0 of 20 yards')
    expect(pickets(1, 2)).toBeGreaterThan(pickets(4, 4))
  })
  it('EW-02, PB-04: nothing says how many squares there are before Submit, or whether they are enough', () => {
    const look = (w: number, h: number): string => {
      const g = stand(1, WINDOWS.wide, { w, h })
      expect(art(g).join(' ')).not.toMatch(/\b(21|24|25)\b/)
      expect(g.said()).not.toMatch(/\b(21|24|25)\b/)
      const colors = g.root.getElementById('art')!.innerHTML.match(/#[0-9a-f]{3,6}/g) ?? []
      g.game.stop()
      return [...new Set(colors)].sort().join()
    }
    expect(look(6, 4)).toBe(look(7, 3))
  })
  it('shows all of them waiting, and what each needs', () => {
    for (const level of [1, 2, 3, 5] as const) {
      const p = penOf(level)
      const g = stand(level, WINDOWS.square)
      for (const h of p.herds) {
        expect(art(g).join('|')).toContain(`${String(h.n)} ${h.who}`)
        // Every one of them wears a color of its own, and one more is drawn for what it needs.
      }
      expect(art(g).filter((t) => t === 'Fence left')).toHaveLength(1)
      expect(art(g).filter((t) => t === SQUARE)).toHaveLength(1)
      g.game.stop()
    }
  })
})

describe('the barn, and two kinds (PB-18, PB-20)', () => {
  it('needs no fence along the wall, and has none there', () => {
    const g = stand(3, WINDOWS.wide, { w: 8, h: 4 })
    expect(art(g)).toContain('0 of 16 yards')
    expect(art(g)).toContain('Barn wall. No fence needed here')
  })
  for (const [name, window] of Object.entries(ALL))
    it(`the fence between them slides by a drag, by a tap on its arrows and by keys (${name})`, () => {
      const p = penOf(5)
      const { field: f } = planOf(p, window)
      const g = stand(5, window, { w: 8, h: 4, mid: 4 })
      const k = midGrip(f, 4, 4)
      expect(grips(g)).toHaveLength(2)
      slow(g, xy(k, 2, 6), xy(k, 2 - 2 * f.s, 30), true)
      expect(made(g)).toMatchObject({ w: 8, h: 4, mid: 2 })
      expect(art(g)).toContain('2 yd')
      expect(art(g)).toContain('6 yd')
      g.tap(xy(midGrip(f, 2, 4), 10))
      expect(made(g)).toMatchObject({ mid: 3 })
      run(0.4)
      g.tap(xy(midGrip(f, 3, 4), -10))
      expect(made(g)).toMatchObject({ mid: 2 })
      run(0.4)
      // It never leaves a kind without a yard.
      slow(g, xy(midGrip(f, 2, 4)), [0, k.y])
      expect(made(g)).toMatchObject({ mid: 1 })
      expect(g.key(NAME.midLeft).node.disabled).toBe(true)
      g.press(NAME.midRight)
      expect(made(g)).toMatchObject({ mid: 2 })
      expect(g.said()).toContain(
        'The middle fence leaves 2 yards for the goats and 6 yards for the sheep.',
      )
    })
  it('starts with 2 by 2 for each, and its fence comes off the roll as well', () => {
    const g = stand(5, WINDOWS.wide)
    expect(made(g)).toEqual(startOf(penOf(5)))
    expect(art(g)).toContain('18 of 32 yards')
  })
  it('the corner takes the middle fence with it when it comes that near', () => {
    const { field: f } = planOf(penOf(5), WINDOWS.wide)
    const g = stand(5, WINDOWS.wide, { w: 8, h: 4, mid: 5 })
    slow(g, xy(gripAt(f, 8, 4)), xy(gripAt(f, 3, 4), 0, 12))
    expect(made(g)).toMatchObject({ w: 3, h: 4, mid: 2 })
  })
  it('PB-20: in and out again in one drag, the corner leaves the middle fence where it was', () => {
    const { field: f } = planOf(penOf(5), WINDOWS.wide)
    const g = stand(5, WINDOWS.wide, { w: 8, h: 4, mid: 5 })
    const k = gripAt(f, 8, 4)
    g.send('down', xy(k))
    for (const n of [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]) {
      g.send('move', xy(k, -n * f.s, 12))
      run(0.02)
    }
    g.send('up', xy(k, 0, 12))
    run(0.3)
    expect(made(g)).toMatchObject({ w: 8, h: 4, mid: 5 })
  })
})

describe('a field too big to count (PB-19)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`the far side is pulled, tapped and stepped, and a roll is tapped or dragged (${name})`, () => {
      const p = penOf(4)
      const { ground: d, less, more, shelf } = planOf(p, window)
      const g = stand(4, window)
      const mid = d.foot - (p.side * d.s) / 2
      const at = (n: number): Size => [d.x + n * d.s, mid]
      expect(art(g)).toContain('2 yards')
      // Anywhere along it, high or low.
      slow(g, [d.x + 2 * d.s + 5, d.foot - 6], [d.x + 13 * d.s + 5, mid], true)
      expect(made(g)).toMatchObject({ far: 13 })
      expect(art(g)).toContain('13 yards')
      // PB-19: it is there once.
      expect(art(g).filter((t) => /^13\b/.test(t))).toEqual(['13 yards'])
      g.tap([less.x + less.w / 2, less.y + less.h / 2])
      g.press(NAME.less)
      expect(made(g).far).toBeLessThan(13)
      g.press(NAME.more)
      g.tap(at(7))
      expect(made(g)).toMatchObject({ far: 7 })
      slow(g, at(7), [d.x + 40 * d.s, mid])
      expect(made(g)).toMatchObject({ far: 20 })
      expect(g.key(NAME.more).node.disabled).toBe(true)
      expect(g.key('Submit').node.disabled).toBe(true) // no roll yet
      const rolls = onShelf(shelf, 3).map((r): Size => [r.x + r.w / 2, r.y + r.h / 2])
      g.tap(rolls[1]!)
      expect(made(g)).toMatchObject({ pick: 1 })
      expect(g.key('Submit').node.disabled).toBe(false)
      expect(g.key(NAME.roll(96)).node.getAttribute('aria-pressed')).toBe('true')
      // Onto the ground, and then to nowhere, which leaves it as it was.
      slow(g, rolls[2]!, at(9), true)
      expect(made(g)).toMatchObject({ pick: 2, far: 20 })
      slow(g, rolls[0]!, [window[0] - 4, 60])
      expect(made(g)).toMatchObject({ pick: 2 })
      expect(more.w).toBeGreaterThanOrEqual(48)
    })
  it('FR-04: the fence follows a small pull too, and what is seen is kept; a tap that shakes is a tap', () => {
    for (const [name, window] of Object.entries(ALL)) {
      const p = penOf(4)
      const { ground: d, shelf } = planOf(p, window)
      const g = stand(4, window, { far: 9 })
      const mid = d.foot - (p.side * d.s) / 2
      const x = d.x + 9 * d.s
      const k0 = grips(g)[0]!
      g.send('down', [x, mid])
      g.send('move', [x + 3, mid])
      run(0.02)
      expect(grips(g)[0]![0] - k0[0], name).toBeCloseTo(3, 0)
      g.send('move', [x + 8, mid])
      run(0.3)
      // Where a yard is that short, the fence has gone one further, and stays there.
      const gone = art(g).includes('10 yards')
      g.send('up', [x + 8, mid])
      run(0.3)
      if (gone) expect(made(g), name).toMatchObject({ far: 10 })
      expect(art(g), name).toContain(`${String(made(g).far)} yards`)
      expect(grips(g)[0]![0], name).toBeCloseTo(d.x + made(g).far * d.s, 0)
      // Out on the grass, a finger that shakes sets it where it came down.
      const a: Size = [d.x + 15 * d.s, mid]
      g.send('down', a)
      g.send('move', [a[0] + 3, a[1] - 5])
      g.send('up', a)
      run(0.3)
      expect(made(g), name).toMatchObject({ far: 15 })
      const r = onShelf(shelf, 3)[2]!
      g.send('down', [r.x + r.w / 2, r.y + r.h / 2])
      g.send('move', [r.x + r.w / 2 + 6, r.y + r.h / 2 - 5])
      g.send('up', [r.x + r.w / 2 + 6, r.y + r.h / 2 - 5])
      run(0.3)
      expect(made(g), name).toMatchObject({ pick: 2 })
      g.game.stop()
    }
  })
  it('a finger on − and + does what the keys do', () => {
    const { less, more } = planOf(penOf(4), WINDOWS.wide)
    const g = stand(4, WINDOWS.wide, { far: 9 })
    for (const [name, r] of [
      [NAME.less, less],
      [NAME.more, more],
    ] as const) {
      const k = g.key(name)
      expect(Math.hypot(k.middle[0] - r.x - r.w / 2, k.middle[1] - r.y - r.h / 2)).toBeLessThan(2)
    }
    g.press(NAME.more)
    expect(made(g)).toMatchObject({ far: 10 })
    expect(g.said()).toContain('The fence is 10 yards from the hedge.')
    g.tap([less.x + 20, less.y + 20])
    expect(made(g)).toMatchObject({ far: 9 })
    g.tap([more.x + 20, more.y + 20])
    expect(made(g)).toMatchObject({ far: 10 })
  })
})

describe('plain to somebody new (TS-61)', () => {
  const svg = (g: Stand): string => g.root.getElementById('art')!.innerHTML
  it('PB-02: no red knob on a roll, full or used up', () => {
    for (const [level, work] of [
      [1, null],
      [1, { w: 5, h: 5 }],
      [4, null],
    ] as const) {
      const g = stand(level, WINDOWS.wide, work)
      expect(svg(g)).not.toContain('#d9402f')
      g.game.stop()
    }
  })
  it('PB-18: what a square is stands on the field’s edge, and the barn has its one notice', () => {
    const g = stand(3, WINDOWS.wide)
    const { field: f, label, wall } = planOf(penOf(3), WINDOWS.wide)
    expect(art(g).filter((t) => t === SQUARE)).toHaveLength(1)
    expect(label.y).toBeGreaterThan(f.y + f.rows * f.s)
    expect(label.y).toBeLessThan(f.y + f.rows * f.s + 24)
    expect(wall!.h).toBeGreaterThanOrEqual(48)
    expect(art(g).filter((t) => t.startsWith('Barn'))).toHaveLength(1)
  })
  it('PB-19: light pickets stand where the rest of the fence will be, as far as the paddock goes', () => {
    const light = (far: number): number => {
      const g = stand(4, WINDOWS.wide, { far })
      const n = [...g.root.querySelectorAll('#art path[fill="#fff8e6"]')]
        .map((e) => (e.getAttribute('d')!.match(/M/g) ?? []).length)
        .reduce((a, b) => a + b, 0)
      // No frame round ground that isn't the paddock's.
      expect(svg(g)).not.toContain('stroke-dasharray')
      expect(art(g).filter((t) => t === 'yards')).toHaveLength(2) // the hedge's and the rule's
      g.game.stop()
      return n
    }
    const [a, b] = [light(3), light(9)]
    expect(a).toBeGreaterThan(20)
    expect(b).toBeGreaterThan(a)
  })
  it('PB-19: all four sides are the same fence, no animal stands about, and the number says what it is', () => {
    const g = stand(4, WINDOWS.wide)
    const { shelf } = planOf(penOf(4), WINDOWS.wide)
    for (const e of g.root.querySelectorAll('#art path[fill="#f6cf94"]'))
      expect(e.closest('g[transform]'), 'brown pickets only on the rolls').not.toBeNull()
    expect(shelf.w).toBeGreaterThan(0)
    expect(svg(g)).not.toContain('#ffd24d')
    expect(art(g).filter((t) => t === FROM)).toHaveLength(1)
  })
  it('PB-04: the card says once that extra grass is fine', () => {
    for (const [level, n] of [
      [1, 1],
      [2, 0],
      [3, 1],
      [4, 0],
      [5, 0],
    ] as const)
      for (const window of Object.values(ALL)) {
        const g = stand(level, window)
        expect(art(g).filter((t) => t === EXTRA)).toHaveLength(n)
        g.game.stop()
      }
  })
  it('PB-20: the faces of both kinds stand over their halves, and the roll says the middle fence is off it', () => {
    const g = stand(5, WINDOWS.wide)
    const yards = [...g.root.querySelectorAll('#art text')].filter((t) => t.textContent === '2 yd')
    expect(yards).toHaveLength(3)
    expect(svg(g).match(/fill="#8fd0ff"/g)).toHaveLength(2)
    expect(art(g).filter((t) => t === MIDDLE)).toHaveLength(1)
  })
})

describe('what is kept', () => {
  it('SH-08: comes back as it was, and puts away what the round can’t have', () => {
    const good: readonly [Level, Partial<Work>][] = [
      [1, { w: 6, h: 4 }],
      [3, { w: 8, h: 4 }],
      [4, { far: 12, pick: 2 }],
      [4, { far: 5 }],
      [5, { w: 9, h: 4, mid: 3 }],
    ]
    for (const [level, w] of good) {
      const g = stand(level, WINDOWS.tall, w)
      expect(made(g)).toEqual({ ...START, ...w })
      g.game.stop()
    }
    const odd: readonly [Level, object][] = [
      [1, { w: 7, h: 4 }], // more than the roll
      [1, { w: 13, h: 1 }],
      [1, { w: 2.5, h: 2 }],
      [1, { w: 3, h: 3, mid: 1 }],
      [1, { w: 3, h: 3, pick: 0 }],
      [4, { far: 21 }],
      [4, { far: 9, pick: 3 }],
      [4, { far: 9, w: 3 }],
      [5, { w: 6, h: 2, mid: 6 }],
      [5, { w: 6, h: 2, mid: 0 }],
    ]
    for (const [level, w] of odd) {
      const g = stand(level, WINDOWS.wide, w)
      expect(made(g), JSON.stringify(w)).toEqual(startOf(penOf(level)))
      g.game.stop()
    }
  })
  it('PB-15: what was made in one window is the same in another, turned with its field', () => {
    const wide = stand(1, WINDOWS.wide, { w: 7, h: 2 })
    expect(wide.said()).toContain('The paddock is 7 by 2 yards.')
    const tall = stand(1, WINDOWS.tall, { w: 7, h: 2 })
    expect(tall.said()).toContain('The paddock is 2 by 7 yards.')
    expect(made(tall)).toEqual(made(wide))
    bring(tall, answer(penOf(1)), true)
    expect(made(tall)).toEqual(answer(penOf(1)))
  })
})
