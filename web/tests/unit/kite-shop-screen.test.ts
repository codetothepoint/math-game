// specs/stalls/w04-kite-shop.md §2, FR-03, FR-07: where everything is, in every window, before the kite is handed over.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ROUNDS } from '../../src/stalls/kite-shop/rounds.ts'
import { LABELS, meansOf, SAID } from '../../src/stalls/kite-shop/words.ts'
import {
  ALL,
  apart,
  art,
  faults,
  job,
  LEVELS,
  low,
  markup,
  only,
  planOf,
  stand,
  WINDOWS,
  words,
} from '../kite-stand.ts'
import { run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('everything can be read and touched (SH-30, SH-31, FR-07)', () => {
  it.each(ALL)(
    'at the start, with work done, and with every question asked, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      for (const level of LEVELS) {
        const j = job(level)
        const some = { asked: j.asks.slice(0, 1), over: [0, 2] }
        for (const [n, w] of [null, some, only(j, 1)].entries()) {
          const g = stand(level, window, w)
          for (const f of faults(g, window)) bad.add(`${String(level)}/${String(n)}: ${f}`)
          g.game.stop()
        }
      }
      expect([...bad]).toEqual([])
    },
  )
  it.each(ALL)('what is there is apart, for every round there is, in %d by %d', (...window) => {
    const gap = low(window) ? 1.5 : 2.4
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const p = planOf(window, j)
        const things = [...p.cards.map((c) => c.r), ...p.chips]
        for (const [i, r] of things.entries()) {
          const name = `${j.id} ${String(i)}`
          expect(Math.min(r.w, r.h), name).toBeGreaterThanOrEqual(low(window) ? 43 : 47.3)
          for (const q of things.slice(i + 1)) expect(apart(r, q), name).toBeGreaterThan(gap)
        }
        // Each is on its own board, and the boards are apart.
        for (const c of p.cards) expect(-apart(c.r, p.wall), j.id).toBeGreaterThan(0)
        for (const r of p.chips) expect(-apart(r, p.board), j.id).toBeGreaterThan(0)
        expect(apart(p.wall, p.board)).toBeGreaterThanOrEqual(5)
        // A kite is big enough to be looked at.
        for (const c of p.cards)
          expect(Math.min(c.kite.w, c.kite.h), j.id).toBeGreaterThan(low(window) ? 20 : 40)
      }
  })
})
it('KS-02, KS-27: in every window but the smallest each question has its plain words, and the kites of level 4 their names', () => {
  const bare = (t: string): string => t.replace(/\s/g, '')
  for (const window of WINDOWS)
    for (const level of LEVELS) {
      const g = stand(level, window)
      const j = job(level)
      for (const a of j.asks) {
        expect(bare(art(g)), `${window.join()} ${a}`).toContain(bare(SAID[a].asks))
        expect(bare(art(g)), `${window.join()} ${a}`).toContain(bare(meansOf(j, a)))
      }
      const names = words(g, window).map((w) => w.t)
      if (j.named) for (const h of j.kites) expect(names).toContain(h.shape.name)
      expect(art(g)).toContain(LABELS.one)
      g.game.stop()
    }
})
it('KS-02, KS-03: each question has an empty place, and its answer comes there', () => {
  const places = (g: Stand): number =>
    (g.root.querySelector('#art > g:nth-of-type(3)')?.innerHTML.match(/stroke-dasharray/g) ?? [])
      .length
  for (const window of ALL) {
    const j = job(4)
    const g = stand(4, window)
    expect(places(g), window.join()).toBe(j.asks.length)
    g.press(`Ask: ${SAID[j.asks[0]!].asks}`)
    run(1)
    expect(places(g), window.join()).toBe(j.asks.length - 1)
    g.game.stop()
  }
})
it('KS-01: the peg, the name and the edges of a card are off its kite, and its squares are behind it', () => {
  for (const window of ALL)
    for (const level of LEVELS) {
      const g = stand(level, window)
      const p = planOf(window, job(level))
      const sheets = g.root.querySelector('#art > g:nth-of-type(2)')?.innerHTML ?? ''
      expect(sheets.match(/stroke="#d5e6f0"/g)?.length).toBe(p.cards.length)
      for (const c of p.cards) {
        // A peg comes down 7 on its card, and 4 on the smallest phones.
        expect(c.kite.y - c.r.y).toBeGreaterThanOrEqual(low(window) ? 5.5 : 9)
        expect(c.kite.x - c.r.x).toBeGreaterThanOrEqual(4)
        const foot = c.kite.y + c.kite.h
        expect(c.r.y + c.r.h - foot - c.tail).toBeGreaterThanOrEqual(3.9)
        expect(c.tail > 0).toBe(level !== 4)
        if (c.name) expect(c.name.y - c.name.size * 0.4 - foot).toBeGreaterThan(low(window) ? 2 : 6)
      }
      g.game.stop()
    }
})
it('FR-06: nothing moves or changes size as the notepad opens, in every window', () => {
  for (const window of WINDOWS)
    for (const level of LEVELS) {
      const g = stand(level, window, { asked: [], over: [0] })
      const was = markup(g)
      g.press('Notepad')
      run(0.4)
      expect(markup(g)).toBe(was)
      g.game.back()
      g.game.stop()
    }
})
