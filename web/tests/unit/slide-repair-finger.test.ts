// Slide Repair played by a finger, in all seven windows (specs/stalls/w04-slide-repair.md §2).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ROUNDS } from '../../src/stalls/slide-repair/rounds.ts'
import { gripAt } from '../../src/stalls/slide-repair/scene.ts'
import { gripOn } from '../../src/stalls/slide-repair/spots.ts'
import { NAME, RESULT } from '../../src/stalls/slide-repair/words.ts'
import { run, setUp, tidy, WINDOWS } from '../shop-stand.ts'
import {
  ALL,
  answer,
  art,
  laid,
  lay,
  made,
  planOf,
  SEND,
  slideOf,
  stand,
  toolOf,
  turnBy,
  xy,
} from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
describe('by a finger (SR-03 to SR-06, FR-04)', () => {
  for (const [name, size] of Object.entries(ALL))
    it(`lays the protractor on, turns it, and drags the piece there: ${name}`, () => {
      for (const level of [1, 2, 4] as const) {
        const s = slideOf(level)
        const g = stand(level, size)
        expect(art(g)).toMatch(/Drag the protractor/)
        s.corners.forEach((c, i) => {
          lay(g, s, size, i)
          expect(made(g).tool?.on, `level ${String(level)} corner ${String(i + 1)}`).toBe(i)
          turnBy(g, s, size, c.a)
          expect(made(g).tool?.turn).toBe(c.a)
          const card = g.key(NAME.piece(c.deg))
          const v = planOf(s, size).ground.way[i + 1]!
          g.drag(card.middle, [v.x + 14, v.y + 22])
          expect(s.rack[made(g).picks[i] ?? -1]).toBe(c.deg)
        })
        g.press(SEND)
        run(12)
        expect(g.line()).toMatch(/^Yes\. /)
        g.game.stop()
      }
    })
  it('is taken by touch too, and near it is near enough', () => {
    const s = slideOf(1)
    const size = WINDOWS.wide
    const g = stand(1, size, { tool: laid(0, 0) })
    const t = toolOf(g, s, size)
    const edge: readonly [number, number] = [t.x, t.y - t.r - 12]
    const touch = { pointerType: 'touch' } as const
    g.send('down', edge, 'art', touch)
    g.send('move', [edge[0] + 3, edge[1] - 2], 'art', touch)
    g.send('move', [edge[0] + 120, edge[1] - 60], 'art', touch)
    g.send('up', [edge[0] + 120, edge[1] - 60], 'art', touch)
    run(0.1)
    expect(made(g).tool?.on).toBeNull()
    expect(g.played).toContain('lift')
  })
  it('follows from its first movement, and comes a little over the finger', () => {
    const s = slideOf(1)
    const g = stand(1, WINDOWS.wide, { tool: laid(null, 20, 0.5, 0.5) })
    const t = toolOf(g, s, WINDOWS.wide)
    const dot = (): readonly number[] => {
      const all = [...(g.root.getElementById('art')?.querySelectorAll('ellipse') ?? [])].filter(
        (e) => e.getAttribute('rx') === '4.6',
      )
      return [Number(all[0]?.getAttribute('cx')), Number(all[0]?.getAttribute('cy'))]
    }
    const was = dot()
    g.send('down', [t.x + 30, t.y - 30])
    g.send('move', [t.x + 34, t.y - 30])
    run(0.5)
    expect(dot()[0]).toBeCloseTo((was[0] ?? 0) + 4, 0)
    expect((was[1] ?? 0) - (dot()[1] ?? 0)).toBeGreaterThan(12)
    g.send('up', [t.x + 34, t.y - 30])
  })
  it('SR-08: dragged far out it stops at the edge of the scene', () => {
    const s = slideOf(1)
    const g = stand(1, WINDOWS.wide, { tool: laid(null, 20, 0.5, 0.5) })
    const t = toolOf(g, s, WINDOWS.wide)
    for (const to of [
      [5, 5],
      [920, 390],
      [920, 5],
      [5, 390],
    ] as const) {
      const at = toolOf(g, s, WINDOWS.wide)
      g.drag([at.x + 20, at.y - 40], to)
      const { scene } = planOf(s, WINDOWS.wide)
      const now = toolOf(g, s, WINDOWS.wide)
      expect(now.x).toBeGreaterThan(scene.x)
      expect(now.x).toBeLessThan(scene.x + scene.w)
      expect(now.y).toBeGreaterThan(scene.y)
      expect(now.y).toBeLessThan(scene.y + scene.h)
    }
    void t
  })
  it('a piece that is dropped nowhere goes back, with no word', () => {
    const s = slideOf(1)
    const g = stand(1, WINDOWS.wide, { tool: laid(0, 0) })
    const before = made(g)
    g.drag(g.key(NAME.piece(s.rack[0] ?? 0)).middle, [200, 380])
    expect(made(g)).toEqual(before)
    expect(g.played.at(-1)).toBe('back')
  })
  it('SR-18: pulls the foot or the top, and the protractor stays with the foot', () => {
    for (const pull of ['foot', 'top'] as const)
      for (const size of Object.values(ALL)) {
        const s = ROUNDS.pool(3).find((r) => r.pull === pull)!
        const g = stand(3, size, { tool: laid(0, 0) }, s.id)
        const from = gripAt(planOf(s, size).ground, s)!
        const to = gripAt(planOf(s, size, s.plan).ground, s)!
        g.drag(xy(from), xy(to))
        expect(made(g).steep, `${pull} ${String(size)}`).toBe(s.plan)
        expect(made(g).tool).toMatchObject({ on: 0, turn: 0 })
        g.press(SEND)
        run(12)
        expect(g.line()).toBe(RESULT.built)
        g.game.stop()
      }
  })
  it('SR-20: turns the free arm to the degree, and the two buttons do the last ones', () => {
    const s = slideOf(5)
    for (const size of Object.values(ALL)) {
      const g = stand(5, size, { picks: answer(s).picks, bench: true })
      const { ground, on } = planOf(s, size)
      const way = [180, 160, 149].map((d) => xy(gripOn(ground, d)))
      g.send('down', way[0]!)
      g.send('move', way[1]!)
      g.send('move', way[2]!)
      g.send('up', way[2]!)
      run(0.04)
      expect(made(g).bend).toBe(149)
      const mid = (r: { x: number; y: number; w: number; h: number }) =>
        [r.x + r.w / 2, r.y + r.h / 2] as const
      for (let i = 0; i < 4; i++) g.tap(mid(on.less))
      g.tap(mid(on.more))
      expect(made(g).bend).toBe(146)
      // Nothing in the scene says what it is bent to, but the card and the note say what is wanted.
      expect(art(g).match(/146/g)).toHaveLength(2)
      g.press(SEND)
      run(12)
      expect(g.line()).toBe(RESULT.both)
      g.game.stop()
    }
  })
})
