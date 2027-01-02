// Science Fair in somebody's hands (specs/stalls/w04-science-fair.md §2 and §3, specs/stalls/w04-fair-shops.md FR-02 to FR-04).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { markX, middle } from '../../src/stalls/science-fair/plan.ts'
import { hookOf } from '../../src/stalls/science-fair/plants.ts'
import { winners } from '../../src/stalls/science-fair/rounds.ts'
import { badgeAt, seats, type Seat } from '../../src/stalls/science-fair/plot.ts'
import { NAME } from '../../src/stalls/science-fair/words.ts'
import { at, pull, work, art, press, ringOf, SEVEN, solve, write } from '../fair-judge.ts'
import { inkOf, run, setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

describe('by a finger (SN-02 to SN-05, FR-04)', () => {
  it('by taps: a plant, its line, a ribbon and then who gets it', () => {
    const { g, f, p, px, pot } = at(1, SEVEN.wide)
    g.tap(px(pot(1)))
    run(1)
    expect(work(g).at).toBe(1)
    // Its line brings the next one, and the first goes home (SN-02, SN-03).
    press(g, p.book.lines[0]!.all, px)
    run(1)
    expect(work(g).at).toBe(0)
    write(g, f.heights[0]!)
    for (const i of [1, 2]) {
      press(g, p.book.lines[i]!.all, px)
      run(1)
      write(g, f.heights[i]!)
    }
    press(g, p.prizes[0]!.all, px)
    g.tap(px(pot(1)))
    expect(work(g).pins).toEqual([1])
    // And on to a line, and back again.
    press(g, p.prizes[0]!.all, px)
    press(g, p.book.lines[0]!.all, px)
    expect(work(g).pins).toEqual([0])
  })

  it('FR-04: is taken from near it too, and goes there from near it; anywhere else takes it back', () => {
    for (const window of [SEVEN.wide, SEVEN.tall]) {
      const { g, p, px, pot } = at(1, window)
      const [x, y] = px(pot(0))
      const edge = px({ x: p.bench.bay.x, y: p.bench.rim.y })
      // From beside its pot, and let go a good way short of the ring.
      pull(g, [x - 30, y], [edge[0] - 30, y])
      expect(work(g).at).toBe(0)
      // Off the ruler it goes home.
      pull(g, px(ringOf(p)), [x, y])
      expect(work(g).at).toBeNull()
      const before = JSON.stringify(work(g))
      pull(g, [x, y], [x + 4, y - 40])
      expect(JSON.stringify(work(g))).toBe(before)
      // A cancelled touch changes nothing either.
      pull(g, [x, y], px(ringOf(p)), {}, false)
      g.send('cancel', px(ringOf(p)))
      expect(JSON.stringify(work(g))).toBe(before)
      g.game.stop()
    }
  })

  it('FR-04: where it would go is lit while it is held', () => {
    const { g, px, p, pot } = at(1, SEVEN.wide)
    const lit = (): boolean => art(g).includes('stroke-dasharray="9 8"')
    solve(g, { pins: [] })
    run(1)
    expect(lit()).toBe(false)
    pull(g, px(pot(0)), [px(pot(0))[0] + 20, 200], {}, false)
    expect(lit()).toBe(true)
    g.send('cancel', [0, 0])
    const seen = art(g)
    pull(g, px(p.prizes[0]!.at), px(middle(p.book.lines[0]!.all)), {}, false)
    expect(art(g)).not.toBe(seen)
    expect(art(g)).toContain('#fff3c9')
  })
})

describe('from the first movement (FR-04)', () => {
  it('what is held goes with the finger before it has gone as far as a tap may', () => {
    const { g, p, px, pot } = at(3, SEVEN.wide)
    const tile = (): string | undefined =>
      [...g.root.querySelectorAll('#art g[transform]')]
        .map((q) => q.getAttribute('transform')!)
        .find((t) => t.includes('scale(1.08)'))
    const spot = (): string => art(g).split('Plants to judge')[1]!
    const [x, y] = px(pot(3))
    const was = spot()
    g.send('down', [x, y])
    g.send('move', [x + 3, y])
    run(0.3)
    expect(spot()).not.toBe(was)
    g.send('cancel', [x + 3, y])
    run(1)
    expect(work(g).at).toBeNull()
    g.press('Line plot')
    const a = px(middle(p.tray!.cells[0]!.tile))
    expect(tile()).toBeUndefined()
    g.send('down', a)
    g.send('move', [a[0] - 2, a[1]])
    run(0.1)
    expect(tile()).toBeDefined()
    g.send('cancel', a)
    run(0.1)
    expect(tile()).toBeUndefined()
  })

  it('a tap that strays a little is a tap: a plant, a ribbon, a letter and its place', () => {
    const wobble = (g: ReturnType<typeof at>['g'], [x, y]: [number, number]): void => {
      g.send('down', [x, y])
      g.send('move', [x + 4, y + 2])
      run(0.05)
      g.send('move', [x + 5, y - 3])
      g.send('up', [x + 5, y - 3])
      run(1)
    }
    const { g, f, p, px, pot } = at(1, SEVEN.wide)
    wobble(g, px(pot(1)))
    expect(work(g).at).toBe(1)
    // The one at the ruler stays there.
    wobble(g, px(ringOf(p)))
    expect(work(g).at).toBe(1)
    solve(g, { pins: [] })
    wobble(g, px(p.prizes[0]!.at))
    expect(work(g).pins).toEqual([null])
    wobble(g, px(pot(0)))
    expect(work(g)).toMatchObject({ pins: [0], at: 2 })
    // A second tap puts it down again.
    wobble(g, px(p.prizes[0]!.at))
    expect(g.key(NAME.ribbon(f, 0)).node.getAttribute('aria-pressed')).toBe('true')
    wobble(g, px(p.prizes[0]!.at))
    expect(g.key(NAME.ribbon(f, 0)).node.getAttribute('aria-pressed')).toBe('false')
    g.game.stop()
    const l = at(3, SEVEN.wide)
    l.g.press('Line plot')
    wobble(l.g, l.px(middle(l.p.tray!.cells[0]!.tile)))
    expect(work(l.g).plot[0]).toBeNull()
    wobble(l.g, l.px({ x: markX(l.p.plot, 11), y: l.p.plot.y - 40 }))
    expect(work(l.g).plot[0]).toBe(11)
    wobble(l.g, l.px(seats(l.p.plot, work(l.g).plot)[0]!))
    expect(work(l.g).plot[0]).toBe(11)
  })
})

describe('the ruler and the ledger (SN-02, SN-03, SN-06)', () => {
  it('whatever its pot, a plant’s rim is level with 0 and its tip with its height', () => {
    const { g, f, p } = at(2, SEVEN.wide)
    for (let i = 0; i < 4; i++) {
      g.press(NAME.plant(i))
      run(2)
      const up = p.bench.rim.y - (f.heights[i]! * p.bench.inch) / 8
      // The string is at its tip, and the glass has the numbers on both sides of it.
      expect(art(g)).toContain(
        `M${String(Math.round(p.bench.rim.x * 10) / 10)} ${String(Math.round(up * 10) / 10)}H`,
      )
      expect(art(g)).toContain('id="lens"')
      // It slides there, to within a fifth of a point.
      const all = [...art(g).matchAll(/translate\(([-\d.]+) ([-\d.]+)\)/g)]
      expect(
        all.some(
          ([, x, y]) => Math.hypot(Number(x) - p.bench.rim.x, Number(y) - p.bench.rim.y) < 0.2,
        ),
      ).toBe(true)
      // Only its line is lit.
      expect(g.all(/being written/).map((k) => k.node.getAttribute('aria-label'))).toEqual([
        `Plant ${'ABCD'[i]!} in the ledger: empty, being written`,
      ])
    }
  })

  it('the buttons are dead until a line is lit; one from each row, the same one again takes it out', () => {
    const { g, p, px } = at(1, SEVEN.wide)
    press(g, p.keys[0]![2]!, px)
    expect(work(g).lines).toEqual([null, null, null])
    expect(g.all(/whole inch/)).toHaveLength(0)
    g.press(NAME.plant(1))
    press(g, p.keys[1]![1]!, px)
    expect(work(g).lines[1]).toEqual({ w: null, p: 2 })
    press(g, p.keys[0]![2]!, px)
    press(g, p.keys[0]![1]!, px)
    expect(work(g).lines[1]).toEqual({ w: 1, p: 2 })
    press(g, p.keys[1]![1]!, px)
    expect(work(g).lines[1]).toEqual({ w: 1, p: null })
    press(g, p.keys[0]![1]!, px)
    expect(work(g).lines[1]).toBeNull()
  })

  it('SN-04, SN-05: the ribbon waits for every line, Submit for the ribbon, and nobody has two', () => {
    const { g, f, p, px, pot } = at(2, SEVEN.wide)
    pull(g, px(p.prizes[0]!.at), px(pot(0)))
    expect(work(g).pins).toEqual([null, null])
    expect(g.key(NAME.ribbon(f, 0)).node.disabled).toBe(true)
    solve(g, { pins: [2] })
    expect(g.key('Submit').node.disabled).toBe(true)
    g.press(NAME.ribbon(f, 1))
    g.press(NAME.give(f, 1, 2))
    expect(work(g).pins).toEqual([null, 2])
    g.press(NAME.ribbon(f, 0))
    g.press(NAME.give(f, 0, 0))
    expect(g.key('Submit').node.disabled).toBe(false)
    // From the plant that has it, by its rosette, and let go nowhere: it stays (FR-04).
    g.press(NAME.plant(3))
    run(1.5)
    pull(
      g,
      px(p.book.lines[2]!.pin),
      px({ ...middle(p.book.lines[1]!.all), y: middle(p.book.lines[1]!.all).y + 26 }),
    )
    expect(work(g).pins).toEqual([0, 1])
  })
})

describe('two ribbons on a card (SN-04)', () => {
  it('light up alike, and one that has gone doesn’t', () => {
    for (const [name, window] of Object.entries(SEVEN)) {
      const { g, f } = at(2, window)
      const lit = (): string[] =>
        [...g.root.querySelectorAll('#art rect')]
          .filter((q) => q.getAttribute('fill') === '#ffc93c' && q.getAttribute('opacity'))
          .map((q) => ['width', 'height', 'opacity'].map((a) => q.getAttribute(a)).join())
      solve(g, { pins: [] })
      run(0.5)
      expect(lit(), name).toHaveLength(2)
      expect(new Set(lit()).size, name).toBe(1)
      g.press(NAME.ribbon(f, 0))
      g.press(NAME.give(f, 0, 2))
      expect(g.said()).toContain('Plant C has the blue ribbon.')
      run(0.5)
      expect(lit(), name).toHaveLength(1)
      g.game.stop()
    }
  })
})

describe('a ribbon on the plant at the ruler', () => {
  it('hangs on the side away from the ruler, and is taken from there', () => {
    const { g, p, px, f, looks } = at(1, SEVEN.wide)
    solve(g)
    g.press(NAME.plant(1))
    run(1.5)
    const [x, y] = hookOf(looks[1]!.size, true)
    const k = p.bench.inch / 96
    const hook = { x: p.bench.rim.x + x * k, y: p.bench.rim.y + y * k }
    expect(hook.x).toBeLessThan(p.bench.ruler.x - 20)
    expect(work(g).pins).toEqual(winners(f))
    pull(g, px(hook), px(middle(p.book.lines[2]!.all)))
    expect(work(g)).toMatchObject({ at: 1, pins: [2] })
  })
})

describe('the line plot (SN-16, SN-17)', () => {
  it('opens by itself once the last line has a whole and a part, and only glows while it has no part', () => {
    const { g } = at(3, SEVEN.wide)
    for (const [i, h] of [
      [4, 20],
      [5, 11],
    ] as const) {
      g.press(NAME.plant(i))
      write(g, h)
    }
    g.press(NAME.plant(3))
    g.press(NAME.whole(1))
    run(4)
    expect(work(g).tab).toBe('stand')
    g.press(NAME.part(6))
    run(0.4)
    expect(work(g).tab).toBe('stand')
    run(1)
    expect(work(g).tab).toBe('plot')
    // Back at the plants it stays there.
    g.press('Measure')
    run(4)
    expect(work(g).tab).toBe('stand')
  })

  it('opens by itself whichever half was written last, and not after a height is written anew', () => {
    for (const mends of [false, true]) {
      const { g } = at(3, SEVEN.wide)
      for (const [i, h] of [
        [4, 20],
        [5, 11],
      ] as const) {
        g.press(NAME.plant(i))
        write(g, h)
      }
      g.press(NAME.plant(3))
      g.press(NAME.part(6))
      run(4)
      expect(work(g).tab).toBe('stand')
      g.press(NAME.whole(1))
      run(0.6)
      // Put right on the way there, it still opens, a little later.
      if (mends) g.press(NAME.part(5))
      run(0.6)
      expect(work(g).tab).toBe(mends ? 'stand' : 'plot')
      run(0.6)
      expect(work(g).tab).toBe('plot')
      g.press('Measure')
      g.press(NAME.part(4))
      run(4)
      expect(work(g).tab).toBe('stand')
      g.game.stop()
    }
  })

  it('all six letters over one mark stay under the heading, one on another, each big enough to read', () => {
    for (const [name, window] of Object.entries(SEVEN)) {
      const { g, f, p, dp } = at(3, window)
      solve(g, { pins: [] })
      for (let i = 0; i < 6; i++) {
        g.press(NAME.letter(i))
        g.press(NAME.mark(i, 13))
      }
      const all = (seats(p.plot, work(g).plot, work(g).order) as Seat[]).toSorted(
        (a, b) => b.y - a.y,
      )
      all.forEach((s, k) => {
        expect(s.y - s.h / 2, name).toBeGreaterThanOrEqual(p.plot.paper.y + 43.9)
        expect(s.h, name).toBeGreaterThan(16)
        const next = all[k + 1]
        if (next) expect(next.y + next.h / 2, name).toBeLessThan(s.y - s.h / 2)
      })
      const seen = inkOf(g.root.getElementById('art')!).filter(
        (t) => /^[A-F]$/.test(t.words) && t.fill === '#fff',
      )
      expect(seen, name).toHaveLength(6)
      for (const t of seen) expect(t.size / dp, name).toBeGreaterThanOrEqual(13.9)
      // Its ribbon is at the corner of the top one, under the heading.
      g.press(NAME.ribbon(f, 0))
      g.press(NAME.give(f, 0, 5))
      expect(badgeAt(seats(p.plot, work(g).plot, work(g).order), 5, p.plot)!.corner, name).toBe(
        true,
      )
      g.game.stop()
    }
  })

  it('a letter goes once its line is written, over the nearest mark, on those that are there, and home again', () => {
    const { g, p, px, f } = at(3, SEVEN.wide)
    // In the ledger the letters are only letters.
    expect(g.all(/^Take the letter/)).toHaveLength(0)
    g.press('Line plot')
    expect(g.all(/^Take the letter/)).toHaveLength(3)
    const cell = (i: number) => middle(p.tray!.cells[i]!.tile)
    pull(g, px(cell(4)), px({ x: markX(p.plot, 12), y: p.plot.y - 50 }))
    expect(work(g).plot[4]).toBeNull()
    const tile = px(cell(0))
    const over = { x: markX(p.plot, 12) + p.plot.step * 0.4, y: p.plot.y - 50 }
    pull(g, tile, px(over), {}, false)
    // While it is held a flag names the mark: 1 1/2, and its place there is outlined.
    expect(art(g)).toContain('stroke-dasharray="5 4"')
    const flag = inkOf(g.root.getElementById('art')!)
      .slice(-4)
      .map((t) => t.words)
    expect(flag).toEqual(['A', '1', '1', '2'])
    g.send('up', px(over))
    run(0.5)
    expect(work(g)).toMatchObject({ tab: 'plot', plot: [12, null, null, null, null, null] })
    g.press(NAME.letter(2))
    g.press(NAME.mark(2, 12))
    const [a, , c] = seats(p.plot, work(g).plot, work(g).order)
    expect(c!.x).toBe(a!.x)
    expect(a!.y - c!.y).toBeGreaterThanOrEqual(p.plot.h)
    pull(g, px(c!), px({ x: markX(p.plot, 11), y: p.plot.y - 40 }))
    expect(work(g).plot[2]).toBe(11)
    pull(g, px(seats(p.plot, work(g).plot)[0]!), px(cell(1)))
    expect(work(g).plot[0]).toBeNull()
    expect(f.heights[0]).toBe(11)
  })

  it('the tray has every letter still to plot, big, with its height; one that isn’t measured goes to the ruler', () => {
    for (const window of Object.values(SEVEN)) {
      const { g, p, px, dp } = at(3, window)
      g.press('Line plot')
      const cells = p.tray!.cells.map((c) => c!)
      for (const { tile, all } of cells) {
        expect(Math.min(tile.w, tile.h) / dp).toBeGreaterThanOrEqual(48)
        expect(tile.x - all.x).toBeGreaterThanOrEqual(6)
      }
      const words = (): string[] => inkOf(g.root.getElementById('art')!).map((t) => t.words)
      expect(words()).toContain('Drag each letter to its height')
      expect(words().filter((t) => t === 'not measured')).toHaveLength(3)
      // The ledger and its buttons aren't there.
      expect(words()).not.toContain('Ledger')
      expect(words()).not.toContain('Whole inches')
      expect(g.all(/in the ledger/)).toHaveLength(0)
      g.tap(px(middle(cells[4]!.tile)))
      expect(work(g)).toMatchObject({ at: 4, tab: 'stand' })
      expect(words()).toContain('Yours to measure')
      g.game.stop()
    }
  })

  it('a letter goes on top of those that are there, in the place that is outlined and that it doesn’t cover', () => {
    for (const window of Object.values(SEVEN)) {
      const { g, p, px } = at(3, window)
      g.press('Line plot')
      // C first, and then A and nobody else.
      g.press(NAME.letter(2))
      g.press(NAME.mark(2, 12))
      const cell = px(middle(p.tray!.cells[0]!.tile))
      pull(g, cell, px({ x: markX(p.plot, 12), y: p.plot.y - 6 }), {}, false)
      const dashed = [...g.root.querySelectorAll('#art rect')].find(
        (r) => r.getAttribute('stroke-dasharray') === '5 4',
      )!
      const y = Number(dashed.getAttribute('y'))
      const held = [...g.root.querySelectorAll('#art text')].filter((t) => t.textContent === 'A')
      const by = held.at(-1)!.closest('g[transform*="scale(1.08)"]')!.getAttribute('transform')!
      const low = Number(/translate\(\S+ (\S+)\)/.exec(by)![1]) + p.plot.h * 0.54
      expect(low, String(window)).toBeLessThan(y)
      g.send('up', px({ x: markX(p.plot, 12), y: p.plot.y - 6 }))
      run(0.5)
      expect(work(g).order.slice(-2)).toEqual([2, 0])
      const [a, , c] = seats(p.plot, work(g).plot, work(g).order)
      expect(a!.y).toBeLessThan(c!.y)
      expect(a!.y - p.plot.h / 2).toBeCloseTo(y, 0)
      g.game.stop()
    }
  })

  it('who has gone to the plot leaves its row in the tray, with its height; so do they all', () => {
    for (const window of Object.values(SEVEN)) {
      const { g, p, px } = at(3, window)
      g.press('Line plot')
      const inches = (): number =>
        inkOf(g.root.getElementById('art')!).filter((t) => t.words === 'inches').length
      const ticks = (): number => art(g).split('#5d7387').length - 1
      expect([inches(), ticks()]).toEqual([3, 0])
      g.press(NAME.letter(1))
      g.press(NAME.mark(1, 16))
      expect([inches(), ticks()]).toEqual([3, 1])
      // It is taken from the plot, not from there.
      const was = work(g)
      pull(g, px(middle(p.tray!.cells[1]!.tile)), px({ x: markX(p.plot, 9), y: p.plot.y - 60 }))
      expect(work(g).plot).toEqual(was.plot)
      g.press('Measure')
      solve(g, { pins: [] })
      expect([inches(), ticks()]).toEqual([6, 6])
      g.game.stop()
    }
  })

  it('the ribbon waits for the last letter; to and fro loses nothing, and a letter that goes home leaves its ribbon', () => {
    const { g, f, p, px } = at(3, SEVEN.wide)
    const cover = (): boolean => art(g).includes('rgba(190,224,246,.08)')
    const words = (): string => art(g)
    solve(g, { pins: [] })
    expect(cover()).toBe(false)
    expect(words()).toContain('Every letter is on the plot<')
    const spots = seats(p.plot, f.heights)
    pull(g, px(spots[3]!), px(middle(p.tray!.cells[3]!.tile)))
    expect(work(g).plot[3]).toBeNull()
    expect(cover()).toBe(true)
    expect(g.key(NAME.ribbon(f, 0)).node.disabled).toBe(true)
    g.press(NAME.letter(3))
    g.press(NAME.mark(3, 14))
    g.press(NAME.ribbon(f, 0))
    g.press(NAME.give(f, 0, 4))
    const was = work(g)
    g.press('Measure')
    g.press(NAME.plant(5))
    g.press('Line plot')
    expect(work(g)).toEqual({ ...was, at: 5 })
    // A height that is written anew takes its letter from the plot, and only that one.
    g.press('Measure')
    g.press(NAME.part(5))
    expect(work(g)).toMatchObject({ pins: [4], plot: [11, 16, 11, 14, 20, null] })
    expect(art(g)).toContain('#fff0b0')
    g.press(NAME.part(3))
    g.press('Line plot')
    g.press(NAME.letter(5))
    g.press(NAME.mark(5, 11))
    expect(work(g)).toMatchObject({ pins: was.pins, plot: was.plot, tab: 'plot' })
    pull(g, px(spots[4]!), px(middle(p.tray!.cells[4]!.tile)))
    expect(work(g)).toMatchObject({ pins: [null], plot: [11, 16, 11, 14, null, 11] })
  })

  it('the plot’s tab glows once as the last height is written, and is gold while letters wait', () => {
    const { g } = at(3, SEVEN.wide)
    const glow = (): boolean => /fill="#ffc93c"[^>]*opacity="(0\.[1-9]|1)/.test(art(g))
    const gold = (): boolean => art(g).includes('#fff0b0')
    for (const [i, h] of [
      [3, 14],
      [5, 11],
    ] as const) {
      g.press(NAME.plant(i))
      write(g, h)
    }
    run(2)
    expect([glow(), gold()]).toEqual([false, false])
    g.press(NAME.plant(4))
    g.press(NAME.whole(2))
    run(0.6)
    expect([glow(), gold()]).toEqual([true, true])
    run(3)
    expect([glow(), gold()]).toEqual([false, true])
    expect(work(g).tab).toBe('stand')
    g.press('Line plot')
    g.press('Measure')
    run(0.6)
    expect(glow()).toBe(false)
  })

  it('a ribbon on the plot never hides the letter it is on, and is taken from there again', () => {
    for (const window of [SEVEN.wide, SEVEN.tall]) {
      const { g, f, p, px } = at(3, window)
      solve(g)
      g.press('Line plot')
      const spots = seats(p.plot, f.heights)
      // A, C and F stand one on another, so two of them have it at a corner.
      f.heights.forEach((_, i) => {
        const b = badgeAt(spots, i, p.plot)!
        const s = spots[i]!
        if (b.corner) expect(b.x - 8 - s.x).toBeGreaterThan(p.plot.w * 0.25)
        else expect(b.y + 43 * 0.62).toBeLessThanOrEqual(s.y - p.plot.h / 2 + 3)
      })
      // So has the third in a low plot, where the heading is right over it.
      const low = spots[5]!.y - p.plot.h / 2 - 48 < p.plot.top
      expect(low).toBe(window === SEVEN.tall)
      expect(spots.map((_, i) => badgeAt(spots, i, p.plot)!.corner)).toEqual([
        true,
        false,
        true,
        false,
        false,
        low,
      ])
      for (let i = 0; i < 6; i++)
        expect(badgeAt(spots, i, p.plot)!.y - 15).toBeGreaterThan(p.plot.top - 8)
      pull(g, px(badgeAt(spots, 4, p.plot)!), px(spots[1]!))
      expect(work(g).pins).toEqual([1])
      g.press(NAME.ribbon(f, 0))
      g.press(NAME.give(f, 0, 0))
      pull(g, px(badgeAt(spots, 0, p.plot)!), px(spots[3]!))
      expect(work(g).pins).toEqual([3])
      expect(work(g).plot).toEqual(f.heights)
      g.game.stop()
    }
  })

  it('at level 4 three letters stay where they are, and the amount is asked once the last is on the plot', () => {
    const { g, p, px, f } = at(4, SEVEN.wide)
    g.press('Line plot')
    pull(g, px(seats(p.plot, f.heights)[1]!), px({ x: markX(p.plot, 20), y: p.plot.y - 40 }))
    expect(work(g).plot).toEqual([11, 16, 14, null, null])
    expect(g.all(/^How much taller/)).toHaveLength(0)
    expect(g.all(/whole inch/)).toHaveLength(0)
    g.press('Measure')
    solve(g, { sum: [0, -5] })
    expect(work(g)).toMatchObject({ pins: [4], sums: [null] })
    expect(g.all(/^How much taller the winner is than second place: empty/)).toHaveLength(1)
    expect(g.key('Submit').node.disabled).toBe(true)
    write(g, 5)
    expect(g.key('Submit').node.disabled).toBe(false)
    // With a 0 before it, that stands there too.
    const zeros = (): number =>
      inkOf(g.root.getElementById('art')!).filter((t) => t.words === '0').length
    expect(zeros()).toBe(1)
    g.press(NAME.whole(0))
    expect(zeros()).toBe(2)
    g.press('Submit')
    run(14)
    expect(g.line()).toMatch(/^Yes\. /)
  })

  it('SN-17: first the ribbon glows and then the box, never both', () => {
    const { g, f } = at(4, SEVEN.wide)
    solve(g, { pins: [], sum: [0, -5] })
    run(0.5)
    const glows = (): boolean[] => [
      /fill="#ffc93c"[^>]*opacity="(0\.[4-9]|1)/.test(art(g)),
      art(g).includes('rgba(255,201,60,.55)'),
    ]
    expect(glows()).toEqual([true, false])
    g.press(NAME.ribbon(f, 0))
    g.press(NAME.give(f, 0, 4))
    run(0.5)
    expect(glows()).toEqual([false, true])
  })
})

describe('the teams (SN-18)', () => {
  it('both cards light as the ribbon is picked up, by a finger or a tap, and the one under it more', () => {
    const { g, p, px } = at(5, SEVEN.wide)
    const lit = (): number =>
      p.sums.filter(({ all: r }) =>
        [...g.root.querySelectorAll('#art rect')].some(
          (q) =>
            q.getAttribute('fill') === '#ffc93c' &&
            Math.abs(Number(q.getAttribute('x')) - r.x + 5) < 0.2 &&
            Math.abs(Number(q.getAttribute('y')) - r.y + 5) < 0.2,
        ),
      ).length
    solve(g, { pins: [] })
    expect(lit()).toBe(0)
    const from = px(p.prizes[0]!.at)
    press(g, p.prizes[0]!.all, px)
    expect(lit()).toBe(2)
    press(g, p.prizes[0]!.all, px)
    expect(lit()).toBe(0)
    pull(g, from, [from[0] + 6, from[1] + 12], {}, false)
    expect(lit()).toBe(2)
    pull(g, from, px(middle(p.sums[1]!.all)))
    expect(work(g).pins).toEqual([1])
    expect(lit()).toBe(0)
  })
})
