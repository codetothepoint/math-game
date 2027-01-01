// specs/stalls/w04-kite-shop.md §2 and §3: asking, turning over and handing over, by a finger and by keys, and what comes of it.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ROUNDS, type Work } from '../../src/stalls/kite-shop/rounds.ts'
import { LABELS, RESULT, SAID } from '../../src/stalls/kite-shop/words.ts'
import {
  art,
  GO,
  hurried,
  job,
  leave,
  LEVELS,
  middle,
  only,
  planOf,
  settle,
  stand,
  WINDOWS,
} from '../kite-stand.ts'
import { run, setUp, tidy, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const WIDE = [927, 400] as const
const made = (g: Stand): Work => g.work<Work>() ?? { asked: [], over: [] }
const touch = { pointerType: 'touch' } as const
const j1 = job(1)
/** A layer of the drawing, by what is on it. */
const layer = (g: Stand, i: number): string =>
  g.root.querySelector(`#art > g:nth-of-type(${String(i)})`)?.innerHTML ?? ''

describe('asking (KS-02, KS-03)', () => {
  it('a tap asks, the child answers in a sentence, and the question keeps its answer', () => {
    const g = stand(1, WIDE)
    expect(art(g)).toContain('Questions left: 3')
    expect(art(g)).toContain('My kite')
    const p = planOf(WIDE, j1)
    g.tap([...middle(p.chips[0]!)])
    run(0.5)
    expect(made(g).asked).toEqual(['P'])
    expect(art(g)).toContain('Questions left: 2')
    expect(art(g).replace(/\s/g, '')).toContain('Ithasparallelsides.')
    expect(g.said()).toBe('Yes. It has parallel sides. Questions left: 2.')
    expect(g.labels()).toContain('Any parallel sides? Yes')
    // Once only.
    g.tap([...middle(p.chips[0]!)])
    expect(made(g).asked).toEqual(['P'])
    g.tap([...middle(p.chips[4]!)])
    run(0.5)
    expect(g.said()).toBe('No. It has more than three sides. Questions left: 1.')
    expect(g.labels()).toContain('Just three sides? No')
  })
  it('none is left after as many as there are', () => {
    for (const level of LEVELS) {
      const j = job(level)
      const g = stand(level, WIDE)
      for (const a of j.asks.slice(0, j.most)) g.press(`Ask: ${SAID[a].asks}`)
      expect(art(g)).toContain(LABELS.none)
      const rest = g.all(/^Ask: /)
      expect(rest.length).toBe(j.asks.length - j.most)
      for (const b of rest) expect(b.node.disabled).toBe(true)
      const was = made(g)
      for (const r of planOf(WIDE, j).chips) g.tap([...middle(r)])
      expect(made(g)).toEqual(was)
      g.game.stop()
    }
  })
  it('the child nods to a yes and shakes its head to a no', () => {
    const head = (g: Stand): string => layer(g, 4)
    const g = stand(1, WIDE)
    run(1)
    const calm = head(g)
    g.press('Ask: Any parallel sides?')
    run(0.15)
    expect(head(g)).not.toBe(calm)
    run(2)
    const after = head(g)
    g.press('Ask: Just three sides?')
    run(0.15)
    expect(head(g)).not.toBe(after)
    run(2)
    expect(head(g)).toBe(after)
  })
})

describe('turning over (KS-04, KS-05)', () => {
  it('a tap turns a card over and another back, the count follows, and the button waits for one', () => {
    const g = stand(1, WIDE)
    const cards = planOf(WIDE, j1).cards
    const tap = (i: number): void => g.tap([...middle(cards[i]!.r)])
    const live = (): boolean => !g.key(GO).node.disabled
    for (const [n, i] of [0, 1, 2].entries()) {
      tap(i)
      expect(art(g)).toContain(`Kites left: ${String(4 - n)}`)
      expect(live()).toBe(false)
    }
    tap(3)
    expect(art(g)).toContain('Kites left: 1')
    expect(live()).toBe(true)
    tap(0)
    expect(art(g)).toContain('Kites left: 2')
    expect(live()).toBe(false)
    expect(made(g).over).toEqual([1, 2, 3])
    tap(0)
    tap(4)
    expect(art(g)).toContain('Kites left: 0')
    expect(live()).toBe(false)
  })
  it('EW-02: nothing tells whether it was right to turn one over', () => {
    const g = stand(1, WIDE)
    g.press('Ask: Any parallel sides?')
    run(2)
    // The square could be it, and the triangle can't.
    g.press(/^Turn over kite 1:/)
    run(1)
    const right = g.played.at(-1)
    const line = g.line()
    g.press(/^Turn over kite 2:/)
    run(1)
    expect(g.played.at(-1)).toBe(right)
    expect(g.line()).toBe(line)
  })
  it('turns as it is turned over: its front, its edge, its back', () => {
    const g = stand(1, WIDE)
    const front = layer(g, 2)
    g.press(/^Turn over kite 1:/)
    run(0.06)
    const mid = layer(g, 2)
    run(1)
    const back = layer(g, 2)
    expect(new Set([front, mid, back]).size).toBe(3)
    expect(back).toContain('stroke-dasharray')
    expect(front).not.toContain('stroke-dasharray')
  })
})

describe('a finger (KS-06, KS-08)', () => {
  it('a touch beside a thing is on it, one that ends elsewhere does nothing, and neither does one taken away', () => {
    for (const window of WINDOWS) {
      const g = stand(1, window)
      const p = planOf(window, j1)
      const r = p.cards[0]!.r
      const edge: [number, number] = [r.x - 2, r.y + r.h / 2]
      g.send('down', edge, 'art', touch)
      g.send('up', edge, 'art', touch)
      expect(made(g).over, window.join()).toEqual([0])
      const [a, b] = [middle(p.cards[1]!.r), middle(p.cards[2]!.r)]
      g.send('down', [...a], 'art', touch)
      g.send('move', [...b], 'art', touch)
      g.send('up', [...b], 'art', touch)
      g.send('down', [...a], 'art', touch)
      g.send('cancel', [...a], 'art', touch)
      expect(made(g).over).toEqual([0])
      const q = middle(p.chips[1]!)
      g.send('down', [...q], 'art', touch)
      g.send('up', [q[0] + 4, q[1] + 3], 'art', touch)
      expect(made(g).asked).toEqual(['S'])
      g.game.stop()
    }
  })
  it('a finger on any thing does what its key does, in every window and at every level', () => {
    for (const window of WINDOWS)
      for (const level of LEVELS) {
        const j = job(level)
        const g = stand(level, window, null, { calm: true })
        const p = planOf(window, j)
        for (const [i, c] of p.cards.entries()) {
          g.tap([...middle(c.r)])
          expect(made(g).over.at(-1), `${window.join()} ${String(level)}`).toBe(i)
        }
        for (const [i, r] of p.chips.entries()) {
          g.tap([...middle(r)])
          if (i < j.most) expect(made(g).asked.at(-1)).toBe(j.asks[i])
        }
        g.game.stop()
      }
  })
  it('the child hops when it is touched, with a sound of its own, and nothing is made', () => {
    const g = stand(1, WIDE)
    const { child } = planOf(WIDE, j1)
    const before = g.played.length
    const was = layer(g, 4)
    g.tap([child.x, child.y - 30 * child.k])
    run(0.2)
    expect(g.played.length).toBe(before + 1)
    expect(layer(g, 4)).not.toBe(was)
    expect(made(g)).toEqual({ asked: [], over: [] })
  })
})

describe('handing it over (KS §3)', () => {
  it('the lost one: up they go, and every answer is marked with a tick', () => {
    const g = stand(1, WIDE, only(j1, j1.lost))
    g.press(GO)
    run(1)
    const ground = layer(g, 4)
    run(1.2)
    const high = Number(/translate\([-\d.]+ ([-\d.]+)\)/.exec(layer(g, 4))?.[1])
    expect(high).toBeLessThan(Number(/translate\([-\d.]+ ([-\d.]+)\)/.exec(ground)?.[1]) - 30)
    run(8)
    expect(g.line()).toBe(RESULT.right)
    const why = layer(g, 6)
    for (const words of ['The lost kite', 'parallel', 'a square', 'a wide'])
      expect(why).toContain(words)
    expect(why.match(/<circle/g)?.length).toBe(3)
    expect(g.labels()).toContain('Again')
  })
  it('another one: it pulls loose and goes back, and the two are told apart without showing the lost one', () => {
    for (const level of LEVELS) {
      const j = job(level)
      for (const [i] of j.kites.entries()) {
        if (i === j.lost) continue
        const g = stand(level, WIDE, only(j, i))
        settle(g)
        expect(g.line()).toMatch(/^Not yet\. /)
        const why = layer(g, 6)
        expect(why).toContain('This kite')
        expect(why).toContain('The lost kite')
        expect(why).toContain('>?<')
        expect(layer(g, 5)).toBe('')
        expect(g.labels()).toContain('Change it')
        g.game.stop()
      }
    }
  })
  it('KS-12: Change it gives the answers and the cards back as they were, and then counts for nothing', () => {
    const w = only(j1, 1, 2)
    const g = stand(1, WIDE, w)
    settle(g)
    g.press('Change it')
    run(0.7)
    expect(made(g)).toEqual(w)
    expect(g.state()['unfinished']).toMatchObject({ counts: 'nothing' })
    expect(art(g)).toContain('Questions left: 1')
    leave(g, j1, j1.lost)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(g.state()).toMatchObject({ level: 1, climb: 0 })
  })
  it('every round there is can be won by keys with what its answers leave', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const g = stand(level, [830, 830], null, { calm: true }, j.id)
        for (const a of j.asks.slice(0, j.most)) g.press(`Ask: ${SAID[a].asks}`)
        leave(g, j, j.lost)
        hurried(g, [830, 830])
        expect(g.line(), j.id).toBe(RESULT.right)
        g.game.stop()
      }
  }, 30_000)
  it('reduced motion shows only the ends', () => {
    const g = stand(1, WIDE, null, { calm: true })
    g.press(/^Turn over kite 1:/)
    const over = layer(g, 2)
    run(1)
    expect(layer(g, 2)).toBe(over)
  })
})

it('GF-10: what was asked and turned over is there again after leaving', () => {
  const w = { asked: ['S', 'P'], over: [2, 0] } as const
  const g = stand(1, [400, 860], w as unknown as Work)
  expect(art(g)).toContain('Questions left: 1')
  expect(art(g)).toContain('Kites left: 3')
  expect(g.labels().filter((l) => l.startsWith('Turn back')).length).toBe(2)
})
