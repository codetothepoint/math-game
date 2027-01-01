// Where things are in Road Crew, in every window (specs/stalls/w04-fair-shops.md FR-03 and FR-07, specs/stalls/w04-octus-shops.md SH-31).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run, setUp, setUpHollow, tidy, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { sheet } from '../../src/stalls/road-crew/card.ts'
import { DEEP, WIDE } from '../../src/stalls/road-crew/geo.ts'
import { gripOf, HOUSE, houseAt, rests, signsOf } from '../../src/stalls/road-crew/grips.ts'
import { beside, overlap } from '../../src/stalls/road-crew/room-for.ts'
import { fresh, laid, ROUNDS, type Job } from '../../src/stalls/road-crew/rounds.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { NONE } from '../culture-stand.ts'
import { clash, faults, type Spot } from '../hollow-rules.ts'
import { ALL, answer, jobOf, LOW, placeOf, planOf, stand, type Size } from '../road-crew-hands.ts'

beforeEach(setUpHollow)
afterEach(tidy)

const every = (f: (j: Job) => void): void => {
  for (const level of LEVELS) for (const j of ROUNDS.pool(level)) f(j)
}
/** The bridge's two points are letters in a picture, on the card smaller than words. */
const point = (words: string): boolean => /^[AB]$/.test(words)
const may = (a: string, b: string | null): boolean => point(a) || (b !== null && point(b))

describe('FR-03: nothing lies over what is dragged, or comes near it, all along its way', () => {
  for (const [name, window] of Object.entries(ALL))
    it(name, () => {
      const at = placeOf(window)
      every((j) => {
        const p = planOf(j, window)
        const g = gripOf(p.s)
        const still: Record<string, Rect> = {
          submit: { ...at.buttons.submit, w: window[0] - at.buttons.submit.x },
          learn: at.buttons.learnHow,
          real: at.forReal!,
          say: at.say,
          card: p.card,
        }
        for (const x of [0, WIDE])
          for (const y of [0, DEEP]) {
            // The corner pegs are as far out as a grip comes; held, it is up to 8 over the finger.
            const c = p.at([x, y])
            for (const [what, s] of Object.entries(still))
              expect(beside(s, c), `${name} ${what}`).toBeGreaterThanOrEqual(g + 8)
            const f = p.field
            expect(Math.min(c.x - f.x, f.x + f.w - c.x), name).toBeGreaterThanOrEqual(g + 3)
            expect(Math.min(c.y - f.y, f.y + f.h - c.y), name).toBeGreaterThanOrEqual(g + 3)
          }
      })
    })
})

describe('RC-03: where the grips rest', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`hides no house and no other grip, at first and when it is done (${name})`, () => {
      every((j) => {
        const p = planOf(j, window)
        const g = gripOf(p.s)
        const signs = signsOf(j, p).map((s) => s.box)
        for (const work of [fresh(j), answer(j)]) {
          const roads = laid(j, work)
          const two = rests(j, roads, p, signs)
          const spots = roads.flatMap((r, i) =>
            r.built ? [] : r.sort === 'ray' ? [two[i]![1]] : [...two[i]!],
          )
          const ends = roads.flatMap((r) => (r.sort === 'bridge' ? [r.a, r.b] : []))
          for (const [i, a] of spots.entries()) {
            const bridge = ends.some((e) => Math.hypot(p.at(e).x - a.x, p.at(e).y - a.y) < 0.1)
            const where = `${name} ${j.id} ${String(i)}`
            for (const h of j.homes) {
              const c = houseAt(p, h)
              if (!bridge)
                expect(Math.hypot(c.x - a.x, c.y - a.y), where).toBeGreaterThan(
                  HOUSE * p.s * 0.88 + g,
                )
            }
            for (const b of spots.slice(i + 1))
              expect(Math.hypot(a.x - b.x, a.y - b.y), where).toBeGreaterThan(2 * g + 2)
            for (const s of signs) if (!bridge) expect(beside(s, a), where).toBeGreaterThan(g * 0.8)
          }
        }
      })
    })
  it('the signs hide no house, no pond and no other sign', () => {
    for (const window of Object.values(ALL))
      every((j) => {
        const p = planOf(j, window)
        const signs = signsOf(j, p)
        const where = `${String(window)} ${j.id}`
        signs.forEach((s, i) => {
          for (const h of j.homes)
            expect(beside(s.box, houseAt(p, h)), `${where} ${s.text}`).toBeGreaterThan(15 * p.s)
          for (const o of signs.slice(i + 1)) expect(overlap(s.box, o.box, 2), where).toBe(false)
          if (j.pond) expect(beside(s.box, p.at(j.pond)), where).toBeGreaterThan(14 * p.s)
        })
      })
  })
})

describe('the card', () => {
  it('has letters of 13 dp and more in the seven windows, and a heading in most', () => {
    for (const [name, window] of Object.entries(ALL))
      every((j) => {
        const p = planOf(j, window)
        expect(sheet(p.card, j, p.small).size, `${name} ${j.id}`).toBeGreaterThanOrEqual(13)
      })
  })
})

describe('the notepad has the corner', () => {
  it.each(Object.values(ALL))('in a window of %i by %i', (...window) => {
    for (const level of LEVELS) {
      const g = stand(level, window)
      expect(g.all('Notepad')).toHaveLength(1)
      expect(g.all('Calculator')).toHaveLength(0)
      expect(faults(g, window, NONE, may).filter((f) => f.includes('Notepad'))).toEqual([])
      g.game.stop()
    }
  })
})

/** What is read at the opening, when it is done, and in the result. */
function looked(window: Size, look: (g: Stand, where: string) => void, nth: number): void {
  for (const level of LEVELS) {
    const pool = ROUNDS.pool(level)
    for (const j of [jobOf(level), pool[(nth * 3 + 1) % pool.length]!, pool.at(-1 - (nth % 3))!]) {
      const g = stand(level, window, null, j.id, true)
      look(g, `${j.id} at first`)
      g.game.stop()
      const h = stand(level, window, answer(j), j.id, true)
      look(h, `${j.id} done`)
      h.press('Open the roads')
      run(1)
      h.tap([window[0] / 2, window[1] / 2])
      run(0.3)
      expect(h.line()).toMatch(/^Yes\. /)
      look(h, `${j.id} opened`)
      h.game.stop()
    }
  }
}
describe('nothing that is read touches anything else that is read', () => {
  beforeEach(setUp)
  Object.entries(ALL).forEach(([name, window], nth) => {
    it(
      name,
      () => {
        const bad = new Map<string, string>()
        looked(
          window,
          (g, where) => {
            for (const f of faults(g, window, NONE, may)) if (!bad.has(f)) bad.set(f, where)
          },
          nth,
        )
        expect([...bad].map(([f, where]) => `${f}: ${where}`)).toEqual([])
      },
      30_000,
    )
  })
})

describe('FR-07: the smallest phones', () => {
  const alone = /^(Pick up|Move it)/
  /** All there is to touch is in the window, 44 dp or more, with nothing over it. */
  function wrong(g: Stand, [W, H]: Size): string[] {
    const keys = g.all(/./).filter(({ node }) => !alone.test(node.getAttribute('aria-label') ?? ''))
    const out: string[] = []
    keys.forEach((k, i) => {
      const name = k.node.getAttribute('aria-label') ?? ''
      if (Math.min(k.w, k.h) < 44) out.push(`${name} is small`)
      if (k.x < -0.5 || k.y < -0.5 || k.x + k.w > W + 0.5 || k.y + k.h > H + 0.5)
        out.push(`${name} is off`)
      for (const o of keys.slice(i + 1))
        if (clash([k.x, k.y, k.w, k.h] as Spot, [o.x, o.y, o.w, o.h] as Spot, 4.5))
          out.push(`${name} on ${o.node.getAttribute('aria-label') ?? ''}`)
    })
    return out
  }
  const read = (g: Stand, window: Size): string[] =>
    faults(g, window, NONE, may).filter((f) => {
      const [, size] = / is only ([\d.]+)$/.exec(f) ?? []
      return size ? Number(size) < 9.4 : true
    })
  LOW.forEach((window, nth) => {
    it(`can be played and read in ${window.join(' by ')}`, () => {
      const bad = new Set<string>()
      looked(
        window,
        (g, where) => {
          for (const f of [...wrong(g, window), ...read(g, window)]) bad.add(`${where}: ${f}`)
        },
        nth,
      )
      expect([...bad]).toEqual([])
      every((j) => {
        const p = planOf(j, window)
        expect(() => sheet(p.card, j, p.small), j.id).not.toThrow()
      })
    }, 30_000)
  })
})
