// Goat in the garden up close (specs/games/w04-fairgrounds.md FF-901 to FF-907): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as garden from '../../src/town-games/goat-garden/garden.ts'
import * as goat from '../../src/town-games/goat-garden/open.ts'
import { type At, EACH, FLICKS, type Game, middle, POINTERS, pull, turn } from './fourfair-hand.ts'
import { holdUpClose, moving, open, run, screen } from './up-close.ts'

describe('goat in the garden, up close', () => {
  const peg = (g: Game) => g.key(/^The peg/)
  const last = (g: Game) => garden.read(g.wrote.at(-1) ?? '')
  /** Where a corner of the lawn is on the window, told by a peg that is there, or by two beside it. */
  function at(c: garden.P2): At {
    const see = (x: number, y: number): At => middle(peg(open(goat, { kept: `0:${String(x)},${String(y)}:1` }))) // prettier-ignore
    const [a, b, d] = [see(0, 0), see(10, 0), see(0, 6)]
    const on = (i: 0 | 1): number => a[i] + ((b[i] - a[i]) * c[0]) / 10 + ((d[i] - a[i]) * c[1]) / 6
    return [on(0), on(1)]
  }
  const things = (g: Game, name: string): number => g.art.querySelectorAll(`[data-it="${name}"]`).length // prettier-ignore
  const press = (g: Game, name: string | RegExp): void => {
    g.tap(...middle(g.key(name)))
  }
  const words = (g: Game): string => [...g.art.querySelectorAll('text')].map((t) => t.textContent).join(' ') // prettier-ignore
  const type = (g: Game, key: string): void => {
    peg(g).node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) // prettier-ignore
  }

  it.each(EACH)(
    'FF-902: in a window of %s the peg is dragged from near it, or from anywhere on the lawn, and a tap puts it on a corner',
    (size) => {
      screen.size = [...size]
      const to = at([8, 1])
      const grass = at([2, 5])
      for (const sort of POINTERS)
        for (const flick of FLICKS)
          for (const [dx, dy] of [
            [0, 0],
            [22, 0],
            [0, -24],
          ] as const) {
            // prettier-ignore
            const g = open(goat)
            const [x, y] = middle(peg(g))
            pull(g, [x + dx, y + dy], [to[0] + dx, to[1] + dy], { type: sort, ...(flick !== undefined && { flick }) }) // prettier-ignore
            expect(last(g)).toEqual({ ...garden.NEW, peg: [8, 1] })
            expect(g.line()).toBe(false)
          }
      const g = open(goat)
      pull(g, grass, to)
      expect(last(g)?.peg).toEqual([8, 1])
      g.tap(...grass)
      expect(last(g)?.peg).toEqual([2, 5])
      // a tap on the peg itself leaves it where it is, and one off the lawn does nothing
      const many = g.wrote.length
      g.tap(...middle(peg(g)))
      expect(g.wrote).toHaveLength(many)
      // let go off the lawn it is on the corner that is nearest
      pull(g, middle(peg(g)), [1, size[1] - 1])
      expect(last(g)?.peg.some((v) => v === 0 || v === 6)).toBe(true)
    },
  )

  it('FF-902: a cancelled touch, and a window that turns, put the peg back', () => {
    screen.size = [844, 390]
    const g = open(goat)
    pull(g, middle(peg(g)), at([8, 1]), { end: 'cancel' })
    expect(g.wrote).toEqual([])
    const [x, y] = middle(peg(g))
    g.send('down', x, y)
    g.send('move', x - 120, y)
    turn(390, 844)
    g.send('up', x - 120, y)
    expect(g.wrote).toEqual([])
    expect(peg(g).node.getAttribute('aria-label')).toMatch(/6 from the left and 4 from the top/)
  })

  it.each(EACH)(
    'FF-902, TG-29: in a window of %s the lead is changed a foot at a time, with its length on a label, and what it reaches shows',
    (size) => {
      screen.size = [...size]
      const g = open(goat, { kept: '0:4,2:1' })
      expect(words(g)).toContain('Lead: 1 foot')
      expect([things(g, 'weed near'), things(g, 'rose near'), things(g, 'mind')]).toEqual([1, 0, 0])
      press(g, 'Shorter lead')
      expect(g.wrote).toEqual([])
      for (let n = 2; n <= 6; n++) {
        press(g, 'Longer lead')
        expect(last(g)?.lead).toBe(n)
        expect(words(g)).toContain(`Lead: ${String(n)} feet`)
      }
      press(g, 'Longer lead')
      expect(last(g)?.lead).toBe(6)
      run(1)
      expect([things(g, 'weed near'), things(g, 'weed')]).toEqual([3, 0])
      expect([things(g, 'rose near'), things(g, 'mind')]).toEqual([2, 2])
      expect(g.said()).toContain('Lead: 6 feet. Weeds in reach: 3 of 3. Roses in reach: 2 of 2.')
    },
  )

  it.each(EACH)(
    'FF-903: in a window of %s it eats every weed and lies down, and then there is another lawn',
    (size) => {
      screen.size = [...size]
      const g = open(goat, { kept: '0:4,1:2' })
      press(g, 'Let it graze')
      // it counts at once (TG-26)
      expect(g.wrote).toEqual(['0:4,1:2!'])
      expect(g.key('Next lawn').node.hidden).toBe(true)
      let least = 3
      for (let i = 0; i < 40; i++) {
        run(0.1)
        const left = things(g, 'weed near')
        expect(left).toBeLessThanOrEqual(least)
        least = left
      }
      run(3)
      expect(least).toBe(0)
      expect(things(g, 'rose')).toBe(2)
      expect(things(g, 'goat lie')).toBe(1)
      expect(words(g)).toMatch(/Yum! All the weeds, +and no roses\./)
      expect(g.played.filter((s) => s === 'munch')).toHaveLength(3)
      press(g, 'Next lawn')
      expect(last(g)).toEqual(garden.fresh(1))
      expect(things(g, 'goat lie')).toBe(0)
      expect(g.key('Let it graze').node.hidden).toBe(false)
    },
  )

  it('FF-903: after a rose, or a weed that is left, it says so, and all is as it was', () => {
    screen.size = [844, 390]
    for (const [kept, line, roses, weeds] of [
      ['0:4,2:6', /Not the roses\. +Try another spot\./, 2, 3],
      ['0:6,4:2', /Some weeds are +out of reach\./, 2, 3],
    ] as const) {
      const g = open(goat, { kept })
      press(g, 'Let it graze')
      expect(g.wrote).toEqual([])
      let sorry = false
      for (let i = 0; i < 90; i++) {
        run(0.1)
        sorry ||= things(g, 'goat sorry') > 0
      }
      expect(sorry).toBe(true)
      expect(words(g)).toMatch(line)
      expect(things(g, 'rose') + things(g, 'rose near')).toBe(roses)
      expect(things(g, 'weed') + things(g, 'weed near')).toBe(weeds)
      expect(g.key('Let it graze').node.hidden).toBe(false)
      // the words go when something is tried
      press(g, /^(Longer|Shorter) lead/)
      expect(words(g)).not.toMatch(line)
    }
  })

  it('TG-26, TG-22: a tap hurries it, and leaving in the middle is leaving after it', () => {
    screen.size = [390, 844]
    for (const end of ['tap', 'leave']) {
      const g = open(goat, { kept: '0:4,1:2' })
      press(g, 'Let it graze')
      run(0.4)
      if (end === 'tap') g.tap(200, 200)
      else g.game.rest()
      expect(g.key('Next lawn').node.hidden).toBe(false)
      expect(things(g, 'goat lie')).toBe(1)
      expect(things(g, 'weed near')).toBe(0)
      expect(g.wrote).toEqual(['0:4,1:2!'])
    }
  })

  it.each([
    [844, 390],
    [390, 844],
  ])('FF-906: in a window of %i by %i the arrow keys move the peg the way they point', (w, h) => {
    screen.size = [w, h]
    for (const [key, dx, dy] of [
      ['ArrowLeft', -1, 0],
      ['ArrowRight', 1, 0],
      ['ArrowUp', 0, -1],
      ['ArrowDown', 0, 1],
    ] as const) {
      const g = open(goat)
      const [x, y] = middle(peg(g))
      type(g, key)
      expect(g.line()).toBe(false)
      const [u, v] = middle(peg(g))
      expect([Math.sign(Math.round(u - x)), Math.sign(Math.round(v - y))]).toEqual([dx, dy])
      expect(g.said()).toMatch(/^The peg is \d+ from the left and \d from the top\. Lead: 2 feet\. Weeds in reach: \d of 3\. Roses in reach: \d of 2\.$/) // prettier-ignore
    }
  })

  it('FF-906: it is played to its end with keys alone, and the next lawn is told', () => {
    const g = open(goat)
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) type(g, key)
    const now = last(g)
    // to 4, 1 and two feet: one of its right answers
    const want: garden.P2 = [4, 1]
    for (let i = 0; i < 20 && last(g)?.peg.join() !== want.join(); i++) {
      const [x = 0, y = 0] = last(g)?.peg ?? now?.peg ?? []
      // a tall window has the lawn on its side: right on the lawn is down there
      type(g, x > want[0] ? 'ArrowUp' : x < want[0] ? 'ArrowDown' : y > want[1] ? 'ArrowRight' : 'ArrowLeft') // prettier-ignore
    }
    expect(last(g)?.peg).toEqual(want)
    g.key('Let it graze').node.click()
    run(8)
    expect(last(g)?.fed).toBe(true)
    g.key('Next lawn').node.click()
    expect(g.said()).toMatch(/^Another lawn\. From the left and from the top, the weeds are at 3 and 5; .* The roses are at 1 and 2; 8 and 2\./) // prettier-ignore
  })

  it('FF-907, TG-27: a lawn that is done opens with its goat lying down and without the line', () => {
    const g = open(goat, { kept: '0:4,1:2!' })
    expect(g.line()).toBe(false)
    expect(things(g, 'goat lie')).toBe(1)
    expect(things(g, 'weed') + things(g, 'weed near')).toBe(0)
    expect(g.key('Next lawn').node.hidden).toBe(false)
    run(1)
    expect(moving()).toBe(false)
  })
})

holdUpClose([['Goat in the garden', goat]])
