// specs/stalls/w04-skate-ramp.md §2, FR-07: where everything is, in every window, before the jump and after it.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { building, PLACES } from '../../src/stalls/skate-ramp/park.ts'
import { ROUNDS, type Work } from '../../src/stalls/skate-ramp/rounds.ts'
import { LABELS } from '../../src/stalls/skate-ramp/words.ts'
import { run, setUpHollow, tidy } from '../shop-stand.ts'
import { ALL, faults, hurried, low, words } from '../skate-look.ts'
import { answers, apart, job, LEVELS, markup, planOf, stand, W, WINDOWS } from '../skate-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
  const works = (level: Level): (Work | null)[] =>
    level === 5
      ? [null, W([0, 2], [1]), W([0, 1, 2], [3])]
      : [null, W([0]), answers(job(level))[0]!]
  it.each(ALL)('at the start and with work done, in %d by %d', (...window) => {
    const bad = new Set<string>()
    for (const level of LEVELS)
      for (const [n, w] of works(level).entries()) {
        const g = stand(level, window, w)
        for (const f of faults(g, window)) bad.add(`${String(level)}/${String(n)}: ${f}`)
        g.game.stop()
      }
    expect([...bad]).toEqual([])
  })
  it.each(ALL)('what is there is apart, for every round there is, in %d by %d', (...window) => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const p = planOf(window, j)
        const cards = [...p.goals, ...(p.clue ? [p.clue] : [])]
        for (const [i, r] of cards.entries()) {
          for (const q of cards.slice(i + 1)) expect(apart(r, q), j.id).toBeGreaterThan(4)
          for (const ramp of p.ramps) expect(r.y + r.h < ramp.y - p.rider, j.id).toBe(true)
          expect(apart(r, p.rack)).toBeGreaterThan(20)
          expect(Math.min(r.x, window[0] - r.x - r.w)).toBeGreaterThanOrEqual(6)
        }
        for (const s of p.slots) {
          expect(Math.min(s.cell.w, s.cell.h), j.id).toBeGreaterThanOrEqual(44)
          // A wedge is inside its own part of the rack, with its tag under it.
          expect(s.x).toBeGreaterThan(s.cell.x)
          expect(s.x + p.r).toBeLessThan(s.cell.x + s.cell.w)
          expect(s.y).toBeLessThan(s.tag)
        }
      }
  })
  it('SK-01: nothing of a building is drawn inside out, for every round there is, in every window', () => {
    const bad = new Set<string>()
    for (const window of [...ALL, [412, 839], [400, 927], [360, 640]] as const)
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level))
          for (const which of PLACES) {
            const art = building(which, planOf(window, j).roof)
            if (/(width|height|r|rx|ry)="-/.test(art)) bad.add(`${window.join(' by ')}: ${which}`)
          }
    expect([...bad]).toEqual([])
  })
  it.each(ALL)(
    'beside every result, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      const ends: readonly (readonly [Level, Work])[] = [
        ...LEVELS.map((l) => [l, answers(job(l))[0]!] as const),
        [1, W([2])],
        [1, W([1, 4])],
        [2, W([1])],
        [2, W([2, 4])],
        [3, W([1, 2])],
        [3, W([0, 1])],
        [4, W([1])],
        [5, W([0, 2], [1, 3, 4])],
        [5, W([0, 1], [2, 3, 4])],
      ]
      for (const [level, w] of ends) {
        const g = stand(level, window, w)
        hurried(g, window)
        for (const f of faults(g, window))
          bad.add(`${String(level)} ${JSON.stringify(w.piles)}: ${f}`)
        g.game.stop()
      }
      expect([...bad]).toEqual([])
    },
    30_000,
  )
})

it('FR-06: nothing moves or changes size as the notepad opens, in every window', () => {
  for (const window of WINDOWS)
    for (const level of LEVELS) {
      const g = stand(level, window, level === 5 ? W([0], [1]) : W([0]))
      const was = markup(g)
      g.press('Notepad')
      run(0.4)
      expect(markup(g)).toBe(was)
      g.game.back()
      g.game.stop()
    }
})
it('SK-09: what is said of the rack is there but for the smallest phones', () => {
  for (const window of ALL) {
    const g = stand(1, window)
    const said = words(g, window)
      .map((w) => w.t)
      .join(' ')
    expect(said.includes(LABELS.wedges), window.join()).toBe(!low(window))
    g.game.stop()
  }
})
it('SK-09: a sum of five numbers is all on its card, before the jump and after it', () => {
  for (const window of ALL) {
    const id = '81r19:18.31.13.27.36'
    const g = stand(2, window, W([0, 1, 2, 3]), {}, id)
    const card = planOf(window, job(2, id)).goals[0]!
    const check = (): void => {
      const sum = words(g, window).filter((w) => w.t.includes('19° + 18°'))
      expect(sum, window.join()).toHaveLength(1)
      expect(sum[0]!.r.x, window.join()).toBeGreaterThan(card.x)
      expect(sum[0]!.r.x + sum[0]!.r.w, window.join()).toBeLessThan(card.x + card.w)
    }
    check()
    hurried(g, window)
    check()
    expect(faults(g, window), window.join()).toEqual([])
    g.game.stop()
  }
})
