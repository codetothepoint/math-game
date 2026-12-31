// Where things are in Paddock Builder, in every window (specs/stalls/w04-fair-shops.md FR-03, specs/stalls/w04-octus-shops.md SH-31).
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { highOf, inFront, plateTop, plateUp } from '../../src/stalls/paddock-builder/fence.ts'
import { hedgeBox } from '../../src/stalls/paddock-builder/ground.ts'
import { gripAt, lettersOf, midGrip, place, plan } from '../../src/stalls/paddock-builder/plan.ts'
import { allowed, ROUNDS } from '../../src/stalls/paddock-builder/rounds.ts'
import { SQUARE } from '../../src/stalls/paddock-builder/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { ALL, penOf, planOf, stand } from '../paddock-hands.ts'
import { setUp, tidy, wideOf } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

describe('where things are (FR-03, SH-31)', () => {
  const near = (a: Rect, b: Rect, by: number): boolean =>
    a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
  for (const [name, window] of Object.entries(ALL))
    it(`nothing lies over what is dragged, or comes near it, all along its way (${name})`, () => {
      const [W, H] = window
      for (const level of LEVELS)
        for (const p of level === 4
          ? ROUNDS.pool(4)
          : level === 3
            ? ROUNDS.pool(3)
            : [penOf(level)]) {
          const q = planOf(p, window)
          const at = place(q.view, shapeOf(W, H))
          const { field: f, ground: d } = q
          const label = wideOf(SQUARE, 14)
          const still: Record<string, Rect> = {
            submit: { ...at.buttons.submit, w: W - at.buttons.submit.x }, // and the notepad beside it
            learn: at.buttons.learnHow,
            real: at.forReal!,
            say: at.say,
            ...(p.job === 'sized'
              ? { order: q.order, shelf: q.shelf, less: q.less, more: q.more, count: q.count }
              : {
                  roll: q.roll,
                  ...Object.fromEntries(q.herds.map((r, i) => [`herd ${String(i)}`, r])),
                }),
            ...(q.wall ? { barn: { ...q.wall, h: q.wall.h - 12 } } : {}),
            ...(p.job === 'sized'
              ? { hedge: hedgeBox(d, p.side) }
              : { label: { x: q.label.x - label - 19, y: q.label.y - 12, w: label + 19, h: 15 } }),
          }
          const moving: Rect[] = []
          const round = (c: { x: number; y: number }, r = 24): Rect => ({
            x: c.x - r,
            y: c.y - r,
            w: r * 2,
            h: r * 2,
          })
          if (p.job === 'sized')
            for (let n = 1; n <= 20; n++) {
              const high = p.side * d.s
              moving.push(round({ x: d.x + n * d.s, y: d.foot - high / 2 }))
              moving.push({ x: d.x + n * d.s - 7, y: d.foot - high, w: 14, h: high })
            }
          else
            for (let c = 1; c <= f.cols; c++)
              for (let r = 1; r <= f.rows; r++) {
                if (!allowed(p, ...(f.turned ? ([r, c] as const) : ([c, r] as const)))) continue
                moving.push(round(gripAt(f, c, r)))
                if (p.job === 'two' && c < f.cols) moving.push(round(midGrip(f, c, r)))
              }
          for (const m of moving) {
            expect(m.x >= 0 && m.y >= 0 && m.x + m.w <= W && m.y + m.h <= H, p.id).toBe(true)
            for (const [what, r] of Object.entries(still))
              if (near(m, r, 7.9))
                throw new Error(`${what} is on the way in ${p.id}: ${JSON.stringify([m, r])}`)
          }
          // Nothing that stands still lies on anything else either, nor off the window.
          const all = Object.entries(still)
          for (const [i, [a, r]] of all.entries()) {
            expect(
              r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.1 && r.y + r.h <= H,
              `${p.id} ${a}`,
            ).toBe(true)
            for (const [b, o] of all.slice(i + 1))
              expect(near(r, o, 0), `${p.id}: ${a} on ${b}`).toBe(false)
          }
        }
    })
  it('the words on the cards stay on them, and are big enough to read, in every window and every round', () => {
    for (const window of Object.values(ALL))
      for (const level of LEVELS) {
        const pool = ROUNDS.pool(level)
        for (const p of [pool[0], pool.at(-1), pool[Math.floor(pool.length / 2)]]) {
          if (!p) continue
          const q = planOf(p, window)
          const g = stand(level, window, null, p.id)
          const cards = p.job === 'sized' ? [q.order, q.shelf] : [...q.herds, q.roll]
          for (const t of g.root.querySelectorAll('#art text')) {
            const size = Number(t.getAttribute('font-size'))
            expect(size, `${t.textContent} ${String(window)}`).toBeGreaterThanOrEqual(13.3)
            const b = t.getBoundingClientRect()
            const on = cards.find(
              (r) =>
                b.x + 4 > r.x && b.x < r.x + r.w && b.y + b.height / 2 > r.y && b.y < r.y + r.h,
            )
            if (on)
              expect(
                b.x + b.width,
                `${t.textContent} ${String(window)} ${p.id}`,
              ).toBeLessThanOrEqual(on.x + on.w - 2)
            expect(b.x + b.width).toBeLessThanOrEqual(window[0])
          }
          g.game.stop()
        }
      }
  }, 20_000)
  it('PB-06: nothing moves or changes its size for an open notepad', () => {
    for (const window of Object.values(ALL))
      for (const level of LEVELS) {
        const p = penOf(level)
        const q = planOf(p, window)
        const at = place(q.view, shapeOf(...window))
        const play = { ...at.play, x: at.play.x + 200, w: at.play.w / 2, h: at.play.h / 2 }
        const { view } = q
        expect(plan({ shape: shapeOf(...window), view, play, corner: at.corner }, p)).toEqual(q)
      }
  })
  it('PB-20: the two grips never touch, and the middle fence’s hangs under the grass', () => {
    for (const window of Object.values(ALL)) {
      const { field: f } = planOf(penOf(5), window)
      for (let r = 1; r <= f.rows; r++) {
        const [a, b] = [gripAt(f, 6, r), midGrip(f, 5, r)]
        expect(Math.hypot(a.x - b.x, a.y - b.y), String(window)).toBeGreaterThan(44)
        expect(b.y - 24).toBeGreaterThan(f.y + r * f.s)
      }
    }
  })
  it('PB-20: the faces stand clear over the paddock’s top fence, and under what a square is', () => {
    for (const window of Object.values(ALL)) {
      const { field: f, label } = planOf(penOf(5), window)
      const size = lettersOf(f.s)
      // Only their rim is on the tips of the pickets.
      expect(plateUp(f.s, size) - (plateTop(f.s, size) - plateUp(f.s, size))).toBeGreaterThan(
        highOf(f.s) - 6,
      )
      expect(label.y + 4, String(window)).toBeLessThan(f.y - plateTop(f.s, size))
      expect(label.y - 14).toBeGreaterThan(53)
    }
  })
  it('PB-01: the fence in front leaves the last row of squares in sight', () => {
    for (const s of [22, 27, 38, 64]) {
      const tops = [...inFront(0, 100, 1, s).matchAll(/L[\d.]+ ([\d.]+)L/g)].map((m) =>
        Number(m[1]),
      )
      expect(tops.length).toBeGreaterThan(1)
      expect((100 - Math.min(...tops)) / s, String(s)).toBeLessThan(0.25)
    }
  })
})
