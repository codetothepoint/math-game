// specs/stalls/w04-festival-planner.md FV-01, FV-02, FV-16 to FV-19: what is written says what it is of, and has room round it, in every
// window, at every level.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Job } from '../../src/stalls/festival-planner/job.ts'
import { ROUNDS } from '../../src/stalls/festival-planner/rounds.ts'
import { plan } from '../../src/stalls/festival-planner/plan.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { layout, some, stand, WINDOWS } from '../festival-stand.ts'
import { seen } from '../hollow-rules.ts'
import { setUpHollow, tidy, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const texts = (g: Stand): string[] => seen(g, 'art').map((s) => s.words)
/** What it is shown with: the first round of a level, and one of every kind of thing between and of break. */
const kinds = (level: 2 | 5): Job[] => [
  ...new Map(some(level).map((j) => [[j.between, j.pin?.at].join(), j])).values(),
]

describe('what is written before Submit', () => {
  for (const window of WINDOWS) {
    const name = window.join(' by ')
    it(`FV-02: keeps 6 dp from the edges of its ticket, at home and on a full board, in ${name}`, () => {
      const bad = new Set<string>()
      for (const level of LEVELS)
        for (const j of some(level)) {
          const row =
            j.boards.length > 1 ? [[0, 1, 2, 3], [4]] : j.pin ? [[0, 1, 2, 3]] : [[0, 1, 2, 3, 4]]
          for (const on of [null, row]) {
            const g = stand(level, window, j.id, on && { on, before: 2 })
            const tickets = g.all(/^(Put on|Take off): /)
            expect(tickets).toHaveLength(j.tickets.length)
            const words = seen(g, 'art', true)
            for (const t of tickets) {
              const its = words.filter(
                ({ spot: [x, y, w, h] }) =>
                  x + w / 2 > t.x &&
                  x + w / 2 < t.x + t.w &&
                  y + h / 2 > t.y &&
                  y + h / 2 < t.y + t.h,
              )
              expect(its.length).toBeGreaterThan(0)
              for (const { words: text, spot } of its) {
                const left = spot[0] - t.x
                const right = t.x + t.w - spot[0] - spot[2]
                const under = t.y + t.h - spot[1] - spot[3]
                if (Math.min(left, right) < 7.3 || under < 4)
                  bad.add(
                    `"${text}" ${left.toFixed(1)}, ${right.toFixed(1)}, ${under.toFixed(1)}: ${j.id}`,
                  )
              }
            }
            g.game.stop()
          }
        }
      expect([...bad]).toEqual([])
    }, 30_000)

    it(`says when things begin and end, in ${name}`, () => {
      for (const j of kinds(2)) {
        const g = stand(2, window, j.id)
        const all = texts(g).join(' ')
        const it = { balloon: 'Balloon', parade: 'Parade', dog: 'Dog walk' }[j.between!]
        const [from, to] = [j.boards[0]!.from + j.boards[0]!.cap, j.boards[1]!.from].map(
          (v) =>
            `${String(((Math.floor(v / 60) + 11) % 12) + 1)}:${String(v % 60).padStart(2, '0')}`,
        )
        expect(all).toMatch(new RegExp(`${it},? ${String(from)} to ${String(to)}`))
        g.game.stop()
      }
      for (const j of kinds(5)) {
        const g = stand(5, window, j.id)
        const all = seen(g, 'art')
        const [from, to] = [0, j.boards[0]!.cap]
          .map((n) => j.boards[0]!.from + n)
          .map(
            (v) =>
              `${String(((Math.floor(v / 60) + 11) % 12) + 1)}:${String(v % 60).padStart(2, '0')}`,
          )
        const { boards } = plan(layout(), j)
        const board = boards[0]!.all
        const { view } = layout()
        const [l, r] = [board.x, board.x + board.w].map((x) => (x - view.left) / view.dp)
        // At its two ends, under where the tickets go.
        const low = all.filter(
          (s) => s.spot[1] > (boards[0]!.in.y + boards[0]!.in.h - view.top) / view.dp - 1,
        )
        expect(low.find((s) => s.words === from)!.spot[0]).toBeLessThan(l! + 12)
        const end = low.find((s) => s.words === to)!.spot
        expect(end[0] + end[2]).toBeGreaterThan(r! - 12)
        const drops = all
          .filter((s) => /^(Drop acts here|Drop|acts here|or here)$/.test(s.words))
          .map((s) => s.words)
          .join(' ')
        expect(drops).toBe(j.pin!.at === 'middle' ? 'Drop acts here or here' : 'Drop acts here')
        // FV-04.
        expect(/Put acts\s*before\s*it\s*or\s*after\s*it\./.test(texts(g).join(' '))).toBe(
          j.pin!.at === 'middle',
        )
        g.game.stop()
      }
    })

    it(`FV-01, FV-17: signs and labels are clear of buttons, lines and Hedy’s hat, in ${name}`, () => {
      for (const level of LEVELS) {
        const g = stand(level, window, ROUNDS.fixed[level])
        const { view } = layout()
        const p = plan(layout(), some(level)[0]!)
        const top = (y: number): number => (y - view.top) / view.dp
        for (const label of ['Learn how', 'For real?']) {
          const b = g.key(label)
          for (const { sign } of p.boards)
            expect(top(sign.y) - b.y - b.h, `${label} at ${String(level)}`).toBeGreaterThanOrEqual(
              7.9,
            )
        }
        // The top of the hat is 122 of her units over her feet, and what is drawn of her starts 136 over them.
        const front = g.root.getElementById('keeper')!
        const high = parseFloat(front.style.top) + (parseFloat(front.style.height) * 14) / 144
        const said = g.root.querySelector('#ui rect[rx="16"]')
        expect(said).not.toBeNull()
        const box = [...g.root.querySelectorAll('#ui rect[rx="16"][stroke-width="3"]')][0]!
        const foot = Number(box.getAttribute('y')) + Number(box.getAttribute('height'))
        if (window[0] > window[1] * 1.25) expect(high).toBeGreaterThan(foot + 8)
        else for (const r of p.homes) expect(high).toBeGreaterThan(top(r.y + r.h) + 4)
        g.game.stop()
      }
      const g = stand(3, window, ROUNDS.fixed[3])
      const at = seen(g, 'art')
      const p = plan(layout(), some(3)[0]!)
      const { view } = layout()
      const finish = at.find((s) => s.words === 'Finish: 2 km')!.spot
      const start = at.find((s) => s.words === 'Start')!.spot
      const board = p.boards[0]!
      const [l, r] = [board.all.x, board.all.x + board.all.w].map((x) => (x - view.left) / view.dp)
      // The lines stand 14 in from the start, and 28 to 10 in from the end.
      expect(finish[0] + finish[2]).toBeLessThan(r! - 30)
      expect(start[0]).toBeGreaterThan(l! + 17)
      expect(Math.min(start[1], finish[1])).toBeGreaterThan(
        (board.in.y + board.in.h - view.top) / view.dp,
      )
      expect(board.in.x + board.in.w).toBeLessThanOrEqual(board.all.x + board.all.w - 28 * view.dp)
    })
  }
})
