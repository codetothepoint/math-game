// What is written in Slide Repair can be read, and what is pressed is big enough, in every window (specs/stalls/w04-slide-repair.md SR-09; FR-07; SH-31).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { inkOf, run, setUp, tidy, type Ink, type Stand } from '../shop-stand.ts'
import {
  ALL,
  answer,
  laid,
  planOf,
  SEND,
  slideOf,
  SMALLEST,
  stand,
  type Size,
} from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
const apart = (a: Rect, b: Rect, by: number): boolean =>
  a.x + a.w + by <= b.x || b.x + b.w + by <= a.x || a.y + a.h + by <= b.y || b.y + b.h + by <= a.y
/** Everything written that isn't on the protractor or in the lens, where numbers stand close. */
const read = (g: Stand): Ink[] =>
  (['art', 'line', 'ui'] as const)
    .filter((id) => id !== 'line')
    .flatMap((id) => inkOf(g.root.getElementById(id)!))
    .filter((t) => !/^\d+$|^START 0$|^Turn$|^Pull$/.test(t.words))
function legible(g: Stand, least: number, size: Size): void {
  const all = read(g)
  for (const t of all) {
    expect(t.size, t.words).toBeGreaterThanOrEqual(least)
    const [x, y, w, h] = t.spot
    expect(x, t.words).toBeGreaterThanOrEqual(0)
    expect(x + w, t.words).toBeLessThanOrEqual(size[0])
    expect(y, t.words).toBeGreaterThanOrEqual(0)
    expect(y + h, t.words).toBeLessThanOrEqual(size[1])
  }
  const box = ([x, y, w, h]: Ink['spot']): Rect => ({ x, y, w, h })
  for (const [i, a] of all.entries())
    for (const b of all.slice(i + 1))
      expect(apart(box(a.spot), box(b.spot), 0), `${a.words} | ${b.words}`).toBe(true)
}
const states = (level: Level) => {
  const s = slideOf(level)
  const right = answer(s)
  const a = s.corners[0]!.a
  return [
    null,
    { ...right, tool: laid(0, a) },
    ...(s.job === 'two' ? [{ ...right, tool: laid(1, s.corners[1]!.a) }] : []),
    ...(s.job === 'bend' ? [{ ...right, tool: laid(0, a), bench: true }] : []),
  ]
}
const misses = (level: Level) => {
  const s = slideOf(level)
  const right = answer(s)
  if (s.job === 'build') return { ...right, steep: s.plan + 10 }
  if (s.job === 'bend') return { ...right, bend: right.bend - 9 }
  return { ...right, picks: s.job === 'two' ? [0, 4] : [1] }
}

for (const [what, windows, words, finger] of [
  ['SH-31: everything can be read and pressed', ALL, 12, 48],
  ['FR-07: on the smallest phones too', SMALLEST, 9.9, 44],
] as const)
  describe(what, () => {
    for (const [name, size] of Object.entries(windows))
      it(`at every level, before, during and after: ${name}`, () => {
        for (const level of LEVELS) {
          for (const work of states(level)) {
            const g = stand(level, size, work)
            legible(g, words, size)
            const { on } = planOf(slideOf(level), size)
            for (const r of [
              ...(work?.bench ? [on.less, on.more] : on.cards),
              ...(on.tabs ?? []),
            ]) {
              expect(r.w, `level ${String(level)}`).toBeGreaterThanOrEqual(finger)
              expect(r.h, `level ${String(level)}`).toBeGreaterThanOrEqual(finger)
            }
            g.game.stop()
          }
          for (const work of [answer(slideOf(level)), misses(level)]) {
            const g = stand(level, size, work)
            g.press(SEND)
            run(0.7)
            // A tap hurries it to its end.
            g.tap([size[0] / 2, size[1] / 2])
            legible(g, words, size)
            g.game.stop()
          }
        }
      })
  })

describe('the protractor in a round', () => {
  it.each(Object.entries({ ...ALL, ...SMALLEST }))(
    'SR-02: has all of its numbers and START 0, however small it is, in %s',
    (_, size) => {
      for (const level of LEVELS)
        for (const state of states(level)) {
          const g = stand(level, size, state)
          run(0.3)
          const said = inkOf(g.root.getElementById('art')!).map((t) => t.words)
          for (const word of ['20', '40', '60', '80', '100', '120', '140', '160', 'START 0'])
            expect(said, `level ${String(level)}`).toContain(word)
          g.game.stop()
        }
    },
  )
})
