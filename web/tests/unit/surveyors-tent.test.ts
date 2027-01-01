// specs/stalls/w04-surveyors-tent.md §3 and §4: the rounds, what is right, and what is said of what isn't.
import { afterAll, describe, expect, it, vi } from 'vitest'
import { crossings, gripAt, GRIP } from '../../src/stalls/surveyors-tent/field.ts'
import { landmark, TITLE } from '../../src/stalls/surveyors-tent/landmarks.ts'
import { along, apart, bearing, hits, OUT } from '../../src/stalls/surveyors-tent/lay.ts'
import {
  judge,
  KINDS,
  pulls,
  ROUNDS,
  seenChest,
  settled,
  STEP,
  turned,
  writes,
  written,
  type Find,
  type Work,
} from '../../src/stalls/surveyors-tent/rounds.ts'
import { makeRests } from '../../src/stalls/surveyors-tent/hold.ts'
import type { Plan } from '../../src/stalls/surveyors-tent/plan.ts'
import { told } from '../../src/stalls/surveyors-tent/dug.ts'
import { LESSONS, lineOf } from '../../src/stalls/surveyors-tent/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { ALL, answer, findOf, LOW, planOf, slip } from '../surveyors-tent-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
type Rests = ReturnType<typeof makeRests>
const every = (f: (r: Find) => void): void => {
  for (const level of LEVELS) for (const r of ROUNDS.pool(level)) f(r)
}
const dirs = (r: Find): number[] =>
  r.marks.flatMap((m, i) => m.to.filter((d): d is number => d !== null && r.blocked?.[0] !== i))

describe('the rounds (SV-15 to SV-20, SV-27)', () => {
  it('SV-20: ten and more at each level, each its own, with other landmarks in other places', () => {
    for (const level of LEVELS) {
      const all = ROUNDS.pool(level)
      expect(all.length).toBeGreaterThanOrEqual(10)
      expect(new Set(all.flatMap((r) => r.marks.map((m) => m.kind))).size).toBe(KINDS.length)
      const numbers = all.map((r) => r.marks.map((m) => m.to.join()).join('|'))
      expect(new Set(numbers).size).toBe(all.length)
      for (const r of all) expect(new Set(r.marks.map((m) => m.kind)).size).toBe(r.marks.length)
    }
  })
  it('the first of each level is the spec’s', () => {
    expect(LEVELS.map((l) => ROUNDS.fixed[l])).toEqual([
      'oak 60, well 300',
      'oak 70, well 320',
      'oak 70 #, well 210 160, mill 130 130',
      'oak 120, well 210, mill #160',
      'oak 85 130, well 310, mill - 215',
    ])
  })
  it('SV-15, SV-16: level 1 is on the printed numbers and never straight up or down, level 2 between them', () => {
    for (const r of ROUNDS.pool(1))
      for (const d of dirs(r)) expect([d % 30, d % 180 === 0]).toEqual([0, false])
    for (const r of ROUNDS.pool(2)) {
      expect(dirs(r).every((d) => d % 10 === 0)).toBe(true)
      expect(dirs(r).some((d) => d % 30 !== 0)).toBe(true)
    }
  })
  it('SV-17: one landmark has both chests in line, one has two numbers, and one has the barn', () => {
    for (const r of ROUNDS.pool(3)) {
      const same = r.marks.filter((m) => m.to[0] !== null && m.to[0] === m.to[1])
      const two = r.marks.filter((m) => m.to[0] !== null && m.to[1] !== null && m.to[0] !== m.to[1])
      const shut = r.marks.filter((m) => m.to.includes(null))
      expect([same.length, two.length, shut.length], r.id).toEqual([1, 1, 1])
      expect(dirs(r).every((d) => d % 10 === 0)).toBe(true)
    }
  })
  it('SV-18, SV-19: two to write at level 4 and never 0; by fives at level 5, two of the three ending in 5', () => {
    for (const r of ROUNDS.pool(4)) {
      const mine = r.marks.filter((_, i) => writes(r, i))
      expect(mine).toHaveLength(2)
      for (const m of mine) expect([(m.to[0] ?? 1) % 10, m.to[0] === 0]).toEqual([0, false])
    }
    for (const r of ROUNDS.pool(5)) {
      const asked = [r.marks[0]?.to[0], r.marks[1]?.to[0], r.marks[2]?.to[1]].map((d) => d ?? 0)
      expect(asked.every((d) => d % 5 === 0)).toBe(true)
      expect(asked.filter((d) => d % 10 === 5).length, r.id).toBeGreaterThanOrEqual(2)
    }
  })
  it('SV-20, SV-27: what finds a chest is 30 degrees and more apart, and no lesson has a round’s directions', () => {
    every((r) => {
      for (const c of r.marks[0]?.to.keys() ?? []) {
        const all = r.marks.flatMap((m, i) =>
          m.to[c] !== null && r.blocked?.[0] !== i ? [m.to[c] ?? 0] : [],
        )
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1)) {
            const d = Math.min(turned(a - b), turned(b - a))
            expect(d, r.id).toBeGreaterThanOrEqual(30)
            expect(d, r.id).toBeLessThanOrEqual(150)
          }
        })
      }
      for (const d of dirs(r)) expect([45, 135, 225, 315]).not.toContain(d)
    })
    const said = LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    expect(said).toMatch(/45°/)
  })
})

describe('where everything is (SV-06)', () => {
  const wholly = Object.entries(ALL)
  it('EU §4: every direction is that of what is drawn, in every window', () => {
    for (const [name, window] of [...wholly, ...LOW.map((w) => [w.join(), w] as const)])
      every((r) => {
        const p = planOf(r, window)
        r.marks.forEach((m, i) => {
          m.to.forEach((d, c) => {
            const [from, to] = [p.marks[i], p.chests[c]]
            if (d === null || !from || !to) return
            const off = turned(bearing(from, to) - d + 180) - 180
            expect(Math.abs(off), `${name} ${r.id}`).toBeLessThan(1e-6)
          })
        })
      })
  }, 60_000)
  for (const [name, window] of wholly)
    it(`has room for the compass round each landmark, clear of everything (${name})`, () => {
      every((r) => {
        const p = planOf(r, window)
        const { field: f, r: rim } = p
        expect(p.roomy, r.id).toBe(true)
        expect(rim, r.id).toBeGreaterThanOrEqual(60)
        p.marks.forEach((m, i) => {
          const edge = Math.min(m.x - f.x, f.x + f.w - m.x, m.y - f.y, f.y + f.h - m.y)
          expect(edge, r.id).toBeGreaterThanOrEqual(rim + OUT)
          for (const o of p.marks.slice(i + 1))
            expect(apart(m, o)).toBeGreaterThan(rim + OUT + p.mark)
          const c = p.chests[seenChest(r)]
          if (c) expect(apart(m, c)).toBeGreaterThan(rim + OUT + 20)
          const { barn: b } = p
          if (b) {
            const far = Math.hypot(
              Math.max(b.x - m.x, 0, m.x - b.x - b.w),
              Math.max(b.y - m.y, 0, m.y - b.y - b.h),
            )
            expect(far, r.id).toBeGreaterThan(rim + OUT)
          }
        })
      })
    }, 60_000)
  it('SV-08, SV-30: the mole has a clear place for its hill in every round that has one, and every landmark keeps its name', () => {
    for (const [name, window] of wholly)
      every((r) => {
        const p = planOf(r, window)
        if (seenChest(r) >= 0) {
          expect(p.mole.shown, `${name} ${r.id}`).toBe(true)
          for (const m of p.marks)
            expect(apart(m, { ...p.mole, y: p.mole.y - 20 })).toBeGreaterThan(p.r + OUT)
        }
        for (const { kind } of r.marks)
          expect(landmark(kind, 0, 0, p.mark, '', p.r, 14), `${name} ${r.id}`).toContain(
            TITLE[kind],
          )
      })
  })
  it('SV-17, SV-18: the barn stops the string that it is before, and no other that the card speaks of', () => {
    for (const window of Object.values(ALL))
      for (const level of [3, 4] as const)
        for (const r of ROUNDS.pool(level)) {
          const p = planOf(r, window)
          const { barn: b } = p
          if (!b || !r.blocked) throw new Error('no barn')
          const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
          r.marks.forEach((m, i) => {
            p.chests.forEach((to, k) => {
              const from = p.marks[i]
              if (!from) return
              const d = bearing(from, to)
              const at = hits(from, d, c, [b.w, b.h])
              const stops = at !== null && at < apart(from, to)
              if (r.blocked?.[0] === i && r.blocked[1] === k) expect(stops, r.id).toBe(true)
              else if (m.to[k] !== null) expect(stops, r.id).toBe(false)
            })
          })
        }
  })
  it('SV-13: where it is right, every handle rests outside the compass and off everything else', () => {
    for (const [name, window] of wholly)
      every((r) => {
        const p = planOf(r, window)
        const { at } = answer(r)
        const spots = crossings(p, at).map((c) => c.at)
        const taken = [...spots]
        at.forEach((d, i) => {
          const from = p.marks[i]
          if (d === null || !from) return
          const out = gripAt(p, i, d, taken)
          const a = along(from, d, out)
          expect(out, `${name} ${r.id}`).toBeGreaterThanOrEqual(p.r + OUT + GRIP)
          for (const o of taken) expect(apart(o, a), `${name} ${r.id}`).toBeGreaterThan(GRIP + 14)
          for (const [j, m] of p.marks.entries())
            if (j !== i) expect(apart(m, a)).toBeGreaterThanOrEqual(p.mark + GRIP)
          taken.push(a)
        })
      })
  })
})

describe('the handles at rest (SV-13)', () => {
  /** How close any two handles come, and any handle to a place where strings cross. */
  const closest = (r: Find, p: Plan, rest: Rests, at: readonly (number | null)[]) => {
    const all = rest(p, r, at).map((s, i) => along(p.marks[i]!, s.deg, s.out))
    const mine = all.filter((_, i) => pulls(r, i))
    return {
      two: Math.min(...mine.flatMap((a, i) => mine.slice(i + 1).map((b) => apart(a, b)))),
      cross: Math.min(99, ...crossings(p, at).flatMap((c) => mine.map((a) => apart(c.at, a)))),
    }
  }
  it('with some strings pulled to a number on the card and others not, no handle is on another or on a crossing', () => {
    const windows = [...Object.values(ALL), ...LOW]
    for (const window of windows)
      every((r) => {
        if (r.job === 'write') return
        const p = planOf(r, window)
        const rest = makeRests()
        const [a = [], b = [], c = []] = [0, 1, 2].map((i): (number | null)[] => [
          null,
          ...new Set(
            (pulls(r, i) ? (r.marks[i]?.to ?? []) : []).filter(
              (d, k) => d !== null && k !== seenChest(r),
            ),
          ),
        ])
        for (const x of a)
          for (const y of b)
            for (const z of c) {
              const at = [x, y, z].slice(0, r.marks.length)
              const { two, cross } = closest(r, p, rest, at)
              const where = `${String(window)} ${r.id} [${at.join()}]`
              if (LOW.includes(window)) expect(two, where).toBeGreaterThan(GRIP * 1.5)
              else {
                expect(two, where).toBeGreaterThan(GRIP * 2)
                expect(cross, where).toBeGreaterThan(GRIP + 13)
              }
            }
      })
  }, 60_000)
  it('and wherever one is pulled to', () => {
    for (const [name, window] of Object.entries(ALL))
      every((r) => {
        if (r.job === 'write') return
        const p = planOf(r, window)
        const rest = makeRests()
        r.marks.forEach((_, i) => {
          for (let d = 0; pulls(r, i) && d < 360; d += STEP[r.level]) {
            const at = r.marks.map((_, j) => (j === i ? d : null))
            expect(closest(r, p, rest, at).two, `${name} ${r.id} ${String(d)}`).toBeGreaterThan(
              GRIP * 2 - 5,
            )
          }
        })
      })
  }, 60_000)
})

describe('what is right (§3)', () => {
  it('finds every chest with the one answer, in every window, and with no other of a string’s places', () => {
    every((r) => {
      const right = answer(r)
      expect(judge(r, right).right, r.id).toBe(true)
      for (const window of Object.values(ALL)) {
        const p = planOf(r, window)
        const spots = crossings(p, right.at)
        p.chests.forEach((c, k) => {
          if (k === seenChest(r)) {
            const to = told(p, r, right)
            expect(to && apart(to, c), r.id).toBeLessThan(0.01)
          } else
            expect(
              spots.some((s) => apart(s.at, c) < 0.01),
              r.id,
            ).toBe(true)
        })
      }
      r.marks.forEach((_, i) => {
        for (let d = STEP[r.level]; d < 360; d += STEP[r.level])
          expect(
            judge(
              r,
              slip(r, i, (w) => w + d),
            ).right,
            r.id,
          ).toBe(pulls(r, i) || writes(r, i) ? false : true)
      })
    })
  })
  it('SV-17: no other three directions dig up both', () => {
    for (const r of ROUNDS.pool(3)) {
      let ways = 0
      const all = Array.from({ length: 36 }, (_, i) => i * 10)
      for (const a of all)
        for (const b of all)
          for (const c of all)
            if (judge(r, { at: [a, b, c], wrote: [null, null, null] }).right) ways++
      expect(ways, r.id).toBe(1)
    }
  })
  it('EU-03: what is said of every miss is true of it, and never gives the right number', () => {
    every((r) => {
      const right = answer(r)
      r.marks.forEach((m, i) => {
        if (right.at[i] === null && right.wrote[i] === null) return
        for (let d = STEP[r.level]; d < 360; d += STEP[r.level]) {
          const w = slip(r, i, (x) => x + d)
          const v = judge(r, w)
          const line = lineOf(r, v)
          const got = w.at[i] ?? w.wrote[i] ?? 0
          const wants = writes(r, i)
            ? [written(r, i) ?? 0]
            : m.to.filter((t, c): t is number => t !== null && c !== seenChest(r))
          expect(line, r.id).toMatch(/^Not yet\. /)
          const who = TITLE[m.kind].toLowerCase()
          if (wants.includes(got)) {
            expect(line).toBe(`Not yet. One chest. The ${who} string has another number.`)
            continue
          }
          expect(line).toContain(
            writes(r, i)
              ? `You wrote ${String(got)}° from the ${who}.`
              : `The ${who} string points to ${String(got)}°.`,
          )
          for (const t of [...wants, right.at[i], right.wrote[i]])
            if (typeof t === 'number') expect(line).not.toContain(` ${String(t)}°`)
          if (/opposite/.test(line)) expect(wants.some((t) => turned(t + 180) === got)).toBe(true)
          else if (/Count from North/.test(line))
            expect(wants.some((t) => turned(360 - t) === got)).toBe(true)
          else if (/farther/.test(line)) expect(got).toBeLessThan(wants[0] ?? 0)
          else if (/back/.test(line)) expect(got).toBeGreaterThan(wants[0] ?? 0)
          else expect(line).toMatch(/That isn’t on its list\.$/)
          if (/Turn it/.test(line))
            expect(/a little/.test(line), line).toBe(Math.abs(got - (wants[0] ?? 0)) <= 30)
          expect(line.startsWith('Not yet. One chest. ')).toBe(
            r.job !== 'dig' && v.found.some(Boolean),
          )
        }
      })
    })
  })
  it('the lines of the spec', () => {
    const say = (level: 1 | 3 | 4 | 5, w: Work): string =>
      lineOf(findOf(level), judge(findOf(level), w))
    const one = findOf(1)
    expect(
      say(
        1,
        slip(one, 0, (d) => d + 180),
      ),
    ).toBe('Not yet. The oak string points to 240°. That is the opposite way.')
    expect(
      say(
        1,
        slip(one, 0, (d) => -d),
      ),
    ).toBe('Not yet. The oak string points to 300°. Count from North, the way a clock goes.')
    expect(
      say(
        1,
        slip(one, 0, (d) => d - 30),
      ),
    ).toBe('Not yet. The oak string points to 30°. Turn it a little farther.')
    expect(
      say(
        1,
        slip(one, 0, (d) => d + 30),
      ),
    ).toBe('Not yet. The oak string points to 90°. Turn it back a little.')
    expect(say(3, { at: [70, null, 130], wrote: [null, null, null] })).toBe(
      'Not yet. One chest. Pull the well string too.',
    )
    expect(say(3, { at: [70, 210, 130], wrote: [null, null, null] })).toBe(
      'Not yet. One chest. The well string has another number.',
    )
    const four = findOf(4)
    expect(
      say(
        4,
        slip(four, 0, (d) => d + 180),
      ),
    ).toBe('Not yet. You wrote 300° from the oak. That is the opposite way.')
    expect(
      say(
        4,
        slip(four, 0, (d) => d - 10),
      ),
    ).toBe('Not yet. You wrote 110° from the oak. Turn it a little farther.')
    expect(
      say(
        4,
        slip(four, 1, (d) => d + 20),
      ),
    ).toBe('Not yet. You wrote 230° from the well. Turn it back a little.')
    expect(
      say(
        5,
        slip(findOf(5), 2, (d) => d + 5),
      ),
    ).toBe('Not yet. One chest. You wrote 220° from the mill. Turn it back a little.')
  })
  it('a string stays at the nearest of its places', () => {
    expect([
      settled(44, 30),
      settled(46, 30),
      settled(356, 10),
      settled(-4, 10),
      settled(357, 5),
    ]).toEqual([30, 60, 0, 0, 355])
  })
})
