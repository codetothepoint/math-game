// Pig pens up close (specs/games/w04-fairgrounds.md FF-301 to FF-305): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as pigs from '../../src/town-games/pig-pens/open.ts'
import * as pens from '../../src/town-games/pig-pens/pens.ts'
import {
  type At,
  each,
  EACH,
  FLICKS,
  type Game,
  middle,
  POINTERS,
  pull,
  share,
} from './fourfair-hand.ts'
import { allAlone, nearestWay } from './fourfair-solve.ts'
import { holdUpClose, moving, open, run, screen } from './up-close.ts'

describe('pig pens, up close', () => {
  const post = (g: Game, rope: number, end: 0 | 1) => g.key(new RegExp(`^The ${['red', 'blue', 'yellow'][rope] ?? ''} rope’s ${end ? 'second' : 'first'} post`)) // prettier-ignore
  const last = (g: Game) => pens.read(g.wrote.at(-1) ?? '')
  /** Where a place on the rail is on the window, told by a post that is there. */
  function railAt(d: number): [number, number] {
    const [a = 0] = [Math.round(d * 10) / 10]
    return middle(post(open(pigs, { kept: `0:${String(a)},${String((a + 90) % 260)};10,100;30,150` }), 0, 0)) // prettier-ignore
  }

  it.each(EACH)(
    'FF-301: in a window of %s a post slides along the rail with the finger, taken from near it, past the others',
    (size) => {
      screen.size = [...size]
      const to = railAt(60)
      const grabs = [[0, 0], [26, 0], [0, 26]] as const // prettier-ignore
      const all = [['touch', 1, grabs[1], 0] as const, ...share(each(POINTERS, FLICKS, grabs, [0]), size)] // prettier-ignore
      for (const [type, flick, [dx, dy]] of all) {
        const g = open(pigs)
        const [x, y] = middle(post(g, 2, 1))
        pull(g, [x + dx, y + dy], [to[0] + dx, to[1] + dy], { type, ...(flick !== undefined && { flick }) }) // prettier-ignore
        expect(Math.abs((last(g)?.ropes[2]?.[1] ?? 0) - 60)).toBeLessThan(1)
        expect(last(g)?.ropes.slice(0, 2)).toEqual(pens.STARTS[0]?.slice(0, 2))
        expect(g.line()).toBe(false)
      }
      // let go well off the rail it is where the rail is nearest
      const g = open(pigs)
      const [x, y] = middle(post(g, 2, 1))
      const [cx, cy] = [size[0] / 2, size[1] / 2]
      const out: At = [to[0] + ((to[0] - cx) / size[0]) * 40, to[1] + ((to[1] - cy) / size[1]) * 40]
      pull(g, [x, y], out)
      expect(Math.abs((last(g)?.ropes[2]?.[1] ?? 0) - 60)).toBeLessThan(12)
    },
  )

  it.each(EACH)(
    'FF-301: in a window of %s a rope is carried by its middle, and a cancelled touch puts it back',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const g = open(pigs)
      const [a, b] = [post(g, 0, 0), post(g, 0, 1)]
      const mid: At = [(a.x + b.x) / 2, (a.y + b.y) / 2]
      const to: At = [mid[0] + (size[0] / 2 - mid[0]) * 0.5, mid[1] + (size[1] / 2 - mid[1]) * 0.3]
      pull(g, mid, to, { end: 'cancel' })
      expect(g.wrote).toEqual([])
      pull(g, mid, to)
      const now = last(g)
      expect(now?.ropes[0]).not.toEqual(pens.STARTS[0]?.[0])
      expect(now?.ropes.slice(1)).toEqual(pens.STARTS[0]?.slice(1))
    },
  )

  it.each(EACH)(
    'FF-302, FF-303: in a window of %s the pigs are counted, and when all are alone they dance',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const way = allAlone(0)[0] as pens.Pens
      const g = open(pigs)
      expect(g.art.textContent).toMatch(/Alone in a pen:\s?1 of 4/)
      way.ropes.forEach((r, i) => {
        ;([0, 1] as const).forEach((e) => {
          if (pens.isDone(last(g) ?? pens.NEW)) return
          // with taps: the post, then the rail
          g.tap(...middle(post(g, i, e)))
          g.tap(...railAt(r[e]))
        })
      })
      expect(last(g) && pens.isDone(last(g) as pens.Pens)).toBe(true)
      expect(g.said()).toBe('Every pig has a pen to itself. They dance.')
      run(4)
      expect(g.played).toEqual(expect.arrayContaining(['dance', 'star']))
      g.tap(...middle(g.key('More pigs')))
      expect(g.wrote.at(-1)).toBe(pens.write(pens.fresh(1)))
    },
  )

  it.each(pens.RINGS.map((_, ring) => [ring]))(
    'TG-24: ring %s can be done with keys alone',
    (ring) => {
      const way = nearestWay(ring)
      const g = open(pigs, { kept: pens.write(pens.fresh(ring)) })
      way.ropes.forEach((r, i) => {
        ;([0, 1] as const).forEach((e) => {
          if (pens.isDone(last(g) ?? pens.fresh(ring))) return
          post(g, i, e).node.click()
          const from = pens.STARTS[ring]?.[i]?.[e] ?? 0
          const steps = Math.round((r[e] - from) / 3)
          const key = g.key(`Slide it ${steps > 0 ? 'on' : 'back'} round the rail`)
          for (let k = 0; k < Math.abs(steps) && !key.node.hidden; k++) key.node.click()
        })
      })
      expect(g.said(), String(ring)).toBe('Every pig has a pen to itself. They dance.')
    },
  )

  it('FF-301: a post has an arrow each way along the rail, but none that would touch the next post', () => {
    /** How many arrows each post has, rope by rope. */
    const arrows = (kept?: string): number[] => {
      const g = open(pigs, { kept: kept ?? null, calm: true })
      const all = [...g.art.querySelectorAll('g[data-post]')]
      expect(all).toHaveLength(6)
      return all.map((p) => p.querySelectorAll('[data-arrow]').length)
    }
    for (const size of [
      [927, 400],
      [830, 830],
      [360, 780],
    ] as const) {
      // prettier-ignore
      screen.size = [...size]
      pens.RINGS.forEach((_, n) => {
        expect(arrows(pens.write(pens.fresh(n))), `ring ${String(n)}`).toEqual([2, 2, 2, 2, 2, 2])
      })
      // the first two posts side by side: none between them
      expect(arrows('0:20,160;30,200;100,235')).toEqual([1, 2, 1, 2, 2, 2])
    }
  })

  it.each(EACH)(
    'FF-302: in a window of %s what a pig thinks covers no post and no arrow, and a rope on it is in its bubble',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const at = (n: Element | null): [number, number] => {
        const [, x = 0, y = 0] = (/translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(n?.getAttribute('transform') ?? '') ?? []).map(Number) // prettier-ignore
        return [x, y]
      }
      pens.RINGS.forEach((_, n) => {
        const g = open(pigs, { kept: pens.write(pens.fresh(n)), calm: true })
        const all = [...g.art.querySelectorAll('g[data-thought]')]
        expect(all).toHaveLength(pens.RINGS[n]?.length ?? 0)
        const posts = [...g.art.querySelectorAll('g[data-post]')]
        for (const t of all) {
          const [x, y] = at(t)
          const k = Number(/scale\(([\d.e-]+)\)/.exec(t.getAttribute('transform') ?? '')?.[1])
          for (const p of posts) {
            const [px, py] = at(p)
            const turn = (Number(/rotate\((-?[\d.]+)\)/.exec(p.querySelector('g')?.getAttribute('transform') ?? '')?.[1]) * Math.PI) / 180 // prettier-ignore
            // the post's middle, and the tip and the middle of each arrow
            for (const r of [-48, -38, 0, 38, 48]) {
              const [u, v] = [px + Math.cos(turn) * r, py + Math.sin(turn) * r]
              const over = Math.abs(u - x) < 21 * k && v - y > -26 * k && v - y < 0
              expect(over, `ring ${String(n)}: ${String([x, y, u, v])}`).toBe(false)
            }
          }
        }
      })
      // the yellow rope over the first pig of the first ring
      const [x = 0, y = 0] = pens.RINGS[0]?.[0] ?? []
      const p = pens.carry(pens.NEW, 2, [x, y])
      const i = 0
      expect(pens.statesOf(p)[i]).toBe('under')
      expect(pens.nearestRope(p, i)).toBe(2)
      const g = open(pigs, { kept: pens.write(p), calm: true })
      const bubble = g.art.querySelector('g[data-thought="under"]')
      expect(bubble?.innerHTML).toContain('#ffd04d')
      expect(g.art.querySelector('g[data-thought="shared"]')?.innerHTML).not.toContain('#ffd04d')
    },
  )

  it('FF-301: the arrows of the post in hand are over its ring', () => {
    const g = open(pigs)
    g.tap(...middle(post(g, 1, 0)))
    const mine = [...g.art.querySelectorAll('g[data-post]')].filter((p) => p.querySelector(':scope > ellipse[fill="#ffffff"]')) // prettier-ignore
    expect(mine).toHaveLength(1)
    const [ring, arrow] = [mine[0]?.firstElementChild, mine[0]?.querySelector('[data-arrow]')]
    expect((ring as Element).compareDocumentPosition(arrow as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy() // prettier-ignore
  })

  it('FF-305, TG-27: a ring that is done opens with its sign and without the line', () => {
    const way = allAlone(2)[0] as pens.Pens
    const g = open(pigs, { kept: pens.write(way) })
    expect(g.line()).toBe(false)
    expect(g.key('More pigs').node.hidden).toBe(false)
    run(1)
    expect(moving()).toBe(false)
  })

  it('TG-22, TG-26: leaving in the middle of its joy keeps it done', () => {
    const way = allAlone(1)[0] as pens.Pens
    const near = pens.slide(way, 0, 0, way.ropes[0]?.[0] ?? 0)
    const g = open(pigs, { kept: pens.write(near) })
    g.game.rest()
    expect(g.wrote).toEqual([])
    expect(g.key('More pigs').node.hidden).toBe(false)
  })
})

holdUpClose([['Pig pens', pigs]])
