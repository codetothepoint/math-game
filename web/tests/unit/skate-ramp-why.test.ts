// specs/stalls/w04-skate-ramp.md SK-15: after a jump every line and its tag can be told apart, whatever was stacked.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { goalOf, type Scene } from '../../src/stalls/skate-ramp/hands.ts'
import {
  complete,
  ROUNDS,
  steepOf,
  type Job,
  type Work,
} from '../../src/stalls/skate-ramp/rounds.ts'
import { boxOf, crosses, tagSize, tipOf } from '../../src/stalls/skate-ramp/tags.ts'
import { whyOf } from '../../src/stalls/skate-ramp/why.ts'
import type { Plan } from '../../src/stalls/skate-ramp/plan.ts'
import { setUpHollow, tidy } from '../shop-stand.ts'
import { apart, LEVELS, planOf, viewOf, ways, WINDOWS } from '../skate-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

/** A round right after its jump. */
function ended(plan: Plan, job: Job, work: Work, view: ReturnType<typeof viewOf>): Scene {
  const s = {
    ...{ plan, job, work, seen: [], held: null, picked: null, over: null, ended: true },
    show: { go: job.needs.map(() => 3), why: 1 },
  }
  return { ...s, seen: job.rack.map((_, i) => goalOf(s, i, view)) }
}

describe('SK-15: the lines of a result and their tags', () => {
  const touch = (a: Rect, b: Rect): boolean => apart(a, b) < 4
  it.each(WINDOWS)(
    'have room for every stack there is, in %d by %d',
    (...window) => {
      const view = viewOf(window)
      let many = 0
      let bare = 0
      for (const level of LEVELS)
        for (const [n, j] of ROUNDS.pool(level).entries()) {
          if (n % 5) continue
          const q = planOf(window, j)
          for (const work of ways(j).filter((w) => complete(j, w))) {
            const s = ended(q, j, work, view)
            const all = j.needs.map((_, k) => whyOf(s, k))
            const tags = all.flatMap(({ lines }) => lines.filter((m) => m.rows.length))
            for (const [i, a] of tags.entries()) {
              for (const b of tags.slice(i + 1)) expect(touch(a.tag, b.tag), j.id).toBe(false)
              for (const r of [...q.goals, ...(q.clue ? [q.clue] : [])])
                expect(touch(a.tag, r), j.id).toBe(false)
              expect(a.tag.x).toBeGreaterThanOrEqual(0)
              expect(a.tag.x + a.tag.w).toBeLessThanOrEqual(window[0])
            }
            // Nor is one on the tag of a wedge.
            all.forEach(({ lines, tags: theirs }, k) => {
              if (!theirs) return
              const [w, h] = boxOf(['45°'], tagSize(q, true))
              for (const i of work.piles[k]!) {
                const t = s.seen[i]!
                const r = { x: t.tx - w / 2, y: t.ty - h / 2, w, h }
                for (const m of lines)
                  if (m.rows.length) expect(apart(m.tag, r), j.id).toBeGreaterThan(2)
              }
            })
            all.forEach(({ lines }, k) => {
              const p = q.ramps[k]!
              const off = steepOf(j, work)[k] !== j.needs[k]
              expect(lines).toHaveLength(off ? 2 : 1)
              // What was needed is always said.
              if (off) expect(lines[1]!.rows.join(' ')).toBe(`Needs ${String(j.needs[k])}°`)
              for (const a of lines)
                for (const b of lines)
                  if (b.rows.length)
                    expect(crosses([p.x, p.y], tipOf(p, a), b.tag, 0.5), j.id).toBe(false)
              many++
              if (!lines[0]!.rows.length) bare++
            })
          }
        }
      // Here and there a very low ramp has its number on the card alone (SK-09).
      expect(bare / many).toBeLessThan(0.02)
    },
    30_000,
  )
})
