// Where things are in Lighthouse, in every window (specs/stalls/w04-fair-shops.md FR-03 and FR-07, specs/stalls/w04-octus-shops.md SH-31).
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  berthBox,
  buoyBoxes,
  CLEAR,
  DIAL,
  KNOB,
  off,
  out,
  place,
  placeOf,
  risesAt,
  waits,
} from '../../src/stalls/lighthouse/plan.ts'
import { apart, BUOYS, onDial, ROUNDS, type Job } from '../../src/stalls/lighthouse/rounds.ts'
import { clips } from '../../src/stalls/lighthouse/sea.ts'
import { docks, guest } from '../../src/stalls/lighthouse/show.ts'
import { FLASH, missLine } from '../../src/stalls/lighthouse/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import {
  ALL,
  home,
  jobOf,
  LEAST,
  planOf,
  play,
  stand,
  turnBy,
  wanted,
  type Size,
} from '../lighthouse-hands.ts'
import { inkOf, run, setUp, tidy, underLine, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const meet = (a: Rect, b: Rect, by = 0): boolean =>
  a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
/** One round for the pier, and one for each place the buoy can be. */
const PLACES: readonly Job[] = [
  jobOf(1),
  ...BUOYS.map((b) => ROUNDS.pool(5).find((j) => j.from === b)).filter((j) => j !== undefined),
]

describe('where things are (FR-03, FR-07)', () => {
  for (const [name, window] of Object.entries({ ...ALL, ...LEAST }))
    it(`nothing is on the knob’s way, or near it, and nothing is on anything else (${name})`, () => {
      const [W, H] = window
      const least = name in LEAST
      expect(PLACES.length).toBe(BUOYS.length + 1)
      for (const job of PLACES) {
        const q = planOf(job, window)
        const at = place(q.view, shapeOf(W, H))
        const still: Record<string, Rect> = {
          submit: { ...at.buttons.submit, w: W - at.buttons.submit.x }, // and the notepad beside it
          learn: at.buttons.learnHow,
          real: at.forReal ?? at.buttons.learnHow,
          say: at.say,
          card: q.card,
          ...(q.pier ? { pier: q.pier } : {}),
          ...Object.fromEntries(buoyBoxes(q.buoy).map((r, i) => [`buoy ${String(i)}`, r])),
        }
        for (let i = 0; i < q.berths.length; i++) {
          const b = q.berths[i]
          if (b) still[`berth ${String(i)}`] = berthBox(b, q.rest)
        }
        for (let d = 0; d < 360; d += 5) {
          const k = out(q, q.ring, d)
          expect(k.x - KNOB >= 0 && k.x + KNOB <= W && k.y - KNOB >= 58 && k.y + KNOB <= H).toBe(
            true,
          )
          for (const [what, r] of Object.entries(still))
            if (off(k, r) < KNOB + (least ? 0 : CLEAR) - 0.1)
              throw new Error(`${what} is on the way in ${job.id}: ${String(off(k, r))}`)
        }
        const all = Object.entries(still).filter(([n]) => !n.startsWith('berth'))
        for (const [i, [a, r]] of all.entries()) {
          expect(
            r.x >= 0 && r.y >= 0 && r.x + r.w <= W + 0.1 && r.y + r.h <= H,
            `${a} ${JSON.stringify(r)}`,
          ).toBe(true)
          for (const [b, o] of all.slice(i + 1))
            expect(meet(r, o), `${job.id}: ${a} on ${b}`).toBe(false)
        }
        // LH-19: the buoy is right on the line of its own number, and just beyond the knob.
        expect(q.buoy !== null, job.id).toBe(job.from > 0)
        if (q.buoy) {
          const { at } = q.buoy
          expect(apart(placeOf(q, at), job.from), job.id).toBeLessThan(0.1)
          const far = Math.hypot(at.x - q.x, at.y - q.y)
          expect(far).toBeGreaterThan(q.ring + KNOB)
          expect(far).toBeLessThan(q.ring + KNOB + 36)
        }
        if (!least) {
          expect(q.pier).not.toBeNull()
          if (q.buoy) expect(q.buoy.sign).not.toBeNull()
          expect(q.berths.length, job.id).toBeGreaterThanOrEqual(2) // the third goes straight in
        }
        expect(DIAL.rim * q.u).toBeGreaterThan(least ? 58 : job.from ? 94 : 105)
      }
    })
  it('LH-08: those who wait are never two in one place, and all in the sea, wherever they were found', () => {
    for (const window of Object.values(ALL))
      for (const level of LEVELS)
        for (const job of ROUNDS.pool(level).slice(0, 12)) {
          const q = planOf(job, window)
          const spots = waits(
            q,
            job.calls.slice(0, 2).map((c) => c.at),
          )
          const boxes = spots.map((p) => berthBox(p, q.rest))
          for (const [i, b] of boxes.entries()) {
            const { sea } = q
            expect(b.x >= sea.x - 1 && b.x + b.w <= sea.x + sea.w + 1, String(window)).toBe(true)
            expect(b.y >= sea.y - 1 && b.y + b.h <= sea.y + sea.h + 1, String(window)).toBe(true)
            for (const o of boxes.slice(i + 1)) expect(meet(b, o, -10), job.id).toBe(false)
          }
          for (const c of job.calls) {
            const p = risesAt(q, c.at)
            expect(p.y).toBeGreaterThan(q.sea.y)
            expect(p.y).toBeLessThan(q.sea.y + q.sea.h)
          }
        }
  })
})

describe('who comes and goes on the sea (LH-07, §3)', () => {
  it('LH-07: somebody else comes up in the middle of the lit place, in the sea and clear of the knob and the buoy, or sits on the knob', () => {
    for (const [name, window] of Object.entries({ ...ALL, ...LEAST }))
      for (const job of PLACES) {
        const q = planOf(job, window)
        let out1 = 0
        for (let d = 0; d < 360; d += 5) {
          const { x, y, who, k } = guest(q, d, 1)
          const knob = out(q, q.ring, d)
          if (who !== 1) {
            expect([x, y]).toEqual([knob.x, knob.y - KNOB])
            continue
          }
          out1++
          const mid = { x, y: y - 16 * k }
          expect(apart(placeOf(q, mid), d), name).toBeLessThan(0.1)
          expect(Math.hypot(mid.x - knob.x, mid.y - knob.y)).toBeGreaterThan(KNOB + 15)
          expect(mid.x > q.sea.x && mid.x < q.sea.x + q.sea.w).toBe(true)
          expect(mid.y > q.sea.y && mid.y < q.sea.y + q.sea.h).toBe(true)
        }
        expect(out1, name).toBeGreaterThan(name in LEAST ? 2 : 12)
      }
  })
  it('§3: at home the three boats are as large as there is room for, all in the sea and none on another', () => {
    for (const [name, window] of Object.entries({ ...ALL, ...LEAST })) {
      const q = planOf(jobOf(1), window)
      const { k, at } = docks(q)
      expect(k, name).toBeGreaterThan(name in LEAST ? q.k * 1.2 : 1.4)
      const boxes = at.map((p) => berthBox(p, k))
      for (const [i, b] of boxes.entries()) {
        expect(b.x >= q.sea.x && b.x + b.w <= q.sea.x + q.sea.w, name).toBe(true)
        expect(b.y >= q.sea.y && b.y + b.h <= q.sea.y + q.sea.h, name).toBe(true)
        for (const o of boxes.slice(i + 1)) expect(meet(b, o), name).toBe(false)
      }
    }
  })
  it('LH-02: the light ends at the card, which is a hole in what it can fall on', () => {
    for (const [name, window] of Object.entries(ALL)) {
      const q = planOf(jobOf(1), window)
      const holes = [...clips(q).matchAll(/ d="([^"]*)"/g)].map(
        ([, d = '']) => d.split('M').length - 2,
      )
      expect(holes, name).toEqual(q.shape === 'wide' ? [1, 1] : [0, 0])
    }
  })
})

/** What is written anywhere, in the window’s own pixels. */
const written = (g: Stand) =>
  ['art', 'ui'].flatMap((id) => {
    const layer = g.root.getElementById(id)
    return layer ? inkOf(layer) : []
  })
function readable(g: Stand, [W, H]: Size, at: string, least: number): void {
  const all = written(g).filter((t) => t.words.trim() && t.words !== '?')
  expect(all.length, at).toBeGreaterThan(4)
  for (const [i, t] of all.entries()) {
    const [x, y, w, h] = t.spot
    expect(x >= 0 && y >= 0 && x + w <= W && y + h <= H, `${t.words} ${at}`).toBe(true)
    expect(t.size, `${t.words} ${at}`).toBeGreaterThanOrEqual(least)
    for (const o of all.slice(i + 1)) {
      const [X, Y, A, B] = o.spot
      expect(
        x < X + A - 1 && X < x + w - 1 && y < Y + B - 1 && Y < y + h - 1,
        `${t.words} on ${o.words} ${at}`,
      ).toBe(false)
    }
  }
}
describe('what is written (SH-31, FR-07)', () => {
  for (const [name, window] of Object.entries({ ...ALL, ...LEAST }))
    it(`can be read, and lies on nothing else, at every level, before, during and after (${name})`, () => {
      const least = name in LEAST ? 9.7 : 13
      for (const level of LEVELS) {
        const job = jobOf(level)
        const at = `${name} ${String(level)}`
        const g = stand(level, window)
        readable(g, window, at, least)
        expect(underLine(g), at).toEqual([])
        const sign = wanted(job, 0) < 0 ? -1 : 1
        turnBy(g, wanted(job, 0) + sign * 60)
        g.press(FLASH)
        run(0.8)
        readable(g, window, `${at} missed`, least)
        expect(underLine(g), `${at} missed`).toEqual([])
        for (const b of g.all(/./)) {
          expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(48)
          expect(b.x >= 0 && b.y >= 0).toBe(true)
          expect(b.x + b.w <= window[0] + 0.1 && b.y + b.h <= window[1] + 0.1).toBe(true)
        }
        play(g)
        run(0.1)
        readable(g, window, `${at} done`, least)
        home(g)
        readable(g, window, `${at} home`, least)
        g.game.stop()
      }
    })
  it('LH-13: the longest of what is beside a result has room too', () => {
    for (const [name, window] of Object.entries(ALL))
      for (const level of [2, 4, 5] as const) {
        const pool = ROUNDS.pool(level)
        for (const job of [pool[3], pool.at(-1), pool[Math.floor(pool.length / 2)]]) {
          if (!job) continue
          const g = stand(level, window, { found: 2, turned: wanted(job, 2) }, { id: job.id })
          home(g)
          readable(g, window, `${name} ${job.id}`, 11.9)
          g.game.stop()
        }
      }
  })
  it('LH-07: the longest thing Hasan can say has room in every window', () => {
    const job = jobOf(5)
    for (const [name, window] of Object.entries({ ...ALL, ...LEAST })) {
      const g = stand(5, window, { found: 2 })
      turnBy(g, 170)
      g.press(FLASH)
      run(0.2)
      expect(g.line().replaceAll('\u00a0', ' ')).toBe(missLine(job, job.calls[2], 170))
      const box = g.root.querySelector('#line rect')
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((a) => Number(box?.getAttribute(a)))
      const ui = g.root.getElementById('line')
      for (const t of ui ? inkOf(ui) : []) {
        expect(t.spot[0], name).toBeGreaterThanOrEqual(x! - 0.5)
        expect(t.spot[0] + t.spot[2], name).toBeLessThanOrEqual(x! + w! + 0.5)
        expect(t.spot[1] + t.spot[3], name).toBeLessThanOrEqual(y! + h! + 0.5)
        expect(t.size).toBeGreaterThanOrEqual(name in LEAST ? 9.9 : 12.9)
      }
      expect(onDial(0)).toBe(0)
      g.game.stop()
    }
  })
})
