// specs/stalls/w04-stained-glass.md §2, FR-03, FR-07: where everything is, in every window, before the button and after it.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { over } from '../../src/stalls/stained-glass/hands.ts'
import { cellAt, foot, knobAt, right, STOPS } from '../../src/stalls/stained-glass/plan.ts'
import { ROUNDS, type Work } from '../../src/stalls/stained-glass/rounds.ts'
import { clueAt, tagAt } from '../../src/stalls/stained-glass/window.ts'
import { run, setUpHollow, tidy } from '../shop-stand.ts'
import {
  ALL,
  answer,
  apart,
  dropOn,
  EVERY,
  faults,
  gaps,
  GO,
  HARD,
  job,
  LEVELS,
  low,
  markup,
  planOf,
  slotAt,
  some,
  stand,
  WINDOWS,
} from '../stained-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
  it.each(ALL)('at the start and with work done, in %d by %d', (...window) => {
    const bad = new Set<string>()
    for (const [level, id] of HARD) {
      const j = job(level, id)
      const all: (Work | null)[] = [null, some(j, 2), answer(j)]
      for (const [n, w] of all.entries()) {
        const g = stand(level, window, w, {}, id)
        for (const f of faults(g, window)) bad.add(`${id}/${String(n)}: ${f}`)
        g.game.stop()
      }
    }
    expect([...bad]).toEqual([])
  })
  it.each(ALL)('what is there is apart, for every round there is, in %d by %d', (...window) => {
    for (const [, j] of EVERY) {
      const p = planOf(window, j)
      const { pane: g, card } = p
      const stone: Rect = {
        ...{ x: g.x - g.stone, y: g.y - g.stone },
        ...{ w: g.size + 2 * g.stone, h: g.size + 2 * g.stone },
      }
      expect(Math.min(stone.x, stone.y, window[0] - right(stone)), j.id).toBeGreaterThan(0)
      expect(foot(stone), j.id).toBeLessThan(window[1])
      expect(apart(stone, card), j.id).toBeGreaterThan(2)
      // SW-09: as big as a finger but on the smallest phones.
      if (!low(window)) expect(g.k, j.id).toBeGreaterThanOrEqual(window[0] < 400 ? 40 : 46)
      else expect(g.k, j.id).toBeGreaterThanOrEqual(28)
      for (const [i, s] of p.slots.entries()) {
        for (const q of p.slots.slice(i + 1)) expect(apart(s, q), j.id).toBeGreaterThan(5)
        expect(s.x, j.id).toBeGreaterThan(card.x + 3)
        expect(right(s), j.id).toBeLessThan(right(card) - 3)
        expect(foot(s), j.id).toBeLessThan(foot(card) - 3)
        expect(s.w, j.id).toBeGreaterThan(low(window) ? 26 : 38)
        expect(s.w, j.id).toBeLessThanOrEqual(g.k)
      }
    }
  })
})

describe('the knob and the name of the line (SW-02, SW-05)', () => {
  it.each(ALL)('are off the panes and the tray, all the way round, in %d by %d', (...window) => {
    const p = planOf(window, job(3))
    const { pane: g } = p
    const r = g.knob!
    const g1 = stand(3, window)
    const keys = ['Learn how', 'For real?', GO, 'Notepad'].map((n) => g1.key(n))
    for (let deg = -90; deg <= 90; deg += 5) {
      const k = knobAt(g, deg)
      const box: Rect = { x: k.x - r, y: k.y - r, w: 2 * r, h: 2 * r }
      expect(Math.min(box.x, box.y, window[0] - right(box)), String(deg)).toBeGreaterThanOrEqual(0)
      // Off the corner pane by its own round edge.
      const [dx, dy] = [Math.abs(k.x - g.cx) - g.size / 2, Math.abs(k.y - g.cy) - g.size / 2]
      expect(Math.hypot(Math.max(0, dx), Math.max(0, dy)) - r, String(deg)).toBeGreaterThan(4)
      if (!low(window)) {
        expect(apart(box, p.card), String(deg)).toBeGreaterThanOrEqual(8)
        for (const b of keys) expect(apart(box, b), String(deg)).toBeGreaterThanOrEqual(8)
      }
    }
    for (const deg of [-90, -45, 0, 45, 90]) {
      const t = tagAt(g, deg).r
      const c = clueAt(g, deg)
      const k = knobAt(g, deg)
      expect(apart(t, { x: k.x - r, y: k.y - r, w: 2 * r, h: 2 * r }), String(deg)).toBeGreaterThan(
        -1,
      )
      expect(Math.min(t.x, t.y, window[0] - right(t)), String(deg)).toBeGreaterThanOrEqual(0)
      for (const q of [0, 5, 17, 2, 12])
        expect(apart(t, cellAt(g, q)), String(deg)).toBeGreaterThan(-1)
      // SW-22: the clue is off the knob, the name and the panes, and leaves every place to rest in view.
      const knobBox = { x: k.x - r, y: k.y - r, w: 2 * r, h: 2 * r }
      for (const q of [knobBox, t, ...[0, 2, 3, 5].map((i) => cellAt(g, i))])
        expect(apart(c.r, q), String(deg)).toBeGreaterThan(2)
      for (const stop of STOPS) {
        const at = knobAt(g, stop)
        const dot = { x: at.x - 6, y: at.y - 6, w: 12, h: 12 }
        for (const q of [c.r, t]) expect(apart(q, dot), String(stop)).toBeGreaterThanOrEqual(0)
      }
      expect(Math.min(c.r.x, c.r.y, window[0] - right(c.r))).toBeGreaterThanOrEqual(0)
      expect(c.size).toBeGreaterThan(low(window) ? 8.9 : 12.9)
    }
    g1.game.stop()
  })
})

describe('nothing is in the way of a piece of glass (SW-08, FR-03)', () => {
  it.each(WINDOWS)('from the tray to every place, in %d by %d', (...window) => {
    const bad = new Set<string>()
    for (const level of LEVELS)
      for (const id of [ROUNDS.fixed[level], ROUNDS.pool(level).at(-1)!.id]) {
        const j = job(level, id)
        const p = planOf(window, j)
        const g = stand(level, window, null, {}, id)
        const line = g.root.querySelector('#line rect')!
        const num = (a: string): number => Number(line.getAttribute(a))
        const still: Record<string, Rect> = {
          go: g.key(GO),
          notepad: g.key('Notepad'),
          learn: g.key('Learn how'),
          real: g.key('For real?'),
          line: { x: num('x'), y: num('y'), w: num('width'), h: num('height') },
        }
        for (const i of p.slots.keys())
          for (const k of gaps(j)) {
            const [from, to] = [slotAt(window, j, i), dropOn(window, j, k)]
            for (let n = 1; n <= 12; n++) {
              const t = n / 12
              const c = over(p, {
                x: from[0] + (to[0] - from[0]) * t,
                y: from[1] + (to[1] - from[1]) * t,
              })
              const r = p.pane.k / 2
              const box: Rect = { x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r }
              for (const [name, q] of Object.entries(still))
                if (apart(box, q) < 8) bad.add(`${id}: ${name}`)
              expect(Math.min(box.x, box.y)).toBeGreaterThanOrEqual(0)
              expect(right(box)).toBeLessThanOrEqual(window[0])
            }
          }
        g.game.stop()
      }
    expect([...bad]).toEqual([])
  })
})

it('FR-06: nothing moves or changes size as the notepad opens, in every window', () => {
  for (const window of WINDOWS)
    for (const level of LEVELS) {
      const g = stand(level, window, some(job(level), 1))
      const was = markup(g)
      g.press('Notepad')
      run(0.4)
      expect(markup(g)).toBe(was)
      g.game.back()
      g.game.stop()
    }
})
