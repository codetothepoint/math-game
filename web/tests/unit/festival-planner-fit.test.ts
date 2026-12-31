// specs/stalls/w04-festival-planner.md §3, FV-02 and FV-03: every name and amount of every round has room on its ticket, however many are
// on a board; and what shows that a stage is over lies on no number.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { widthOf } from '../../src/stalls/bakery/view/writing.js'
import { mostOf } from '../../src/stalls/festival-planner/job.ts'
import { plan, spots } from '../../src/stalls/festival-planner/plan.ts'
import { ROUNDS } from '../../src/stalls/festival-planner/rounds.ts'
import { ticket } from '../../src/stalls/festival-planner/ticket.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { layout, stand, toEnd, WINDOWS } from '../festival-stand.ts'
import { seen } from '../hollow-rules.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('what there is room for', () => {
  for (const window of WINDOWS) {
    const name = window.join(' by ')
    it(`FV-02, FV-03: every name and amount there is keeps 6 dp from its ticket’s edges, with one to five on a board, in ${name}`, () => {
      const bad = new Set<string>()
      for (const level of LEVELS) {
        const g = stand(level, window, ROUNDS.fixed[level])
        const l = layout()
        g.game.stop()
        for (const j of ROUNDS.pool(level)) {
          const p = plan(l, j)
          const { dp } = p
          const spot = (count: number): Rect[] => [
            ...spots(p, j, 0, count, Math.min(count, 2)).at.slice(0, 1),
          ]
          const sizes: [string, Rect, 'here' | 'home'][] = [
            ...p.homes.slice(0, 1).map((r) => ['home', r, 'home'] as [string, Rect, 'home']),
            ...Array.from({ length: mostOf(j) }, (_, i) => i + 1).flatMap((count) =>
              spot(count).map((r) => [String(count), r, 'here'] as [string, Rect, 'here']),
            ),
          ]
          for (const [where, r, look] of sizes) {
            const named = new Set<boolean>()
            for (const f of p.faces) {
              const svg = ticket(f, r.w, r.h, p.style, look)
              const all = [
                ...svg.matchAll(
                  /<text x="([-\d.]+)" y="[-\d.]+" font-size="([\d.]+)"[^>]*>([^<]+)</g,
                ),
              ]
              for (const [, x, size, text] of all) {
                // A fraction's numbers have places of their own.
                if (x === '0') continue
                const half = widthOf(text!, Number(size), 700) / 2
                const room = Math.min(Number(x) - half, r.w - Number(x) - half) / dp
                if (room < 6) bad.add(`"${text!}" ${room.toFixed(1)}: ${where} on, ${j.id}`)
              }
              named.add(all.some(([, , , text]) => f.name.startsWith(text!)))
            }
            // All of them have their names, or none.
            expect(named.size, `${j.id} ${where}`).toBe(1)
          }
        }
      }
      expect([...bad]).toEqual([])
    }, 30_000)

    it(`the pole and the hatching where it is over are on no number, in ${name}`, () => {
      for (const [level, on] of [
        [1, [[1, 3, 4]]],
        [1, [[0, 2, 3]]],
        [
          2,
          [
            [0, 3, 4],
            [1, 2],
          ],
        ],
        [5, [[0, 1, 5]]],
      ] as const) {
        const g = stand(level, window, ROUNDS.fixed[level], { on, before: 1 })
        toEnd(g)
        const { view } = layout()
        const poles = [...g.root.querySelectorAll('#art path[stroke="#c22f1c"]')]
          .map((n) => /^M([-\d.]+) ([-\d.]+)V([-\d.]+)$/.exec(n.getAttribute('d') ?? ''))
          .flatMap((m) => (m ? [m.slice(1).map(Number)] : []))
        expect(poles.length).toBeGreaterThan(0)
        for (const [px = 0, py = 0, pz = 0] of poles) {
          const [x, y, z] = [px - view.left, py - view.top, pz - view.top].map((v) => v / view.dp)
          for (const s of seen(g, 'art')) {
            const [a, b, w, h] = s.spot
            const beside = a > x! + 3.5 || a + w < x! - 3.5
            if (!beside) expect(b > z! || b + h < y! - 3, s.words).toBe(true)
          }
          // Nor is what is hatched, which is all under the acts' minutes.
          const minutes = seen(g, 'art').filter(
            ({ words, spot: [a, b, w] }) =>
              /^\d+ min$|^min$/.test(words) && a + w > x! && b < z! && b > y! - 60,
          )
          const low = Math.max(0, ...minutes.map((s) => s.spot[1] + s.spot[3]))
          const ys = [...g.root.querySelectorAll('#art path[stroke="rgba(190,36,18,.55)"]')]
            .flatMap((n) => [...(n.getAttribute('d') ?? '').matchAll(/ ([-\d.]+)/g)])
            .map((m) => (Number(m[1]) - view.top) / view.dp)
            // This stage's, where another is over it or under it.
            .filter((v) => v > y! - 60 && v < z! + 1)
          expect(ys.length).toBeGreaterThan(3)
          expect(Math.min(...ys)).toBeGreaterThan(low - 3)
        }
        g.game.stop()
      }
    })
  }
})
