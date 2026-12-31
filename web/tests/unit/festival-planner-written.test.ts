// specs/stalls/w04-festival-planner.md §2 and §3: what is written, before and after Submit, in every window, at every level.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { answers, jobOf, judge, mostOf, type Work } from '../../src/stalls/festival-planner/job.ts'
import { ROUNDS } from '../../src/stalls/festival-planner/rounds.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { NONE } from '../culture-stand.ts'
import { asleep, some, stand, toEnd, WINDOWS } from '../festival-stand.ts'
import { faults, seen } from '../hollow-rules.ts'
import { setUpHollow, tidy, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

describe('what is written', () => {
  for (const [nth, window] of WINDOWS.entries())
    it(`is big enough, whole and on nothing else, all through, in ${window.join(' by ')}`, () => {
      const bad = new Map<string, string>()
      const look = (g: Stand, where: string): void => {
        for (const f of faults(g, window, NONE, asleep)) if (!bad.has(f)) bad.set(f, where)
        for (const s of seen(g, 'art'))
          if (s.size < 13.9 && !asleep(s.words))
            bad.set(`"${s.words}" is ${s.size.toFixed(1)}`, where)
      }
      for (const level of LEVELS)
        for (const j of [
          jobOf(ROUNDS.fixed[level]),
          // And one other of its kinds, another in every window.
          ...some(level).filter((_, i, all) => i === 1 + (nth % Math.max(1, all.length - 1))),
        ]) {
          const right: Work = { on: answers(j)[0]!, before: 1 }
          const all = [0, 1, 2, 3, 4].slice(0, mostOf(j))
          const works: [string, Work][] = [
            ['right', right],
            ['short', { on: j.boards.length > 1 ? [[0], [1]] : [[0]], before: 0 }],
            ['over', { on: j.boards.length > 1 ? [all, [5]] : [all], before: 2 }],
          ]
          const g = stand(level, window, j.id)
          look(g, `${j.id} at first`)
          g.game.stop()
          for (const [what, work] of works) {
            const h = stand(level, window, j.id, work)
            look(h, `${j.id} ${what} before`)
            toEnd(h)
            expect(h.line().startsWith(judge(j, work).right ? 'Yes. ' : 'Not yet. ')).toBe(true)
            look(h, `${j.id} ${what}`)
            h.game.stop()
          }
        }
      expect([...bad].map(([f, where]) => `${f}: ${where}`)).toEqual([])
    }, 30_000)
})
