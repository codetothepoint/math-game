// What is dragged in Slide Repair, and what must keep off it (specs/stalls/w04-slide-repair.md SR-08, SR-09; FR-03, FR-07; SH-31).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { ROUNDS, tilts } from '../../src/stalls/slide-repair/rounds.ts'
import { gripAt } from '../../src/stalls/slide-repair/scene.ts'
import { GRIP, gripOn } from '../../src/stalls/slide-repair/spots.ts'
import { boxOf, keep } from '../../src/stalls/slide-repair/tool.ts'
import { run, setUp, tidy, type Stand } from '../shop-stand.ts'
import { ALL, laid, planOf, slideOf, stand, type Size } from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
const apart = (a: Rect, b: Rect, by: number): boolean =>
  a.x + a.w + by <= b.x || b.x + b.w + by <= a.x || a.y + a.h + by <= b.y || b.y + b.h + by <= a.y
const grown = (x: number, y: number, r: number): Rect => ({
  x: x - r,
  y: y - r,
  w: 2 * r,
  h: 2 * r,
})
/** The big buttons, the cart, and what Caroline says. */
function still(g: Stand, level: Level, size: Size): Rect[] {
  const line = g.root.querySelector('#line rect')
  const at = (n: string): number => Number(line?.getAttribute(n))
  return [
    planOf(slideOf(level), size).cart,
    { x: at('x'), y: at('y'), w: at('width'), h: at('height') },
    ...g.big().map(({ x, y, w, h }) => ({ x, y, w, h })),
  ]
}

describe('FR-03: what a finger drags has its way to itself', () => {
  for (const [name, size] of Object.entries(ALL))
    it(`the protractor, the grips and the arm, in ${name}`, () => {
      for (const level of LEVELS) {
        const g = stand(level, size)
        const all = still(g, level, size)
        g.game.stop()
        for (const s of ROUNDS.pool(level).filter((_, i) => i % 3 === 0)) {
          const { ground, scene } = planOf(s, size)
          const clear = (b: Rect, by = 4): void => {
            for (const r of all)
              expect(apart(b, r, by), `${s.id} ${JSON.stringify([b, r])}`).toBe(true)
          }
          const turns = Array.from({ length: 12 }, (_, i) => i * 30)
          for (const turn of turns) {
            for (const v of ground.way.slice(1, -1)) clear(boxOf({ ...v, turn }, ground.r))
            for (const [x, y] of [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
              [0.5, 0],
              [0.5, 1],
            ] as const)
              clear(
                boxOf(keep({ x: x * size[0], y: y * size[1], turn }, ground.r, scene), ground.r),
              )
          }
          if (s.job === 'build')
            for (let t = tilts(s)[0]; t <= tilts(s)[1]; t += 5) {
              const c = gripAt(planOf(s, size, t).ground, s)!
              clear(grown(c.x, c.y, GRIP))
            }
          if (s.job === 'bend')
            for (let d = 20; d <= 180; d += 10) {
              const c = gripOn(ground, d)
              clear(grown(c.x, c.y, GRIP))
            }
        }
      }
    })
  it('SR-08: while the protractor is in hand no name is in its way, and none is under it after that', () => {
    const size = ALL['wide']!
    const g = stand(2, size, { tool: laid(0, 180) })
    const text = (): string => g.root.getElementById('art')?.textContent ?? ''
    expect(text()).toContain('Corner 2')
    const { ground } = planOf(slideOf(2), size)
    const v = ground.way[1]!
    g.send('down', [v.x, v.y + 40])
    g.send('move', [v.x + 60, v.y + 60])
    run(0.1)
    expect(text()).not.toContain('Corner')
    g.send('up', [v.x + 60, v.y + 60])
    run(0.2)
    expect(text()).toContain('New pieces')
  })
})
