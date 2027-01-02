// What a stall says to the game around it (specs/game-flow.md GF-28): that the player does well here (TS-14), and that a result has
// played out (TS-64). One real shop stands for all that are made on the same frame, and the Bakery has a page of its own.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as bakery from '../../src/stalls/bakery/open.ts'
import { freshState, serializeState, startAtLevel } from '../../src/stalls/bakery/logic/index.ts'
import * as pizzas from '../../src/stalls/pizza-counter/open.ts'
import type { StallModule } from '../../src/stalls/types.ts'
import { kept, open, run, setUp, tidy } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** What was said, and when something was stored, in turn. */
function listen(part: StallModule, text: string | null, calm = false) {
  const log: string[] = []
  const g = open(
    {
      open: (box, host) =>
        part.open(box, {
          ...host,
          write: (s) => {
            log.push('write')
            host.write(s)
          },
          doneWell: () => log.push('well'),
          shown: () => log.push('shown'),
        }),
    },
    { kept: text, calm },
  )
  return { g, log, shown: () => log.filter((l) => l === 'shown').length }
}

describe('a shop on the common frame', () => {
  const work = { on: [0, 1, 2], cut: [1, 1, 1] }
  const pizza = (state: object, more: object = { work }): string =>
    kept(5, '5/8<2/3<3/4', more, state)

  it('TS-14: says that the player does well here on opening with the second star, and not with the first', () => {
    expect(listen(pizzas, pizza({ stars: 2 })).log[0]).toBe('well')
    expect(listen(pizzas, pizza({ stars: 3 })).log[0]).toBe('well')
    expect(listen(pizzas, pizza({ stars: 1, run: 4 })).log).not.toContain('well')
    expect(listen(pizzas, null).log).not.toContain('well')
  })

  for (const calm of [false, true])
    it(`TS-64: a result says so once it has played out${calm ? ', under reduce motion too' : ''}, after the star it earned`, () => {
      const { g, log, shown } = listen(pizzas, pizza({ stars: 1, run: 4 }), calm)
      run(1)
      expect(log).not.toContain('shown')
      log.length = 0
      g.press('Submit')
      expect(log).toEqual(['well', 'write'])
      run(12)
      expect(shown()).toBe(1)
      // The next round is only opened.
      g.press('Next')
      run(3)
      expect(shown()).toBe(1)
    })

  it('a miss says that its result is there as well, and nothing else', () => {
    const { g, log, shown } = listen(
      pizzas,
      pizza({ stars: 1, run: 4 }, { work: { ...work, on: [1, 0, 2] } }),
    )
    g.press('Submit')
    run(12)
    expect(shown()).toBe(1)
    expect(log).not.toContain('well')
  })

  it('TS-68: three misses in a row at the first level say that the player struggles, and nothing else does', () => {
    /** What was last said of it once this round is submitted, with so many misses in a row before it. */
    const after = (fall: number, right: boolean, level: 1 | 2 = 1): boolean | undefined => {
      const said: boolean[] = []
      const work = { on: right ? [0, 1] : [1, 0], cut: [1, 1] }
      const g = open(
        { open: (box, host) => pizzas.open(box, { ...host, struggles: (yes) => said.push(yes) }) },
        { kept: kept(level, '1/4<3/4', { work }, { fall }), calm: true },
      )
      g.press('Submit')
      const last = said.at(-1)
      tidy()
      setUp()
      return last
    }
    expect([0, 1, 2, 5].map((fall) => after(fall, false))).toEqual([false, false, true, true])
    expect(after(5, true)).toBe(false)
    expect(after(2, false, 2)).toBe(false) // it falls to level 1, where it starts over
  })
})

describe('the Bakery', () => {
  /** At level 4, whose board is filled one card at a time until it can be baked. */
  const at = (stars: 0 | 1 | 2 | 3): string =>
    serializeState({ ...startAtLevel(freshState(), 4, '2999-01-01'), stars })

  it('TS-14: says that the player does well here on opening with the second star, and not with the first', () => {
    expect(listen(bakery, at(2)).log[0]).toBe('well')
    expect(listen(bakery, at(1)).log).not.toContain('well')
  })

  for (const calm of [false, true])
    it(`TS-64: a bake says once that its result is there${calm ? ', under reduce motion too' : ''}`, async () => {
      let now = 0
      vi.spyOn(performance, 'now').mockImplementation(() => now)
      /** Each beat of the bake waits for the one before it, by the page's own clock. */
      const pass = async (seconds: number): Promise<void> => {
        for (let i = 0; i < seconds * 50; i++) {
          now += 20
          run(0.02)
          await Promise.resolve()
        }
      }
      const { g, log, shown } = listen(bakery, at(0), calm)
      run(1)
      g.all(/^Card: (?!plus)/)[0]!.node.click()
      run(0.8)
      g.all(/^Empty space/)[0]?.node.click()
      run(0.8)
      expect(log).not.toContain('shown')
      g.press('Submit')
      for (let i = 0; i < 500 && !g.labels().includes('Next batch'); i++) {
        expect(shown()).toBe(0)
        await pass(0.02)
      }
      expect(shown()).toBe(1)
      await pass(3)
      g.press('Next batch')
      await pass(2)
      expect(shown()).toBe(1)
    })
})
