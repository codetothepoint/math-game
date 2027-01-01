// Where things are in Surveyor's Tent, in every window (specs/stalls/w04-fair-shops.md FR-03 and FR-07, specs/stalls/w04-octus-shops.md SH-31).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setUp, setUpHollow, tidy, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)

import { GRIP, gripAt, slack, toEdge } from '../../src/stalls/surveyors-tent/field.ts'
import { along, OUT } from '../../src/stalls/surveyors-tent/lay.ts'
import { pulls, ROUNDS } from '../../src/stalls/surveyors-tent/rounds.ts'
import { TENT } from '../../src/stalls/surveyors-tent/view.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { NONE } from '../culture-stand.ts'
import { clash, faults, nothingTouches, type Spot } from '../hollow-rules.ts'
import {
  ALL,
  answer,
  bring,
  findOf,
  LOW,
  placeOf,
  planOf,
  slip,
  stand,
  type Size,
} from '../surveyors-tent-hands.ts'
import { run, WINDOWS } from '../shop-stand.ts'

beforeEach(setUpHollow)
afterEach(tidy)

/** A lighter copy of a number lies under it, and the letters on a badge, on a chest or over a worm are parts of a picture. */
const drawn = (words: string): boolean => /^([NESW12z])$/.test(words)
/** On the ground a handle, a find or the dog may stand before a number of the compass or a name. Words on the card never touch. */
const ground = (a: string, b: string | null): boolean => drawn(a) || (b !== null && drawn(b))

describe('FR-03: nothing lies over what is dragged, or comes near it, all along its way', () => {
  const near = (a: Rect, b: Rect, by: number): boolean =>
    a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by
  for (const [name, window] of Object.entries(ALL))
    it(name, () => {
      const at = placeOf(window)
      for (const level of LEVELS)
        for (const r of ROUNDS.pool(level)) {
          const p = planOf(r, window)
          const still: Record<string, Rect> = {
            submit: { ...at.buttons.submit, w: window[0] - at.buttons.submit.x },
            learn: at.buttons.learnHow,
            real: at.forReal!,
            say: at.say,
            card: p.card,
          }
          r.marks.forEach((_, i) => {
            if (!pulls(r, i)) return
            const from = p.marks[i]!
            for (let d = 0; d < 360; d += 5)
              // Let go of, and as far out as a finger can take it.
              for (const out of [gripAt(p, i, d, []), toEdge(from, d, p.field, GRIP + 5)]) {
                const c = along(from, d, out)
                const box = { x: c.x - GRIP, y: c.y - GRIP, w: GRIP * 2, h: GRIP * 2 }
                for (const [what, s] of Object.entries(still))
                  expect(near(box, s, 7.9), `${name} ${r.id} ${String(d)}: ${what}`).toBe(false)
              }
          })
        }
    })
})

describe('at first', () => {
  it('SV-02: every handle is outside the compass, and clear of the others, the barn and the landmarks', () => {
    for (const window of Object.values(ALL))
      for (const level of LEVELS) {
        const r = findOf(level)
        const p = planOf(r, window)
        const taken: { x: number; y: number }[] = []
        r.marks.forEach((_, i) => {
          if (!pulls(r, i)) return
          const from = p.marks[i]!
          const d = slack(p, i, taken)
          const out = Math.min(p.r + OUT + GRIP + 7, toEdge(from, d, p.field, GRIP + 5))
          expect(out, `${String(window)} ${r.id}`).toBeGreaterThanOrEqual(p.r + OUT + GRIP)
          const a = along(from, d, out)
          for (const t of taken) expect(Math.hypot(t.x - a.x, t.y - a.y)).toBeGreaterThan(GRIP * 2)
          taken.push(a)
        })
      }
  })
})

describe('the notepad has the corner', () => {
  it.each(Object.values(ALL))('in a window of %i by %i', (...window) => {
    for (const level of LEVELS) {
      const g = stand(level, window)
      expect(g.all('Notepad')).toHaveLength(1)
      expect(g.all('Calculator')).toHaveLength(0)
      expect(faults(g, window, NONE, ground).filter((f) => f.includes('Notepad'))).toEqual([])
      g.game.stop()
    }
  })
})

describe('without it', () => {
  beforeEach(setUp)
  nothingTouches(TENT, {
    right: (g, r) => {
      bring(g, r, answer(r))
    },
    miss: (g, r, which) => {
      const i = r.job === 'mixed' ? 2 : r.job === 'write' && r.blocked?.[0] === 0 ? 1 : 0
      bring(
        g,
        r,
        slip(r, i, (d) => d + [180, 30, -30][which % 3]!),
      )
    },
    may: ground,
    windows: Object.values(ALL),
    called: [/^Dig( there| both)?$/, /^Change it$/],
    rounds: 1,
  })
})

describe('FR-07: the smallest phones', () => {
  it('nothing Radhanath says comes down over the field, and its compass', () => {
    for (const window of [WINDOWS.wide, ...LOW.filter(([w, h]) => w > h)])
      for (const level of LEVELS)
        for (const r of ROUNDS.pool(level).filter((_, i) => i % 4 === 0)) {
          const i = r.job === 'mixed' ? 2 : r.job === 'write' && r.blocked?.[0] === 0 ? 1 : 0
          const g = stand(
            level,
            window,
            slip(r, i, (d) => -d),
            r.id,
            true,
          )
          const low = (): number => {
            const b = g.root.querySelector('#line rect')!
            return Number(b.getAttribute('y')) + Number(b.getAttribute('height'))
          }
          const { field } = planOf(r, window)
          expect(low(), `${String(window)} ${r.id}`).toBeLessThanOrEqual(field.y)
          g.press(/^Dig/)
          run(1)
          g.tap([window[0] / 2, window[1] / 2])
          run(0.3)
          expect(g.line()).toMatch(/^Not yet/)
          expect(low(), `${String(window)} ${r.id}: ${g.line()}`).toBeLessThanOrEqual(field.y)
          g.game.stop()
        }
  }, 40_000)
  const alone = /^(Turn the|Put the compass)/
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
  /** What is read on the card, in the bubble and on the buttons: about 10 dp and more, and clear of everything else. */
  const read = (g: Stand, window: Size): string[] =>
    faults(g, window, NONE, ground).filter((f) => {
      const [, size] = / is only ([\d.]+)$/.exec(f) ?? []
      return size ? Number(size) < 9.8 : true
    })
  it.each(LOW)('can be played and read in %i by %i', (...window) => {
    const bad = new Set<string>()
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      for (const r of [findOf(level), pool[4]!, pool[8]!]) {
        for (const how of ['first', 'right', 'miss'] as const) {
          const work =
            how === 'first'
              ? null
              : how === 'right'
                ? answer(r)
                : slip(r, level === 4 && r.blocked?.[0] === 0 ? 1 : 0, (d) => d + 30)
          const g = stand(level, window, work, r.id, true)
          for (const f of [...wrong(g, window), ...read(g, window)]) bad.add(`${r.id} ${how}: ${f}`)
          if (how !== 'first' && r === findOf(level)) {
            g.press(/^Dig/)
            run(1)
            g.tap([window[0] / 2, window[1] / 2])
            run(0.3)
            for (const f of [...wrong(g, window), ...read(g, window)])
              bad.add(`${r.id} ${how}, judged: ${f}`)
          }
          g.game.stop()
        }
      }
    }
    expect([...bad]).toEqual([])
  })
})
