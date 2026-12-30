// specs/stalls/w09-rumor-mill.md §3: the Rumor Mill's graph, with both its lines named and every day on it, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { CHALK } from '../../src/stalls/rumor-mill/draw.ts'
import { chart, chartOf, type Chart } from '../../src/stalls/rumor-mill/graph.ts'
import { planOf } from '../../src/stalls/rumor-mill/plan.ts'
import { PICTURES } from '../../src/stalls/rumor-mill/real.ts'
import { curve } from '../../src/stalls/rumor-mill/reach.ts'
import { ROUNDS, type Job } from '../../src/stalls/rumor-mill/rounds.ts'
import { SIGN } from '../../src/stalls/rumor-mill/words.ts'
import type { Card, Work } from '../../src/stalls/rumor-mill/work.ts'
import { chipWide } from '../../src/stalls/shop/board.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { MEANS } from '../../src/stalls/shop/hollow.ts'
import { wide } from '../../src/stalls/shop/pen.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { clash, seen, type Spot } from '../hollow-rules.ts'
import { ahead, best, part, people } from '../rumor-stand.ts'
import { kept, open, setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const WINDOWS: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]
const titled = ([w, h]: Size, safe: Edges): string =>
  `${String(w)} by ${String(h)}${safe === NONE ? '' : ' with a notch'}`

/** All right, all by one way, all by the other, and all the slower way; at level 5 the day, one too soon, one too late, and the first. */
const worksOf = (job: Job): readonly Work[] => {
  if (job.kind === 'day')
    return [0, -1, 1, 1 - ahead(job)].map((by) => ({ kind: 'day', day: ahead(job) + by }))
  const to = (card: (day: number) => Card): Work => ({
    kind: 'send',
    cards: ([0, 1] as const).map((c) =>
      job.events.flatMap((e, i) => (card(e.day) === c ? [i] : [])),
    ) as [number[], number[]],
  })
  return [
    to((day) => best(job, day)),
    to(() => 0),
    to(() => 1),
    to((day) => (best(job, day) ? 0 : 1)),
  ]
}

describe('the graph (RM-11 to RM-14)', () => {
  WINDOWS.forEach(([size, safe], nth) => {
    it(`has both lines’ names and every day on it in ${titled(size, safe)}`, () => {
      const view = viewOf(size, safe)
      const bad = new Map<string, string>()
      for (const level of LEVELS)
        ROUNDS.pool(level).forEach((job, i) => {
          // Every round comes up in one window or another.
          if ((i + nth) % 8) return
          const { graph } = planOf(view, shapeOf(...size), job, false)
          worksOf(job).forEach((work, which) => {
            const say = (what: string): void => {
              if (!bad.has(what)) bad.set(what, `${job.id}, ${String(which)}`)
            }
            const c = chartOf(graph, job, work)
            const names = c.names.map((n) => n.words)
            for (const card of [0, 1] as const)
              if (names.filter((n) => n === SIGN.line(job, card)).length !== 1)
                say(
                  `no name for ${card ? 'the second' : 'the first'} line at level ${String(level)}`,
                )
            // Nor does a name lie under the ring where they cross.
            if (c.crossing)
              for (const n of c.names) {
                const half = wide(n.words, n.size) / 2
                const [dx, dy] = [Math.abs(n.x - c.crossing.x), Math.abs(n.y - c.crossing.y)]
                if (!n.keyed && dx < half + 13 && dy < n.size * 0.4 + 13)
                  say(`${n.words} is on the ring`)
              }
            // RM-13: one without its line's mark is beside its own, and the other is half as far again from it.
            for (const n of c.names) {
              if (n.keyed) continue
              const [own, other] = ([n.card, n.card ? 0 : 1] as const).map((card) => {
                const half = wide(n.words, n.size) / 2
                const far = (px: number, py: number): number =>
                  Math.hypot(
                    Math.max(0, Math.abs(px - n.x) - half),
                    Math.max(0, Math.abs(py - n.y) - n.size * 0.4),
                  )
                let least = Infinity
                const { from, drawn } = c.graph
                for (let k = 0; k <= 500; k++) {
                  const d = from + ((drawn - from) * k) / 500
                  const y = c.y(curve(job.ways[card], d))
                  if (y < graph.y) break
                  least = Math.min(least, far(c.x(d), y))
                }
                for (const m of c.marks) {
                  const y = Math.max(c.top, c.y(people(job, card, m.day)))
                  least = Math.min(least, far(c.x(m.day), y) - 8)
                }
                return least
              }) as [number, number]
              if (other < 1.35 * own)
                say(`${n.words} is nearer to the other line, or about as near`)
              if (own > 45) say(`${n.words} is far from its line`)
            }
            // And each is clear of whatever else is written on it.
            const words = [...c.names, ...c.numbers, ...(c.over ? [c.over] : [])].map((w) => {
              const own = wide(w.words, w.size)
              const all = own + (w.keyed ? w.size : 0)
              return {
                t: w.words,
                s: [w.x - all / 2, w.y - w.size * 0.4, all, w.size * 0.8] as Spot,
              }
            })
            words.forEach(({ t, s: a }, k) => {
              if (a[0] < c.left || a[0] + a[2] > graph.x + graph.w - 3) say(`${t} is off the graph`)
              if (a[1] < graph.y + 3 || a[1] + a[3] > c.base) say(`${t} is off the graph`)
              for (const { t: u, s: b } of words.slice(k + 1)) if (clash(a, b)) say(`${t} on ${u}`)
            })
            const chips = c.chips.map((q): Spot => {
              const w = chipWide(q.words, q.size)
              return [q.x - w / 2, q.y - q.size * 0.67, w, q.size * 1.34]
            })
            chips.forEach(([x, y, w, h], k) => {
              const m = c.marks[k]
              if (!m) return
              if (x < graph.x + 3 || x + w > graph.x + graph.w - 3 || y + h > graph.y + graph.h - 2)
                say(`a day off the graph at level ${String(level)}`)
              if (y < c.base) say('a day over the axis')
              // Under its own day, or so near that nobody takes it for another.
              if (Math.abs(x + w / 2 - c.x(m.day)) > Math.max(13, w * 0.55))
                say('a day far from its place')
              for (const q of chips.slice(k + 1))
                if (clash([x, y, w, h], q, 0))
                  say(`two days on each other at level ${String(level)}`)
            })
          })
        })
      expect([...bad].map(([what, where]) => `${what}: ${where}`)).toEqual([])
    })
  })

  const RIGHT = 0
  const chartFor = (job: Job, which: number): Chart => {
    const view = viewOf([930, 394])
    return chartOf(
      planOf(view, 'wide', job, false).graph,
      job,
      worksOf(job)[which] ?? { kind: 'day', day: 1 },
    )
  }
  it('RM-12: its lines are none of the colors that mean something, and one of them is dashed', () => {
    const means = Object.values(MEANS).map((c) => c.toLowerCase())
    const hue = (hex: string): readonly number[] =>
      [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const apart = (a: string, b: string): number =>
      Math.hypot(...hue(a).map((v, i) => v - (hue(b)[i] ?? 0)))
    const both = [CHALK.adds, CHALK.multiplies]
    for (const chalk of both)
      for (const color of means) {
        expect(apart(chalk.ink, color), `${chalk.ink} and ${color}`).toBeGreaterThan(70)
        expect(apart(chalk.dark, color), `${chalk.dark} and ${color}`).toBeGreaterThan(50)
      }
    expect(both.filter((c) => c.dash)).toHaveLength(1)
    // On the board there is gold only where something could have reached more, and at a right one behind the better line.
    const gold = MEANS.goal.toLowerCase()
    const job = ROUNDS.pool(1).find((j) => j.id === ROUNDS.fixed[1])
    if (!job) throw new Error('no first round')
    const all = (which: number): string => {
      const c = chartFor(job, which)
      return chart(
        c,
        c.graph.drawn,
        c.marks.map(() => 1),
        1,
      ).toLowerCase()
    }
    expect(all(RIGHT)).not.toContain(gold)
    expect(all(3)).toContain(gold)
    expect(all(RIGHT)).toContain(`stroke-dasharray="${CHALK.adds.dash ?? ''}"`)
  })

  it('RM-02, RM-22: a ticket says the very day that the table and the graph do', () => {
    for (const level of [1, 2, 3, 4] as const) {
      const job = ROUNDS.pool(level).find((j) => j.id === ROUNDS.fixed[level])
      if (job?.kind !== 'send') throw new Error('no events')
      const g = open(part, { window: [930, 394], kept: kept(level, job.id) })
      const words = seen(g, 'art').map((s) => s.words.trim())
      for (const { day } of job.events) {
        expect(words, `level ${String(level)}`).toContain(SIGN.day(day))
        // And it is a day the graph has, with that many people on it.
        const c = chartFor(job, RIGHT)
        expect(c.chips.map((q) => q.words)).toContain(SIGN.day(day))
        const card = best(job, day)
        expect(c.y(people(job, card, day))).toBeLessThan(c.y(people(job, card ? 0 : 1, day)))
      }
      expect(words).toContain('on')
      g.game.stop()
    }
  })
})

it('RM-32: each one in the picture dares three more', () => {
  const [, screens = ''] = PICTURES
  const threads = [...screens.matchAll(/M(\d+) ([\d.]+)L(\d+) ([\d.]+)/g)].map((m) => ({
    from: `${m[1] ?? ''} ${m[2] ?? ''}`,
    x: Number(m[1]),
  }))
  const from = (x: number): number[] => {
    const all = threads.filter((t) => t.x === x).map((t) => t.from)
    return [...new Set(all)].map((f) => all.filter((o) => o === f).length)
  }
  expect(from(68)).toEqual([3])
  expect(from(128)).toEqual([3, 3, 3])
  expect(from(208)).toEqual(Array.from({ length: 9 }, () => 3))
})
