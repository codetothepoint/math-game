// What is dragged in Slide Repair, and what must keep off it (specs/stalls/w04-slide-repair.md SR-08, SR-09; FR-03, FR-07; SH-31).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { fresh, ROUNDS, tilts } from '../../src/stalls/slide-repair/rounds.ts'
import { gripAt, lensR, names, type Seen } from '../../src/stalls/slide-repair/scene.ts'
import {
  benchLens,
  CLEAR,
  GRIP,
  gripOn,
  lensSpot,
  spotOf,
} from '../../src/stalls/slide-repair/spots.ts'
import {
  boxOf,
  clearTo,
  keep,
  offBody,
  offBox,
  offTool,
  protractor,
} from '../../src/stalls/slide-repair/tool.ts'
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
  it('SR-20: the lens hangs clear of the protractor and of the names beside it', () => {
    for (const size of Object.values(ALL))
      for (const s of ROUNDS.pool(5)) {
        const { ground, scene } = planOf(s, size)
        const t = { ...spotOf(ground, 0), turn: s.corners[0]!.a }
        const seen = { slide: s, work: fresh(s), ground } as unknown as Seen
        const shown = names(seen)
          .map((l) => l.at)
          .filter((b) => offBox(t, ground.r, b) >= CLEAR)
        const lens = lensSpot(ground, t, lensR(ground), s.corners[0]!.deg, shown)
        const why = `${s.id} ${String(size)}`
        expect(offTool(t, ground.r, lens.at), why).toBeGreaterThan(lens.r)
        for (const b of shown) {
          const x = Math.max(b.x, Math.min(b.x + b.w, lens.at.x))
          const y = Math.max(b.y, Math.min(b.y + b.h, lens.at.y))
          expect(Math.hypot(lens.at.x - x, lens.at.y - y), why).toBeGreaterThan(lens.r)
        }
        for (const l of [
          lens,
          ...[30, 47, 83, 84, 110, 146, 179].map((d) => benchLens(ground, lensR(ground), d)),
        ])
          expect(
            l.at.x - l.r >= scene.x &&
              l.at.x + l.r <= scene.x + scene.w &&
              l.at.y - l.r >= scene.y &&
              l.at.y + l.r <= scene.y + scene.h,
            why,
          ).toBe(true)
      }
  })
  it('SR-20: on the bench the lens keeps off the protractor and the grip, wherever the arm is', () => {
    for (const size of Object.values(ALL)) {
      const { ground } = planOf(slideOf(5), size)
      for (let d = 20; d < 180; d++) {
        const lens = benchLens(ground, lensR(ground), d)
        const why = `${String(d)} ${String(size)}`
        expect(
          offBody({ ...ground.bench.at, turn: 0 }, ground.bench.r, lens.at),
          why,
        ).toBeGreaterThan(lens.r)
        const grip = gripOn(ground, d)
        expect(Math.hypot(lens.at.x - grip.x, lens.at.y - grip.y), why).toBeGreaterThan(
          lens.r + GRIP,
        )
      }
    }
  })
  it('SR-02: the red dashes stop before they come to a number', () => {
    for (const r of [64, 100, 160])
      for (let turn = 0; turn < 360; turn += 15)
        for (let d = 5; d < 180; d += 5) {
          const far = clearTo({ x: 0, y: 0, turn }, r, turn + d)
          expect(far).toBeGreaterThan(r * 0.4)
          expect(far).toBeLessThanOrEqual(r * 0.64)
        }
  })
  it('SR-04: the lamp lights a number only where one is printed', () => {
    const art = (looked: number): string =>
      protractor({ x: 200, y: 200, turn: 0 }, 120, { marks: 5, deg: looked, looked: null })
    const lamps = (d: number): number => art(d).split('stroke="#9a6a00"').length - 1
    expect([140, 130, 180].map(lamps)).toEqual([1, 0, 0])
  })
})
