// Goat in the garden up close (specs/games/w04-fairgrounds.md FF-901 to FF-907): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as garden from '../../src/town-games/goat-garden/garden.ts'
import * as goat from '../../src/town-games/goat-garden/open.ts'
import {
  type At,
  EACH,
  FLICKS,
  type Game,
  middle,
  POINTERS,
  pull,
  share,
  turn,
} from './fourfair-hand.ts'
import { holdUpClose, moving, open, run, screen } from './up-close.ts'

describe('goat in the garden, up close', () => {
  const post = (g: Game) => g.key(/^The post/)
  const last = (g: Game) => garden.read(g.wrote.at(-1) ?? '')
  /** Where a corner of the lawn is on the window, told by a post that is there, or by two beside it. */
  function at(c: garden.P2): At {
    const see = (x: number, y: number): At => middle(post(open(goat, { kept: `0:${String(x)},${String(y)}:1` }))) // prettier-ignore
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
    post(g).node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })) // prettier-ignore
  }

  it.each(EACH)(
    'FF-902: in a window of %s the post is dragged from near it, or from anywhere on the lawn, and a tap puts it on a corner',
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
            const [x, y] = middle(post(g))
            pull(g, [x + dx, y + dy], [to[0] + dx, to[1] + dy], { type: sort, ...(flick !== undefined && { flick }) }) // prettier-ignore
            expect(last(g)).toEqual({ ...garden.NEW, post: [8, 1] })
            expect(g.line()).toBe(false)
          }
      const g = open(goat)
      pull(g, grass, to)
      expect(last(g)?.post).toEqual([8, 1])
      g.tap(...grass)
      expect(last(g)?.post).toEqual([2, 5])
      // a tap on the post itself leaves it where it is, and one off the lawn does nothing
      const many = g.wrote.length
      g.tap(...middle(post(g)))
      expect(g.wrote).toHaveLength(many)
      // let go off the lawn it is on the corner that is nearest
      pull(g, middle(post(g)), [1, size[1] - 1])
      expect(last(g)?.post.some((v) => v === 0 || v === 6)).toBe(true)
    },
  )

  it('FF-902: a cancelled touch, and a window that turns, put the post back', () => {
    screen.size = [844, 390]
    const g = open(goat)
    pull(g, middle(post(g)), at([8, 1]), { end: 'cancel' })
    expect(g.wrote).toEqual([])
    const [x, y] = middle(post(g))
    g.send('down', x, y)
    g.send('move', x - 120, y)
    turn(390, 844)
    g.send('up', x - 120, y)
    expect(g.wrote).toEqual([])
    expect(post(g).node.getAttribute('aria-label')).toMatch(/4 from the left and 7 from the top/)
  })

  it.each(EACH)(
    'FF-902, TG-29: in a window of %s the leash is changed a foot at a time, with its length on a label, and what it reaches shows',
    (size) => {
      screen.size = [...size]
      const g = open(goat, { kept: '0:4,3:1' })
      expect(words(g)).toContain('Leash: 1 foot')
      expect([things(g, 'weed near'), things(g, 'rose near'), things(g, 'mind')]).toEqual([1, 0, 0])
      press(g, 'Shorter leash')
      expect(g.wrote).toEqual([])
      for (let n = 2; n <= 6; n++) {
        press(g, 'Longer leash')
        expect(last(g)?.leash).toBe(n)
        expect(words(g)).toContain(`Leash: ${String(n)} feet`)
      }
      press(g, 'Longer leash')
      expect(last(g)?.leash).toBe(6)
      run(1)
      expect([things(g, 'weed near'), things(g, 'weed')]).toEqual([3, 0])
      expect([things(g, 'rose near'), things(g, 'mind')]).toEqual([2, 2])
      expect(g.said()).toContain('Leash: 6 feet. Weeds in reach: 3 of 3. Roses in reach: 2 of 2.')
    },
  )

  it.each(EACH)(
    'FF-903: in a window of %s it eats every weed and lies down, and then there is another lawn',
    (size) => {
      screen.size = [...size]
      const g = open(goat, { kept: '0:5,4:3' })
      press(g, 'Let it graze')
      // it counts at once (TG-26)
      expect(g.wrote).toEqual(['0:5,4:3!'])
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
      ['0:4,3:6', /Not the roses\. +Try another spot\./, 2, 3],
      ['0:6,5:2', /Some weeds are +out of reach\./, 2, 3],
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
      press(g, /^(Longer|Shorter) leash/)
      expect(words(g)).not.toMatch(line)
    }
  })

  it('TG-26, TG-22: a tap hurries it, and leaving in the middle is leaving after it', () => {
    screen.size = [390, 844]
    for (const end of ['tap', 'leave']) {
      const g = open(goat, { kept: '0:5,4:3' })
      press(g, 'Let it graze')
      run(0.4)
      if (end === 'tap') g.tap(200, 200)
      else g.game.rest()
      expect(g.key('Next lawn').node.hidden).toBe(false)
      expect(things(g, 'goat lie')).toBe(1)
      expect(things(g, 'weed near')).toBe(0)
      expect(g.wrote).toEqual(['0:5,4:3!'])
    }
  })

  it.each([
    [844, 390],
    [390, 844],
  ])('FF-906: in a window of %i by %i the arrow keys move the post the way they point', (w, h) => {
    screen.size = [w, h]
    for (const [key, dx, dy] of [
      ['ArrowLeft', -1, 0],
      ['ArrowRight', 1, 0],
      ['ArrowUp', 0, -1],
      ['ArrowDown', 0, 1],
    ] as const) {
      const g = open(goat)
      const [x, y] = middle(post(g))
      type(g, key)
      expect(g.line()).toBe(false)
      const [u, v] = middle(post(g))
      expect([Math.sign(Math.round(u - x)), Math.sign(Math.round(v - y))]).toEqual([dx, dy])
      expect(g.said()).toMatch(/^The post is \d+ from the left and \d from the top\. Leash: 2 feet\. Weeds in reach: \d of 3\. Roses in reach: \d of 2\.$/) // prettier-ignore
    }
  })

  it('FF-906: it is played to its end with keys alone, and the next lawn is told', () => {
    const g = open(goat)
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) type(g, key)
    const now = last(g)
    // to 5, 5 and two feet: one of its right answers
    const want: garden.P2 = [5, 5]
    for (let i = 0; i < 20 && last(g)?.post.join() !== want.join(); i++) {
      const [x = 0, y = 0] = last(g)?.post ?? now?.post ?? []
      // a tall window has the lawn on its side: right on the lawn is down there
      type(g, x > want[0] ? 'ArrowUp' : x < want[0] ? 'ArrowDown' : y > want[1] ? 'ArrowRight' : 'ArrowLeft') // prettier-ignore
    }
    expect(last(g)?.post).toEqual(want)
    g.key('Let it graze').node.click()
    run(8)
    expect(last(g)?.fed).toBe(true)
    g.key('Next lawn').node.click()
    expect(g.said()).toMatch(/^Another lawn\. From the left and from the top, the weeds are at ½ and 3½; ½ and 5½; 2½ and 5½\. The roses are at 4½ and 6½; 1½ and 1½; 4½ and 8½\. The post is 5 from the left and 2 from the top/) // prettier-ignore
  })

  it('FF-906: a screen reader is told places as they are drawn: in a tall window the lawn lies on its side', () => {
    for (const [w, h] of [
      [844, 390],
      [390, 844],
    ] as const) {
      // prettier-ignore
      screen.size = [w, h]
      for (const [key, left, top] of [
        ['ArrowRight', 1, 0],
        ['ArrowLeft', -1, 0],
        ['ArrowUp', 0, -1],
        ['ArrowDown', 0, 1],
      ] as const) {
        // prettier-ignore
        const g = open(goat)
        const told = (text: string): number[] =>
          [...(/(\d+) from the left and (\d+) from the top/.exec(text) ?? [])].slice(1).map(Number)
        const [x = 0, y = 0] = told(post(g).node.getAttribute('aria-label') ?? '')
        type(g, key)
        expect(told(g.said()), `${key} at ${String(w)}`).toEqual([x + left, y + top])
        expect(told(post(g).node.getAttribute('aria-label') ?? '')).toEqual([x + left, y + top])
      }
    }
    // and a window that turns tells them anew
    const g = open(goat)
    turn(844, 390)
    expect(post(g).node.getAttribute('aria-label')).toMatch(/7 from the left and 2 from the top/)
  })

  it.each(EACH)(
    'FF-902, FF-903: in a window of %s a key names the weeds and the roses, a piece of lawn is a foot, and nobody reads “lead”',
    (size) => {
      screen.size = [...size]
      const g = open(goat)
      expect([things(g, 'key Weeds'), things(g, 'key Roses')]).toEqual([1, 1])
      expect(words(g)).toMatch(/1 foot/)
      const names = [...g.root.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') ?? '') // prettier-ignore
      expect(`${words(g)} ${names.join(' ')} ${g.said()}`).not.toMatch(/lead|peg/i)
      // when it is right a happy card says so as soon as the last weed is eaten, with nothing over or under it
      const done = open(goat, { kept: '0:5,4:3' })
      press(done, 'Let it graze')
      for (let i = 0; i < 80 && things(done, 'weed near'); i++) run(0.1)
      run(0.3)
      expect(things(done, 'goat lie')).toBe(0)
      expect(things(done, 'says all')).toBe(1)
      expect(words(done)).toMatch(/Yum!/)
      const shown = ['Shorter leash', 'Longer leash'].map((n) => done.key(n).node.hidden)
      expect(shown).toEqual([true, true])
      run(4)
      press(done, 'Next lawn')
      expect(things(done, 'says all')).toBe(0)
      expect(done.key('Longer leash').node.hidden).toBe(false)
    },
  )

  // where the line would go through something, and where it would not
  const PLACES = ['0:3,3:2', '2:4,3:1', '4:4,4:5', '6:5,3:2', '7:6,2:3', '7:3,3:5', '1:5,3:1', '3:5,3:3', '5:3,1:3', '6:7,2:5', '2:3,4:2', '0:6,4:6', '4:5,4:2', '5:7,3:4'] // prettier-ignore
  it.each(EACH)(
    'FF-902, FF-904: in a window of %s whatever grows is clear of the line, and never behind the goat while it waits',
    (size) => {
      screen.size = [...size]
      const at = (e: Element): number[] =>
        [...(e.getAttribute('transform') ?? '').matchAll(/-?[\d.]+/g)].map(Number)
      for (const kept of share(PLACES, size)) {
        const g = open(goat, { kept })
        run(1)
        const all = [...g.art.querySelectorAll('[data-it]')]
        const body = all.findIndex((e) => e.getAttribute('data-it') === 'goat stand')
        const line = g.art.querySelector('ellipse[stroke-dasharray]')
        const [cx = 0, cy = 0, r = 0] = ['cx', 'cy', 'rx'].map((k) => Number(line?.getAttribute(k)))
        const foot = r / Number(kept.at(-1))
        for (const [i, e] of all.entries()) {
          const what = e.getAttribute('data-it') ?? ''
          if (!/^(weed|rose)/.test(what)) continue
          expect(i, `${kept}: ${what}`).toBeGreaterThan(body)
          const [x = 0, y = 0] = at(e)
          const off = (Math.hypot(x - cx, y - cy) - r) / foot
          expect(what.endsWith('near') ? -off : off, `${kept}: ${what}`).toBeGreaterThan(garden.ROOM - 0.01) // prettier-ignore
        }
        // the arrows are over the goat too
        for (const [i, e] of all.entries())
          if (e.getAttribute('data-it') === 'arrow') expect(i).toBeGreaterThan(body)
      }
    },
  )

  it.each(EACH)('FF-902: in a window of %s a tap on an arrow moves the post that way', (size) => {
    screen.size = [...size]
    const [o, a, b] = [at([5, 3]), at([6, 3]), at([5, 4])]
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const g = open(goat, { kept: '0:5,3:2' })
      const to = (i: 0 | 1): number => o[i] + 0.88 * (dx * (a[i] - o[i]) + dy * (b[i] - o[i]))
      g.tap(to(0), to(1))
      expect(last(g)?.post).toEqual([5 + dx, 3 + dy])
    }
  })

  it('TG-24: in a very small window the nearest of two signs takes a touch between them', () => {
    screen.size = [568, 320]
    const look = open(goat)
    const [less, more] = [look.key('Shorter leash'), look.key('Longer leash')]
    const graze = look.key('Let it graze')
    const between = (less.x + more.x) / 2
    const first = garden.NEW.leash
    for (const [x, leash] of [
      [between - 2, first - 1],
      [between + 2, first + 1],
    ] as const) {
      const g = open(goat)
      g.tap(x, less.y)
      expect(last(g)?.leash).toBe(leash)
      expect(g.wrote).toHaveLength(1)
    }
    // and of two that are over each other
    const [over, under] = [(more.y + graze.y) / 2 - 2, (more.y + graze.y) / 2 + 2]
    const g = open(goat)
    g.tap(more.x, over)
    expect(last(g)?.leash).toBe(first + 1)
    const h = open(goat)
    h.tap(more.x, under)
    run(0.5)
    expect(h.wrote).toEqual([])
    expect(h.played).toContain('bleat')
  })

  it('FF-907, TG-27: a lawn that is done opens with its goat lying down and without the line', () => {
    const g = open(goat, { kept: '0:5,4:3!' })
    expect(g.line()).toBe(false)
    expect(things(g, 'goat lie')).toBe(1)
    expect(things(g, 'weed') + things(g, 'weed near')).toBe(0)
    expect(g.key('Next lawn').node.hidden).toBe(false)
    run(1)
    expect(moving()).toBe(false)
  })
})

holdUpClose([['Goat in the garden', goat]])
