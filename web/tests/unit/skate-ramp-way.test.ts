// specs/stalls/w04-skate-ramp.md SK-08, EU §4: nothing is in the way of a wedge, and every angle is as wide as it says.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { ROUNDS } from '../../src/stalls/skate-ramp/rounds.ts'
import { run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'
import { FILLS, hurried } from '../skate-look.ts'
import { answers, apart, GO, job, LEVELS, planOf, stand, W, WINDOWS } from '../skate-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

/** The slices there are of a color: how wide each is, worked out from where its edges end. */
function slices(g: Stand, color: string): number[] {
  return [...g.root.querySelectorAll(`#art path[fill="${color}"]`)].flatMap((q) => {
    const m =
      /^M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)A[-\d.]+ [-\d.]+ 0 [01] ([01]) ([-\d.]+) ([-\d.]+)Z$/.exec(
        q.getAttribute('d') ?? '',
      )
    if (!m) return []
    const [x, y, x0, y0, back, x1, y1] = m.slice(1).map(Number) as [
      ...[number, number, number, number, number, number, number],
    ]
    // The right ramp of two is the other way round.
    const way = back ? -1 : 1
    const a = (px: number, py: number): number =>
      (Math.atan2(y - py, way * (px - x)) * 180) / Math.PI
    return [a(x1, y1) - a(x0, y0)]
  })
}

describe('nothing is in the way of a wedge (SK-08, FR-03)', () => {
  it.each(WINDOWS)(
    'all along its way from the rack to each ramp, in %d by %d',
    (...window) => {
      const bad = new Set<string>()
      for (const level of LEVELS) {
        const j = job(level)
        const p = planOf(window, j)
        const g = stand(level, window)
        const line = g.root.querySelector('#line rect')!
        const num = (a: string): number => Number(line.getAttribute(a))
        const still: Record<string, Rect> = {
          ...Object.fromEntries(p.goals.map((r, i) => [`card ${String(i)}`, r])),
          ...(p.clue ? { clue: p.clue } : {}),
          ...(p.note ? { note: p.note } : {}),
          go: g.key(GO),
          notepad: g.key('Notepad'),
          learn: g.key('Learn how'),
          real: g.key('For real?'),
          line: { x: num('x'), y: num('y'), w: num('width'), h: num('height') },
        }
        for (const [i, s] of p.slots.entries())
          for (const ramp of p.ramps) {
            const from = [s.cell.x + s.cell.w / 2, s.cell.y + s.cell.h * 0.45] as const
            const to = [ramp.x + ramp.way * ramp.R * 0.45, ramp.y - ramp.R * 0.25] as const
            g.send('down', from)
            for (let n = 1; n <= 9; n++) {
              g.send('move', [
                from[0] + ((to[0] - from[0]) * n) / 9,
                from[1] + ((to[1] - from[1]) * n) / 9,
              ])
              run(0.3)
              // It is the last thing that is drawn.
              const held = g.root.querySelector('#art > g:last-of-type')!
              const d = held.querySelector(`path[fill="${FILLS[i]!}"]`)?.getAttribute('d') ?? ''
              const [x, y, x0, y0, x1, y1] = (
                /^M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)A\S+ \S+ 0 . . ([-\d.]+) ([-\d.]+)Z$/.exec(
                  d,
                ) ?? []
              )
                .slice(1)
                .map(Number) as [number, number, number, number, number, number]
              expect(x, 'it is held').toBeDefined()
              const box: Rect = {
                x: Math.min(x, x0, x1),
                y: Math.min(y, y1),
                w: Math.abs(x0 - x),
                h: Math.abs(y0 - y1),
              }
              for (const [name, r] of Object.entries(still)) {
                const by = apart(box, r)
                if (by < 8) bad.add(`${String(level)}: wedge ${String(i)}, ${name}`)
              }
              expect(box.x).toBeGreaterThanOrEqual(0)
              expect(box.x + box.w).toBeLessThanOrEqual(window[0])
            }
            g.send('cancel', to)
            run(0.6)
          }
        g.game.stop()
      }
      expect([...bad]).toEqual([])
    },
    30_000,
  )
})

describe('every angle is what it says (EU §4)', () => {
  it('in the rack, on the ramps, and on the cards, for every round', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        for (const w of [null, answers(j)[0]!]) {
          const g = stand(level, [927, 400], w, {}, j.id)
          j.rack.forEach((v, i) => {
            const drawn = slices(g, FILLS[i]!)
            // On the card of the mystery as well.
            expect(drawn.length, j.id).toBeGreaterThanOrEqual(1)
            for (const a of drawn)
              expect(Math.abs(a - v), `${j.id}: ${String(v)}`).toBeLessThan(0.6)
          })
          g.game.stop()
        }
        const g = stand(level, [927, 400], null, {}, j.id)
        const cream = slices(g, '#ffe9b8').map(Math.round)
        for (const n of j.needs) expect(cream, j.id).toContain(n)
        g.game.stop()
      }
  }, 40_000)
  it('SK-15: the red line stands where the top had to be', () => {
    for (const [level, w] of [
      [1, W([1, 4])],
      [1, W([2])],
      [5, W([0, 2], [1, 3, 4])],
    ] as const) {
      const g = stand(level, [927, 400], w)
      hurried(g, [927, 400])
      const lines = [...g.root.querySelectorAll('#art path[stroke-dasharray="11 8"]')].map((q) => {
        const [x0, y0, x1, y1] = (q.getAttribute('d')!.match(/[-\d.]+/g) ?? []).map(Number) as [
          ...[number, number, number, number],
        ]
        return Math.round((Math.atan2(y0 - y1, Math.abs(x1 - x0)) * 180) / Math.PI)
      })
      expect(lines).toEqual(job(level).needs)
      g.game.stop()
    }
  })
})
