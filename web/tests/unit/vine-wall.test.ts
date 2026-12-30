// specs/stalls/w09-vine-wall.md §2 to §6: the Vine Wall as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { answers } from '../../src/stalls/vine-wall/average.ts'
import { nothing } from '../../src/stalls/vine-wall/graph.ts'
import * as part from '../../src/stalls/vine-wall/open.ts'
import { place, under } from '../../src/stalls/vine-wall/tags.ts'
import { ROUNDS, type Vine } from '../../src/stalls/vine-wall/rounds.ts'
import { VINE_WALL } from '../../src/stalls/vine-wall/view.ts'
import * as words from '../../src/stalls/vine-wall/words.ts'
import type { Work } from '../../src/stalls/vine-wall/work.ts'
import { keepsTheRules } from '../shop-rules.ts'
import {
  kept,
  open,
  run,
  setUpHollow,
  tidy,
  WINDOWS,
  type Open,
  type Stand,
} from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)
const { RESULT } = words

const PLACE = /^(day|dot) /
type At = readonly [number, number]
/** The middle of a photo, a dot or a day. */
const spot = (g: Stand, i: number): At => {
  const key = g.all(PLACE)[i]
  if (!key) throw new Error(`no place ${String(i)}`)
  return key.middle
}
const pins = (g: Stand): readonly number[] => g.work<Work>()?.pins ?? []
const round = (
  level: Level,
  is: (r: Vine) => boolean = (r) => r.id === ROUNDS.fixed[level],
): Vine => {
  const r = ROUNDS.pool(level).find(is)
  if (!r) throw new Error('no such round')
  return r
}
const start = (r: Vine, more: Open = {}): Stand =>
  open(part, { window: WINDOWS.wide, kept: kept(r.level, r.id), ...more })
const tapAll = (g: Stand, all: readonly number[]): void => {
  for (const i of all) g.tap(spot(g, i))
}
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([400, 300])
  run(0.1)
}
const layer = (g: Stand, id = 'art'): string =>
  [...(g.root.getElementById(id)?.querySelectorAll('text:not([aria-hidden])') ?? [])]
    .filter((t) => !t.closest('[opacity="0"]'))
    .map((t) => t.textContent)
    .join('|')
const svg = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''

keepsTheRules(
  'vine-wall',
  VINE_WALL,
  words,
  (g) => {
    // Whatever is there already is as good.
    for (const key of g.all(PLACE)) {
      if (!g.key('Submit').node.disabled) return
      if (!key.node.getAttribute('aria-label')?.endsWith('pinned')) {
        key.node.click()
        run(0.04)
      }
    }
  },
  { world: 9, cast: People9.CAST, board: true },
)

describe('pinning (VW-02, VW-04)', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`by taps in a ${shape} window: in, out, and the first one moves for a third`, () => {
      const g = start(round(1), { window })
      const at = [0, 1, 2, 3, 4].map((i) => spot(g, i))
      const tap = (i: number): void => {
        g.tap(at[i] ?? [0, 0])
      }
      tap(3)
      expect(pins(g)).toEqual([3])
      expect(g.key('Submit').node.disabled).toBe(true)
      tap(1)
      expect(pins(g)).toEqual([3, 1])
      expect(g.key('Submit').node.disabled).toBe(false)
      tap(0)
      expect(pins(g)).toEqual([1, 0])
      tap(1)
      expect(pins(g)).toEqual([0])
      expect(g.key('Submit').node.disabled).toBe(true)
      expect(g.played).toEqual(expect.arrayContaining(['peg', 'pop', 'cloth']))
    })
    it(`by a drag from one to another in a ${shape} window, wherever on it the finger lets go`, () => {
      const g = start(round(1), { window })
      const [a, b] = [spot(g, 1), spot(g, 4)]
      g.drag(a, [b[0] + 15, b[1] - 20])
      expect(pins(g)).toEqual([1, 4])
      // A pin that is dragged moves, and the other stays.
      g.drag(spot(g, 4), spot(g, 2))
      expect(pins(g)).toEqual([1, 2])
      g.drag(spot(g, 1), spot(g, 0))
      expect(pins(g)).toEqual([2, 0])
      expect(g.played).toEqual(expect.arrayContaining(['lift', 'hover']))
    })
  }
  it('lets a finger slip a little: that is still a tap', () => {
    const g = start(round(1))
    const [x, y] = spot(g, 2)
    g.drag([x, y], [x + 14, y + 8])
    expect(pins(g)).toEqual([2])
  })
  it('lets go nowhere, or on the other pin: everything is as it was', () => {
    const g = start(round(1))
    tapAll(g, [1, 3])
    g.drag(spot(g, 1), [820, 120])
    expect(pins(g)).toEqual([1, 3])
    g.drag(spot(g, 1), spot(g, 3))
    expect(pins(g)).toEqual([1, 3])
    g.drag(spot(g, 0), [820, 120])
    expect(pins(g)).toEqual([1, 3])
    expect(g.played.filter((s) => s === 'back')).toHaveLength(3)
  })
  it('snaps to the nearest photo when a pin is let go close beside it', () => {
    const g = start(round(1))
    const last = g.all(PLACE)[4]
    if (!last) throw new Error()
    g.drag(spot(g, 2), [last.x + last.w / 2, last.y + last.h + 20])
    expect(pins(g)).toEqual([2, 4])
  })
  it('puts it back when the system takes the finger, and never minds a second one', () => {
    const g = start(round(1))
    tapAll(g, [1, 3])
    const [a, b] = [spot(g, 1), spot(g, 4)]
    g.send('down', a)
    g.send('move', b)
    run(0.1)
    g.send('cancel', b)
    run(0.3)
    expect(pins(g)).toEqual([1, 3])
    g.send('down', a)
    g.send('move', b)
    g.send('down', spot(g, 0), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', spot(g, 0), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', b)
    run(0.1)
    expect(pins(g)).toEqual([3, 4])
  })
  it('lifts what is held over the finger, and never off the window', () => {
    const g = start(round(1))
    const [x, y] = spot(g, 1)
    g.send('down', [x, y])
    const pinAt = (): readonly number[] => {
      const all = [...(g.root.getElementById('art')?.querySelectorAll('ellipse') ?? [])]
      const big = all.find(
        (e) => e.getAttribute('fill') === '#d23b2f' && e.getAttribute('rx') === '11.1',
      )
      const scale =
        Number(g.root.getElementById('art')?.getAttribute('viewBox')?.split(' ')[2]) / 927
      return ['cx', 'cy'].map((k) => Number(big?.getAttribute(k)) / scale)
    }
    for (const [fx, fy] of [
      [500, 250],
      [3, 2],
      [925, 398],
    ] as const) {
      g.send('move', [fx, fy])
      run(0.1)
      const [px = NaN, py = NaN] = pinAt()
      expect(py).toBeGreaterThanOrEqual(11)
      expect(px).toBeGreaterThanOrEqual(11)
      expect(px).toBeLessThanOrEqual(927 - 11)
      if (fy > 60) expect(py).toBeLessThan(fy - 25)
    }
    g.send('cancel', [500, 250])
  })
  it('VW-23: finds the nearest of two dots that are close together', () => {
    const r = round(
      4,
      (r) =>
        r.level === 4 &&
        r.dots.some((d, i) => {
          const e = r.dots[i + 1]
          return e !== undefined && e.along - d.along === 1 && e.up - d.up === 1
        }),
    )
    for (const window of [WINDOWS.wide, WINDOWS.tall, WINDOWS.small]) {
      const g = start(r, { window })
      for (let i = 0; i < 5; i++) {
        const [x, y] = spot(g, i)
        g.tap([x + 3, y + 3])
        expect(pins(g), `dot ${String(i)}`).toContain(i)
        g.tap([x, y])
        expect(pins(g)).not.toContain(i)
      }
      g.game.stop()
    }
  })
  it('VW-24: pins one day, and a tap on another moves it', () => {
    const g = start(round(5))
    g.tap(spot(g, 2))
    expect(pins(g)).toEqual([2])
    g.tap(spot(g, 6))
    expect(pins(g)).toEqual([6])
    g.drag(spot(g, 6), spot(g, 3))
    expect(pins(g)).toEqual([3])
    g.drag(spot(g, 0), spot(g, 1))
    expect(pins(g)).toEqual([1])
  })
})

describe('the paper (VW-03, VW-24, VW-29)', () => {
  it('writes the later less the earlier, and works out nothing', () => {
    const g = start(round(1))
    expect(layer(g)).toContain('how many cm a day?')
    tapAll(g, [3, 2])
    run(0.5)
    expect(layer(g)).toContain('how much it grew|36|−|20|cm|7|−|3|days|how long it took|=')
    expect(layer(g)).not.toMatch(/16|a day\|/)
  })
  it('has the goal dashed at levels 3 and 5', () => {
    expect(layer(start(round(3)))).toMatch(/=\|4\|goal/)
    const g = start(round(5))
    expect(layer(g)).toMatch(/>\|25 cm\|goal/)
    g.tap(spot(g, 3))
    run(0.4)
    expect(layer(g)).toContain('5|×|2|4|−|5|×|2|3')
    expect(g.goal()).toContain('25 a day')
  })
  it('has the dots’ letters at level 4 until the result puts in the squares', () => {
    const g = start(round(4))
    tapAll(g, [2, 3])
    run(0.4)
    expect(layer(g)).toContain('squares up|C|to|D')
    expect(layer(g)).toContain('how steep?')
    settle(g)
    expect(layer(g)).toContain('squares up|3|2|squares along')
    expect(layer(g)).toContain('1.5|up for 1 along')
  })
})

describe('what comes of it (§3)', () => {
  const said = (
    r: Vine,
    pinned: readonly number[],
    more: Open = {},
  ): { g: Stand; line: string } => {
    const g = start(r, more)
    tapAll(g, pinned)
    settle(g)
    return { g, line: g.line() }
  }
  it('right: gold, in flower, and every string has its number', () => {
    const { g, line } = said(round(1), [1, 2])
    expect(line).toBe(RESULT.fastestNotJump)
    for (const t of ['2 a day', '6 a day', '4 a day']) expect(layer(g)).toContain(t)
    expect(layer(g)).toMatch(/=\|6\|cm a day/)
    expect(svg(g)).toContain('#f3d9ec')
  })
  it('a miss: what it came to in red, and no flower', () => {
    const { g, line } = said(round(1), [2, 3])
    expect(line).toBe(RESULT.jump)
    expect(layer(g)).toMatch(/=\|4\|cm a day/)
    expect(svg(g)).toContain('#c0392b')
    expect(svg(g)).not.toContain('#f3d9ec')
    expect(said(round(1), [0, 1]).line).toBe(RESULT.steeper)
  })
  it('level 2, both ways of asking', () => {
    expect(said(round(2), [2, 3]).line).toBe(RESULT.slowestNotJump)
    expect(said(round(2), [0, 1]).line).toBe(RESULT.smallJump)
    expect(said(round(2), [0, 4]).line).toBe(RESULT.flatter)
    const r = round(2, (r) => r.ask === 'shrink')
    const { g, line } = said(r, answers(r)[0] ?? [])
    expect([RESULT.shrank, RESULT.shrankNotDrop]).toContain(line)
    expect(layer(g)).toMatch(/−\d+ a day/)
  })
  it('level 3: how far off its end is, but no line that runs through the answer', () => {
    expect(said(round(3), [0, 2]).line).toBe(RESULT.exactly)
    const { g, line } = said(round(3), [0, 4])
    expect(line).toBe(RESULT.tooFlat)
    expect(layer(g)).toContain('you need|4')
    expect(layer(g)).toContain('4 a day')
    expect(said(round(3), [1, 2]).line).toBe(RESULT.tooSteep)
  })
  it('levels 4 and 5', () => {
    expect(said(round(4), [2, 3]).line).toBe(RESULT.steepest)
    expect(said(round(4), [1, 2]).line).toBe(RESULT.steeper)
    expect(said(round(5), [3]).line).toBe(RESULT.first)
    const less = said(round(5), [2])
    expect(less.line).toBe(RESULT.less)
    expect(layer(less.g)).toContain('you need more than|25')
    const late = said(round(5), [7])
    expect(late.line).toBe(RESULT.earlier)
    // Every day so far has its bar, those far over the top too.
    for (const v of [5, 10, 20, 40, 80, 160, 320, 640])
      expect(layer(late.g).split('|')).toContain(String(v))
  })
  it('takes 2.5 to 5.5 seconds, with a note for every string, and hears what it was', () => {
    for (const level of [1, 3, 4, 5] as const) {
      const g = start(round(level))
      tapAll(g, answers(round(level))[0] ?? [])
      g.press('Submit')
      let t = 0
      while (!g.labels().includes('Next') && t < 9) {
        run(0.1)
        t += 0.1
      }
      expect(t, `level ${String(level)}`).toBeGreaterThan(2)
      expect(t, `level ${String(level)}`).toBeLessThan(5.5)
      expect(g.played.filter((s) => s === 'stone').length).toBeGreaterThanOrEqual(4)
      expect(new Set(g.played).size).toBeGreaterThanOrEqual(5)
      expect(g.played).toEqual(expect.arrayContaining(['slide', 'bell', 'shine']))
      g.game.stop()
    }
  })
  it('nothing can be pinned once it is submitted', () => {
    const g = start(round(1))
    tapAll(g, [1, 2])
    const at = spot(g, 4)
    settle(g)
    g.tap(at)
    expect(g.all(PLACE)).toHaveLength(0)
    expect(layer(g)).toContain('6 a day')
  })
  it('stays right when the window is turned in the middle of it', () => {
    const g = start(round(1))
    tapAll(g, [1, 2])
    settle(g)
    g.root.ownerDocument.defaultView?.dispatchEvent(new Event('resize'))
    run(0.2)
    expect(layer(g)).toContain('6 a day')
    expect(svg(g)).not.toMatch(/NaN|undefined/)
  })
})

describe('Again (HS-12)', () => {
  it('gives a miss back as it was, and nothing after a right one', () => {
    const g = start(round(1))
    tapAll(g, [2, 3])
    settle(g)
    g.press('Again')
    expect(pins(g)).toEqual([2, 3])
    expect(g.key('Submit').node.disabled).toBe(false)
    run(0.5)
    g.drag(spot(g, 3), spot(g, 1))
    expect(pins(g)).toEqual([2, 1])
    settle(g)
    expect(g.line()).toBe(RESULT.fastestNotJump)
    g.press('Again')
    expect(pins(g)).toEqual([])
  })
})

describe('by keys and by ear (VW-41)', () => {
  it('has a button for each photo that says whether it is pinned', () => {
    const g = start(round(1))
    expect(g.said()).toContain('Five photos: day 0, 10 cm;')
    g.press('day 3, 20 cm')
    expect(g.said()).toBe('day 3, 20 cm, pinned')
    expect(g.labels()).toContain('day 3, 20 cm, pinned')
    g.press('day 7, 36 cm')
    g.press('Submit')
    expect(g.said()).toContain('From day 3 to 7 it grew 16 cm in 4 days: 4 cm a day.')
    run(9)
    expect(g.said()).toContain(RESULT.jump)
  })
  it('and for each dot and day', () => {
    expect(start(round(4)).labels()).toContain('dot B, 3 squares along and 1 up from dot A')
    const g = start(round(5))
    expect(g.labels().filter((s) => s.startsWith('day'))).toHaveLength(8)
    g.press('day 3 to 4')
    expect(g.labels()).toContain('day 3 to 4, pinned')
  })
  it('with reduce motion on, everything is where it goes at once', () => {
    const g = start(round(1), { calm: true })
    g.tap(spot(g, 1))
    run(0.04)
    const now = svg(g)
    run(1)
    expect(svg(g)).toBe(now)
  })
})

describe('the numbers beside their strings', () => {
  it('goes as near as it can, off every string and box', () => {
    const area = { x: 0, y: 0, w: 300, h: 200 }
    const string = [
      { x: 20, y: 150 },
      { x: 220, y: 50 },
    ] as const
    const boxes = [{ x: 60, y: 40, w: 60, h: 40 }]
    const { all, cost } = place(
      [
        { w: 60, h: 20, from: string[0], to: string[1] },
        { w: 60, h: 20, from: string[0], to: string[1] },
      ],
      { area, boxes, strings: [string] },
    )
    expect(cost).toBeLessThan(200)
    for (const { x, y } of all)
      expect(under({ x: x - 30, y: y - 10, w: 60, h: 20 }, ...string)).toBe(0)
    expect(all[0]).not.toEqual(all[1])
  })
  it('measures how long a line is under a box', () => {
    const b = { x: 10, y: 10, w: 20, h: 20 }
    expect(under(b, { x: 0, y: 20 }, { x: 100, y: 20 })).toBeCloseTo(26)
    expect(under(b, { x: 0, y: 50 }, { x: 100, y: 50 })).toBe(0)
    expect(under(b, { x: 20, y: 0 }, { x: 20, y: 20 })).toBeCloseTo(13)
    expect(under(b, { x: 40, y: 0 }, { x: 40, y: 90 })).toBe(0)
  })
  it('starts from nothing', () => {
    expect(nothing(3)).toEqual({ slide: 0, each: [0, 0, 0], mine: 0, met: 0, why: 0 })
  })
})
