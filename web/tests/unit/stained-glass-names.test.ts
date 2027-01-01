// specs/stalls/w04-stained-glass.md SW-02, SW-03, SW-24: the line is off the glass, and everything has its name where it can be read.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { foot, right } from '../../src/stalls/stained-glass/plan.ts'
import { tagAt } from '../../src/stalls/stained-glass/window.ts'
import { LABELS } from '../../src/stalls/stained-glass/words.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'
import {
  ALL,
  answer,
  apart,
  HARD,
  hurried,
  job,
  LEVELS,
  low,
  planOf,
  stand,
  words,
} from '../stained-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('the line and its names (SW-02)', () => {
  it.each(ALL)('covers no pane where it lies between them, in %d by %d', (...window) => {
    for (const level of LEVELS) {
      const g = stand(level, window)
      const { pane: q } = planOf(window, job(level))
      const white = Math.max(
        ...[...g.root.querySelectorAll('#art path[stroke="#fffdf6"]')].map((p) =>
          Number(p.getAttribute('stroke-width')),
        ),
      )
      // What is seen of a pane begins a little inside its place.
      expect(q.gap + 2 * 0.055 * q.k, String(level)).toBeGreaterThanOrEqual(white)
      g.game.stop()
    }
  })
  it.each(ALL)('SW-24: each of two lines has its own name, in %d by %d', (...window) => {
    const g = stand(5, window)
    expect(
      words(g, window)
        .filter((w) => /^Fold/.test(w.t))
        .map((w) => w.t),
    ).toEqual(['Fold line', 'Fold'])
    g.game.stop()
    for (const [level, id] of HARD) {
      const j = job(level, id)
      if (j.start !== null || !j.folds.includes(90)) continue
      const p = planOf(window, j)
      const t = tagAt(p.pane, 90).r
      const stone = p.pane.x + p.pane.size + p.pane.stone
      expect(t.x - stone, id).toBeGreaterThan(8)
      expect(apart(t, p.card), id).toBeGreaterThanOrEqual(8)
      expect(window[0] - right(t), id).toBeGreaterThanOrEqual(6)
      expect(p.pane.x - p.pane.stone - 13, id).toBeGreaterThanOrEqual(0)
    }
  })
  it.each(ALL)(
    'FR-03: what the tray says is 6 dp or more from its edge and off its glass, in %d by %d',
    (...window) => {
      const least = low(window) ? 4 : 6
      for (const [level, id] of HARD) {
        const j = job(level, id)
        const p = planOf(window, j)
        const g = stand(level, window, null, {}, id)
        const on = words(g, window).filter((w) =>
          [LABELS.yours, LABELS.all, LABELS.empty, ...p.how.rows].includes(w.t),
        )
        expect(on.length, id).toBe(2 + p.how.rows.length + (p.note === null ? 0 : 1))
        for (const { t, r } of on) {
          expect(
            Math.min(
              r.x - p.card.x,
              right(p.card) - right(r),
              r.y - p.card.y,
              foot(p.card) - foot(r),
            ),
            `${id} ${t}`,
          ).toBeGreaterThanOrEqual(least)
          for (const s of p.slots) expect(apart(r, s), `${id} ${t}`).toBeGreaterThan(least - 2)
        }
        g.game.stop()
      }
    },
  )
})

describe('after a miss (§3)', () => {
  it.each(ALL)(
    'SW-16: no more than four get a letter, and it says how many more, in %d by %d',
    (...window) => {
      // Along a slant that the picture doesn't have.
      const g = stand(3, window, { ...answer(job(3)), fold: 45 })
      hurried(g, window)
      const n = Number(/\d+/.exec(g.line())?.[0])
      expect(n).toBe(11)
      const shown = [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
      expect(shown).toContain(LABELS.one)
      const on = [...new Set(shown.filter((t) => /^[A-Z]$/.test(t)))]
      expect(on.length).toBeGreaterThan(1)
      expect(on.length).toBeLessThanOrEqual(4)
      // Each twice in the window and once on the card.
      for (const t of on) expect(shown.filter((q) => q === t)).toHaveLength(3)
      expect(shown).toContain(`and ${String(n - on.length)} more`)
      expect(g.root.querySelectorAll('#art path[stroke="#d3352b"]')).toHaveLength(2 * on.length)
      g.game.stop()
    },
  )
})
