// specs/stalls/w04-rope-and-tailor.md §2: where everything is, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import * as part from '../../src/stalls/rope-and-tailor/open.ts'
import { placeIn } from '../../src/stalls/rope-and-tailor/pictures.ts'
import { xAt } from '../../src/stalls/rope-and-tailor/plan.ts'
import { ROUNDS, type Work } from '../../src/stalls/rope-and-tailor/rounds.ts'
import * as words from '../../src/stalls/rope-and-tailor/words.ts'
import {
  inkOf,
  open,
  run,
  setUpHollow,
  tidy,
  WINDOWS as FIVE,
  wordBox,
  type Stand,
} from '../shop-stand.ts'

import {
  boxOf,
  apart,
  art,
  at,
  first,
  lane,
  markup,
  planOf,
  stand,
  W,
  WINDOWS,
} from '../rope-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('the screen (RO §2, FR-03)', () => {
  /** What is there before, in the middle of and after some work at each level. */
  const WORKS: Readonly<Record<Level, readonly (Work | null)[]>> = {
    1: [null, W(84)],
    2: [null],
    3: [null, W(20, [18, null, null]), W(5, [18, 36, null])],
    4: [null, W(250)],
    5: [null, W(30, [], [72, 72]), W(84, [], [84, 84, 84, 84])],
  }
  for (const window of WINDOWS)
    it(`nothing lies over the rope’s way or comes near it, in ${window.join(' by ')}`, () => {
      const bad: string[] = []
      for (const level of LEVELS)
        for (const w of WORKS[level]) {
          const g = stand(level, window, w)
          const p = planOf(window, first(level))
          const { counter: c } = p
          const way: Rect = {
            ...{ x: c.x0 - c.grip, y: lane(p) - c.grip },
            ...{ w: c.reach * c.k + 2 * c.grip, h: 2 * c.grip },
          }
          const say = (what: string, r: Rect, least: number): void => {
            const by = apart(way, r)
            if (by < least) bad.push(`${String(level)}: ${what} is ${by.toFixed(1)} from the way`)
          }
          // The keyboard's ten at a time has no button on the screen but at level 4: it is on the counter itself.
          for (const b of g.all(/./)) {
            const name = b.node.getAttribute('aria-label') ?? ''
            if (level === 4 || !name.startsWith('10 ')) say(name, b, 8)
          }
          for (const id of ['art', 'ui'])
            for (const t of g.root.querySelectorAll(`#${id} text`)) {
              const r = wordBox(t, window)
              say(`"${t.textContent}"`, boxOf(r), 8)
              if (r.left < 0 || r.right > window[0] || r.bottom > window[1])
                bad.push(`${String(level)}: "${t.textContent}" is off the window`)
            }
          for (const r of [p.yours, p.slate, p.note, p.act, p.less, p.more, ...p.pictures])
            if (r) say('a card', r, 8)
          // All of the way is in the window, and the grip is where that says it is.
          expect(way.x).toBeGreaterThanOrEqual(0)
          expect(way.x + way.w).toBeLessThanOrEqual(window[0])
          const out = g.work<Work>()?.out ?? 0
          expect(markup(g)).toContain(`cx="${String(Math.round(xAt(c, out) * 10) / 10)}"`)
          g.game.stop()
        }
      expect(bad).toEqual([])
    })

  it.each(WINDOWS)('the bands and all that is on them are apart, in %d by %d', (...window) => {
    for (const level of LEVELS) {
      const p = planOf(window, first(level))
      const all: [string, Rect | null][] = [
        ...p.pictures.map((r, i) => [`picture ${String(i)}`, r] as [string, Rect]),
        ...([
          ['counter', p.counter.all],
          ['length', p.yours],
          ['less', p.less],
          ['more', p.more],
          ['ten less', p.tens?.[0] ?? null],
          ['ten more', p.tens?.[1] ?? null],
          ['act', p.act],
          ['note', p.note],
          ['slate', p.slate],
        ] as [string, Rect | null][]),
      ]
      for (const [i, [a, r]] of all.entries())
        for (const [b, q] of all.slice(i + 1))
          if (r && q) expect(apart(r, q), `${String(level)}: ${a} and ${b}`).toBeGreaterThan(3)
      // Where the length is doesn't depend on how long the rope is.
      expect(p.counter.rule.y + p.counter.rule.h).toBeLessThanOrEqual(p.counter.lane.y)
      // RO-01: the poles are as far apart whatever is ordered.
      const gaps = ROUNDS.pool(level)
        .filter((j) => j.orders.length === first(level).orders.length)
        .map((j) => {
          const q = placeIn(planOf(window, j).pictures[0]!, j.orders)
          return Math.round(q.x1 - q.x0)
        })
      expect(new Set(gaps).size).toBe(1)
    }
  })

  it('every word is big enough to read, before and after, and at every round’s order', () => {
    const small = new Set<string>()
    const look = (g: Stand, what: string): void => {
      for (const it of inkOf(g.root.getElementById('art')!))
        if (it.size < 13.9) small.add(`${what}: ${it.words} ${it.size.toFixed(1)}`)
    }
    for (const window of [FIVE.wide, FIVE.small, FIVE.square] as const)
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level).slice(0, 14)) {
          const g = open(part, { window, world: 4, kept: at(level, null, j.id) })
          look(g, `${window.join()} ${j.id}`)
          const p = planOf(window, j)
          // FR-01: the whole order is in its picture.
          p.pictures.forEach((r) => {
            const q = placeIn(r, j.orders)
            expect(q.tagY - q.tagH / 2).toBeGreaterThan(r.y)
            expect(q.tie).toBeLessThan(q.ground)
          })
          g.game.stop()
        }
    expect([...small]).toEqual([])
  })

  it('RO-02, RO-04, RO-15: the rule has its marks and names, and the slate what the level needs', () => {
    for (const level of LEVELS) {
      const g = stand(level, FIVE.wide)
      const said = art(g)
      const metric = level === 4
      expect(said).toContain(metric ? 'centimeters' : 'inches')
      for (const n of metric ? [50, 100, 150, 200, 250] : [10, 20, 30, 40, 50, 60, 70, 80])
        expect(said).toContain(String(n))
      for (const line of words.SLATE[metric ? 'centimeter' : 'inch'])
        for (const w of line.split(' ')) expect(said).toContain(w)
      expect(said).toContain(metric ? 'Ribbon' : 'Rope')
      g.game.stop()
    }
    // A mark for every inch, or for every tenth centimeter.
    const marks = (g: Stand): number =>
      [...g.root.querySelectorAll('#art path')]
        .filter((q) => /^#(6d5010|5c420a|4f3606)$/.test(q.getAttribute('stroke') ?? ''))
        .reduce((n, q) => n + (q.getAttribute('d')?.match(/M/g)?.length ?? 0), 0)
    expect(marks(stand(1, FIVE.wide))).toBe(85)
    expect(marks(stand(4, FIVE.wide))).toBe(26)
  })

  it('RO-02: the ruler has its 0, and says what it is in after its last number, in every window', () => {
    for (const window of WINDOWS)
      for (const level of LEVELS) {
        const g = stand(level, window)
        const { counter: c } = planOf(window, first(level))
        const all = [...g.root.querySelectorAll('#art text')].filter((t) => {
          const r = wordBox(t, window)
          return r.top > c.all.y - 2 && r.bottom < c.lane.y + 2 && r.left > c.rule.x
        })
        const word = all.find((t) => /^(inches|centimeters)$/.test(t.textContent))!
        const numbers = all.filter((t) => t !== word)
        expect(numbers.map((t) => Number(t.textContent))).toEqual(
          level === 4 ? [0, 50, 100, 150, 200, 250] : [0, 10, 20, 30, 40, 50, 60, 70, 80],
        )
        const w = boxOf(wordBox(word, window))
        const end = c.rule.x + c.rule.w
        expect(end - w.x - w.w).toBeGreaterThanOrEqual(6)
        expect(end - w.x - w.w).toBeLessThan(12)
        for (const t of numbers) {
          const r = boxOf(wordBox(t, window))
          // Beside the last one, or over it on a tab.
          expect(w.x > r.x + r.w + 3 || w.y + w.h < r.y + 8, t.textContent).toBe(true)
          expect(end - r.x - r.w).toBeGreaterThanOrEqual(6)
        }
        g.game.stop()
      }
  })

  it('RO-01: says what the dashed line is there for, on the order whose turn it is, in every window', () => {
    const bad: string[] = []
    for (const window of WINDOWS)
      for (const level of LEVELS) {
        const g = stand(level, window)
        const said = art(g).replaceAll('goes here', ' goes here').replace(/ +/g, ' ')
        const tag = level === 4 ? 'The ribbon goes here' : 'The rope goes here'
        if (said.split(tag).length !== 2) bad.push(`${window.join()} ${String(level)}`)
        g.game.stop()
      }
    expect(bad).toEqual([])
  })

  it('RO-01: the place for a ribbon is pink and that for a rope brown, and no pole is over an end of the ruler', () => {
    for (const window of WINDOWS)
      for (const level of LEVELS) {
        const g = stand(level, window)
        const line = [...g.root.querySelectorAll('#art path[stroke-dasharray="8 10"]')]
        expect(new Set(line.map((q) => q.getAttribute('stroke')))).toEqual(
          new Set([level === 4 ? '#ec5f92' : '#8a5426']),
        )
        g.game.stop()
        const job = first(level)
        const { counter: c, pictures } = planOf(window, job)
        if (pictures.length > 1) continue
        const q = placeIn(pictures[0]!, job.orders)
        expect(Math.abs(q.x0 - c.x0)).toBeGreaterThan(30)
      }
  })

  it('RO-17, RO-18: what a tap takes back shows it, and every pull on the card says where it is, in every window', () => {
    const bad: string[] = []
    for (const window of WINDOWS) {
      const roll = stand(3, window, W(0, [18, 36, 26]))
      if (art(roll).split('put back').length !== 4) bad.push(`${window.join()} pieces`)
      const long = stand(5, window, W(20, [], [72, 72, 10, 84]))
      const { note } = planOf(window, first(5))
      if (!art(long).endsWith('72added+72added+10added+84added+20on the ruler'))
        bad.push(`${window.join()} pulls`)
      const words = [...long.root.querySelectorAll('#art text')]
        .filter((t) => /^(added|on the ruler)$/.test(t.textContent))
        .map((t) => boxOf(wordBox(t, window)))
      words.forEach((r, i) => {
        if (r.x < note!.x + 6 || r.x + r.w > note!.x + note!.w - 6)
          bad.push(`${window.join()} edge`)
        if (words[i + 1] && r.x + r.w + 5 > words[i + 1]!.x) bad.push(`${window.join()} touch`)
      })
      const keys = long.all(/^Take back/)
      expect(keys.length).toBe(4)
      for (const k of keys) if (k.w < 47.9 || k.h < 47.9) bad.push(`${window.join()} small key`)
      roll.game.stop()
      long.game.stop()
    }
    expect(bad).toEqual([])
  })

  it('RO-05: the scissors are behind the grip and never off the counter', () => {
    for (const window of WINDOWS)
      for (const out of [0, 40, 84]) {
        const g = stand(1, window, W(out))
        const { counter: c } = planOf(window, first(1))
        const [, x = 0, k = 0] = (
          /translate\(([\d.]+) [\d.]+\) scale\((-[\d.]+)\)/.exec(markup(g)) ?? []
        ).map(Number)
        expect(k).toBeLessThan(0)
        expect(x).toBeGreaterThan(xAt(c, out))
        expect(x - 30 * k).toBeLessThan(c.all.x + c.all.w)
        g.game.stop()
      }
  })

  it('nothing moves or changes size as the notepad opens, in every window and at every level', () => {
    for (const window of WINDOWS)
      for (const level of LEVELS)
        for (const w of WORKS[level]) {
          const g = stand(level, window, w)
          const was = markup(g)
          g.press('Notepad')
          run(0.4)
          expect(markup(g)).toBe(was)
          g.game.back()
          g.game.stop()
        }
  })
})
