// What comes of it when somebody tries the slide (specs/stalls/w04-slide-repair.md §3).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RIDERS, rider, stuck } from '../../src/stalls/slide-repair/riders.ts'
import type { Work } from '../../src/stalls/slide-repair/rounds.ts'
import { RESULT, WHY } from '../../src/stalls/slide-repair/words.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import * as part from '../../src/stalls/slide-repair/open.ts'
import { ALL, answer, art, SEND, slideOf, stand } from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
const tried = (level: Level, work: Partial<Work>): Stand => {
  const s = slideOf(level)
  const g = stand(level, WINDOWS.wide, { ...answer(s), ...work })
  g.press(SEND)
  run(12)
  return g
}
const ticks = (g: Stand): number =>
  g.root.getElementById('art')?.querySelectorAll('circle[fill="#2f9e44"]').length ?? 0

describe('the results', () => {
  it('a piece that fits: what was measured and the piece, with a tick', () => {
    const g = tried(1, {})
    expect(g.line()).toBe(RESULT.right)
    expect(art(g)).toContain('Corner140°Your piece140°')
    expect(ticks(g)).toBe(1)
    expect(g.played).toEqual(expect.arrayContaining(['peg', 'cog', 'slide', 'hop', 'clap', 'ding']))
  })
  it('EU-03: one that doesn’t: the player’s own number, and never the right one', () => {
    for (const [pick, line, more] of [
      [0, RESULT.sharp, WHY.wider],
      [1, RESULT.back, WHY.wider],
      [3, RESULT.flat, WHY.narrower],
    ] as const) {
      const g = tried(1, { picks: [pick] })
      expect(g.line()).toBe(line)
      expect(art(g)).toContain(more.split(' ').slice(0, 2).join(' '))
      expect(art(g)).not.toContain('140')
      expect(ticks(g)).toBe(0)
      expect(g.labels()).toContain('Change it')
      g.game.stop()
    }
  })
  it('PT-04, SR-10: with two, the one that fits has its tick, and the line names the other', () => {
    const g = tried(2, { picks: [1, 5] })
    expect(g.line()).toBe(RESULT.back2)
    expect(ticks(g)).toBe(1)
    expect(art(g)).not.toContain('140')
    const both = tried(2, {})
    expect(both.line()).toBe(RESULT.both)
    expect(ticks(both)).toBe(2)
  })
  it('level 3: too flat, too steep, and exactly', () => {
    expect(tried(3, { steep: 35 }).line()).toBe(RESULT.low)
    const g = tried(3, { steep: 50 })
    expect(g.line()).toBe(RESULT.steep)
    expect(art(g)).toContain('Your slide50°The plan40°')
    expect(tried(3, {}).line()).toBe(RESULT.built)
  })
  it('level 5: each of its two parts is judged by itself', () => {
    expect(tried(5, { picks: [0] }).line()).toBe(RESULT.flat1)
    expect(tried(5, { bend: 145 }).line()).toBe(RESULT.sharp2)
    expect(tried(5, { bend: 34 }).line()).toBe(RESULT.back2)
    expect(tried(5, { picks: [0], bend: 34 }).line()).toBe(RESULT.flat1)
  })
  it('a screen reader hears who tried it, with what', () => {
    const g = stand(2, WINDOWS.wide, answer(slideOf(2)))
    g.press(SEND)
    expect(g.said()).toMatch(
      /tries the slide, with a 130° piece in corner 1 and a 140° piece in corner 2\./,
    )
  })
})

describe('who rides (§3)', () => {
  it('seven take turns, and each can sit, stand, and be stuck in the sand', () => {
    expect(RIDERS).toHaveLength(7)
    const seen = new Set<string>()
    for (const who of RIDERS) {
      for (const how of [
        {},
        { mood: 'wow', up: 1 },
        { mood: 'glad', up: 1, pose: 'stand' },
      ] as const)
        seen.add(rider(who, how))
      seen.add(stuck(who, 0))
      expect(stuck(who, 0.1)).not.toBe(stuck(who, 0))
    }
    expect(seen.size).toBe(28)
    expect([...seen].join('')).not.toMatch(/NaN|undefined/)
    const said = new Set<string>()
    for (let seed = 0; seed < 40; seed++) {
      const s = slideOf(1)
      const g = open(part, {
        window: WINDOWS.wide,
        calm: true,
        kept: kept(1, s.id, { seed: seed * 53687091, work: answer(s), begun: true }),
      })
      g.press(SEND)
      said.add(/A \w+( dog)?/.exec(g.said())?.[0] ?? '')
      g.game.stop()
    }
    expect(said.size).toBe(7)
  })
  it('everybody stays in the picture, all the way, in narrow windows and wide ones', () => {
    for (const size of [WINDOWS.wide, WINDOWS.small, ALL['upright']!])
      for (const level of [1, 2, 3] as const) {
        const s = slideOf(level)
        const right = answer(s)
        for (const work of [
          right,
          s.job === 'build'
            ? { ...right, steep: s.plan + 15 }
            : { ...right, picks: [0, ...right.picks.slice(1)] },
        ]) {
          const g = stand(level, size, work)
          g.press(SEND)
          for (let t = 0; t < 4.4; t += 0.3) {
            run(0.3)
            for (const m of (g.root.getElementById('art')?.innerHTML ?? '').matchAll(
              /translate\(([-\d.]+) ([-\d.]+)\) rotate\([-\d.]+\) scale\(-?\d/g,
            )) {
              expect(Number(m[1])).toBeGreaterThan(0)
              expect(Number(m[1])).toBeLessThan(size[0])
              expect(Number(m[2])).toBeGreaterThan(0)
              expect(Number(m[2])).toBeLessThan(size[1])
            }
          }
          g.game.stop()
        }
      }
  })
})
