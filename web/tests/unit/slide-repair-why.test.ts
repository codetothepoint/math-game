// specs/stalls/w04-slide-repair.md SR-11: what stands beside a result, for every round and every piece that doesn't fit, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { go } from '../../src/stalls/slide-repair/ground.ts'
import { rests } from '../../src/stalls/slide-repair/ride.ts'
import { fitOf, judge, pieceAt, ROUNDS, type Work } from '../../src/stalls/slide-repair/rounds.ts'
import { wide } from '../../src/stalls/slide-repair/pen.ts'
import { lensR } from '../../src/stalls/slide-repair/scene.ts'
import { benchLens, lensSpot, spotOf } from '../../src/stalls/slide-repair/spots.ts'
import { lensTens, rimIn, type Laid } from '../../src/stalls/slide-repair/tool.ts'
import { DASHED, said } from '../../src/stalls/slide-repair/why.ts'
import type { Point } from '../../src/town-games/stage.ts'
import { inkOf, run, setUp, tidy } from '../shop-stand.ts'
import { ALL, answer, planOf, SEND, slideOf, SMALLEST, stand } from '../slide-hands.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

/** How far past the rim a point in the glass is. */
const past = (at: Point, rl: number, t: Laid, deg: number, p: Point): number => {
  const [c, R] = rimIn(at, rl, t, deg)
  return Math.hypot(p.x - c.x, p.y - c.y) - R
}
const apart = (a: Rect, b: Rect): number =>
  Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h)

describe('SR-11: the tags beside a result', () => {
  it.each(Object.entries({ ...ALL, ...SMALLEST }))(
    'are all there, clear of each other and of who came down: %s',
    (_, size) => {
      for (const level of [1, 2, 4, 5] as const)
        for (const s of ROUNDS.pool(level)) {
          const { ground: f } = planOf(s, size)
          const right = answer(s)
          const works: Work[] = [right]
          s.corners.forEach((c, i) => {
            if (s.job === 'bend' && i === 1)
              for (const bend of [
                20,
                c.deg - 30,
                c.deg - 6,
                c.deg - 1,
                c.deg + 1,
                180 - c.deg,
                179,
              ])
                works.push({ ...right, bend: Math.max(20, bend) })
            else
              for (const p of s.rack.keys())
                works.push({
                  ...right,
                  picks: right.picks.map((q, k) => (k === i ? p : q === p ? null : q)),
                })
          })
          for (const w of works) {
            if (w.picks.includes(null)) {
              // The piece that was taken from the other corner: another goes there.
              const free = s.rack.findIndex((__, k) => !w.picks.includes(k))
              ;(w.picks as number[])[w.picks.indexOf(null)] = free
            }
            const end = judge(s, w)
            const all = said(s, w, end, f)
            const why = `${s.id} ${JSON.stringify(w.picks)} ${String(w.bend)}`
            const fits = s.corners.filter((c, i) => pieceAt(s, w, i) === c.deg).length
            const c = end.right ? null : s.corners[end.at]!
            const back = c !== null && fitOf(c, pieceAt(s, w, end.at)) === 'back'
            expect(all, why).toHaveLength(fits + (c ? 1 : 0) + (back ? 1 : 0))
            const who = rests(s, w, end, f)
            for (const [i, a] of all.entries()) {
              for (const b of all.slice(i + 1)) expect(apart(a.at, b.at), why).toBeGreaterThan(3)
              if (who) expect(apart(a.at, who), why).toBeGreaterThan(1)
              expect(a.at.x).toBeGreaterThanOrEqual(f.scene.x)
              expect(a.at.x + a.at.w).toBeLessThanOrEqual(f.scene.x + f.scene.w)
              expect(a.at.y).toBeGreaterThanOrEqual(f.scene.y)
              expect(a.at.y + a.at.h).toBeLessThanOrEqual(f.scene.y + f.scene.h)
              // Nor over the middle of the red dashes.
              if (c) {
                const m = go(spotOf(f, end.at), c.to, (f.miss * DASHED + 8) / 2)
                expect(apart(a.at, { ...m, w: 0, h: 0 }), why).toBeGreaterThan(0)
              }
            }
          }
        }
    },
    30_000,
  )
})

it.each(Object.entries({ ...ALL, ...SMALLEST }))(
  'SR-09: what the cart says of two corners is all on it: %s',
  (_, size) => {
    const s = slideOf(2)
    const g = stand(2, size, { ...answer(s), picks: [s.rack.indexOf(50), s.rack.indexOf(140)] })
    g.press(SEND)
    run(12)
    const r = planOf(s, size).why
    const ours = inkOf(g.root.getElementById('art')!).filter((t) =>
      /^(Corner( \d)?|Your piece|The corner.*|wider than that\.)$/.test(t.words),
    )
    expect(ours.length).toBeGreaterThanOrEqual(6)
    for (const { words, spot } of ours) {
      const [x, y, w, h] = spot
      expect(x, words).toBeGreaterThan(r.x + 8)
      expect(x + w, words).toBeLessThan(r.x + r.w - 8)
      expect(y, words).toBeGreaterThan(r.y + 4)
      expect(y + h, words).toBeLessThan(r.y + r.h - 4)
    }
  },
)

describe('SR-20: the lens', () => {
  it.each(Object.entries({ ...ALL, ...SMALLEST }))(
    'has both of its tens whole, off the line of the rim: %s',
    (_, size) => {
      const look = (at: Point, rl: number, t: Laid, deg: number, why: string): void => {
        for (const { d, x, y, size: big } of lensTens(at, rl, t, deg)) {
          const [w, h] = [wide(String(d), big) / 2, big * 0.36]
          expect(big).toBeGreaterThanOrEqual(rl < 46 ? 10.9 : 12)
          const corners = [-1, 1].flatMap((i) =>
            [-1, 1].map((j) => ({ x: x + i * w, y: y + j * h })),
          )
          for (const c of corners) {
            expect(Math.hypot(c.x - at.x, c.y - at.y), `${why}: ${String(d)}`).toBeLessThan(rl - 2)
            expect(past(at, rl, t, deg, c), `${why}: ${String(d)}`).toBeGreaterThan(2)
          }
        }
      }
      for (const s of ROUNDS.pool(5)) {
        const { ground: g } = planOf(s, size)
        const c = s.corners[0]!
        const t = { ...spotOf(g, 0), turn: c.a }
        const { at, r } = lensSpot(g, t, lensR(g), c.deg, [])
        look(at, r, t, c.deg, s.id)
      }
      const { ground: g } = planOf(ROUNDS.pool(5)[0]!, size)
      for (let bend = 20; bend < 180; bend++) {
        const { at, r } = benchLens(g, lensR(g), bend)
        look(at, r, { ...g.bench.at, turn: 0 }, bend, `bent to ${String(bend)}`)
      }
    },
    30_000,
  )
})
