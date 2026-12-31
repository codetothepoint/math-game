// specs/stalls/w04-festival-planner.md §2 and FR-03: what is where before Submit, in every window, at every level.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mostOf, SIDE, type Job } from '../../src/stalls/festival-planner/job.ts'
import { plan, spots, type Plan } from '../../src/stalls/festival-planner/plan.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Layout, Rect } from '../../src/stalls/shop/kind.ts'
import { layout, some, stand, WINDOWS, type Size } from '../festival-stand.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const gap = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)
const inside = (a: Rect, b: Rect): boolean =>
  a.x >= b.x - 0.5 &&
  a.y >= b.y - 0.5 &&
  a.x + a.w <= b.x + b.w + 0.5 &&
  a.y + a.h <= b.y + b.h + 0.5

describe('what is where before Submit', () => {
  for (const window of WINDOWS)
    it(`FV-03, FV-19: what is on a board stands evenly over all of it, in ${window.join(' by ')}`, () => {
      for (const level of LEVELS)
        each(level, window, (p, j) => {
          const { dp } = p
          for (const [b, { in: r }] of p.boards.entries())
            for (let count = 1; count <= mostOf(j); count++)
              for (let before = 0; before <= (j.pin?.at === 'middle' ? count : 0); before++) {
                // No side of a break in the middle has more (FV-19).
                if (j.pin?.at === 'middle' && Math.max(before, count - before) > SIDE) continue
                const { at, pin } = spots(p, j, b, count, before)
                const where = `${j.id} ${String(count)} ${String(before)}`
                expect(at, where).toHaveLength(count)
                const all = [...at, ...(pin ? [pin] : [])].toSorted((m, n) => m.x - n.x)
                for (const q of at) {
                  expect(q.w, where).toBeCloseTo(at[0]!.w)
                  expect(inside(q, r), where).toBe(true)
                }
                const gaps = all.slice(1).map((q, i) => q.x - all[i]!.x - all[i]!.w)
                for (const g of gaps) expect(g / dp, where).toBeGreaterThan(6.9)
                const ends = (of: readonly Rect[], from: number, to: number): [number, number] => [
                  of[0]!.x - from,
                  to - of.at(-1)!.x - of.at(-1)!.w,
                ]
                const [left, right] = ends(all, r.x, r.x + r.w)
                if (j.pin?.at === 'middle') {
                  // It never moves, and what is on each side of it stands in the middle of that side.
                  const still = spots(p, j, b, 0, 0).pin!
                  expect(pin, where).toEqual(still)
                  expect((still.x - r.x) / dp).toBeCloseTo((r.x + r.w - still.x - still.w) / dp, 3)
                  const sides = [
                    [at.slice(0, before), r.x, still.x - 7 * dp],
                    [at.slice(before), still.x + still.w + 7 * dp, r.x + r.w],
                  ] as const
                  for (const [of, from, to] of sides) {
                    if (!of.length) continue
                    const [l, m] = ends(of, from, to)
                    expect(l / dp, where).toBeCloseTo(m / dp, 3)
                    expect(l / dp, where).toBeGreaterThan(-0.01)
                  }
                  continue
                }
                // The room at the two ends is the same, but at an end where something is pinned.
                if (!pin) expect(left / dp, where).toBeCloseTo(right / dp, 3)
                // No half of it is empty once there are two.
                if (count > 1) {
                  const most = Math.max(left, right, ...gaps)
                  expect(most, where).toBeLessThan(r.w / 2)
                }
              }
        })
    }, 30_000)
  const each = (
    level: Level,
    window: Size,
    check: (p: Plan, j: Job, buttons: readonly (readonly [string, Rect])[], l: Layout) => void,
  ): void => {
    for (const j of some(level)) {
      const g = stand(level, window, j.id)
      const l = layout()
      const { dp } = l.view
      const buttons = g
        .all(/./)
        .filter((b) => !/^(Put on|Take off|Move to)/.test(b.node.getAttribute('aria-label') ?? ''))
        .map((b): [string, Rect] => [
          b.node.getAttribute('aria-label') ?? '',
          { x: l.view.left + b.x * dp, y: l.view.top + b.y * dp, w: b.w * dp, h: b.h * dp },
        ])
      expect(buttons.map(([name]) => name)).toEqual(expect.arrayContaining(['Submit', 'Notepad']))
      check(plan(l, j), j, buttons, l)
      g.game.stop()
    }
  }
  for (const window of WINDOWS)
    it(`everything has its own place, and a ticket its whole way (FR-03), in ${window.join(' by ')}`, () => {
      const bad = new Set<string>()
      for (const level of LEVELS)
        each(level, window, (p, j, buttons, { view }) => {
          const { dp } = p
          const say = (s: string): void => void bad.add(`level ${String(level)}, ${j.kind}: ${s}`)
          const things: (readonly [string, Rect])[] = [
            ['card', p.card!],
            ['slate', p.slate],
            ...p.boards.map((b, i): [string, Rect] => [`board ${String(i)}`, b.all]),
            ...p.homes.map((r, i): [string, Rect] => [`ticket ${String(i)}`, r]),
            ...(p.between ? [['between', p.between] as const] : []),
            ...buttons,
          ]
          things.forEach(([a, r], i) => {
            const all = { x: view.left, y: view.top, w: view.right, h: view.bottom }
            if (!inside(r, { ...all, w: all.w - all.x, h: all.h - all.y }))
              say(`${a} is off the window`)
            for (const [b, q] of things.slice(i + 1))
              if (gap(r, q) < 1.5 * dp && !(buttons.some(([n]) => n === a) && b !== 'card'))
                say(`${a} by ${b}: ${(gap(r, q) / dp).toFixed(1)}`)
          })
          // SH-33: big enough for a finger, at home and where there are five on a board.
          for (const r of [...p.homes, ...spots(p, j, 0, mostOf(j), 2).at])
            if (Math.min(r.w, r.h) < 48 * dp)
              say(`a ticket is ${(r.w / dp).toFixed(0)} by ${(r.h / dp).toFixed(0)}`)

          // From its own place to every place on every board, and from there to every other.
          const home = p.homes[0]!
          const ends = j.boards.flatMap((_, b) =>
            [1, 3, mostOf(j)].flatMap((n) =>
              spots(p, j, b, n, Math.min(n, 2)).at.map((r) => ({ b, x: r.x, y: r.y })),
            ),
          )
          const starts = [...p.homes.map((r) => ({ b: -1, x: r.x, y: r.y })), ...ends]
          const stacked = p.boards.length > 1 && p.how === 'two'
          const still: [string, Rect, number][] = [
            ['the card', p.card!, -1],
            ['the slate', p.slate, -1],
            ...buttons.map(([n, r]): [string, Rect, number] => [n, r, -1]),
            ...p.boards.map((b, i): [string, Rect, number] => [`sign ${String(i)}`, b.sign, i]),
          ]
          for (const from of starts)
            for (const to of ends)
              for (let k = 0; k <= 1; k += 0.1) {
                const box = {
                  x: from.x + (to.x - from.x) * k,
                  y: from.y + (to.y - from.y) * k,
                  w: Math.min(home.w, p.boards[to.b]!.in.w),
                  h: home.h,
                }
                // A place on a full board is narrower than what goes in it: there it comes in from the left of it.
                box.x = Math.min(
                  box.x,
                  Math.max(
                    ...p.boards.map((b) => b.in.x + b.in.w),
                    ...p.homes.map((r) => r.x + r.w),
                  ) - box.w,
                )
                for (const [name, r, of] of still) {
                  // Where one stage is over the other, the way to the upper one is over the lower one's sign.
                  if (stacked && of === 1) continue
                  if (gap(box, r) < 7.9 * dp)
                    say(`${name} is ${(gap(box, r) / dp).toFixed(1)} from the way`)
                }
              }
        })
      expect([...bad]).toEqual([])
    }, 30_000)
})
