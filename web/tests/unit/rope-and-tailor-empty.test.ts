// specs/stalls/w04-rope-and-tailor.md §3, RO-17, RO-20: where the roll is empty, the smallest rope, and numbers in the words.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import * as part from '../../src/stalls/rope-and-tailor/open.ts'
import {
  complete,
  reachOf,
  rollOf,
  ROUNDS,
  stuck,
  type Job,
  type Work,
} from '../../src/stalls/rope-and-tailor/rounds.ts'
import { OPENINGS, says, STUCK } from '../../src/stalls/rope-and-tailor/words.ts'
import { wrap } from '../../src/stalls/bakery/view/writing.js'
import { open, run, setUpHollow, tidy, wordBox, type Stand } from '../shop-stand.ts'
import {
  apart,
  at,
  boxOf,
  first,
  job,
  lineOf,
  LOWS,
  markup,
  planOf,
  stand,
  W,
  WINDOWS,
  work,
  type Size,
} from '../rope-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const of = (window: Size, level: Level, j: Job, w: Work | null = null): Stand =>
  open(part, { window, world: 4, kept: at(level, w, j.id) })
/** All of the roll is given away, and somebody has nothing. */
function empty(j: Job): Work {
  const all = rollOf(j)
  const one = j.orders.length > 2 ? 18 : 0
  if (all - one > reachOf(j)) return W(0, [reachOf(j), all - reachOf(j), null])
  return W(0, one ? [one, all - one, null] : [all, null])
}
const words = (g: Stand, window: Size, id = 'art'): { t: string; r: Rect }[] =>
  [...g.root.querySelectorAll(`#${id} text`)].map((t) => ({
    t: t.textContent,
    r: boxOf(wordBox(t, window)),
  }))
const within = (r: Rect, q: Rect, by: number): boolean =>
  r.x >= q.x + by && r.x + r.w <= q.x + q.w - by && r.y >= q.y && r.y + r.h <= q.y + q.h

describe('no way is a dead end (RO-17)', () => {
  it.each([...LOWS, ...WINDOWS])(
    'with the roll empty a rope is put back by touch and by key, in %d by %d',
    (...window) => {
      const rounds = ROUNDS.pool(3)
        .map((j) => [j, empty(j)] as const)
        .filter(([j, w]) => stuck(j, w))
      expect(rounds.length).toBeGreaterThan(8)
      // On the lowest phones every one of them, and else some.
      for (const [j, w] of LOWS.some((w) => w.join() === window.join())
        ? rounds
        : rounds.slice(0, 4))
        for (const [i, cut] of w.cuts.entries()) {
          if (cut === null) continue
          for (const by of ['touch', 'key']) {
            const g = of(window, 3, j, w)
            const keys = g.all(/^Put the/)
            expect(keys.length).toBe(w.cuts.filter((c) => c !== null).length)
            const key = keys[i]!
            expect(key.node.disabled).toBe(false)
            expect(Math.min(key.w, key.h)).toBeGreaterThanOrEqual(47.9)
            if (i) expect(apart(keys[0]!, key)).toBeGreaterThanOrEqual(0)
            // It says how long it is and what a tap does.
            const on = words(g, window).filter(({ r }) => within(r, key, 4))
            expect(on.map(({ t }) => t)).toEqual(
              expect.arrayContaining([`${String(cut)} inches`, 'put back']),
            )
            if (by === 'key') key.node.click()
            else {
              const more = { pointerType: 'touch' }
              g.send('down', key.middle, 'art', more)
              g.send('move', [key.middle[0] + 3, key.middle[1] - 2], 'art', more)
              g.send('up', [key.middle[0] + 3, key.middle[1] - 2], 'art', more)
            }
            run(0.1)
            expect(work(g).cuts[i]).toBeNull()
            g.press('1 inch more')
            expect(work(g).out).toBe(1)
            g.game.stop()
          }
        }
    },
  )
  it('Rayhan says so in place of the job, and the buttons light, until one is back', () => {
    const lit = (g: Stand): number => markup(g).split('#f2711c').length - 1
    const g = stand(3, [927, 400], W(62, [18, null, null]))
    expect(g.line()).toBe(OPENINGS.roll)
    expect(lit(g)).toBe(0)
    g.press(/^Snip/)
    run(0.5)
    expect(g.line().replaceAll('  ', ' ')).toBe(STUCK)
    expect(g.root.getElementById('line')?.style.opacity).toBe('1')
    expect(g.said().endsWith(STUCK)).toBe(true)
    expect(lit(g)).toBe(2)
    // It says so when the player comes back to it, too.
    const back = stand(3, [927, 400], work(g))
    expect(back.line()).toBe(STUCK)
    expect(lit(back)).toBe(2)
    g.press('Put the 62 inches for 1 yard back on the roll')
    run(0.2)
    expect(g.line()).toBe(OPENINGS.roll)
    expect(g.said()).not.toContain(STUCK)
    expect(lit(g)).toBe(0)
    // With a rope for everybody an empty roll is as it should be.
    const all = stand(3, [927, 400], W(0, [18, 36, 26]))
    expect(all.line()).toBe(OPENINGS.roll)
    expect(lit(all)).toBe(0)
    expect(complete(first(3), W(0, [18, 36, 26]))).toBe(true)
  })
})

describe('the smallest rope (RO §3)', () => {
  it.each([...WINDOWS, ...LOWS])(
    'whoever has it stays inside the frame all the while, in %d by %d',
    (...window) => {
      for (const [level, id] of [
        [1, '6.5f'],
        [2, '1y'],
        [4, '2m45c'],
      ] as const) {
        const j = job(level, id)
        const g = of(window, level, j, W(1))
        const q = planOf(window, j).pictures[0]!
        g.press('Submit')
        for (let i = 0; i < 24; i++) {
          run(0.2)
          // From the middle of their feet to the edge of their coat and hand.
          const all = [
            ...markup(g).matchAll(
              /translate\(([-\d.]+) [-\d.]+\)(?: rotate\([-\d.]+\))? scale\(([\d.]+)\)"><path d="M-4.4 -12V-3/g,
            ),
          ].map((m) => [Number(m[1]), Number(m[2])] as const)
          for (const [x = 0, k = 0] of all) {
            expect(x - 18 * k).toBeGreaterThan(q.x + 5)
            expect(x + 22 * k).toBeLessThan(q.x + q.w - 5)
          }
        }
        g.game.stop()
      }
    },
  )
})

describe('a number stays in one piece (RO-20)', () => {
  it('in every line about every order, however narrow the bubble', () => {
    for (const j of ROUNDS.pool(3)) {
      for (const [i, o] of j.orders.entries()) {
        const cuts = j.orders.map((q, k) => (k === i ? q.long - 1 : q.long))
        const line = lineOf(j, W(0, cuts))
        expect(line).toBe(`Not yet. The rope for ${says(o)} is 1 inch short.`)
        for (let w = 60; w < 300; w += 6)
          for (const row of wrap(line, w, 17)) expect(row).not.toMatch(/^1\/2/)
      }
    }
    expect(says(job(1, '1.5f').orders[0]!)).toBe('1\u00a01/2 feet')
  })
})
