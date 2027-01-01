// Pig pens up close (specs/games/w04-fairgrounds.md FF-301 to FF-305): fingers, keys, what is kept and what is said.
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  /** The first ring is the one that waits for whoever has kept none. */
  const firstWaits = (): void => {
    while (pens.waiting().ring !== 0) pens.another(() => 0)
  }
  beforeEach(firstWaits)
  const round = (d: number): number => d - Math.round(d / pens.ROUND) * pens.ROUND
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
      const way = nearestWay(0)
      const g = open(pigs)
      expect(g.art.textContent).toMatch(/Alone in a pen:\s?1 of 4/)
      // with taps: a post, and then the rail, one after another whose place no other post is on just now
      let left = way.ropes.flatMap((r, i) => ([0, 1] as const).map((e) => ({ i, e, to: r[e] })))
      while (left.length && !pens.isDone(last(g) ?? pens.fresh(0))) {
        const now = last(g) ?? pens.fresh(0)
        const [one] = left.filter(({ i, e, to }) => now.ropes.every((r, j) => r.every((d, f) => (i === j && e === f) || Math.abs(round(d - to)) > 8))) // prettier-ignore
        if (!one) throw new Error('every place has a post on it')
        left = left.filter((l) => l !== one)
        g.tap(...middle(post(g, one.i, one.e)))
        g.tap(...railAt(one.to))
      }
      expect(last(g) && pens.isDone(last(g) as pens.Pens)).toBe(true)
      expect(g.said()).toBe('Every pig has a pen to itself. They dance.')
      run(4)
      expect(g.played).toEqual(expect.arrayContaining(['dance', 'star']))
      g.tap(...middle(g.key('More pigs')))
      expect(g.wrote.at(-1)).toBe(pens.write(pens.next(pens.fresh(0))))
    },
  )

  /** What is drawn: how many pigs the card counts, and where each of them stands. */
  const drawn = (g: Game) => {
    const pigsDrawn = [...g.art.querySelectorAll('g[data-pig]')].map((p) => `${p.getAttribute('data-pig') ?? ''} at ${p.getAttribute('transform') ?? ''}`).sort() // prettier-ignore
    return { card: /\d of (\d)/.exec(g.art.textContent)?.[1], pigs: pigsDrawn }
  }
  /** A ring with one post left to slide, by a tap on its arrow and no more. */
  function oneTapShort(ring: number): pens.Pens {
    const way = nearestWay(ring)
    for (const [rope, r] of way.ropes.entries())
      for (const end of [0, 1] as const)
        for (const off of [3, -3])
          for (let far = 0; Math.abs(far) < 60; far += off / 3) {
            const p = pens.slide(way, rope, end, r[end] + far)
            if (!pens.isDone(p) && pens.isDone(pens.slide(p, rope, end, r[end] + far - off)))
              return p
          }
    throw new Error(`ring ${String(ring)} has no post to slide`)
  }
  /** Taps posts on and back until the ring is done. */
  function finishes(g: Game, p: pens.Pens): void {
    for (const rope of [0, 1, 2])
      for (const end of [0, 1] as const)
        for (const [by, name] of [
          [3, 'on'],
          [-3, 'back'],
        ] as const) {
          // prettier-ignore
          if (!pens.isDone(pens.slide(p, rope, end, (p.ropes[rope]?.[end] ?? 0) + by))) continue
          post(g, rope, end).node.click()
          g.key(`Slide it ${name} round the rail`).node.click()
          return
        }
  }

  it.each([['touch'], ['a key']] as const)(
    'FF-303: round after round, asked for with %s, other pigs come in, as many as the card says, and stay',
    (by) => {
      let p = oneTapShort(0)
      const been: string[] = []
      for (let round = 0; round < 9; round++) {
        // opened again each time, as after leaving in between
        const g = open(pigs, { kept: pens.write(p), calm: true })
        finishes(g, p)
        run(4)
        expect(drawn(g).card).toBe(String(pens.pigsOf(p).length))
        const sign = g.key('More pigs')
        if (by === 'touch') g.tap(...middle(sign))
        else sign.node.click()
        run(1)
        const now = last(g) as pens.Pens
        const seen = drawn(g)
        // what is drawn is what is kept, another ring with another number of pigs, and the same when it is opened again
        expect(seen.card).toBe(String(pens.pigsOf(now).length))
        expect(seen.pigs).toHaveLength(pens.pigsOf(now).length)
        expect(seen.pigs.length).not.toBe(pens.pigsOf(p).length)
        expect(drawn(open(pigs, { kept: pens.write(now), calm: true }))).toEqual(seen)
        // it can be played on: a tap slides a post of this ring
        g.tap(...(arrowsOf(g, 0, 0)[1]?.at ?? [0, 0]))
        expect(last(g)?.ring).toBe(now.ring)
        expect(drawn(g).card).toBe(seen.card)
        been.push(seen.pigs.join())
        p = oneTapShort(now.ring)
      }
      expect(new Set(been).size).toBe(been.length)
    },
  )

  it('FF-305: whoever has kept none finds the ring that waits, and another one the next time', () => {
    const rings = Array.from({ length: 6 }, () => {
      pens.another()
      const g = open(pigs, { calm: true })
      const mine = drawn(g)
      expect(mine).toEqual(drawn(open(pigs, { kept: pens.write(pens.waiting()), calm: true })))
      expect(mine.card).toBe('4')
      return mine.pigs.join()
    })
    rings.slice(1).forEach((r, i) => {
      expect(r).not.toBe(rings[i])
    })
  })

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
      const p = pens.carry(pens.fresh(0), 2, [x, y])
      const i = 0
      expect(pens.statesOf(p)[i]).toBe('under')
      expect(pens.nearestRope(p, i)).toBe(2)
      const g = open(pigs, { kept: pens.write(p), calm: true })
      const bubble = g.art.querySelector('g[data-thought="under"]')
      expect(bubble?.innerHTML).toContain('#ffd04d')
      expect(g.art.querySelector('g[data-thought="shared"]')?.innerHTML).not.toContain('#ffd04d')
    },
  )

  /** Where the arrows of a post are on the window: how far round each of them would send it, and its middle. */
  function arrowsOf(g: Game, rope: number, end: 0 | 1): { way: 1 | -1; at: At }[] {
    const node = g.art.querySelectorAll('g[data-post]')[rope * 2 + end]
    const [x, y] = middle(post(g, rope, end))
    const turn = (Number(/rotate\((-?[\d.]+)\)/.exec(node?.querySelector('g')?.getAttribute('transform') ?? '')?.[1]) * Math.PI) / 180 // prettier-ignore
    const dp = Number(g.art.getAttribute('viewBox')?.split(' ')[2]) / (screen.size[0] ?? 1)
    return [...(node?.querySelectorAll('[data-arrow]') ?? [])].map((a) => {
      const way = /^M-/.test(a.getAttribute('d') ?? '') ? -1 : 1
      return { way, at: [x + (Math.cos(turn) * 38 * way) / dp, y + (Math.sin(turn) * 38 * way) / dp] } // prettier-ignore
    })
  }

  it.each(EACH)(
    'FF-301: in a window of %s a tap on an arrow slides its post a step that way, again and again, picked or not',
    (size) => {
      screen.size = [...size]
      vi.spyOn(performance, 'now').mockReturnValue(5000)
      const all = each([0, 1, 2], [0, 1] as const, [0, 1], [false, true])
      for (const [rope, end, w, pick] of share(all, size)) {
        const g = open(pigs)
        if (pick) g.tap(...middle(post(g, rope, end)))
        const arrow = arrowsOf(g, rope, end)[w]
        if (!arrow) throw new Error('no arrow')
        const from = pens.STARTS[0]?.[rope]?.[end] ?? 0
        const drawn = () => g.art.querySelectorAll('g[data-post]')[rope * 2 + end]?.getAttribute('transform') // prettier-ignore
        for (const n of [1, 2]) {
          g.tap(...arrow.at)
          const to = last(g)?.ropes[rope]?.[end] ?? NaN
          expect(round(to - from), String([pick, rope, end, w, n])).toBeCloseTo(3 * n * arrow.way, 5) // prettier-ignore
          if (n === 1) {
            // it slides, and is not there at once
            const set = drawn()
            run(0.1)
            expect(drawn()).not.toBe(set)
          }
        }
        // the others stay
        expect(last(g)?.ropes.flat().filter((d, i) => d !== pens.STARTS[0]?.flat()[i])).toHaveLength(1) // prettier-ignore
        expect(post(g, rope, end).node.getAttribute('aria-pressed')).toBe(String(pick))
      }
    },
  )

  it.each(EACH)(
    'FF-301: in a window of %s a picked post goes to a tap on the rail, however near, and a tap on it lets it be',
    (size) => {
      screen.size = [...size]
      const from = pens.STARTS[0]?.[2]?.[1] ?? 0
      for (const far of [11, -11, 14]) {
        // a tap where a key is does what the key does
        const h = open(pigs)
        h.tap(...middle(post(h, 0, 0)))
        h.tap(...middle(h.key('Slide it on round the rail')))
        expect(h.wrote).toEqual([
          `0:45,94;${pens.write(pens.fresh(0)).split(';').slice(1).join(';')}`,
        ])
        const g = open(pigs)
        g.tap(...middle(post(g, 2, 1)))
        // only the one in hand has arrows now
        expect([...g.art.querySelectorAll('g[data-post]')].map((p) => p.querySelectorAll('[data-arrow]').length)).toEqual([0, 0, 0, 0, 0, 2]) // prettier-ignore
        g.tap(...railAt(from + far))
        expect(Math.abs(round((last(g)?.ropes[2]?.[1] ?? NaN) - from - far)), String(far)).toBeLessThan(0.3) // prettier-ignore
        expect(post(g, 2, 1).node.getAttribute('aria-pressed')).toBe('false')
      }
      const g = open(pigs)
      const pressed = (rope: number, end: 0 | 1) => post(g, rope, end).node.getAttribute('aria-pressed') // prettier-ignore
      g.tap(...middle(post(g, 2, 1)))
      expect(pressed(2, 1)).toBe('true')
      // another post instead, and then none
      g.tap(...middle(post(g, 0, 0)))
      expect([pressed(2, 1), pressed(0, 0)]).toEqual(['false', 'true'])
      g.tap(...middle(post(g, 0, 0)))
      expect(pressed(0, 0)).toBe('false')
      expect(g.wrote).toEqual([])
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
    // its posts stay where they are, so none has an arrow
    expect(g.art.querySelectorAll('[data-arrow]')).toHaveLength(0)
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
