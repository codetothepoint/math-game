// specs/stalls/w04-stained-glass.md §2 and §3: glass by drags, taps and keys, the line that turns, and what a result shows.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { knobAt, polar } from '../../src/stalls/stained-glass/plan.ts'
import { LABELS } from '../../src/stalls/stained-glass/words.ts'
import { run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'
import {
  ALL,
  answer,
  art,
  drag,
  dropOn,
  GO,
  job,
  LEVELS,
  markup,
  middle,
  miss,
  placeAt,
  planOf,
  slotAt,
  some,
  stand,
  work,
  type At,
  type Size,
} from '../stained-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const wide: Size = [927, 400]
const TOUCH = { pointerType: 'touch' } as const
const LIT = 'rgba(120,220,130,.55)'
const TICK = { pointerType: 'mouse' } as const
const knobOf = (window: Size, level: Level, deg: number): At => {
  const k = knobAt(planOf(window, job(level)).pane, deg)
  return [k.x, k.y]
}

describe('putting glass in (SW-04, FR-04)', () => {
  it.each(ALL)('by drags, with a finger and a mouse, in %d by %d', (...window) => {
    for (const level of LEVELS) {
      if (level === 4) continue
      const j = job(level)
      const w = answer(j)
      const g = stand(level, window, level === 3 ? { ...some(j, 0) } : null)
      j.hand.forEach((_, i) => {
        drag(g, slotAt(window, j, i), dropOn(window, j, w.at[i]!), i % 2 ? TOUCH : TICK)
      })
      expect(work(g).at, String(level)).toEqual(w.at)
      // From one place to another, and out again.
      drag(g, placeAt(window, j, w.at[0]!), slotAt(window, j, 0), TOUCH)
      expect(work(g).at[0]).toBeNull()
      g.game.stop()
    }
  })
  it('is taken from 16 dp beside it, follows at once, and goes to a place within 40 dp', () => {
    const j = job(1)
    const w = answer(j)
    const p = planOf(wide, j)
    const g = stand(1, wide)
    const slot = p.slots[3]!
    // Beside the last one on the tray, and let go a good way off the window's edge.
    const [x, y] = dropOn(wide, j, 31)
    drag(g, [slot.x + slot.w + 12, slot.y + 20], [x, y + 34], TOUCH)
    expect(work(g).at[3]).toBe(31)
    const before = markup(g)
    const from = slotAt(wide, j, 0)
    g.send('down', from, 'art', TOUCH)
    g.send('move', [from[0] - 3, from[1] + 2], 'art', TOUCH)
    run(0.1)
    expect(markup(g)).not.toBe(before)
    g.send('cancel', from, 'art', TOUCH)
    run(0.5)
    expect(work(g).at).toEqual([null, null, null, 31])
    expect(w.at[3]).not.toBe(31)
  })
  it('the place it would go to is lit, and none is where there is none near', () => {
    const j = job(1)
    const g = stand(1, wide)
    expect(markup(g)).not.toContain(LIT)
    g.send('down', slotAt(wide, j, 0))
    g.send('move', dropOn(wide, j, 6))
    run(0.3)
    expect(markup(g)).toContain(LIT)
    g.send('move', [860, 300])
    run(0.3)
    expect(markup(g)).not.toContain(LIT)
    g.send('up', [860, 300])
    run(0.6)
    expect(work(g).at[0]).toBeNull()
  })
  it('takes the place of another piece of the player’s own, and never of one that was there', () => {
    const j = job(1)
    const g = stand(1, wide)
    drag(g, slotAt(wide, j, 0), dropOn(wide, j, 6))
    drag(g, slotAt(wide, j, 1), dropOn(wide, j, 6))
    expect(work(g).at).toEqual([null, 6, null, null])
    // On to a pane that was there: to the nearest empty place.
    drag(g, slotAt(wide, j, 0), dropOn(wide, j, 7))
    const k = work(g).at[0]!
    expect(j.win[k]).toBe('.')
    // And those can't be taken.
    const was = work(g)
    drag(g, placeAt(wide, j, 0), [800, 300])
    g.tap(placeAt(wide, j, 0))
    expect(work(g)).toEqual(was)
  })
  it('by taps: picks it, rings every empty place, puts it there, and takes it back', () => {
    const j = job(1)
    const g = stand(1, wide)
    const rings = (): number =>
      g.root.querySelectorAll('#art ellipse[fill="#fff"][stroke-width="3"]').length
    expect(rings()).toBe(0)
    g.tap(slotAt(wide, j, 0))
    run(0.3)
    expect(rings()).toBe(j.win.filter((p) => p === '.').length)
    expect(work(g).at[0]).toBeNull()
    g.tap(placeAt(wide, j, 9))
    run(0.6)
    expect(work(g).at[0]).toBe(9)
    expect(rings()).toBe(0)
    g.tap(placeAt(wide, j, 9))
    run(0.6)
    expect(work(g).at[0]).toBeNull()
    // A second tap lets go of it.
    g.tap(slotAt(wide, j, 0))
    g.tap(slotAt(wide, j, 0))
    g.tap(placeAt(wide, j, 9))
    expect(work(g).at[0]).toBeNull()
  })
  it('SW-03: what has gone leaves its place on the tray, in dashes', () => {
    const j = job(1)
    const dashes = (g: Stand): number =>
      g.root.querySelectorAll('#art rect[stroke-dasharray="6 6"]').length
    expect(dashes(stand(1, wide))).toBe(0)
    expect(dashes(stand(1, wide, some(j, 3)))).toBe(3)
  })
  it('SW-07: the button is live once all of it is in, and not before', () => {
    for (const level of LEVELS) {
      const j = job(level)
      const g = stand(level, wide, some(j, j.hand.length - 1))
      expect(g.key(GO).node.disabled).toBe(true)
      g.game.stop()
      const h = stand(level, wide, answer(j))
      expect(h.key(GO).node.disabled).toBe(false)
      h.game.stop()
    }
  })
  it('SW-06: nothing tells before the button whether it matches', () => {
    const j = job(1)
    const strip = (g: Stand): string => markup(g).replace(/<path[^>]*>/g, '')
    const [a, b] = [stand(1, wide, answer(j)), stand(1, wide, miss(j))]
    for (const g of [a, b]) {
      run(0.5)
      expect(strip(g)).not.toContain('#d3352b')
      expect(art(g)).not.toMatch(/match|symmetry/)
    }
  })
  it('FR-03: a piece that is held is over the finger, and the knob and the name are out of its way', () => {
    const j = job(3)
    const g = stand(3, wide)
    expect(art(g)).toContain(LABELS.turn)
    g.send('down', slotAt(wide, j, 0))
    g.send('move', [500, 200])
    run(0.6)
    expect(art(g)).not.toContain(LABELS.turn)
    expect(art(g)).not.toContain(LABELS.line)
    const held = g.root.querySelector('#art > g:last-of-type > g')?.getAttribute('transform') ?? ''
    const [, x, y] = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(held)!.map(Number) as [
      number,
      number,
      number,
    ]
    expect(x).toBeCloseTo(500, 0)
    expect(y).toBeLessThan(185)
    g.send('up', [500, 200])
    run(0.6)
    expect(art(g)).toContain(LABELS.turn)
  })
  it('a turn of the phone in the middle of a drag loses nothing', () => {
    const j = job(1)
    const g = stand(1, wide, some(j, 2))
    g.send('down', placeAt(wide, j, answer(j).at[0]!))
    g.send('move', [700, 300])
    run(0.1)
    window.dispatchEvent(new Event('resize'))
    run(0.2)
    g.send('up', [700, 300])
    run(0.5)
    expect(work(g).at).toEqual(some(j, 2).at)
  })
  it.each([false, true])(
    'SW-10: a tap on the chameleon changes its color for a moment, with a sound (calm: %s)',
    (calm) => {
      const l = planOf(wide, job(1)).lizard!
      const g = stand(1, wide, null, { calm })
      const was = markup(g)
      const many = g.played.length
      const seen = new Set<string>()
      for (let n = 0; n < 2; n++) {
        g.tap([l.x, l.y - 30])
        run(0.7)
        expect(g.played.length).toBe(many + n + 1)
        expect(markup(g)).not.toBe(was)
        seen.add(markup(g))
        run(1.2)
        expect(markup(g)).toBe(was)
      }
      // Another color each time.
      expect(seen.size).toBe(2)
      expect(work(g).at.every((k) => k === null)).toBe(true)
    },
  )
})

describe('turning the line (SW-05)', () => {
  it.each(ALL)('by a drag of the knob to each of its four ways, in %d by %d', (...window) => {
    const g = stand(3, window, { ...some(job(3), 1), fold: 0 })
    const { pane } = planOf(window, job(3))
    let was = 0
    for (const [deg, fold] of [
      [45, 45],
      [90, 90],
      [-45, 135],
      [-90, 90],
      [0, 0],
      // A finger that is not quite there.
      [57, 45],
      [-17, 0],
    ] as const) {
      const far = Math.hypot(
        knobOf(window, 3, deg)[0] - pane.cx,
        knobOf(window, 3, deg)[1] - pane.cy,
      )
      const to = polar(pane, far * 0.9, deg)
      drag(g, knobOf(window, 3, was), [to.x, to.y], TOUCH)
      expect(work(g).fold, String(deg)).toBe(fold)
      was = Math.round(deg / 45) * 45
      // From level to level is the same line: it stays on the side where it was let go.
    }
    // Glass in the window stays where it is.
    expect(work(g).at).toEqual(some(job(3), 1).at)
    g.game.stop()
  })
  it('a tap on it goes to the next way, and so does its key', () => {
    const g = stand(3, wide)
    g.tap(knobOf(wide, 3, 0))
    run(0.8)
    expect(work(g).fold).toBe(45)
    g.tap(knobOf(wide, 3, 45))
    run(0.8)
    expect(work(g).fold).toBe(90)
    g.press(/^Turn the fold line/)
    expect(work(g).fold).toBe(135)
    expect(g.said()).toContain('from the top left')
    g.press(/^Turn the fold line/)
    expect(work(g).fold).toBe(0)
  })
  it('a tap on a place to rest on its track turns the line there, on the side that was tapped', () => {
    for (const calm of [false, true]) {
      const g = stand(3, wide, null, { calm })
      const key = (): At => middle(g.key(/^Turn the fold line/))
      for (const [deg, fold] of [
        [-90, 90],
        [45, 45],
        [-45, 135],
        [90, 90],
        [-90, 90],
        [0, 0],
      ] as const) {
        g.tap(knobOf(wide, 3, deg))
        run(1)
        expect(work(g).fold, String(deg)).toBe(fold)
        // The knob is where it was sent, and so is its key.
        const [x, y] = knobOf(wide, 3, deg)
        expect(Math.hypot(key()[0] - x, key()[1] - y), String(deg)).toBeLessThan(1)
      }
      g.game.stop()
    }
  })
  it('its name and the clue are gone while it turns, and stand by the knob after', () => {
    const g = stand(3, wide)
    const { pane } = planOf(wide, job(3))
    const all = (): string => art(g)
    for (const t of [LABELS.turn, LABELS.line, 'Only one way']) expect(all()).toContain(t)
    g.send('down', knobOf(wide, 3, 0), 'art', TOUCH)
    const to = polar(pane, 190, 30)
    g.send('move', [to.x, to.y], 'art', TOUCH)
    run(0.6)
    expect(all()).toContain(LABELS.turn)
    for (const t of [LABELS.line, 'Only one way']) expect(all()).not.toContain(t)
    g.send('up', [to.x, to.y], 'art', TOUCH)
    run(1)
    for (const t of [LABELS.line, 'Only one way']) expect(all()).toContain(t)
  })
  it('only level 3 has a knob, and says that one way works', () => {
    for (const level of LEVELS) {
      const g = stand(level, wide)
      expect(art(g).includes(LABELS.turn)).toBe(level === 3)
      expect(art(g).includes('Only one way')).toBe(level === 3)
      expect(g.all(/^Turn the fold line/)).toHaveLength(level === 3 ? 1 : 0)
      expect(art(g)).toContain(LABELS.yours)
      expect(art(g)).toContain(LABELS.all)
      expect(art(g)).toContain(level === 4 ? LABELS.tap : LABELS.drag)
      expect(art(g)).toContain(LABELS.empty)
      g.game.stop()
    }
  })
  it('a finger under the window leaves the line level', () => {
    const g = stand(3, wide)
    const { pane } = planOf(wide, job(3))
    drag(g, knobOf(wide, 3, 0), [pane.cx + 190, pane.cy + 120])
    expect(work(g).fold).toBe(90)
  })
})
